import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/authStore'
import { supabase } from '@/lib/supabase'
import { optimizeImage, generateImagePath, validateImageSize } from '@/lib/utils/imageUtils'
import { analyzeMealWithAI } from '@/lib/api/ai'
import { posthog } from '@/lib/posthog'
import type { ImagePickerAsset } from 'expo-image-picker'
import type { MealType } from '@/components/camera/CameraModal'
import type { AIAnalysisResult } from '@/lib/api/ai'
import * as Crypto from 'expo-crypto'

export interface CreateMealInput {
  images: ImagePickerAsset[]
  mealType: MealType | null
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
          return null
        }

        // Get signed URL
        const { data: urlData, error: urlError } = await supabase.storage
          .from('meal-images')
          .createSignedUrl(path, 31536000) // 1 year

        if (urlError) {
          console.error('Error creating signed URL:', urlError)
          return null
        }

        return { url: urlData.signedUrl, path: data.path }
      } catch (error) {
        console.error('Error processing image:', error)
        return null
      }
    })
  )

  const successfulUploads = uploadResults.filter((r) => r !== null) as {
    url: string
    path: string
  }[]

  if (successfulUploads.length === 0) {
    throw new Error('Failed to upload images')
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
 * 1. Upload images to storage
 * 2. Run AI analysis
 * 3. Return AI result for user review
 * 4. Save to database (separate mutation)
 */
export function useAnalyzeMealImages() {
  const user = useAuthStore((state) => state.user)

  return useMutation<
    { aiResult: AIAnalysisResult; uploadedData: UploadedImageData; tempMealId: string },
    Error,
    CreateMealInput,
    CreateMealContext
  >({
    mutationFn: async ({ images, mealType }) => {
      if (!user) throw new Error('User not authenticated')
      if (images.length === 0) throw new Error('At least one image is required')

      // Generate temporary meal ID for image upload
      const tempMealId = Crypto.randomUUID()

      // Upload images to storage
      const uploadedData = await uploadImages(user.id, tempMealId, images)

      // Run AI analysis
      const analysisResult = await analyzeMealWithAI({
        mealId: tempMealId,
        userId: user.id,
        imagePaths: uploadedData.paths,
        mealTypeHint: mealType,
      })

      if (!analysisResult.success || !analysisResult.data) {
        // Clean up images on AI failure
        await cleanupImages(uploadedData.paths)

        posthog.capture('ai_analysis_failed', {
          temp_meal_id: tempMealId,
          error: analysisResult.error?.message,
        })

        throw new Error(analysisResult.error?.message || 'AI analysis failed')
      }

      posthog.capture('ai_analysis_completed', {
        temp_meal_id: tempMealId,
        confidence: analysisResult.data.confidence,
        healthiness: analysisResult.data.healthiness,
        is_food: analysisResult.data.quality_assessment?.is_food,
      })

      return {
        aiResult: analysisResult.data,
        uploadedData,
        tempMealId,
      }
    },
    onError: (error) => {
      console.error('Error analyzing meal:', error)
    },
  })
}

/**
 * Hook for saving the final meal to database after user review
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
    mutationFn: async ({ mealData, uploadedData, aiResult }) => {
      if (!user) throw new Error('User not authenticated')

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
        throw error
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
