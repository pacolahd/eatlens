import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { Healthiness, MealType } from '@/types'

interface UIState {
  colorMode: 'light' | 'dark'
  selectedHealthinessFilter: Healthiness | 'all'
  selectedMealTypeFilter: MealType | 'all'
  sortBy: 'recent' | 'healthiest' | 'least_healthy'
  todayRefreshTrigger: number // Incrementing counter to trigger refresh
}

interface UIActions {
  setColorMode: (mode: 'light' | 'dark') => void
  toggleColorMode: () => void
  setHealthinessFilter: (filter: Healthiness | 'all') => void
  setMealTypeFilter: (filter: MealType | 'all') => void
  setSortBy: (sortBy: 'recent' | 'healthiest' | 'least_healthy') => void
  resetFilters: () => void
  triggerTodayRefresh: () => void // Trigger refresh of Today screen
}

type UIStore = UIState & UIActions

const initialState: UIState = {
  colorMode: 'light',
  selectedHealthinessFilter: 'all',
  selectedMealTypeFilter: 'all',
  sortBy: 'recent',
  todayRefreshTrigger: 0,
}

export const useUIStore = create<UIStore>()(
  persist(
    (set, get) => ({
      // State
      ...initialState,

      // Actions
      setColorMode: (mode: 'light' | 'dark') => set({ colorMode: mode }),

      toggleColorMode: () => {
        const current = get().colorMode
        set({ colorMode: current === 'dark' ? 'light' : 'dark' })
      },

      setHealthinessFilter: (filter: Healthiness | 'all') => {
        set({ selectedHealthinessFilter: filter })
      },

      setMealTypeFilter: (filter: MealType | 'all') => {
        set({ selectedMealTypeFilter: filter })
      },

      setSortBy: (sortBy: 'recent' | 'healthiest' | 'least_healthy') => {
        set({ sortBy })
      },

      resetFilters: () => {
        set({
          selectedHealthinessFilter: 'all',
          selectedMealTypeFilter: 'all',
          sortBy: 'recent',
        })
      },

      triggerTodayRefresh: () => {
        set({ todayRefreshTrigger: get().todayRefreshTrigger + 1 })
      },
    }),
    {
      name: 'ui-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
)
