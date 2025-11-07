import { useRouter } from 'expo-router'
import { ScrollView } from 'react-native'
import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { Button, ButtonText } from '@/components/ui/button'
import { GoalCard } from '@/components/onboarding/GoalCard'
import { ProgressIndicator } from '@/components/onboarding/ProgressIndicator'
import { useOnboardingStore, type HealthGoal } from '@/stores/onboardingStore'
import { posthog } from '@/lib/posthog'

const HEALTH_GOALS = [
  {
    goal: 'build_healthier_habits' as HealthGoal,
    emoji: '🥗',
    title: 'Build healthier eating habits',
    description: 'Make better food choices and develop sustainable habits',
  },
  {
    goal: 'understand_patterns' as HealthGoal,
    emoji: '📊',
    title: 'Understand my eating patterns',
    description: 'See trends in what, when, and how you eat',
  },
  {
    goal: 'stay_consistent' as HealthGoal,
    emoji: '✓',
    title: 'Stay consistent with journaling',
    description: 'Build a daily habit of tracking your meals',
  },
  {
    goal: 'be_mindful' as HealthGoal,
    emoji: '🧘',
    title: 'Be more mindful about food',
    description: 'Increase awareness of your relationship with food',
  },
  {
    goal: 'track_visually' as HealthGoal,
    emoji: '📸',
    title: 'Track what I eat visually',
    description: 'Keep a visual food diary without manual logging',
  },
]

export default function GoalsScreen() {
  const router = useRouter()
  const selectedGoals = useOnboardingStore((state) => state.selectedGoals)
  const toggleGoal = useOnboardingStore((state) => state.toggleGoal)

  const handleContinue = () => {
    // Track goal selection
    posthog.capture('onboarding_goals_selected', {
      goals: selectedGoals,
      count: selectedGoals.length,
    })

    // Navigate to reminders screen
    router.push('/reminders' as any)
  }

  const handleSkip = () => {
    // Track goal skip
    posthog.capture('onboarding_goals_skipped')

    // Navigate to reminders screen
    router.push('/reminders' as any)
  }

  const canSelectMore = selectedGoals.length < 2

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
              <ProgressIndicator totalSteps={3} currentStep={1} />
            </Box>

            {/* Header */}
            <VStack space="sm">
              <Heading size="3xl" className="text-typography-900">
                What are your goals?
              </Heading>
              <Text size="md" className="text-typography-700">
                Select up to 2 goals to personalize your experience (optional)
              </Text>
            </VStack>

            {/* Goal Cards */}
            <VStack space="md" className="flex-1">
              {HEALTH_GOALS.map((item) => {
                const isSelected = selectedGoals.includes(item.goal)
                const isDisabled = !isSelected && !canSelectMore

                return (
                  <GoalCard
                    key={item.goal}
                    goal={item.goal}
                    emoji={item.emoji}
                    title={item.title}
                    description={item.description}
                    isSelected={isSelected}
                    onToggle={toggleGoal}
                    isDisabled={isDisabled}
                  />
                )
              })}
            </VStack>

            {/* Selection Counter */}
            {selectedGoals.length > 0 && (
              <Box className="items-center">
                <Text size="sm" className="text-typography-600">
                  {selectedGoals.length} of 2 goals selected
                </Text>
              </Box>
            )}

            {/* Actions */}
            <VStack space="md" className="pb-4">
              <Button
                size="lg"
                className="bg-primary-500"
                onPress={handleContinue}
              >
                <ButtonText>
                  {selectedGoals.length > 0 ? 'Continue' : 'Skip for now'}
                </ButtonText>
              </Button>

              {selectedGoals.length > 0 && (
                <Button
                  size="lg"
                  variant="outline"
                  onPress={handleSkip}
                >
                  <ButtonText>Skip for now</ButtonText>
                </Button>
              )}
            </VStack>
          </VStack>
        </Box>
      </ScrollView>
    </Box>
  )
}
