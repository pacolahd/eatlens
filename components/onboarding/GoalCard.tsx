import { Pressable } from '@/components/ui/pressable'
import { Box } from '@/components/ui/box'
import { Text } from '@/components/ui/text'
import { HStack } from '@/components/ui/hstack'
import { VStack } from '@/components/ui/vstack'
import { Check } from 'lucide-react-native'
import * as Haptics from 'expo-haptics'
import type { HealthGoal } from '@/stores/onboardingStore'

interface GoalCardProps {
  goal: HealthGoal
  emoji: string
  title: string
  description: string
  isSelected: boolean
  onToggle: (goal: HealthGoal) => void
  isDisabled?: boolean
}

export function GoalCard({
  goal,
  emoji,
  title,
  description,
  isSelected,
  onToggle,
  isDisabled = false,
}: GoalCardProps) {
  const handlePress = () => {
    if (!isDisabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      onToggle(goal)
    }
  }

  return (
    <Pressable
      onPress={handlePress}
      disabled={isDisabled}
    >
      <Box
        className={`
          rounded-2xl p-4 border-2
          ${isSelected
            ? 'bg-primary-50 border-primary-500'
            : 'bg-background-50 border-background-300'
          }
          ${isDisabled && !isSelected ? 'opacity-50' : ''}
        `}
      >
        <HStack space="md" className="items-start">
          {/* Emoji Icon */}
          <Box className="w-12 h-12 items-center justify-center rounded-xl bg-background-0">
            <Text className="text-3xl">{emoji}</Text>
          </Box>

          {/* Content */}
          <VStack space="xs" className="flex-1">
            <Text
              className={`font-semibold text-lg ${
                isSelected ? 'text-primary-700' : 'text-typography-900'
              }`}
            >
              {title}
            </Text>
            <Text
              size="sm"
              className={isSelected ? 'text-primary-600' : 'text-typography-700'}
            >
              {description}
            </Text>
          </VStack>

          {/* Checkmark */}
          {isSelected && (
            <Box className="w-6 h-6 items-center justify-center rounded-full bg-primary-500">
              <Check size={16} color="white" />
            </Box>
          )}
        </HStack>
      </Box>
    </Pressable>
  )
}
