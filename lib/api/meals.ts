import { supabase } from '@/lib/supabase'
import { optimizeImage, generateImagePath, validateImageSize } from '@/lib/utils/imageUtils'
import * as Crypto from 'expo-crypto'
import type { ImagePickerAsset } from 'expo-image-picker'
import type { MealType } from '@/components/camera/CameraModal'

export interface CreateMealInput {
  userId: string
  mealType: MealType
  images: ImagePickerAsset[]
  mealDate?: string // ISO date string, defaults to today
}

export interface MealRecord {
  id: string
  user_id: string
  created_at: string
  updated_at: string
  meal_type: string
  meal_date: string
  name: string | null
  description: string | null
  ingredients: string[]
  cuisine: string | null
  healthiness: string | null
  notes: string | null
  tags: string[]
  image_urls: string[]
  primary_image_url: string
  image_metadata: any
  confidence: number | null
  ai_reasoning: any
  ai_attempted: boolean
  ai_failed: boolean
  failure_reason: string | null
  quality_assessment: any
  manually_edited: boolean
  edited_fields: string[]
}

/**
 * Upload an image to Supabase Storage
 */
async function uploadImage(
  userId: string,
  mealId: string,
  imageUri: string,
  index: number
): Promise<{ url: string; path: string } | null> {
  try {
    // Optimize image first
    const optimizedUri = await optimizeImage(imageUri)

    // Generate storage path
    const path = generateImagePath(userId, mealId, index)

    // Read file as array buffer (React Native compatible)
    const response = await fetch(optimizedUri)
    const arrayBuffer = await response.arrayBuffer()

    // Validate size (max 10MB)
    if (!validateImageSize(arrayBuffer.byteLength)) {
      console.error('Image too large:', arrayBuffer.byteLength)
      return null
    }

    // Upload to Supabase Storage using ArrayBuffer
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

    // Get signed URL (valid for 1 year since bucket is private)
    const { data: urlData, error: urlError } = await supabase.storage
      .from('meal-images')
      .createSignedUrl(path, 31536000) // 1 year in seconds

    if (urlError) {
      console.error('Error creating signed URL:', urlError)
      return null
    }

    return {
      url: urlData.signedUrl,
      path: data.path,
    }
  } catch (error) {
    console.error('Error in uploadImage:', error)
    return null
  }
}

/**
 * Upload multiple images to storage
 */
async function uploadImages(
  userId: string,
  mealId: string,
  images: ImagePickerAsset[]
): Promise<{ urls: string[]; paths: string[] }> {
  const results = await Promise.all(
    images.map((image, index) => uploadImage(userId, mealId, image.uri, index))
  )

  const successfulUploads = results.filter((r) => r !== null) as { url: string; path: string }[]

  return {
    urls: successfulUploads.map((r) => r.url),
    paths: successfulUploads.map((r) => r.path),
  }
}

/**
 * Create a new meal record
 */
export async function createMeal(input: CreateMealInput): Promise<{
  success: boolean
  meal?: MealRecord
  error?: Error
}> {
  try {
    if (input.images.length === 0) {
      throw new Error('At least one image is required')
    }

    // Generate temporary meal ID for image upload
    const tempMealId = Crypto.randomUUID()

    // Upload images to storage
    const { urls, paths } = await uploadImages(input.userId, tempMealId, input.images)

    if (urls.length === 0) {
      throw new Error('Failed to upload images')
    }

    // Prepare image metadata
    const imageMetadata = {
      count: urls.length,
      paths: paths,
      uploadedAt: new Date().toISOString(),
    }

    // Create meal record
    const { data, error } = await supabase
      .from('meals')
      .insert({
        user_id: input.userId,
        meal_type: input.mealType,
        meal_date: input.mealDate || new Date().toISOString().split('T')[0],
        image_urls: urls,
        primary_image_url: urls[0],
        image_metadata: imageMetadata,
        ai_attempted: false, // AI will process this separately
        ai_failed: false,
      })
      .select()
      .single()

    if (error) {
      // Clean up uploaded images if database insert fails
      await Promise.all(
        paths.map((path) =>
          supabase.storage.from('meal-images').remove([path])
        )
      )
      throw error
    }

    return { success: true, meal: data as MealRecord }
  } catch (error) {
    console.error('Error creating meal:', error)
    return {
      success: false,
      error: error instanceof Error ? error : new Error('Unknown error'),
    }
  }
}

/**
 * Get meals for a user
 */
export async function getMeals(
  userId: string,
  options?: {
    limit?: number
    offset?: number
    mealDate?: string
    mealType?: MealType
  }
): Promise<{
  success: boolean
  meals?: MealRecord[]
  error?: Error
}> {
  try {
    let query = supabase
      .from('meals')
      .select('*')
      .eq('user_id', userId)
      .is('deleted_at', null)
      .order('meal_date', { ascending: false })
      .order('created_at', { ascending: false })

    if (options?.mealDate) {
      query = query.eq('meal_date', options.mealDate)
    }

    if (options?.mealType) {
      query = query.eq('meal_type', options.mealType)
    }

    if (options?.limit) {
      query = query.limit(options.limit)
    }

    if (options?.offset) {
      query = query.range(options.offset, options.offset + (options.limit || 10) - 1)
    }

    const { data, error } = await query

    if (error) throw error

    return { success: true, meals: data as MealRecord[] }
  } catch (error) {
    console.error('Error getting meals:', error)
    return {
      success: false,
      error: error instanceof Error ? error : new Error('Unknown error'),
    }
  }
}

/**
 * Get a single meal by ID
 */
export async function getMeal(
  mealId: string,
  userId: string
): Promise<{
  success: boolean
  meal?: MealRecord
  error?: Error
}> {
  try {
    const { data, error } = await supabase
      .from('meals')
      .select('*')
      .eq('id', mealId)
      .eq('user_id', userId)
      .is('deleted_at', null)
      .single()

    if (error) throw error

    return { success: true, meal: data as MealRecord }
  } catch (error) {
    console.error('Error getting meal:', error)
    return {
      success: false,
      error: error instanceof Error ? error : new Error('Unknown error'),
    }
  }
}

/**
 * Update a meal
 */
export async function updateMeal(
  mealId: string,
  userId: string,
  updates: Partial<MealRecord>
): Promise<{
  success: boolean
  meal?: MealRecord
  error?: Error
}> {
  try {
    const { data, error } = await supabase
      .from('meals')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
        updated_by: userId,
      })
      .eq('id', mealId)
      .eq('user_id', userId)
      .select()
      .single()

    if (error) throw error

    return { success: true, meal: data as MealRecord }
  } catch (error) {
    console.error('Error updating meal:', error)
    return {
      success: false,
      error: error instanceof Error ? error : new Error('Unknown error'),
    }
  }
}

/**
 * Soft delete a meal (sets deleted_at timestamp)
 */
export async function deleteMeal(
  mealId: string,
  userId: string
): Promise<{
  success: boolean
  error?: Error
}> {
  try {
    const { error } = await supabase
      .from('meals')
      .update({
        deleted_at: new Date().toISOString(),
        updated_by: userId,
      })
      .eq('id', mealId)
      .eq('user_id', userId)

    if (error) throw error

    // Note: We don't delete images from storage for soft deletes
    // Images can be cleaned up later with a background job

    return { success: true }
  } catch (error) {
    console.error('Error deleting meal:', error)
    return {
      success: false,
      error: error instanceof Error ? error : new Error('Unknown error'),
    }
  }
}

/**
 * Get meals for today
 */
export async function getTodayMeals(userId: string): Promise<{
  success: boolean
  meals?: MealRecord[]
  error?: Error
}> {
  const today = new Date().toISOString().split('T')[0]
  return getMeals(userId, { mealDate: today })
}

/**
 * Get meal count for a specific date
 */
export async function getMealCount(
  userId: string,
  mealDate: string
): Promise<{
  success: boolean
  count?: number
  error?: Error
}> {
  try {
    const { count, error } = await supabase
      .from('meals')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('meal_date', mealDate)
      .is('deleted_at', null)

    if (error) throw error

    return { success: true, count: count || 0 }
  } catch (error) {
    console.error('Error getting meal count:', error)
    return {
      success: false,
      error: error instanceof Error ? error : new Error('Unknown error'),
    }
  }
}
