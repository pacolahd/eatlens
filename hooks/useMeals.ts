import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/authStore'
import { getTodayMeals, getMeals, getMeal, getMealCount } from '@/lib/api/meals'
import type { MealType } from '@/components/camera/CameraModal'

/**
 * Fetch today's meals for the authenticated user
 */
export function useTodayMeals() {
  const user = useAuthStore((state) => state.user)
  const today = new Date().toISOString().split('T')[0]

  return useQuery({
    queryKey: ['meals', 'today', user?.id, today],
    queryFn: async () => {
      if (!user) throw new Error('User not authenticated')

      const { success, meals, error } = await getTodayMeals(user.id)

      if (!success || !meals) {
        throw error || new Error('Failed to fetch today\'s meals')
      }

      return meals
    },
    enabled: !!user,
    staleTime: 30 * 1000, // 30 seconds - meals change frequently
    gcTime: 60 * 60 * 1000, // 1 hour - keep cached data longer for offline use
    networkMode: 'offlineFirst', // Allow cached data to be displayed when offline
  })
}

/**
 * Fetch meals with optional filters and pagination
 * Used for History screen and other filtered views
 */
export function useMeals(options?: {
  limit?: number
  offset?: number
  mealDate?: string
  mealType?: MealType
}) {
  const user = useAuthStore((state) => state.user)

  return useQuery({
    queryKey: ['meals', user?.id, options],
    queryFn: async () => {
      if (!user) throw new Error('User not authenticated')

      const { success, meals, error } = await getMeals(user.id, options)

      if (!success || !meals) {
        throw error || new Error('Failed to fetch meals')
      }

      return meals
    },
    enabled: !!user,
    staleTime: 1 * 60 * 1000, // 1 minute
    gcTime: 10 * 60 * 1000, // 10 minutes
  })
}

/**
 * Fetch a single meal by ID
 * Used for meal detail views
 */
export function useMeal(mealId: string | null) {
  const user = useAuthStore((state) => state.user)

  return useQuery({
    queryKey: ['meals', mealId],
    queryFn: async () => {
      if (!user) throw new Error('User not authenticated')
      if (!mealId) throw new Error('Meal ID is required')

      const { success, meal, error } = await getMeal(mealId, user.id)

      if (!success || !meal) {
        throw error || new Error('Failed to fetch meal')
      }

      return meal
    },
    enabled: !!user && !!mealId,
    staleTime: 5 * 60 * 1000, // 5 minutes - individual meals don't change often
    gcTime: 10 * 60 * 1000, // 10 minutes
  })
}

/**
 * Get meal count for a specific date
 * Used for daily progress tracking
 */
export function useMealCount(mealDate: string) {
  const user = useAuthStore((state) => state.user)

  return useQuery({
    queryKey: ['meals', 'count', user?.id, mealDate],
    queryFn: async () => {
      if (!user) throw new Error('User not authenticated')

      const { success, count, error } = await getMealCount(user.id, mealDate)

      if (!success || count === undefined) {
        throw error || new Error('Failed to fetch meal count')
      }

      return count
    },
    enabled: !!user && !!mealDate,
    staleTime: 1 * 60 * 1000, // 1 minute
    gcTime: 5 * 60 * 1000, // 5 minutes
  })
}
