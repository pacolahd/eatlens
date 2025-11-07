import { Box } from '@/components/ui/box'
import { HStack } from '@/components/ui/hstack'

interface ProgressIndicatorProps {
  totalSteps: number
  currentStep: number // 1-indexed (1, 2, 3, 4)
}

export function ProgressIndicator({ totalSteps, currentStep }: ProgressIndicatorProps) {
  return (
    <HStack space="xs" className="justify-center">
      {Array.from({ length: totalSteps }, (_, index) => {
        const stepNumber = index + 1
        const isActive = stepNumber === currentStep
        const isCompleted = stepNumber < currentStep

        return (
          <Box
            key={stepNumber}
            className={`
              h-2 rounded-full transition-all
              ${isActive ? 'w-8 bg-primary-500' : 'w-2'}
              ${isCompleted ? 'bg-primary-500' : ''}
              ${!isActive && !isCompleted ? 'bg-background-300' : ''}
            `}
          />
        )
      })}
    </HStack>
  )
}
