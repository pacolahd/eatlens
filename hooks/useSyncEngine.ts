import { useEffect, useCallback, useRef } from 'react'
import { useNetworkStore } from '@/stores/networkStore'
import { useSyncEngineStore } from '@/stores/syncEngineStore'
import { useAnalyzeMealImages, useSaveMeal } from './useCreateMeal'
import {
  offlineQueue,
  type QueuedMutation,
  type AnalyzeMealData,
  type SaveMealData,
} from '@/lib/offline-queue'
import { checkIfNetworkError } from '@/lib/utils/errorUtils'
import { cleanupPermanentImages } from '@/lib/utils/imageUtils'
import { usePendingReviewStore } from '@/stores/pendingReviewStore'

/**
 * Sync engine that processes offline mutation queue when network returns
 * Handles automatic retry with exponential backoff
 */
export function useSyncEngine() {
  const isOnline = useNetworkStore((state) => !state.isOffline)

  // Use global store for state instead of local state
  const processing = useSyncEngineStore((state) => state.processing)
  const queueCount = useSyncEngineStore((state) => state.queueCount)
  const setProcessing = useSyncEngineStore((state) => state.setProcessing)
  const setQueueCount = useSyncEngineStore((state) => state.setQueueCount)
  const refreshQueueCount = useSyncEngineStore((state) => state.refreshQueueCount)

  const processingRef = useRef(false) // Prevent concurrent processing

  // Track previous online state to detect transitions
  const prevOnlineRef = useRef(isOnline)
  const hasProcessedRef = useRef(false) // Prevent re-processing on same online session

  // Get mutation hooks - store in refs for stable references
  const analyzeMutation = useAnalyzeMealImages()
  const saveMutation = useSaveMeal()
  const analyzeMutationRef = useRef(analyzeMutation)
  const saveMutationRef = useRef(saveMutation)

  // Keep refs updated
  analyzeMutationRef.current = analyzeMutation
  saveMutationRef.current = saveMutation

  /**
   * Calculate exponential backoff delay
   */
  const getBackoffDelay = (attempts: number): number => {
    // 1s, 2s, 4s, 8s, 16s, max 30s
    return Math.min(1000 * Math.pow(2, attempts), 30000)
  }

  /**
   * Process a single mutation from the queue
   */
  const processMutation = useCallback(
    async (item: QueuedMutation): Promise<boolean> => {
      console.log('Processing mutation:', item.id, 'Type:', item.type, 'Attempt:', item.attempts + 1)

      try {
        // Update status to processing
        await offlineQueue.updateStatus(item.id, 'processing')

        if (item.type === 'analyze-meal') {
          // Type assertion for analyze-meal data
          const data = item.data as AnalyzeMealData

          // Call analyze mutation using ref (mutateAsync waits for result)
          const result = await analyzeMutationRef.current.mutateAsync({
            images: data.images,
            mealType: data.mealType,
            manualNotes: data.manualNotes,
          })

          // Success! Store for user review
          usePendingReviewStore.getState().addPendingReview({
            queueId: item.id,
            aiResult: result.aiResult,
            uploadedData: result.uploadedData,
            images: data.images,
            mealType: data.mealType || 'lunch',
            manualNotes: data.manualNotes,
          })

          console.log('✅ Analyze mutation succeeded, pending user review:', item.id)
          return true
        } else if (item.type === 'save-meal') {
          // Type assertion for save-meal data
          const data = item.data as SaveMealData

          // Call save mutation using ref
          await saveMutationRef.current.mutateAsync({
            mealData: data.mealData,
            uploadedData: data.uploadedData,
            aiResult: data.aiResult,
          })

          console.log('✅ Save mutation succeeded:', item.id)
          return true
        }

        return false
      } catch (error) {
        console.error('❌ Mutation failed:', item.id, error)

        // Check if it's a network error
        const isNetworkErr = checkIfNetworkError(error)

        if (isNetworkErr) {
          // Network error - will retry later
          await offlineQueue.updateAttempts(
            item.id,
            item.attempts + 1,
            error instanceof Error ? error.message : String(error)
          )
          console.log('Network error, will retry:', item.id)
        } else {
          // Non-network error - mark as permanently failed
          await offlineQueue.updateAttempts(
            item.id,
            item.maxAttempts, // Max out attempts
            error instanceof Error ? error.message : String(error)
          )
          console.log('Non-network error, marked as failed:', item.id)

          // Cleanup permanent images for failed mutations
          if (item.type === 'analyze-meal') {
            const data = item.data as AnalyzeMealData
            await cleanupPermanentImages(data.images)
          }
        }

        return false
      }
    },
    [] // No dependencies - stable reference using refs
  )

  /**
   * Process entire queue
   */
  const processQueue = useCallback(async () => {
    // Prevent concurrent processing
    if (!isOnline || processingRef.current) {
      return
    }

    try {
      processingRef.current = true
      setProcessing(true)

      const queue = await offlineQueue.getQueue()

      // Sort by timestamp (FIFO - oldest first)
      const sorted = queue
        .filter((item) => item.status === 'pending')
        .sort((a, b) => a.timestamp - b.timestamp)

      console.log(`📡 Processing queue: ${sorted.length} items`)

      for (const item of sorted) {
        // Check if still online before each item
        if (useNetworkStore.getState().isOffline) {
          console.log('Network lost during processing, stopping queue')
          break
        }

        // Skip permanently failed items
        if (item.attempts >= item.maxAttempts) {
          console.log('Skipping permanently failed item:', item.id)
          continue
        }

        // Process the mutation
        const success = await processMutation(item)

        if (success) {
          // Remove from queue on success
          await offlineQueue.removeFromQueue(item.id)
        } else {
          // Wait before next retry (exponential backoff)
          const delay = getBackoffDelay(item.attempts)
          console.log(`Waiting ${delay}ms before next retry`)
          await new Promise((resolve) => setTimeout(resolve, delay))
        }
      }

      console.log('✅ Queue processing complete')
    } catch (error) {
      console.error('Error processing queue:', error)
    } finally {
      processingRef.current = false
      setProcessing(false)

      // Update queue count
      const count = await offlineQueue.getQueueCount()
      setQueueCount(count)
    }
  }, [isOnline, processMutation, setProcessing, setQueueCount])

  /**
   * Manually trigger queue processing
   */
  const manualSync = useCallback(async () => {
    if (isOnline && !processingRef.current) {
      await processQueue()
    }
  }, [isOnline, processQueue])

  /**
   * Retry a failed mutation (reset attempts to 0)
   */
  const retryMutation = useCallback(async (id: string) => {
    try {
      await offlineQueue.updateAttempts(id, 0) // Reset attempts
      await offlineQueue.updateStatus(id, 'pending')

      // Trigger immediate processing if online
      if (isOnline) {
        await processQueue()
      }

      const count = await offlineQueue.getQueueCount()
      setQueueCount(count)
    } catch (error) {
      console.error('Error retrying mutation:', error)
    }
  }, [isOnline, processQueue, setQueueCount])

  /**
   * Remove a mutation from queue
   */
  const removeMutation = useCallback(async (id: string) => {
    try {
      // Get the mutation first to cleanup images
      const queue = await offlineQueue.getQueue()
      const mutation = queue.find((item) => item.id === id)

      if (mutation && mutation.type === 'analyze-meal') {
        // Cleanup permanent images
        const data = mutation.data as any
        if (data.images) {
          await cleanupPermanentImages(data.images)
        }
      }

      await offlineQueue.removeFromQueue(id)
      const count = await offlineQueue.getQueueCount()
      setQueueCount(count)
    } catch (error) {
      console.error('Error removing mutation:', error)
    }
  }, [setQueueCount])

  /**
   * Clear entire queue
   */
  const clearQueue = useCallback(async () => {
    // Cleanup images for all queued mutations
    try {
      const queue = await offlineQueue.getQueue()
      await Promise.all(
        queue
          .filter((item) => item.type === 'analyze-meal')
          .map(async (item) => {
            const data = item.data as any
            if (data.images) {
              await cleanupPermanentImages(data.images)
            }
          })
      )
    } catch (error) {
      console.error('Error cleaning up images:', error)
    }

    await offlineQueue.clearQueue()
    setQueueCount(0)
  }, [setQueueCount])

  /**
   * Auto-process queue ONLY when transitioning from offline to online
   */
  useEffect(() => {
    const wasOffline = !prevOnlineRef.current
    const isNowOnline = isOnline

    // Only process on offline → online transition
    if (wasOffline && isNowOnline && !hasProcessedRef.current) {
      console.log('🔄 Network restored, processing queue...')
      hasProcessedRef.current = true

      const timer = setTimeout(() => {
        processQueue()
      }, 1000)

      return () => clearTimeout(timer)
    }

    // Update prev state
    prevOnlineRef.current = isOnline

    // Reset processed flag when going offline
    if (!isOnline) {
      hasProcessedRef.current = false
    }
  }, [isOnline, processQueue])


  return {
    /** Is queue currently being processed? */
    isProcessing: processing,
    /** Number of pending items in queue */
    queueCount,
    /** Manually trigger sync (retry failed items) */
    manualSync,
    /** Retry a specific mutation */
    retryMutation,
    /** Remove a mutation from queue */
    removeMutation,
    /** Clear entire queue */
    clearQueue,
    /** Process queue (called automatically when online) */
    processQueue,
    /** Refresh queue count from storage */
    refreshQueueCount,
  }
}
