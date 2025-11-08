import {
  startOfDay,
  subDays,
  isAfter,
  isBefore,
  parseISO,
  format,
} from 'date-fns'
import type { MealRecord } from '@/lib/api/meals'

export interface GroupedMeals {
  today: MealRecord[]
  yesterday: MealRecord[]
  thisWeek: MealRecord[]
  older: MealRecord[]
}

/**
 * Group meals by date categories
 */
export function groupMealsByDate(meals: MealRecord[]): GroupedMeals {
  const now = new Date()
  const today = startOfDay(now)
  const yesterday = startOfDay(subDays(now, 1))
  const weekAgo = startOfDay(subDays(now, 7))

  return {
    today: meals.filter((meal) => {
      const mealDate = parseISO(meal.created_at)
      return isAfter(mealDate, today) || mealDate.getTime() === today.getTime()
    }),
    yesterday: meals.filter((meal) => {
      const mealDate = parseISO(meal.created_at)
      return (
        (isAfter(mealDate, yesterday) || mealDate.getTime() === yesterday.getTime()) &&
        isBefore(mealDate, today)
      )
    }),
    thisWeek: meals.filter((meal) => {
      const mealDate = parseISO(meal.created_at)
      return (
        (isAfter(mealDate, weekAgo) || mealDate.getTime() === weekAgo.getTime()) &&
        isBefore(mealDate, yesterday)
      )
    }),
    older: meals.filter((meal) => {
      const mealDate = parseISO(meal.created_at)
      return isBefore(mealDate, weekAgo)
    }),
  }
}

/**
 * Format date for section header
 */
export function formatSectionDate(date: Date): string {
  return format(date, 'EEEE, MMMM d')
}
