import { useEffect, useState } from 'react'
import { Redirect } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useAuthStore } from '@/stores/authStore'
import { useOnboardingStore } from '@/stores/onboardingStore'
import { Box } from '@/components/ui/box'
import { Spinner } from '@/components/ui/spinner'

/**
 * Root index router - handles auth and onboarding flow
 *
 * Flow:
 * 1. Check if carousel has been shown
 * 2. Check if user is authenticated
 * 3. Check if onboarding is completed
 * 4. Route to appropriate screen
 */
export default function Index() {
  const { user, initialized } = useAuthStore()
  const { completed: onboardingCompleted } = useOnboardingStore()
  const [carouselShown, setCarouselShown] = useState<boolean | null>(null)

  // Check if carousel has been shown
  useEffect(() => {
    AsyncStorage.getItem('carousel_shown')
      .then((value) => {
        setCarouselShown(value === 'true')
      })
      .catch(() => {
        setCarouselShown(false)
      })
  }, [])

  // Show loading while checking auth and carousel state
  if (!initialized || carouselShown === null) {
    return (
      <Box className="flex-1 items-center justify-center bg-background-0">
        <Spinner size="large" />
      </Box>
    )
  }

  // Route 1: No user -> show carousel or login
  if (!user) {
    return <Redirect href={(carouselShown ? '/login' : '/carousel') as any} />
  }

  // Route 2: User authenticated but onboarding not completed
  if (!onboardingCompleted) {
    return <Redirect href={"/goals" as any} />
  }

  // Route 3: User authenticated and onboarding completed -> main app
  return <Redirect href={"/(app)/(tabs)" as any} />
}
