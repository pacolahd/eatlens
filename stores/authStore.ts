import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { supabase } from '@/lib/supabase'
import { signIn as authSignIn, signUp as authSignUp, signOut as authSignOut } from '@/lib/auth'
import { handleAuthError } from '@/lib/errors'
import type { User, Session } from '@supabase/supabase-js'
import type { AppError } from '@/types'

interface AuthState {
  user: User | null
  session: Session | null
  loading: boolean
  error: AppError | null
  initialized: boolean
}

interface AuthActions {
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, fullName: string) => Promise<void>
  signOut: () => Promise<void>
  clearError: () => void
  setUser: (user: User | null, session: Session | null) => void
  setLoading: (loading: boolean) => void
  setError: (error: AppError | null) => void
  initializeAuth: () => Promise<void>
}

type AuthStore = AuthState & AuthActions

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      // State
      user: null,
      session: null,
      loading: true,
      error: null,
      initialized: false,

      // Actions
      signIn: async (email: string, password: string) => {
        try {
          set({ loading: true, error: null })
          const { user, session } = await authSignIn(email, password)
          set({ user, session, loading: false })
        } catch (error) {
          const appError = handleAuthError(error as Error)
          set({ error: appError, loading: false })
          throw appError
        }
      },

      signUp: async (email: string, password: string, fullName: string) => {
        try {
          set({ loading: true, error: null })
          const { user, session } = await authSignUp(email, password, fullName)
          set({ user, session, loading: false })
        } catch (error) {
          const appError = handleAuthError(error as Error)
          set({ error: appError, loading: false })
          throw appError
        }
      },

      signOut: async () => {
        try {
          set({ loading: true, error: null })
          await authSignOut()
          set({ user: null, session: null, loading: false })
        } catch (error) {
          const appError = handleAuthError(error as Error)
          set({ error: appError, loading: false })
          throw appError
        }
      },

      clearError: () => set({ error: null }),

      setUser: (user: User | null, session: Session | null) => {
        set({ user, session })
      },

      setLoading: (loading: boolean) => set({ loading }),

      setError: (error: AppError | null) => set({ error }),

      initializeAuth: async () => {
        try {
          set({ loading: true })

          // Get current session
          const { data: { session } } = await supabase.auth.getSession()

          if (session) {
            set({
              user: session.user,
              session,
              loading: false,
              initialized: true
            })
          } else {
            set({
              user: null,
              session: null,
              loading: false,
              initialized: true
            })
          }

          // Set up auth state listener
          supabase.auth.onAuthStateChange((_event, session) => {
            set({
              user: session?.user ?? null,
              session: session ?? null
            })
          })
        } catch (error) {
          console.error('Auth initialization error:', error)
          set({
            loading: false,
            initialized: true,
            error: handleAuthError(error as Error)
          })
        }
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        user: state.user,
        session: state.session,
      }),
    }
  )
)

// Initialize auth on app start
useAuthStore.getState().initializeAuth()
