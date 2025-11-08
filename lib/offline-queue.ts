import AsyncStorage from '@react-native-async-storage/async-storage'
import type { ImagePickerAsset } from 'expo-image-picker'
import type { MealType } from '@/components/camera/CameraModal'
import type { ManualMealNotes } from '@/types/queue'
import type { EditedMealData } from '@/components/meal/MealReviewModal'
import type { AIAnalysisResult } from '@/lib/api/ai'

/**
 * Represents uploaded image data from Supabase Storage
 */
export interface UploadedImageData {
  urls: string[]
  paths: string[]
}

/**
 * Data for analyze-meal mutation
 */
export interface AnalyzeMealData {
  images: ImagePickerAsset[]
  mealType: MealType | null
  manualNotes?: ManualMealNotes
}

/**
 * Data for save-meal mutation
 */
export interface SaveMealData {
  mealData: EditedMealData
  uploadedData: UploadedImageData
  aiResult: AIAnalysisResult
}

/**
 * Queued mutation that will be retried when network returns
 */
export interface QueuedMutation {
  id: string // Unique identifier (UUID or temp meal ID)
  type: 'analyze-meal' | 'save-meal'
  data: AnalyzeMealData | SaveMealData
  timestamp: number
  attempts: number
  maxAttempts: number
  lastError?: string
  status: 'pending' | 'processing' | 'failed'
}

const QUEUE_STORAGE_KEY = '@eatlens-offline-queue'

/**
 * Manages offline mutation queue with AsyncStorage persistence
 */
class OfflineQueueManager {
  /**
   * Load queue from AsyncStorage
   */
  async getQueue(): Promise<QueuedMutation[]> {
    try {
      const data = await AsyncStorage.getItem(QUEUE_STORAGE_KEY)
      if (!data) return []

      const queue = JSON.parse(data) as QueuedMutation[]
      return queue
    } catch (error) {
      console.error('Error loading queue from storage:', error)
      return []
    }
  }

  /**
   * Save queue to AsyncStorage
   */
  private async saveQueue(queue: QueuedMutation[]): Promise<void> {
    try {
      await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue))
    } catch (error) {
      console.error('Error saving queue to storage:', error)
      throw error
    }
  }

  /**
   * Add mutation to queue
   */
  async addToQueue(mutation: QueuedMutation): Promise<void> {
    try {
      const queue = await this.getQueue()

      // Check if mutation with same ID already exists
      const exists = queue.find((item) => item.id === mutation.id)
      if (exists) {
        console.warn('Mutation already in queue:', mutation.id)
        return
      }

      queue.push(mutation)
      await this.saveQueue(queue)

      console.log('Added to queue:', mutation.id, 'Type:', mutation.type)
    } catch (error) {
      console.error('Error adding to queue:', error)
      throw error
    }
  }

  /**
   * Remove mutation from queue (after successful processing)
   */
  async removeFromQueue(id: string): Promise<void> {
    try {
      const queue = await this.getQueue()
      const filtered = queue.filter((item) => item.id !== id)

      await this.saveQueue(filtered)
      console.log('Removed from queue:', id)
    } catch (error) {
      console.error('Error removing from queue:', error)
      throw error
    }
  }

  /**
   * Update mutation attempts and error (after retry)
   */
  async updateAttempts(
    id: string,
    attempts: number,
    error?: string
  ): Promise<void> {
    try {
      const queue = await this.getQueue()
      const item = queue.find((item) => item.id === id)

      if (!item) {
        console.warn('Mutation not found in queue:', id)
        return
      }

      item.attempts = attempts
      item.lastError = error
      item.status = attempts >= item.maxAttempts ? 'failed' : 'pending'

      await this.saveQueue(queue)
      console.log('Updated attempts:', id, 'Attempts:', attempts)
    } catch (error) {
      console.error('Error updating attempts:', error)
      throw error
    }
  }

  /**
   * Update mutation status
   */
  async updateStatus(
    id: string,
    status: 'pending' | 'processing' | 'failed'
  ): Promise<void> {
    try {
      const queue = await this.getQueue()
      const item = queue.find((item) => item.id === id)

      if (!item) {
        console.warn('Mutation not found in queue:', id)
        return
      }

      item.status = status
      await this.saveQueue(queue)
    } catch (error) {
      console.error('Error updating status:', error)
      throw error
    }
  }

  /**
   * Clear entire queue
   */
  async clearQueue(): Promise<void> {
    try {
      await AsyncStorage.removeItem(QUEUE_STORAGE_KEY)
      console.log('Queue cleared')
    } catch (error) {
      console.error('Error clearing queue:', error)
      throw error
    }
  }

  /**
   * Get count of pending mutations in queue
   */
  async getQueueCount(): Promise<number> {
    try {
      const queue = await this.getQueue()
      // Only count pending and processing, not permanently failed
      return queue.filter(
        (item) => item.status === 'pending' || item.status === 'processing'
      ).length
    } catch (error) {
      console.error('Error getting queue count:', error)
      return 0
    }
  }

  /**
   * Get failed mutations (for debugging/user visibility)
   */
  async getFailedMutations(): Promise<QueuedMutation[]> {
    try {
      const queue = await this.getQueue()
      return queue.filter((item) => item.status === 'failed')
    } catch (error) {
      console.error('Error getting failed mutations:', error)
      return []
    }
  }
}

// Export singleton instance
export const offlineQueue = new OfflineQueueManager()
