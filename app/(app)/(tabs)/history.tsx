import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { History } from 'lucide-react-native'

export default function HistoryScreen() {
  return (
    <Box className="flex-1 bg-background-0 items-center justify-center px-6">
      <VStack space="lg" className="items-center">
        <History size={64} color="#10b981" />
        <Heading size="2xl" className="text-typography-900">
          Meal History
        </Heading>
        <Text className="text-typography-700 text-center">
          View your past meals, track your progress, and see insights
        </Text>
        <Text size="sm" className="text-typography-600 text-center mt-4">
          Coming soon! This will display your meal history with filters.
        </Text>
      </VStack>
    </Box>
  )
}
