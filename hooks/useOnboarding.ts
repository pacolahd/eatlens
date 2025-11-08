import { useMutation } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/authStore'
import { useOnboardingStore } from '@/stores/onboardingStore'
import { completeOnboarding } from '@/lib/api/onboarding'
import { posthog } from '@/lib/posthog'

/**
 * Hook for completing onboarding
 * Saves user goals, notification preferences, and push token to database
 */
export function useCompleteOnboarding() {
  const user = useAuthStore((state) => state.user)
  const {
    selectedGoals,
    notificationsEnabled,
    notificationFrequency,
    notificationTimes,
    pushToken,
    deviceType,
    completeOnboarding: completeOnboardingStore,
  } = useOnboardingStore()

  return useMutation({
    mutationFn: async () => {
      if (!user) {
        throw new Error('No user found')
      }

      // Save to database
      const { success, error } = await completeOnboarding({
        userId: user.id,
        goals: selectedGoals,
        notificationPreferences: {
          meal_reminders: notificationsEnabled,
          frequency: notificationFrequency,
          times: notificationTimes,
        },
        pushToken: pushToken || undefined,
        deviceType: deviceType || undefined,
      })

      if (!success || error) {
        throw error || new Error('Failed to save onboarding data')
      }

      return { success: true }
    },
    onSuccess: () => {
      // Mark onboarding as completed in store
      completeOnboardingStore()

      // Track completion
      posthog.capture('onboarding_completed', {
        goals_count: selectedGoals.length,
        reminders_enabled: notificationsEnabled,
        reminder_frequency: notificationFrequency,
      })
    },
    onError: (error) => {
      console.error('Error saving onboarding data:', error)
    },
  })
}
