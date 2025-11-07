import { useEffect } from 'react'
import { useRouter } from 'expo-router'
import { ScrollView, Platform } from 'react-native'
import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { HStack } from '@/components/ui/hstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { Button, ButtonText } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { TimePicker } from '@/components/onboarding/TimePicker'
import { ProgressIndicator } from '@/components/onboarding/ProgressIndicator'
import { useOnboardingStore, type NotificationTime } from '@/stores/onboardingStore'
import { posthog } from '@/lib/posthog'
import * as Notifications from 'expo-notifications'
import * as Device from 'expo-device'

// Default reminder times for each frequency
const DEFAULT_TIMES: Record<number, NotificationTime[]> = {
  1: [{ time: '12:00', label: 'Lunch Reminder' }],
  2: [
    { time: '08:00', label: 'Breakfast Reminder' },
    { time: '18:00', label: 'Dinner Reminder' },
  ],
  3: [
    { time: '08:00', label: 'Breakfast Reminder' },
    { time: '13:00', label: 'Lunch Reminder' },
    { time: '19:00', label: 'Dinner Reminder' },
  ],
  4: [
    { time: '08:00', label: 'Breakfast Reminder' },
    { time: '12:00', label: 'Lunch Reminder' },
    { time: '16:00', label: 'Snack Reminder' },
    { time: '20:00', label: 'Dinner Reminder' },
  ],
  5: [
    { time: '07:30', label: 'Breakfast Reminder' },
    { time: '10:30', label: 'Mid-Morning Snack' },
    { time: '13:00', label: 'Lunch Reminder' },
    { time: '16:00', label: 'Afternoon Snack' },
    { time: '19:30', label: 'Dinner Reminder' },
  ],
}

export default function RemindersScreen() {
  const router = useRouter()
  const notificationsEnabled = useOnboardingStore((state) => state.notificationsEnabled)
  const notificationFrequency = useOnboardingStore((state) => state.notificationFrequency)
  const notificationTimes = useOnboardingStore((state) => state.notificationTimes)
  const setNotificationsEnabled = useOnboardingStore((state) => state.setNotificationsEnabled)
  const setNotificationFrequency = useOnboardingStore((state) => state.setNotificationFrequency)
  const setNotificationTimes = useOnboardingStore((state) => state.setNotificationTimes)
  const setPushToken = useOnboardingStore((state) => state.setPushToken)
  const setDeviceType = useOnboardingStore((state) => state.setDeviceType)

  // Initialize notification times when frequency changes
  useEffect(() => {
    if (notificationTimes.length !== notificationFrequency) {
      setNotificationTimes(DEFAULT_TIMES[notificationFrequency])
    }
  }, [notificationFrequency])

  const handleToggleNotifications = async (enabled: boolean) => {
    setNotificationsEnabled(enabled)

    if (enabled) {
      // Request notification permissions
      const { status } = await Notifications.requestPermissionsAsync()

      if (status === 'granted') {
        // Get push token
        if (Device.isDevice) {
          try {
            const token = await Notifications.getExpoPushTokenAsync({
              projectId: 'your-project-id', // Replace with actual project ID
            })
            setPushToken(token.data)
          } catch (error) {
            console.error('Failed to get push token:', error)
          }
        }

        // Set device type
        setDeviceType(Platform.OS as 'ios' | 'android')

        // Track permission granted
        posthog.capture('notification_permission_granted')
      } else {
        // Permission denied
        setNotificationsEnabled(false)
        posthog.capture('notification_permission_denied')
      }
    }
  }

  const handleFrequencyChange = (frequency: number) => {
    setNotificationFrequency(frequency)
    setNotificationTimes(DEFAULT_TIMES[frequency])
  }

  const handleTimeChange = (index: number, newTime: string) => {
    const updatedTimes = [...notificationTimes]
    updatedTimes[index] = { ...updatedTimes[index], time: newTime }
    setNotificationTimes(updatedTimes)
  }

  const handleContinue = () => {
    // Track reminders setup
    posthog.capture('onboarding_reminders_configured', {
      enabled: notificationsEnabled,
      frequency: notificationFrequency,
      times_count: notificationTimes.length,
    })

    // Navigate to completion screen
    router.push('/complete' as any)
  }

  return (
    <Box className="flex-1 bg-background-0">
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        className="flex-1"
        showsVerticalScrollIndicator={false}
      >
        <Box className="flex-1 px-6 py-safe">
          <VStack space="2xl" className="flex-1">
            {/* Progress Indicator */}
            <Box className="pt-4">
              <ProgressIndicator totalSteps={3} currentStep={2} />
            </Box>

            {/* Header */}
            <VStack space="sm">
              <Heading size="3xl" className="text-typography-900">
                Set meal reminders
              </Heading>
              <Text size="md" className="text-typography-700">
                Get notified to log your meals throughout the day (optional)
              </Text>
            </VStack>

            {/* Enable Reminders Toggle */}
            <Box className="bg-background-50 rounded-xl p-4 border border-background-300">
              <HStack space="md" className="items-center justify-between">
                <VStack space="xs" className="flex-1">
                  <Text className="font-semibold text-typography-900">
                    Enable Meal Reminders
                  </Text>
                  <Text size="sm" className="text-typography-700">
                    We'll send you helpful notifications
                  </Text>
                </VStack>
                <Switch
                  value={notificationsEnabled}
                  onValueChange={handleToggleNotifications}
                />
              </HStack>
            </Box>

            {/* Frequency Selection (only if enabled) */}
            {notificationsEnabled && (
              <VStack space="md">
                <Text className="font-semibold text-typography-900">
                  How many reminders per day?
                </Text>
                <HStack space="sm" className="justify-between">
                  {[1, 2, 3, 4, 5].map((freq) => (
                    <Button
                      key={freq}
                      size="sm"
                      variant={notificationFrequency === freq ? 'solid' : 'outline'}
                      className={notificationFrequency === freq ? 'bg-primary-500' : ''}
                      onPress={() => handleFrequencyChange(freq)}
                    >
                      <ButtonText>{freq}</ButtonText>
                    </Button>
                  ))}
                </HStack>
              </VStack>
            )}

            {/* Time Pickers (only if enabled) */}
            {notificationsEnabled && (
              <VStack space="md" className="flex-1">
                <Text className="font-semibold text-typography-900">
                  When should we remind you?
                </Text>
                {notificationTimes.map((time, index) => (
                  <TimePicker
                    key={index}
                    label={time.label}
                    time={time.time}
                    onChange={(newTime) => handleTimeChange(index, newTime)}
                  />
                ))}
              </VStack>
            )}

            {/* Continue Button */}
            <Box className="pb-4">
              <Button
                size="lg"
                className="bg-primary-500"
                onPress={handleContinue}
              >
                <ButtonText>Continue</ButtonText>
              </Button>
            </Box>
          </VStack>
        </Box>
      </ScrollView>
    </Box>
  )
}
