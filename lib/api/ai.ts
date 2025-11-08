import { supabase } from '@/lib/supabase'

export interface AnalyzeMealInput {
  mealId: string
  userId: string
  imagePaths: string[] // Storage paths (e.g., "userId/mealId/image.jpg")
  mealTypeHint?: 'breakfast' | 'lunch' | 'dinner' | 'snack' | null // Optional user hint
  userNotes?: {
    // Optional user notes for AI validation (offline flow)
    name?: string
    description?: string
    ingredients?: string[]
    notes?: string
  }
}

export interface AIAnalysisResult {
  name: string
  description: string
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  ingredients: string[]
  cuisine: string
  healthiness: 'very-healthy' | 'healthy' | 'moderate' | 'indulgent' | 'very-indulgent'
  confidence: number
  reasoning: {
    ingredient_identification: string
    nutritional_balance: string
    healthiness_factors: string
  }
  quality_assessment: {
    is_food: boolean
    image_quality: 'good' | 'fair' | 'poor'
    quality_issues: string[]
    improvement_suggestions: string[]
  }
}

export interface AnalyzeMealResponse {
  success: boolean
  data?: AIAnalysisResult
  error?: {
    error: string
    code: string
    message: string
    details?: any
  }
}

/**
 * Call the analyze-meal Edge Function to get AI analysis
 */
export async function analyzeMealWithAI(
  input: AnalyzeMealInput
): Promise<AnalyzeMealResponse> {
  try {
    console.log('🚀 Calling Edge Function with:', {
      meal_id: input.mealId,
      user_id: input.userId,
      image_count: input.imagePaths.length,
      image_paths: input.imagePaths,
      meal_type_hint: input.mealTypeHint,
      user_notes: input.userNotes,
    })

    const { data, error } = await supabase.functions.invoke('analyze-meal', {
      body: {
        meal_id: input.mealId,
        user_id: input.userId,
        image_paths: input.imagePaths,
        meal_type_hint: input.mealTypeHint,
        user_notes: input.userNotes, // Pass user notes to Edge Function
      },
    })

    console.log('📥 Edge Function response:', { data, error })

    if (error) {
      console.error('❌ Edge Function invocation error:', error)

      // Try to read the error response body if available
      let errorBody = null
      try {
        if (error.context && typeof error.context.json === 'function') {
          errorBody = await error.context.json()
          console.error('❌ Error response body:', errorBody)
        } else if (error.context && typeof error.context.text === 'function') {
          const errorText = await error.context.text()
          console.error('❌ Error response text:', errorText)
          try {
            errorBody = JSON.parse(errorText)
          } catch (e) {
            errorBody = { rawText: errorText }
          }
        }
      } catch (e) {
        console.error('Could not parse error response:', e)
      }

      const errorMessage = errorBody?.message || error.message || 'Failed to invoke AI analysis'

      return {
        success: false,
        error: {
          error: 'invocation_error',
          code: errorBody?.code || 'EDGE_FUNCTION_FAILED',
          message: errorMessage,
          details: errorBody || error,
        },
      }
    }

    // Check if the response indicates an error from the edge function
    if (data?.error) {
      console.error('❌ AI analysis error from Edge Function:', data)
      return {
        success: false,
        error: data,
      }
    }

    // Validate successful response
    if (!data?.success || !data?.data) {
      console.error('Invalid AI response:', data)
      return {
        success: false,
        error: {
          error: 'invalid_response',
          code: 'INVALID_AI_RESPONSE',
          message: 'AI returned an invalid response',
          details: data,
        },
      }
    }

    return {
      success: true,
      data: data.data,
    }
  } catch (error) {
    console.error('Unexpected error in analyzeMealWithAI:', error)
    return {
      success: false,
      error: {
        error: 'unexpected_error',
        code: 'UNEXPECTED_ERROR',
        message: error instanceof Error ? error.message : 'An unexpected error occurred',
        details: error,
      },
    }
  }
}

/**
 * Update a meal record with AI analysis results
 */
export async function updateMealWithAIAnalysis(
  mealId: string,
  userId: string,
  analysis: AIAnalysisResult
): Promise<{ success: boolean; error?: Error }> {
  try {
    const { error } = await supabase
      .from('meals')
      .update({
        description: analysis.description,
        ingredients: analysis.ingredients,
        cuisine: analysis.cuisine,
        healthiness: analysis.healthiness,
        confidence: analysis.confidence,
        ai_reasoning: analysis.reasoning,
        quality_assessment: analysis.quality_assessment,
        ai_attempted: true,
        ai_failed: false,
        updated_at: new Date().toISOString(),
        updated_by: userId,
      })
      .eq('id', mealId)
      .eq('user_id', userId)

    if (error) {
      console.error('Error updating meal with AI analysis:', error)
      return { success: false, error }
    }

    return { success: true }
  } catch (error) {
    console.error('Unexpected error updating meal:', error)
    return {
      success: false,
      error: error instanceof Error ? error : new Error('Unknown error'),
    }
  }
}

/**
 * Mark a meal's AI analysis as failed
 */
export async function markMealAIFailed(
  mealId: string,
  userId: string,
  failureReason: string
): Promise<{ success: boolean; error?: Error }> {
  try {
    const { error } = await supabase
      .from('meals')
      .update({
        ai_attempted: true,
        ai_failed: true,
        failure_reason: failureReason,
        updated_at: new Date().toISOString(),
        updated_by: userId,
      })
      .eq('id', mealId)
      .eq('user_id', userId)

    if (error) {
      console.error('Error marking meal AI as failed:', error)
      return { success: false, error }
    }

    return { success: true }
  } catch (error) {
    console.error('Unexpected error marking AI failed:', error)
    return {
      success: false,
      error: error instanceof Error ? error : new Error('Unknown error'),
    }
  }
}

/**
 * Analyze meal and update database in one operation
 * This is the main function to use from the mobile app
 */
export async function analyzeAndUpdateMeal(
  mealId: string,
  userId: string,
  imagePaths: string[]
): Promise<{
  success: boolean
  analysis?: AIAnalysisResult
  error?: string
}> {
  try {
    // Call AI analysis
    const analysisResult = await analyzeMealWithAI({
      mealId,
      userId,
      imagePaths,
    })

    if (!analysisResult.success || !analysisResult.data) {
      // Mark as failed in database
      const failureReason = analysisResult.error?.message || 'AI analysis failed'
      await markMealAIFailed(mealId, userId, failureReason)

      return {
        success: false,
        error: failureReason,
      }
    }

    // Update meal with analysis results
    const updateResult = await updateMealWithAIAnalysis(
      mealId,
      userId,
      analysisResult.data
    )

    if (!updateResult.success) {
      return {
        success: false,
        error: 'Failed to save AI analysis to database',
      }
    }

    return {
      success: true,
      analysis: analysisResult.data,
    }
  } catch (error) {
    console.error('Error in analyzeAndUpdateMeal:', error)

    // Mark as failed
    await markMealAIFailed(
      mealId,
      userId,
      error instanceof Error ? error.message : 'Unknown error'
    )

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    }
  }
}
