import { supabase } from '../supabase'
import type { Database } from '../database.types'
import type { HealthGoal, NotificationTime } from '@/stores/onboardingStore'
import {NotificationPreferences} from "@/types/index.ts";

export interface CompleteOnboardingInput {
  userId: string
  goals: HealthGoal[]
  notificationPreferences: {
    meal_reminders: boolean
    frequency: number
    times: NotificationTime[]
  }
  pushToken?: string
  deviceType?: 'ios' | 'android'
}

/**
 * Complete onboarding - batch update profile with goals and notification preferences
 */
export async function completeOnboarding(input: CompleteOnboardingInput) {
  const {
    userId,
    goals,
    notificationPreferences,
    pushToken,
    deviceType,
  } = input

  try {
    // 1. Check if profile exists, create if missing (defensive programming)
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .single()

    if (!existingProfile) {
      // Profile missing! Create it now (should not happen with trigger, but defensive)
      const { data: userData } = await supabase.auth.getUser()

      const { error: insertError } = await supabase
        .from('profiles')
        .insert({
          id: userId,
          email: userData.user?.email || '',
          name: userData.user?.user_metadata?.full_name || 'User',
          trial_start_date: new Date().toISOString(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        })

      if (insertError) {
        throw insertError
      }
    }

    // 2. Update profile with onboarding data (now guaranteed to exist)
    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        goals,
        notification_preferences: notificationPreferences as unknown as NotificationPreferences,
        onboarding_completed: true,
        onboarding_completed_at: new Date().toISOString(),
      })
      .eq('id', userId)

    if (profileError) {
      throw profileError
    }

    // 3. Save push token if provided
    if (pushToken && deviceType) {
      const { error: tokenError } = await supabase
        .from('expo_push_tokens')
        .upsert({
          user_id: userId,
          token: pushToken,
          device_type: deviceType,
          is_active: true,
          last_used_at: new Date().toISOString(),
        })

      if (tokenError) {
        // Log error but don't fail the whole operation
        console.error('Failed to save push token:', tokenError)
      }
    }

    return { success: true, error: null }
  } catch (error) {
    console.error('Failed to complete onboarding:', error)
    return {
      success: false,
      error: error as Error,
    }
  }
}
