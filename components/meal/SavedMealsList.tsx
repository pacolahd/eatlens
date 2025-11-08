import { useState } from 'react'
import { ScrollView, RefreshControl, Alert } from 'react-native'
import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { Spinner } from '@/components/ui/spinner'
import { Utensils } from 'lucide-react-native'
import { useMeals } from '@/hooks/useMeals'
import { useDeleteMeal } from '@/hooks/useMealMutations'
import { groupMealsByDate } from '@/lib/utils/dateUtils'
import { SavedMealCard } from './SavedMealCard'
import { MealDetailModal } from './MealDetailModal'
import type { MealRecord } from '@/lib/api/meals'

/**
 * List of saved meals grouped by date
 */
export function SavedMealsList() {
  const { data: meals = [], isLoading, isRefetching, refetch } = useMeals({
    limit: 100, // Load recent meals
  })
  const deleteMealMutation = useDeleteMeal()
  const [selectedMeal, setSelectedMeal] = useState<MealRecord | null>(null)
  const [detailModalVisible, setDetailModalVisible] = useState(false)

  const handleMealPress = (meal: MealRecord) => {
    setSelectedMeal(meal)
    setDetailModalVisible(true)
  }

  const handleCloseDetail = () => {
    setDetailModalVisible(false)
    setSelectedMeal(null)
  }

  // Loading state
  if (isLoading) {
    return (
      <Box className="flex-1 items-center justify-center py-12">
        <Spinner size="large" />
        <Text className="text-typography-600 mt-4">Loading meals...</Text>
      </Box>
    )
  }

  // Empty state
  if (meals.length === 0) {
    return (
      <ScrollView
        className="flex-1"
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} />}
      >
        <Box className="flex-1 items-center justify-center py-12 px-6">
          <VStack space="lg" className="items-center">
            <Utensils size={64} color="#9ca3af" />
            <Heading size="xl" className="text-typography-900">
              No Meals Yet
            </Heading>
            <Text className="text-typography-700 text-center">
              Start logging your meals to see them here
            </Text>
            <Text size="sm" className="text-typography-600 text-center mt-2">
              Tap the camera button below to capture your first meal!
            </Text>
          </VStack>
        </Box>
      </ScrollView>
    )
  }

  // Group meals by date
  const grouped = groupMealsByDate(meals)

  return (
    <>
      <ScrollView
        className="flex-1"
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} />}
      >
        <Box className="px-6 py-4">
          <VStack space="lg">
            {/* Today Section */}
            {grouped.today.length > 0 && (
              <VStack space="md">
                <Heading size="md" className="text-typography-900">
                  Today
                </Heading>
                {grouped.today.map((meal) => (
                  <SavedMealCard key={meal.id} meal={meal} onPress={handleMealPress} />
                ))}
              </VStack>
            )}

            {/* Yesterday Section */}
            {grouped.yesterday.length > 0 && (
              <VStack space="md">
                <Heading size="md" className="text-typography-900">
                  Yesterday
                </Heading>
                {grouped.yesterday.map((meal) => (
                  <SavedMealCard key={meal.id} meal={meal} onPress={handleMealPress} />
                ))}
              </VStack>
            )}

            {/* This Week Section */}
            {grouped.thisWeek.length > 0 && (
              <VStack space="md">
                <Heading size="md" className="text-typography-900">
                  This Week
                </Heading>
                {grouped.thisWeek.map((meal) => (
                  <SavedMealCard key={meal.id} meal={meal} onPress={handleMealPress} />
                ))}
              </VStack>
            )}

            {/* Older Section */}
            {grouped.older.length > 0 && (
              <VStack space="md">
                <Heading size="md" className="text-typography-900">
                  Older
                </Heading>
                {grouped.older.map((meal) => (
                  <SavedMealCard key={meal.id} meal={meal} onPress={handleMealPress} />
                ))}
              </VStack>
            )}
          </VStack>
        </Box>
      </ScrollView>

      {/* Meal Detail Modal */}
      <MealDetailModal
        visible={detailModalVisible}
        meal={selectedMeal}
        onClose={handleCloseDetail}
        onDelete={(mealId) => {
          deleteMealMutation.mutate(mealId, {
            onSuccess: () => {
              handleCloseDetail()
            },
            onError: (error) => {
              Alert.alert(
                'Error',
                error instanceof Error ? error.message : 'Failed to delete meal. Please try again.'
              )
            },
          })
        }}
        onEdit={(mealId) => {
          // TODO: Implement edit functionality
          console.log('Edit meal:', mealId)
          handleCloseDetail()
        }}
      />
    </>
  )
}
