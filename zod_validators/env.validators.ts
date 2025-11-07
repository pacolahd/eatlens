import { z } from 'zod'

/**
 * Environment variable validation schema
 *
 * This ensures all required environment variables are present and valid
 * at app startup, preventing runtime errors from missing configuration.
 */
export const envSchema = z.object({
  EXPO_PUBLIC_SUPABASE_URL: z
    .string()
    .url('EXPO_PUBLIC_SUPABASE_URL must be a valid URL')
    .min(1, 'EXPO_PUBLIC_SUPABASE_URL is required'),

  EXPO_PUBLIC_SUPABASE_ANON_KEY: z
    .string()
    .min(1, 'EXPO_PUBLIC_SUPABASE_ANON_KEY is required'),

  EXPO_PUBLIC_POSTHOG_API_KEY: z
    .string()
    .min(1, 'EXPO_PUBLIC_POSTHOG_API_KEY is required'),

  EXPO_PUBLIC_POSTHOG_HOST: z
    .string()
    .url('EXPO_PUBLIC_POSTHOG_HOST must be a valid URL')
    .min(1, 'EXPO_PUBLIC_POSTHOG_HOST is required'),
})

export type Env = z.infer<typeof envSchema>

/**
 * Validates environment variables and throws descriptive errors if invalid
 *
 * @throws {z.ZodError} If any required env vars are missing or invalid
 */
export function validateEnv(): Env {
  try {
    return envSchema.parse({
      EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
      EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
      EXPO_PUBLIC_POSTHOG_API_KEY: process.env.EXPO_PUBLIC_POSTHOG_API_KEY,
      EXPO_PUBLIC_POSTHOG_HOST: process.env.EXPO_PUBLIC_POSTHOG_HOST,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      const missingVars = error.issues.map((err: z.ZodIssue) => `  - ${err.path.join('.')}: ${err.message}`)
      console.error('❌ Environment validation failed:\n' + missingVars.join('\n'))
      throw new Error(
        'Missing or invalid environment variables. Please check your .env file.\n' +
          missingVars.join('\n')
      )
    }
    throw error
  }
}
