import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

export type OnboardingStep =
  | 'welcome'
  | 'goals'
  | 'notifications'
  | 'complete'

export type HealthGoal =
  | 'build_healthier_habits'    // 🥗 Build healthier eating habits
  | 'understand_patterns'       // 📊 Understand my eating patterns
  | 'stay_consistent'           // ✓ Stay consistent with journaling
  | 'be_mindful'                // 🧘 Be more mindful about food
  | 'track_visually'            // 📸 Track what I eat visually

export interface NotificationTime {
  time: string // HH:mm format (e.g., "08:00")
  label: string // e.g., "Breakfast Reminder"
}

interface OnboardingState {
  completed: boolean
  currentStep: OnboardingStep
  selectedGoals: HealthGoal[]
  notificationsEnabled: boolean
  notificationFrequency: number // 1-5 reminders per day
  notificationTimes: NotificationTime[]
  pushToken: string | null
  deviceType: 'ios' | 'android' | null
}

interface OnboardingActions {
  setCurrentStep: (step: OnboardingStep) => void
  nextStep: () => void
  previousStep: () => void
  setGoals: (goals: HealthGoal[]) => void
  toggleGoal: (goal: HealthGoal) => void
  setNotificationsEnabled: (enabled: boolean) => void
  setNotificationFrequency: (frequency: number) => void
  setNotificationTimes: (times: NotificationTime[]) => void
  setPushToken: (token: string | null) => void
  setDeviceType: (deviceType: 'ios' | 'android' | null) => void
  completeOnboarding: () => void
  resetOnboarding: () => void
}

type OnboardingStore = OnboardingState & OnboardingActions

const stepOrder: OnboardingStep[] = [
  'welcome',
  'goals',
  'notifications',
  'complete',
]

const initialState: OnboardingState = {
  completed: false,
  currentStep: 'welcome',
  selectedGoals: [],
  notificationsEnabled: false,
  notificationFrequency: 3, // Default to 3 reminders per day
  notificationTimes: [],
  pushToken: null,
  deviceType: null,
}

export const useOnboardingStore = create<OnboardingStore>()(
  persist(
    (set, get) => ({
      // State
      ...initialState,

      // Actions
      setCurrentStep: (step: OnboardingStep) => set({ currentStep: step }),

      nextStep: () => {
        const current = get().currentStep
        const currentIndex = stepOrder.indexOf(current)
        if (currentIndex < stepOrder.length - 1) {
          set({ currentStep: stepOrder[currentIndex + 1] })
        }
      },

      previousStep: () => {
        const current = get().currentStep
        const currentIndex = stepOrder.indexOf(current)
        if (currentIndex > 0) {
          set({ currentStep: stepOrder[currentIndex - 1] })
        }
      },

      setGoals: (goals: HealthGoal[]) => set({ selectedGoals: goals }),

      toggleGoal: (goal: HealthGoal) => {
        const current = get().selectedGoals
        const updated = current.includes(goal)
          ? current.filter((g) => g !== goal)
          : [...current, goal]
        set({ selectedGoals: updated })
      },

      setNotificationsEnabled: (enabled: boolean) => {
        set({ notificationsEnabled: enabled })
      },

      setNotificationFrequency: (frequency: number) => {
        set({ notificationFrequency: frequency })
      },

      setNotificationTimes: (times: NotificationTime[]) => {
        set({ notificationTimes: times })
      },

      setPushToken: (token: string | null) => {
        set({ pushToken: token })
      },

      setDeviceType: (deviceType: 'ios' | 'android' | null) => {
        set({ deviceType })
      },

      completeOnboarding: () => {
        set({ completed: true, currentStep: 'complete' })
      },

      resetOnboarding: () => set(initialState),
    }),
    {
      name: 'onboarding-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
)
