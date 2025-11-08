import { create } from 'zustand'
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { ImagePickerAsset } from 'expo-image-picker'
import type { AIAnalysisResult } from '@/lib/api/ai'
import type { MealType } from '@/components/camera/CameraModal'
import type { ManualMealNotes } from '@/types/queue'

const PENDING_REVIEW_KEY = '@eatlens_pending_review'

/**
 * Data for a completed analysis awaiting user review
 */
export interface PendingReview {
  id: string // Unique ID for this pending review
  queueId: string // Original queue item ID (for cleanup after save)
  aiResult: AIAnalysisResult
  uploadedData: {
    urls: string[]
    paths: string[]
  }
  images: ImagePickerAsset[] // Permanent storage URIs
  mealType: MealType
  manualNotes?: ManualMealNotes
  timestamp: number // When analysis completed
}

interface PendingReviewState {
  pendingReview: PendingReview | null
}

interface PendingReviewActions {
  addPendingReview: (review: Omit<PendingReview, 'id' | 'timestamp'>) => Promise<void>
  clearPendingReview: () => Promise<void>
  loadPendingReview: () => Promise<void>
  hasPendingReview: () => boolean
}

type PendingReviewStore = PendingReviewState & PendingReviewActions

export const usePendingReviewStore = create<PendingReviewStore>((set, get) => ({
  // State
  pendingReview: null,

  // Actions
  addPendingReview: async (review) => {
    const pendingReview: PendingReview = {
      ...review,
      id: `review-${Date.now()}`,
      timestamp: Date.now(),
    }

    // Save to AsyncStorage for persistence
    try {
      await AsyncStorage.setItem(PENDING_REVIEW_KEY, JSON.stringify(pendingReview))
      set({ pendingReview })
      console.log('📋 Pending review added and persisted, waiting for user to review and save')
    } catch (error) {
      console.error('Failed to persist pending review:', error)
      // Still set in memory even if persistence fails
      set({ pendingReview })
    }
  },

  clearPendingReview: async () => {
    try {
      await AsyncStorage.removeItem(PENDING_REVIEW_KEY)
      set({ pendingReview: null })
      console.log('✅ Pending review cleared from storage')
    } catch (error) {
      console.error('Failed to clear pending review:', error)
      // Still clear from memory even if storage clear fails
      set({ pendingReview: null })
    }
  },

  loadPendingReview: async () => {
    try {
      const stored = await AsyncStorage.getItem(PENDING_REVIEW_KEY)
      if (stored) {
        const pendingReview: PendingReview = JSON.parse(stored)
        set({ pendingReview })
        console.log('📋 Loaded pending review from storage')
      }
    } catch (error) {
      console.error('Failed to load pending review:', error)
    }
  },

  hasPendingReview: () => {
    return get().pendingReview !== null
  },
}))

// Initialize by loading from AsyncStorage on app start
usePendingReviewStore.getState().loadPendingReview()
