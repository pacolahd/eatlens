import { useEffect } from 'react'
import { Stack, useRouter } from 'expo-router'
import { useAuthStore } from '@/stores/authStore'
import { Box } from '@/components/ui/box'
import { Spinner } from '@/components/ui/spinner'

export default function OnboardingLayout() {
  const router = useRouter()
  const { user, initialized } = useAuthStore()

  // Auth guard - redirect to login if not authenticated
  useEffect(() => {
    if (initialized && !user) {
      router.replace('/login' as any)
    }
  }, [initialized, user, router])

  // Show loading while auth initializes
  if (!initialized) {
    return (
      <Box className="flex-1 bg-background-0 items-center justify-center">
        <Spinner size="large" />
      </Box>
    )
  }

  // Show loading while redirecting if no user
  if (!user) {
    return (
      <Box className="flex-1 bg-background-0 items-center justify-center">
        <Spinner size="large" />
      </Box>
    )
  }

  // Only render onboarding screens if authenticated
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: {
          backgroundColor: 'transparent',
        },
      }}
    >
      <Stack.Screen name="goals" />
      <Stack.Screen name="reminders" />
      <Stack.Screen name="complete" />
    </Stack>
  )
}
