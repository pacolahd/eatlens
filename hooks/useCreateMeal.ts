import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/authStore'
import { supabase } from '@/lib/supabase'
import {
  optimizeImage,
  generateImagePath,
  validateImageSize,
  copyImagesToPermanentStorage,
  cleanupPermanentImages,
} from '@/lib/utils/imageUtils'
import { analyzeMealWithAI } from '@/lib/api/ai'
import { posthog } from '@/lib/posthog'
import type { ImagePickerAsset } from 'expo-image-picker'
import type { MealType } from '@/components/camera/CameraModal'
import type { AIAnalysisResult } from '@/lib/api/ai'
import type { ManualMealNotes } from '@/types/queue'
import * as Crypto from 'expo-crypto'

export interface CreateMealInput {
  images: ImagePickerAsset[]
  mealType: MealType | null
  manualNotes?: ManualMealNotes
}

export interface CreateMealData {
  name: string
  description: string
  meal_type: MealType
  ingredients: string[]
  cuisine: string
  healthiness: string
  notes?: string
}

interface UploadedImageData {
  urls: string[]
  paths: string[]
}

/**
 * Upload images to Supabase Storage
 */
async function uploadImages(
  userId: string,
  mealId: string,
  images: ImagePickerAsset[]
): Promise<UploadedImageData> {
  const uploadResults = await Promise.all(
    images.map(async (image, index) => {
      try {
        // Optimize image
        const optimizedUri = await optimizeImage(image.uri)

        // Generate storage path
        const path = generateImagePath(userId, mealId, index)

        // Read file as array buffer
        const response = await fetch(optimizedUri)
        const arrayBuffer = await response.arrayBuffer()

        // Validate size
        if (!validateImageSize(arrayBuffer.byteLength)) {
          console.error('Image too large:', arrayBuffer.byteLength)
          return null
        }

        // Upload to Supabase Storage
        const { data, error } = await supabase.storage
          .from('meal-images')
          .upload(path, arrayBuffer, {
            contentType: 'image/jpeg',
            upsert: false,
          })

        if (error) {
          console.error('Error uploading image:', error)

          // Check if it's a network error
          const errorMessage = error?.message || String(error)
          const isNetworkError =
            errorMessage.includes('fetch') ||
            errorMessage.includes('network') ||
            errorMessage.includes('Failed to fetch') ||
            errorMessage.includes('NetworkError') ||
            errorMessage.includes('timeout') ||
            errorMessage.includes('ECONNREFUSED') ||
            errorMessage.includes('ENOTFOUND')

          if (isNetworkError) {
            // Throw network error so TanStack Query can queue it
            throw new Error(`Network error while uploading image: ${errorMessage}`)
          }

          // Non-network errors still return null (invalid file, permissions, etc.)
          return null
        }

        // Get signed URL
        const { data: urlData, error: urlError } = await supabase.storage
          .from('meal-images')
          .createSignedUrl(path, 31536000) // 1 year

        if (urlError) {
          console.error('Error creating signed URL:', urlError)

          // Check if it's a network error
          const errorMessage = urlError?.message || String(urlError)
          const isNetworkError =
            errorMessage.includes('fetch') ||
            errorMessage.includes('network') ||
            errorMessage.includes('Failed to fetch') ||
            errorMessage.includes('NetworkError') ||
            errorMessage.includes('timeout') ||
            errorMessage.includes('ECONNREFUSED') ||
            errorMessage.includes('ENOTFOUND')

          if (isNetworkError) {
            throw new Error(`Network error while creating signed URL: ${errorMessage}`)
          }

          return null
        }

        return { url: urlData.signedUrl, path: data.path }
      } catch (error) {
        console.error('Error processing image:', error)

        // Check if it's a network error
        const errorMessage = error instanceof Error ? error.message : String(error)
        const isNetworkError =
          errorMessage.includes('fetch') ||
          errorMessage.includes('network') ||
          errorMessage.includes('Failed to fetch') ||
          errorMessage.includes('NetworkError') ||
          errorMessage.includes('timeout') ||
          errorMessage.includes('ECONNREFUSED') ||
          errorMessage.includes('ENOTFOUND')

        if (isNetworkError) {
          // Re-throw network errors so they can be caught and queued
          throw error
        }

        // Non-network errors still return null
        return null
      }
    })
  )

  const successfulUploads = uploadResults.filter((r) => r !== null) as {
    url: string
    path: string
  }[]

  if (successfulUploads.length === 0) {
    throw new Error(
      'Network error: Failed to upload images. Please check your connection and try again.'
    )
  }

  return {
    urls: successfulUploads.map((r) => r.url),
    paths: successfulUploads.map((r) => r.path),
  }
}

/**
 * Clean up uploaded images from storage (for error rollback)
 */
async function cleanupImages(paths: string[]): Promise<void> {
  try {
    await Promise.all(
      paths.map((path) => supabase.storage.from('meal-images').remove([path]))
    )
  } catch (error) {
    console.error('Error cleaning up images:', error)
  }
}

export interface CreateMealContext {
  tempMealId: string
  uploadedData?: UploadedImageData
  aiResult?: AIAnalysisResult
}

/**
 * Hook for creating meals with full flow:
 * 1. Copy images to permanent storage (survives app restart)
 * 2. Upload images to Supabase storage
 * 3. Run AI analysis (with optional user notes for validation)
 * 4. Cleanup permanent images after successful upload
 * 5. Return AI result for user review
 * 6. Save to database (separate mutation)
 *
 * Works both online and offline - TanStack Query handles queueing automatically
 */
export function useAnalyzeMealImages() {
  const user = useAuthStore((state) => state.user)

  return useMutation<
    { aiResult: AIAnalysisResult; uploadedData: UploadedImageData; tempMealId: string },
    Error,
    CreateMealInput,
    CreateMealContext
  >({
    mutationKey: ['analyze-meal'], // Key for identifying mutations in cache
    mutationFn: async ({ images, mealType, manualNotes }) => {
      if (!user) throw new Error('User not authenticated')
      if (images.length === 0) throw new Error('At least one image is required')

      // 1. Copy images to permanent storage FIRST
      // This ensures images survive app restarts for offline mutations
      const permanentImages = await copyImagesToPermanentStorage(images)

      // Generate temporary meal ID for image upload
      const tempMealId = Crypto.randomUUID()

      // 2. Upload images to Supabase storage
      const uploadedData = await uploadImages(user.id, tempMealId, permanentImages)

      // 3. Run AI analysis with optional user notes
      const analysisResult = await analyzeMealWithAI({
        mealId: tempMealId,
        userId: user.id,
        imagePaths: uploadedData.paths,
        mealTypeHint: mealType,
        userNotes: manualNotes, // Pass user notes for validation
      })

      if (!analysisResult.success || !analysisResult.data) {
        // Clean up Supabase images on AI failure
        await cleanupImages(uploadedData.paths)

        // DON'T cleanup permanent images - keep for retry
        posthog.capture('ai_analysis_failed', {
          temp_meal_id: tempMealId,
          error: analysisResult.error?.message,
          had_manual_notes: !!manualNotes,
        })

        // Check if it's a network error
        const errorMessage = analysisResult.error?.message || 'AI analysis failed'
        const isNetworkError =
          errorMessage.includes('fetch') ||
          errorMessage.includes('network') ||
          errorMessage.includes('Failed to fetch') ||
          errorMessage.includes('NetworkError') ||
          errorMessage.includes('timeout') ||
          errorMessage.includes('ECONNREFUSED') ||
          errorMessage.includes('ENOTFOUND')

        if (isNetworkError) {
          throw new Error(`Network error during AI analysis: ${errorMessage}`)
        }

        throw new Error(errorMessage)
      }

      // 4. Success! Cleanup permanent images (now in Supabase)
      await cleanupPermanentImages(permanentImages)

      posthog.capture('ai_analysis_completed', {
        temp_meal_id: tempMealId,
        confidence: analysisResult.data.confidence,
        healthiness: analysisResult.data.healthiness,
        is_food: analysisResult.data.quality_assessment?.is_food,
        had_manual_notes: !!manualNotes,
      })

      return {
        aiResult: analysisResult.data,
        uploadedData,
        tempMealId,
      }
    },
    onError: (error) => {
      console.error('Error analyzing meal:', error)
      // Don't cleanup permanent images on error - needed for retry
    },
  })
}

/**
 * Hook for saving the final meal to database after user review
 * Uses offlineFirst to queue saves when offline
 */
export function useSaveMeal() {
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)

  return useMutation<
    { mealId: string },
    Error,
    {
      mealData: CreateMealData
      uploadedData: UploadedImageData
      aiResult: AIAnalysisResult
    }
  >({
    mutationKey: ['save-meal'], // Key for identifying mutations in cache
    mutationFn: async ({ mealData, uploadedData, aiResult }) => {
      if (!user) throw new Error('User not authenticated')

      try {
        // Create meal record in database
        const { data, error } = await supabase
          .from('meals')
          .insert({
            user_id: user.id,
            meal_type: mealData.meal_type,
            meal_date: new Date().toISOString().split('T')[0],
            name: mealData.name,
            description: mealData.description,
            ingredients: mealData.ingredients,
            cuisine: mealData.cuisine,
            healthiness: mealData.healthiness,
            notes: mealData.notes,
            image_urls: uploadedData.urls,
            primary_image_url: uploadedData.urls[0],
            image_metadata: {
              count: uploadedData.urls.length,
              paths: uploadedData.paths,
              uploadedAt: new Date().toISOString(),
            },
            confidence: aiResult.confidence,
            ai_reasoning: aiResult.reasoning,
            quality_assessment: aiResult.quality_assessment,
            ai_attempted: true,
            ai_failed: false,
          })
          .select()
          .single()

        if (error) {
          // Clean up images if database insert fails
          await cleanupImages(uploadedData.paths)
          // Convert Supabase error to standard Error with preserved message
          const errorMessage = error.message || error.hint || error.details || String(error)
          throw new Error(errorMessage)
        }
      } catch (err) {
        // Catch any network errors or other exceptions
        // Re-throw as a proper Error object with preserved message
        if (err instanceof Error) {
          throw err
        }
        const errorMessage =
          typeof err === 'object' && err !== null && 'message' in err
            ? String((err as any).message)
            : String(err)
        throw new Error(errorMessage)
      }

      posthog.capture('meal_saved', {
        meal_id: data.id,
        meal_type: mealData.meal_type,
        image_count: uploadedData.urls.length,
        user_edited:
          JSON.stringify(mealData) !==
          JSON.stringify({
            name: aiResult.name,
            description: aiResult.description,
            meal_type: aiResult.meal_type,
            ingredients: aiResult.ingredients,
            cuisine: aiResult.cuisine,
            healthiness: aiResult.healthiness,
          }),
      })

      return { mealId: data.id }
    },
    onSuccess: () => {
      if (!user) return

      const today = new Date().toISOString().split('T')[0]

      // Invalidate queries to refresh Today screen
      queryClient.invalidateQueries({ queryKey: ['meals', 'today', user.id, today] })
      queryClient.invalidateQueries({ queryKey: ['meals', user.id] })
      queryClient.invalidateQueries({ queryKey: ['meals', 'count', user.id, today] })
    },
    onError: (error) => {
      console.error('Error saving meal:', error)
    },
  })
}

