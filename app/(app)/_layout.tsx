import { useState } from 'react'
import { View, Alert } from 'react-native'
import { Tabs } from 'expo-router'
import { Home, Calendar, TrendingUp, User } from 'lucide-react-native'
import * as Crypto from 'expo-crypto'
import { useUIStore } from '@/stores/uiStore'
import { CameraFAB } from '@/components/navigation/CameraFAB'
import { CameraModal } from '@/components/camera/CameraModal'
import { MealReviewModal, type EditedMealData } from '@/components/meal/MealReviewModal'
import { NonFoodDetectedModal } from '@/components/meal/NonFoodDetectedModal'
import { PendingReviewBanner } from '@/components/review/PendingReviewBanner'
import { NetworkStatusBar } from '@/components/NetworkStatusBar'
import { useAnalyzeMealImages, useSaveMeal } from '@/hooks/useCreateMeal'
import { useSyncEngine } from '@/hooks/useSyncEngine'
import { usePendingReviewStore } from '@/stores/pendingReviewStore'
import { ReviewContext } from '@/contexts/ReviewContext'
import { offlineQueue } from '@/lib/offline-queue'
import { checkIfNetworkError } from '@/lib/utils/errorUtils'
import { copyImagesToPermanentStorage, cleanupPermanentImages } from '@/lib/utils/imageUtils'
import { posthog } from '@/lib/posthog'
import type { ImagePickerAsset } from 'expo-image-picker'
import type { MealType } from '@/components/camera/CameraModal'
import type { AIAnalysisResult } from '@/lib/api/ai'
import type { ManualMealNotes } from '@/types/queue'

export default function AppLayout() {
  const colorMode = useUIStore((state) => state.colorMode)
  const isDark = colorMode === 'dark'

  const analyzeMeal = useAnalyzeMealImages()
  const saveMeal = useSaveMeal()
  const { queueCount, refreshQueueCount } = useSyncEngine()

  const [cameraModalVisible, setCameraModalVisible] = useState(false)
  const [reviewModalVisible, setReviewModalVisible] = useState(false)
  const [nonFoodModalVisible, setNonFoodModalVisible] = useState(false)
  const [currentImages, setCurrentImages] = useState<ImagePickerAsset[]>([])
  const [currentMealTypeHint, setCurrentMealTypeHint] = useState<MealType | null>(null)
  const [aiResult, setAIResult] = useState<AIAnalysisResult | null>(null)
  const [uploadedData, setUploadedData] = useState<{ urls: string[]; paths: string[] } | null>(
    null
  )

  const handleOpenCamera = () => {
    setCameraModalVisible(true)
  }

  const handleCloseCamera = () => {
    setCameraModalVisible(false)
  }

  const handleSubmitMeal = async (
    images: ImagePickerAsset[],
    mealType: MealType | null,
    manualNotes?: ManualMealNotes
  ) => {
    // Store current state
    setCurrentImages(images)
    setCurrentMealTypeHint(mealType)

    // Copy images to permanent storage BEFORE mutation
    // This ensures images survive if mutation fails and gets queued
    const permanentImages = await copyImagesToPermanentStorage(images)

    // Run mutation: upload images + AI analysis
    analyzeMeal.mutate(
      { images: permanentImages, mealType, manualNotes },
      {
        onSuccess: ({ aiResult, uploadedData }) => {
          // Close camera modal
          setCameraModalVisible(false)

          // Store results
          setAIResult(aiResult)
          setUploadedData(uploadedData)

          // Check if AI detected non-food
          const isFood = aiResult.quality_assessment?.is_food ?? true

          if (!isFood) {
            // Non-food detected! Show non-food modal
            setNonFoodModalVisible(true)

            posthog.capture('non_food_detected', {
              confidence: aiResult.confidence,
              quality_issues: aiResult.quality_assessment?.quality_issues,
            })
          } else {
            // Success! Show review modal
            setReviewModalVisible(true)
          }
        },
        onError: async (error) => {
          // Check if it's a network error
          const isNetworkErr = checkIfNetworkError(error)

          if (isNetworkErr) {
            // Network error - add to queue
            const mutationId = Crypto.randomUUID()

            await offlineQueue.addToQueue({
              id: mutationId,
              type: 'analyze-meal',
              data: {
                images: permanentImages, // Use permanent URIs
                mealType,
                manualNotes,
              },
              timestamp: Date.now(),
              attempts: 0,
              maxAttempts: 3,
              status: 'pending',
            })

            // Refresh queue count to sync hook state
            await refreshQueueCount()

            Alert.alert(
              'Queued for Upload',
              `Your meal has been saved locally and will upload when you reconnect. ${queueCount + 1} meal${queueCount + 1 === 1 ? '' : 's'} in queue.`,
              [
                {
                  text: 'OK',
                  onPress: () => {
                    setCameraModalVisible(false)
                    // Reset state
                    setCurrentImages([])
                    setCurrentMealTypeHint(null)
                  },
                },
              ]
            )

            posthog.capture('meal_queued_offline', {
              meal_type: mealType,
              had_manual_notes: !!manualNotes,
              queue_count: queueCount + 1,
            })
          } else {
            // Non-network error - fail immediately
            Alert.alert(
              'Error',
              error.message || 'Failed to analyze meal. Please try again.'
            )

            // Clean up permanent images since we're not queuing
            await cleanupPermanentImages(permanentImages)

            // Don't close camera modal on error - user can retry
          }
        },
      }
    )
  }

  const handleSaveFromReview = async (editedData: EditedMealData) => {
    if (!aiResult || !uploadedData) {
      Alert.alert('Error', 'Missing meal data. Please try again.')
      return
    }

    saveMeal.mutate(
      {
        mealData: editedData,
        uploadedData,
        aiResult,
      },
      {
        onSuccess: async () => {
          // Check if this was from a pending review
          const pending = usePendingReviewStore.getState().pendingReview
          if (pending) {
            // Cleanup permanent images from background processing
            await cleanupPermanentImages(pending.images)
            // Clear pending review
            usePendingReviewStore.getState().clearPendingReview()
          }

          // Reset state and close modals
          setReviewModalVisible(false)
          setCurrentImages([])
          setCurrentMealTypeHint(null)
          setAIResult(null)
          setUploadedData(null)
        },
        onError: async (error) => {
          // Check if it's a network error
          const isNetworkErr = checkIfNetworkError(error)

          if (isNetworkErr) {
            // Network error - add to queue
            const mutationId = Crypto.randomUUID()

            await offlineQueue.addToQueue({
              id: mutationId,
              type: 'save-meal',
              data: {
                mealData: editedData,
                uploadedData,
                aiResult,
              },
              timestamp: Date.now(),
              attempts: 0,
              maxAttempts: 3,
              status: 'pending',
            })

            // Refresh queue count to sync hook state
            await refreshQueueCount()

            Alert.alert(
              'Queued for Saving',
              `Your meal will be saved when you reconnect. ${queueCount + 1} meal${queueCount + 1 === 1 ? '' : 's'} in queue.`,
              [
                {
                  text: 'OK',
                  onPress: () => {
                    setReviewModalVisible(false)
                    setCurrentImages([])
                    setCurrentMealTypeHint(null)
                    setAIResult(null)
                    setUploadedData(null)
                  },
                },
              ]
            )

            posthog.capture('meal_save_queued_offline', {
              queue_count: queueCount + 1,
            })
          } else {
            // Non-network error - fail immediately
            Alert.alert(
              'Error',
              error.message || 'Failed to save meal. Please try again.'
            )
          }
        },
      }
    )
  }

  const handleRetake = () => {
    // Go back to camera modal
    setReviewModalVisible(false)
    setCameraModalVisible(true)

    // Keep current images and AI result in state so user doesn't lose work
    // They can be cleared when they successfully submit new images
  }

  const handleCloseReview = () => {
    Alert.alert(
      'Discard meal?',
      'Are you sure you want to discard this meal?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: async () => {
            // Check if this was from a pending review
            const pending = usePendingReviewStore.getState().pendingReview
            if (pending) {
              // Cleanup permanent images from background processing
              await cleanupPermanentImages(pending.images)
              // Clear pending review
              usePendingReviewStore.getState().clearPendingReview()
            }

            setReviewModalVisible(false)
            setCurrentImages([])
            setCurrentMealTypeHint(null)
            setAIResult(null)
            setUploadedData(null)
          },
        },
      ]
    )
  }

  const handleRetakeFromNonFood = () => {
    // Close non-food modal and return to camera
    setNonFoodModalVisible(false)
    setCameraModalVisible(true)

    // Clear AI result since we're retaking
    setAIResult(null)

    posthog.capture('non_food_retake')
  }

  const handleSaveAnywayFromNonFood = () => {
    // User wants to manually enter non-food item
    // Clear AI result and open review modal with empty fields
    setNonFoodModalVisible(false)

    // Create minimal AI result for manual entry
    const manualEntryResult: AIAnalysisResult = {
      name: '',
      description: '',
      meal_type: currentMealTypeHint || 'snack',
      ingredients: [],
      cuisine: '',
      healthiness: 'moderate',
      confidence: 0,
      reasoning: {
        ingredient_identification: 'Manual entry - no AI analysis',
        nutritional_balance: 'Manual entry - no AI analysis',
        healthiness_factors: 'Manual entry - no AI analysis',
      },
      quality_assessment: aiResult?.quality_assessment || {
        is_food: false,
        image_quality: 'fair',
        quality_issues: [],
        improvement_suggestions: [],
      },
    }

    setAIResult(manualEntryResult)
    setReviewModalVisible(true)

    posthog.capture('non_food_save_anyway')
  }

  const handleCloseNonFood = () => {
    Alert.alert(
      'Discard meal?',
      'Are you sure you want to discard this meal?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => {
            setNonFoodModalVisible(false)
            setCurrentImages([])
            setCurrentMealTypeHint(null)
            setAIResult(null)
            setUploadedData(null)
          },
        },
      ]
    )
  }

  const handleMealSuccess = () => {
    // This is now handled in handleSaveFromReview
  }

  const handleReviewPending = () => {
    // Get pending review from store
    const pending = usePendingReviewStore.getState().pendingReview

    if (!pending) {
      return
    }

    // Populate state with pending review data
    setCurrentImages(pending.images)
    setCurrentMealTypeHint(pending.mealType)
    setAIResult(pending.aiResult)
    setUploadedData(pending.uploadedData)

    // Open review modal
    setReviewModalVisible(true)

    posthog.capture('pending_review_opened', {
      queue_id: pending.queueId,
    })
  }

  return (
    <ReviewContext.Provider value={{ openReview: handleReviewPending }}>
      <View style={{ flex: 1 }}>
        <NetworkStatusBar />
        <PendingReviewBanner onReviewNow={handleReviewPending} />
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: isDark ? '#10b981' : '#059669',
            tabBarInactiveTintColor: isDark ? '#9ca3af' : '#6b7280',
            tabBarStyle: {
              backgroundColor: isDark ? '#1f2937' : '#ffffff',
              borderTopColor: isDark ? '#374151' : '#e5e7eb',
            },
          }}
        >
          <Tabs.Screen
            name="(tabs)/index"
            options={{
              title: 'Today',
              tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
            }}
          />
          <Tabs.Screen
            name="(tabs)/history"
            options={{
              title: 'History',
              tabBarIcon: ({ color, size }) => <Calendar size={size} color={color} />,
            }}
          />
          <Tabs.Screen
            name="(tabs)/insights"
            options={{
              title: 'Insights',
              tabBarIcon: ({ color, size }) => <TrendingUp size={size} color={color} />,
            }}
          />
          <Tabs.Screen
            name="(tabs)/profile"
            options={{
              title: 'Profile',
              tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
            }}
          />
        </Tabs>

        {/* Floating Camera Button */}
        <CameraFAB onPress={handleOpenCamera} />

        {/* Camera Modal */}
        <CameraModal
          visible={cameraModalVisible}
          onClose={handleCloseCamera}
          onSubmit={handleSubmitMeal}
          onSuccess={handleMealSuccess}
          isLoading={analyzeMeal.isPending || analyzeMeal.isPaused}
        />

        {/* Meal Review Modal */}
        <MealReviewModal
          visible={reviewModalVisible}
          images={currentImages}
          aiResult={aiResult}
          userMealTypeHint={currentMealTypeHint}
          onSave={handleSaveFromReview}
          onRetake={handleRetake}
          onClose={handleCloseReview}
        />

        {/* Non-Food Detected Modal */}
        <NonFoodDetectedModal
          visible={nonFoodModalVisible}
          images={currentImages}
          aiResult={aiResult}
          onRetake={handleRetakeFromNonFood}
          onSaveAnyway={handleSaveAnywayFromNonFood}
          onClose={handleCloseNonFood}
        />
      </View>
    </ReviewContext.Provider>
  )
}
