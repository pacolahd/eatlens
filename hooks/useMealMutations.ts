import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/authStore'
import { deleteMeal, updateMeal } from '@/lib/api/meals'
import { posthog } from '@/lib/posthog'
import type { MealRecord } from '@/lib/api/meals'

/**
 * Delete a meal with optimistic updates
 * Immediately removes meal from UI, rolls back on error
 */
export function useDeleteMeal() {
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)

  return useMutation({
    mutationFn: async (mealId: string) => {
      if (!user) throw new Error('User not authenticated')

      const { success, error } = await deleteMeal(mealId, user.id)

      if (!success) {
        throw error || new Error('Failed to delete meal')
      }

      return mealId
    },
    onMutate: async (mealId) => {
      if (!user) return

      const today = new Date().toISOString().split('T')[0]

      // Cancel any outgoing refetches to avoid overwriting our optimistic update
      await queryClient.cancelQueries({ queryKey: ['meals', 'today', user.id, today] })

      // Snapshot the previous value
      const previousTodayMeals = queryClient.getQueryData<MealRecord[]>([
        'meals',
        'today',
        user.id,
        today,
      ])

      // Optimistically update to remove the meal
      if (previousTodayMeals) {
        queryClient.setQueryData<MealRecord[]>(
          ['meals', 'today', user.id, today],
          previousTodayMeals.filter((meal) => meal.id !== mealId)
        )
      }

      // Return context with snapshot for potential rollback
      return { previousTodayMeals }
    },
    onError: (error, mealId, context) => {
      // Rollback optimistic update on error
      if (user && context?.previousTodayMeals) {
        const today = new Date().toISOString().split('T')[0]
        queryClient.setQueryData(['meals', 'today', user.id, today], context.previousTodayMeals)
      }

      console.error('Error deleting meal:', error)
      posthog.capture('meal_delete_failed', {
        meal_id: mealId,
        error: error instanceof Error ? error.message : 'Unknown error',
      })
    },
    onSuccess: (mealId) => {
      posthog.capture('meal_deleted', {
        meal_id: mealId,
      })
    },
    onSettled: () => {
      if (!user) return

      const today = new Date().toISOString().split('T')[0]

      // Always refetch to ensure we're in sync with server
      // This also updates meal count and any other derived data
      queryClient.invalidateQueries({ queryKey: ['meals', 'today', user.id, today] })
      queryClient.invalidateQueries({ queryKey: ['meals', user.id] })
      queryClient.invalidateQueries({ queryKey: ['meals', 'count', user.id, today] })
    },
  })
}

/**
 * Update a meal with optimistic updates
 * Immediately updates meal in UI, rolls back on error
 */
export function useUpdateMeal() {
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)

  return useMutation({
    mutationFn: async ({
      mealId,
      updates,
    }: {
      mealId: string
      updates: Partial<MealRecord>
    }) => {
      if (!user) throw new Error('User not authenticated')

      const { success, meal, error } = await updateMeal(mealId, user.id, updates)

      if (!success || !meal) {
        throw error || new Error('Failed to update meal')
      }

      return meal
    },
    onMutate: async ({ mealId, updates }) => {
      if (!user) return

      const today = new Date().toISOString().split('T')[0]

      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['meals', 'today', user.id, today] })
      await queryClient.cancelQueries({ queryKey: ['meals', mealId] })

      // Snapshot previous values
      const previousTodayMeals = queryClient.getQueryData<MealRecord[]>([
        'meals',
        'today',
        user.id,
        today,
      ])
      const previousMeal = queryClient.getQueryData<MealRecord>(['meals', mealId])

      // Optimistically update today's meals list
      if (previousTodayMeals) {
        queryClient.setQueryData<MealRecord[]>(
          ['meals', 'today', user.id, today],
          previousTodayMeals.map((meal) =>
            meal.id === mealId
              ? { ...meal, ...updates, updated_at: new Date().toISOString() }
              : meal
          )
        )
      }

      // Optimistically update single meal query
      if (previousMeal) {
        queryClient.setQueryData<MealRecord>(['meals', mealId], {
          ...previousMeal,
          ...updates,
          updated_at: new Date().toISOString(),
        })
      }

      return { previousTodayMeals, previousMeal }
    },
    onError: (error, { mealId }, context) => {
      // Rollback optimistic updates on error
      if (!user || !context) return

      const today = new Date().toISOString().split('T')[0]

      if (context.previousTodayMeals) {
        queryClient.setQueryData(['meals', 'today', user.id, today], context.previousTodayMeals)
      }

      if (context.previousMeal) {
        queryClient.setQueryData(['meals', mealId], context.previousMeal)
      }

      console.error('Error updating meal:', error)
      posthog.capture('meal_update_failed', {
        meal_id: mealId,
        error: error instanceof Error ? error.message : 'Unknown error',
      })
    },
    onSuccess: (meal) => {
      posthog.capture('meal_updated', {
        meal_id: meal.id,
      })
    },
    onSettled: (meal) => {
      if (!user || !meal) return

      const today = new Date().toISOString().split('T')[0]

      // Refetch to sync with server
      queryClient.invalidateQueries({ queryKey: ['meals', 'today', user.id, today] })
      queryClient.invalidateQueries({ queryKey: ['meals', meal.id] })
      queryClient.invalidateQueries({ queryKey: ['meals', user.id] })
    },
  })
}
