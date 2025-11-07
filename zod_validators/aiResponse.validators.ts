import { z } from 'zod'

/**
 * Meal type validation
 */
export const mealTypeSchema = z.enum(['breakfast', 'lunch', 'dinner', 'snack'])

/**
 * Healthiness level validation
 */
export const healthinessSchema = z.enum([
  'very-healthy',
  'healthy',
  'moderate',
  'indulgent',
  'very-indulgent',
])

/**
 * Image quality validation
 */
export const imageQualitySchema = z.enum(['good', 'fair', 'poor'])

/**
 * AI reasoning validation schema
 */
export const aiReasoningSchema = z.object({
  ingredient_identification: z
    .string()
    .min(10, 'Ingredient identification reasoning must be at least 10 characters'),
  nutritional_balance: z
    .string()
    .min(10, 'Nutritional balance reasoning must be at least 10 characters'),
  healthiness_factors: z
    .string()
    .min(10, 'Healthiness factors reasoning must be at least 10 characters'),
})

/**
 * Quality assessment validation schema
 */
export const qualityAssessmentSchema = z.object({
  is_food: z.boolean(),
  image_quality: imageQualitySchema,
  quality_issues: z.array(z.string()),
  improvement_suggestions: z.array(z.string()),
})

/**
 * Complete AI analysis response validation schema
 *
 * This validates the entire response from the Gemini API to ensure:
 * - All required fields are present
 * - Data types are correct
 * - Values are within expected ranges
 * - Text fields are not empty
 */
export const aiAnalysisResponseSchema = z.object({
  description: z
    .string()
    .min(10, 'Description must be at least 10 characters')
    .max(500, 'Description must be less than 500 characters'),

  meal_type: mealTypeSchema,

  ingredients: z
    .array(z.string().min(1, 'Ingredient name cannot be empty'))
    .min(1, 'At least one ingredient is required')
    .max(50, 'Too many ingredients (max 50)'),

  cuisine: z
    .string()
    .min(2, 'Cuisine must be at least 2 characters')
    .max(50, 'Cuisine must be less than 50 characters')
    .nullable(),

  healthiness: healthinessSchema,

  confidence: z
    .number()
    .min(0, 'Confidence must be at least 0')
    .max(1, 'Confidence must be at most 1'),

  reasoning: aiReasoningSchema,

  quality_assessment: qualityAssessmentSchema,
})

export type AIAnalysisResponse = z.infer<typeof aiAnalysisResponseSchema>

/**
 * Validates AI response and throws descriptive errors if invalid
 *
 * Use this in the Edge Function after parsing Gemini's JSON response
 * to catch malformed or incomplete responses before saving to database.
 *
 * @throws {z.ZodError} If response is invalid
 */
export function validateAIResponse(data: unknown): AIAnalysisResponse {
  try {
    return aiAnalysisResponseSchema.parse(data)
  } catch (error) {
    if (error instanceof z.ZodError) {
      const validationErrors = error.issues.map(
        (err: z.ZodIssue) => `  - ${err.path.join('.')}: ${err.message}`
      )
      console.error('❌ AI response validation failed:\n' + validationErrors.join('\n'))
      throw new Error(
        'Invalid AI response structure:\n' + validationErrors.join('\n')
      )
    }
    throw error
  }
}
