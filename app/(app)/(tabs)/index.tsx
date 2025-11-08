import { useState, useEffect, useCallback } from 'react'
import { ScrollView, RefreshControl, Image, Pressable, Alert } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { HStack } from '@/components/ui/hstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { Spinner } from '@/components/ui/spinner'
import { Flame, Utensils } from 'lucide-react-native'
import { useAuthStore } from '@/stores/authStore'
import { useUIStore } from '@/stores/uiStore'
import { getTodayMeals, deleteMeal } from '@/lib/api/meals'
import type { MealRecord } from '@/lib/api/meals'
import { MealDetailModal } from '@/components/meal/MealDetailModal'

export default function TodayScreen() {
  const user = useAuthStore((state) => state.user)
  const todayRefreshTrigger = useUIStore((state) => state.todayRefreshTrigger)
  const [meals, setMeals] = useState<MealRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [detailModalVisible, setDetailModalVisible] = useState(false)
  const [selectedMeal, setSelectedMeal] = useState<MealRecord | null>(null)

  const today = new Date()
  const dateString = today.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

  // TODO: Fetch actual streak from database
  const streak = 0
  const mealsToday = meals.length
  const mealsGoal = 3

  const fetchMeals = async () => {
    if (!user) return

    try {
      const { success, meals: todayMeals } = await getTodayMeals(user.id)
      if (success && todayMeals) {
        setMeals(todayMeals)
      }
    } catch (error) {
      console.error('Error fetching meals:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchMeals()
    setRefreshing(false)
  }

  const handleDeleteMeal = async (mealId: string) => {
    if (!user) return

    try {
      const { success } = await deleteMeal(mealId, user.id)
      if (success) {
        setDetailModalVisible(false)
        setSelectedMeal(null)
        await fetchMeals() // Refresh the list
      } else {
        Alert.alert('Error', 'Failed to delete meal. Please try again.')
      }
    } catch (error) {
      console.error('Error deleting meal:', error)
      Alert.alert('Error', 'Failed to delete meal. Please try again.')
    }
  }

  // Fetch meals on mount and when screen comes into focus
  useEffect(() => {
    fetchMeals()
  }, [user])

  // Fetch meals when refresh is triggered (e.g., after logging a new meal)
  useEffect(() => {
    if (todayRefreshTrigger > 0) {
      fetchMeals()
    }
  }, [todayRefreshTrigger])

  useFocusEffect(
    useCallback(() => {
      fetchMeals()
    }, [user])
  )

  // Format meal type for display
  const formatMealType = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1)
  }

  // Format time from timestamp
  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
  }

  if (loading) {
    return (
      <Box className="flex-1 bg-background-0 items-center justify-center">
        <Spinner size="large" />
      </Box>
    )
  }

  return (
    <ScrollView
      className="flex-1 bg-background-0"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      <Box className="px-6 py-safe">
        <VStack space="xl">
          {/* Header */}
          <VStack space="sm" className="pt-4">
            <Text size="sm" className="text-typography-600">
              {dateString}
            </Text>
            <Heading size="3xl" className="text-typography-900">
              Good {today.getHours() < 12 ? 'Morning' : today.getHours() < 18 ? 'Afternoon' : 'Evening'}!
            </Heading>
          </VStack>

          {/* Stats Cards */}
          <HStack space="md">
            {/* Streak Card */}
            <Box className="flex-1 bg-background-50 rounded-2xl p-4 border border-background-300">
              <VStack space="sm" className="items-center">
                <Flame size={32} color="#f97316" />
                <Heading size="2xl" className="text-typography-900">
                  {streak}
                </Heading>
                <Text size="sm" className="text-typography-600">
                  Day Streak
                </Text>
              </VStack>
            </Box>

            {/* Meals Today Card */}
            <Box className="flex-1 bg-background-50 rounded-2xl p-4 border border-background-300">
              <VStack space="sm" className="items-center">
                <Utensils size={32} color="#10b981" />
                <Heading size="2xl" className="text-typography-900">
                  {mealsToday}/{mealsGoal}
                </Heading>
                <Text size="sm" className="text-typography-600">
                  Meals Today
                </Text>
              </VStack>
            </Box>
          </HStack>

          {/* Today's Meals Section */}
          <VStack space="md">
            <Heading size="xl" className="text-typography-900">
              Today's Meals
            </Heading>

            {/* Empty State */}
            {mealsToday === 0 && (
              <Box className="bg-background-50 rounded-2xl p-8 border border-background-300">
                <VStack space="md" className="items-center">
                  <Utensils size={48} color="#9ca3af" />
                  <Text className="text-typography-700 text-center">
                    No meals logged yet
                  </Text>
                  <Text size="sm" className="text-typography-600 text-center">
                    Tap the camera button to capture your first meal!
                  </Text>
                </VStack>
              </Box>
            )}

            {/* Meal Cards */}
            {meals.map((meal) => (
              <Pressable
                key={meal.id}
                onPress={() => {
                  setSelectedMeal(meal)
                  setDetailModalVisible(true)
                }}
              >
                <Box className="bg-background-50 rounded-2xl overflow-hidden border border-background-300">
                  {/* Meal Image */}
                  <Image
                    source={{ uri: meal.primary_image_url }}
                    style={{ width: '100%', height: 200 }}
                    resizeMode="cover"
                  />

                  {/* Meal Info */}
                  <Box className="p-4">
                    <VStack space="sm">
                      <HStack className="items-center justify-between">
                        <Text className="font-semibold text-typography-900 text-lg">
                          {meal.name || formatMealType(meal.meal_type)}
                        </Text>
                        <Text size="sm" className="text-typography-600">
                          {formatTime(meal.created_at)}
                        </Text>
                      </HStack>

                      {/* Description (from AI) */}
                      {meal.description && (
                        <Text className="text-typography-700">
                          {meal.description}
                        </Text>
                      )}

                      {/* Healthiness Badge */}
                      {meal.healthiness && (
                        <Box className="bg-background-100 rounded-lg p-2 border border-background-300">
                          <Text size="sm" className="text-typography-600">
                            Healthiness: <Text className="font-medium text-typography-900">{meal.healthiness}</Text>
                          </Text>
                        </Box>
                      )}
                    </VStack>
                  </Box>
                </Box>
              </Pressable>
            ))}
          </VStack>

          {/* Motivational Message */}
          {streak === 0 && mealsToday === 0 && (
            <Box className="bg-primary-50 rounded-2xl p-4 border border-primary-200">
              <Text className="text-primary-700 text-center">
                Start your journey today! Log your first meal to begin building healthy habits.
              </Text>
            </Box>
          )}

          {streak > 0 && (
            <Box className="bg-success-50 rounded-2xl p-4 border border-success-200">
              <Text className="text-success-700 text-center">
                Amazing! Keep your {streak}-day streak going! 🎉
              </Text>
            </Box>
          )}
        </VStack>
      </Box>

      {/* Meal Detail Modal */}
      <MealDetailModal
        visible={detailModalVisible}
        meal={selectedMeal}
        onClose={() => {
          setDetailModalVisible(false)
          setSelectedMeal(null)
        }}
        onDelete={handleDeleteMeal}
        onEdit={(mealId) => {
          // TODO: Implement edit functionality
          console.log('Edit meal:', mealId)
          Alert.alert('Coming Soon', 'Edit functionality will be available soon!')
        }}
      />
    </ScrollView>
  )
}
