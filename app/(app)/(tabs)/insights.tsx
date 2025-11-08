import { ScrollView } from 'react-native'
import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { HStack } from '@/components/ui/hstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { TrendingUp, PieChart, Calendar, Award } from 'lucide-react-native'

export default function InsightsScreen() {
  return (
    <ScrollView className="flex-1 bg-background-0">
      <Box className="px-6 py-safe">
        <VStack space="xl">
          {/* Header */}
          <VStack space="sm" className="pt-4">
            <Heading size="3xl" className="text-typography-900">
              Your Insights
            </Heading>
            <Text className="text-typography-700">
              Discover patterns and trends in your eating habits
            </Text>
          </VStack>

          {/* Placeholder Cards */}
          <VStack space="md">
            {/* Weekly Summary */}
            <Box className="bg-background-50 rounded-2xl p-6 border border-background-300">
              <VStack space="md">
                <HStack space="md">
                  <Calendar size={24} color="#10b981" />
                  <Heading size="lg" className="text-typography-900">
                    This Week
                  </Heading>
                </HStack>
                <VStack space="sm">
                  <Text size="sm" className="text-typography-700">
                    Meals logged: <Text className="font-semibold">0</Text>
                  </Text>
                  <Text size="sm" className="text-typography-700">
                    Avg. healthiness: <Text className="font-semibold">--</Text>
                  </Text>
                </VStack>
              </VStack>
            </Box>

            {/* Healthiness Distribution */}
            <Box className="bg-background-50 rounded-2xl p-6 border border-background-300">
              <VStack space="md">
                <HStack space="md">
                  <PieChart size={24} color="#10b981" />
                  <Heading size="lg" className="text-typography-900">
                    Healthiness Distribution
                  </Heading>
                </HStack>
                <Text size="sm" className="text-typography-600">
                  Chart coming soon! You'll see how your meals break down by healthiness level.
                </Text>
              </VStack>
            </Box>

            {/* Eating Patterns */}
            <Box className="bg-background-50 rounded-2xl p-6 border border-background-300">
              <VStack space="md">
                <HStack space="md">
                  <TrendingUp size={24} color="#10b981" />
                  <Heading size="lg" className="text-typography-900">
                    Eating Patterns
                  </Heading>
                </HStack>
                <Text size="sm" className="text-typography-600">
                  We'll analyze when and what you eat most often, showing you trends over time.
                </Text>
              </VStack>
            </Box>

            {/* Achievements */}
            <Box className="bg-background-50 rounded-2xl p-6 border border-background-300">
              <VStack space="md">
                <HStack space="md">
                  <Award size={24} color="#10b981" />
                  <Heading size="lg" className="text-typography-900">
                    Achievements
                  </Heading>
                </HStack>
                <Text size="sm" className="text-typography-600">
                  Unlock achievements as you build healthy habits and maintain your streak!
                </Text>
              </VStack>
            </Box>
          </VStack>

          {/* Info Message */}
          <Box className="bg-primary-50 rounded-2xl p-4 border border-primary-200">
            <Text className="text-primary-700 text-center">
              Start logging meals to see personalized insights about your eating habits!
            </Text>
          </Box>
        </VStack>
      </Box>
    </ScrollView>
  )
}
