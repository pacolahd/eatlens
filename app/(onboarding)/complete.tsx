import { useState, useEffect } from 'react'
import { useRouter } from 'expo-router'
import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { Button, ButtonText, ButtonSpinner } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { ProgressIndicator } from '@/components/onboarding/ProgressIndicator'
import { useOnboardingStore } from '@/stores/onboardingStore'
import { useAuthStore } from '@/stores/authStore'
import { completeOnboarding } from '@/lib/api/onboarding'
import { posthog } from '@/lib/posthog'

export default function CompleteScreen() {
  const router = useRouter()
  const { user, initialized } = useAuthStore()
  const {
    selectedGoals,
    notificationsEnabled,
    notificationFrequency,
    notificationTimes,
    pushToken,
    deviceType,
    completeOnboarding: completeOnboardingStore,
  } = useOnboardingStore()

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retrying, setRetrying] = useState(false)

  // Check auth state - redirect to login if not authenticated
  useEffect(() => {
    if (initialized && !user) {
      // Auth is initialized but no user - redirect to login
      router.replace('/login' as any)
    }
  }, [initialized, user, router])

  // Auto-save onboarding data when screen loads
  useEffect(() => {
    // Only save if we have a user
    if (user) {
      saveOnboardingData()
    }
  }, [user])

  const saveOnboardingData = async () => {
    try {
      setLoading(true)
      setError(null)

      if (!user) {
        throw new Error('No user found')
      }

      // Save to database
      const { success, error: apiError } = await completeOnboarding({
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

      if (!success || apiError) {
        throw apiError || new Error('Failed to save onboarding data')
      }

      // Mark onboarding as completed in store
      completeOnboardingStore()

      // Track completion
      posthog.capture('onboarding_completed', {
        goals_count: selectedGoals.length,
        reminders_enabled: notificationsEnabled,
        reminder_frequency: notificationFrequency,
      })

      setLoading(false)
    } catch (err) {
      console.error('Error saving onboarding data:', err)
      setError(err instanceof Error ? err.message : 'Something went wrong')
      setLoading(false)
    }
  }

  const handleRetry = () => {
    setRetrying(true)
    saveOnboardingData().finally(() => setRetrying(false))
  }

  const handleContinue = () => {
    // Navigate to main app (app/index.tsx will handle routing)
    router.replace('/(app)/(tabs)' as any)
  }

  const handleSkip = () => {
    // Mark as completed locally even if save failed
    completeOnboardingStore()

    // Navigate to main app
    router.replace('/(app)/(tabs)' as any)
  }

  // Wait for auth to initialize
  if (!initialized) {
    return (
      <Box className="flex-1 bg-background-0 items-center justify-center px-6">
        <VStack space="lg" className="items-center">
          <Spinner size="large" />
          <Text className="text-typography-700 text-center">
            Loading...
          </Text>
        </VStack>
      </Box>
    )
  }

  // Redirect to login if no user (handled by useEffect above, but show loading meanwhile)
  if (!user) {
    return (
      <Box className="flex-1 bg-background-0 items-center justify-center px-6">
        <VStack space="lg" className="items-center">
          <Spinner size="large" />
          <Text className="text-typography-700 text-center">
            Redirecting...
          </Text>
        </VStack>
      </Box>
    )
  }

  // Loading state while saving onboarding data
  if (loading) {
    return (
      <Box className="flex-1 bg-background-0 items-center justify-center px-6">
        <VStack space="lg" className="items-center">
          <Spinner size="large" />
          <Text className="text-typography-700 text-center">
            Setting up your account...
          </Text>
        </VStack>
      </Box>
    )
  }

  // Error state
  if (error) {
    return (
      <Box className="flex-1 bg-background-0 px-6 py-safe">
        <VStack space="xl" className="flex-1 justify-center">
          <VStack space="sm" className="items-center">
            <Text className="text-6xl">⚠️</Text>
            <Heading size="2xl" className="text-typography-900 text-center">
              Oops! Something went wrong
            </Heading>
            <Text size="md" className="text-typography-700 text-center">
              We couldn't save your preferences. Please try again or skip for now.
            </Text>
          </VStack>

          <VStack space="md">
            <Button
              size="lg"
              className="bg-primary-500"
              onPress={handleRetry}
              isDisabled={retrying}
            >
              {retrying && <ButtonSpinner />}
              <ButtonText>{retrying ? 'Retrying...' : 'Try Again'}</ButtonText>
            </Button>

            <Button
              size="lg"
              variant="outline"
              onPress={handleSkip}
            >
              <ButtonText>Skip and Continue</ButtonText>
            </Button>
          </VStack>
        </VStack>
      </Box>
    )
  }

  // Success state
  return (
    <Box className="flex-1 bg-background-0">
      <Box className="flex-1 px-6 py-safe">
        <VStack space="2xl" className="flex-1">
          {/* Progress Indicator */}
          <Box className="pt-4">
            <ProgressIndicator totalSteps={3} currentStep={3} />
          </Box>

          {/* Celebration Content */}
          <VStack space="xl" className="flex-1 justify-center items-center">
            <Text className="text-8xl">🎉</Text>

            <VStack space="sm" className="items-center">
              <Heading size="3xl" className="text-typography-900 text-center">
                You're all set!
              </Heading>
              <Text size="lg" className="text-typography-700 text-center">
                Start logging your meals and build healthier habits
              </Text>
            </VStack>

            {/* Summary */}
            {(selectedGoals.length > 0 || notificationsEnabled) && (
              <VStack space="md" className="w-full bg-background-50 rounded-2xl p-6 border border-background-300">
                <Text className="font-semibold text-typography-900">
                  Your Setup:
                </Text>

                {selectedGoals.length > 0 && (
                  <Box>
                    <Text size="sm" className="text-typography-700 mb-2">
                      Goals ({selectedGoals.length})
                    </Text>
                    {selectedGoals.map((goal) => (
                      <Text key={goal} size="sm" className="text-typography-600">
                        • {goal.split('_').map(word =>
                          word.charAt(0).toUpperCase() + word.slice(1)
                        ).join(' ')}
                      </Text>
                    ))}
                  </Box>
                )}

                {notificationsEnabled && (
                  <Box>
                    <Text size="sm" className="text-typography-700">
                      Reminders: {notificationFrequency}x per day
                    </Text>
                  </Box>
                )}
              </VStack>
            )}
          </VStack>

          {/* Launch Button */}
          <Box className="pb-4">
            <Button
              size="lg"
              className="bg-primary-500"
              onPress={handleContinue}
            >
              <ButtonText>Start Using EatLens</ButtonText>
            </Button>
          </Box>
        </VStack>
      </Box>
    </Box>
  )
}
