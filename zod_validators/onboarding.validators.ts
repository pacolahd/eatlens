import { z } from 'zod'

/**
 * Health goal validation (Generic Motivational Goals)
 */
export const healthGoalSchema = z.enum([
  'build_healthier_habits',    // 🥗 Build healthier eating habits
  'understand_patterns',       // 📊 Understand my eating patterns
  'stay_consistent',           // ✓ Stay consistent with journaling
  'be_mindful',                // 🧘 Be more mindful about food
  'track_visually',            // 📸 Track what I eat visually
])

/**
 * Goals step validation schema
 *
 * User can optionally select 0-2 goals (as documented in Onboarding Flow)
 */
export const goalsStepSchema = z.object({
  selectedGoals: z
    .array(healthGoalSchema)
    .max(2, 'Please select no more than 2 goals'),
})

export type GoalsStepInput = z.infer<typeof goalsStepSchema>

/**
 * Complete onboarding data validation schema
 *
 * Validates the entire onboarding flow before saving to profile
 * Goals are optional (0-2), notifications required
 */
export const completeOnboardingSchema = z.object({
  selectedGoals: z
    .array(healthGoalSchema)
    .max(2, 'Please select no more than 2 goals'),
  notificationsEnabled: z.boolean(),
})

export type CompleteOnboardingInput = z.infer<typeof completeOnboardingSchema>
