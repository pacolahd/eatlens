import { QueryClient, onlineManager } from '@tanstack/react-query'
import NetInfo from '@react-native-community/netinfo'
import { posthog } from './posthog'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Retry 3 times with exponential backoff
      retry: (failureCount, error: any) => {
        // Don't retry on client errors (400-499)
        if (error.status && error.status >= 400 && error.status < 500) {
          return false
        }
        
        // Don't retry on auth errors
        if (error.code && error.code.includes('auth')) {
          return false
        }
        
        // Retry up to 3 times for network/server errors
        return failureCount < 3
      },
      
      // Exponential backoff: 1s, 2s, 4s
      retryDelay: (attemptIndex) => {
        return Math.min(1000 * 2 ** attemptIndex, 30000)
      },
      
      // Stale time: 5 minutes
      staleTime: 5 * 60 * 1000,
      
      // Cache time: 10 minutes
      gcTime: 10 * 60 * 1000,
      
      // Refetch on window focus
      refetchOnWindowFocus: false,
      
      // Refetch on reconnect
      refetchOnReconnect: true,
      
      // Network mode: online only (don't fetch when offline)
      networkMode: 'online',
    },
    mutations: {
      // Retry mutations once
      retry: 1,
      
      // Network mode: online only
      networkMode: 'online',
      
      // Error handling
      onError: (error: any) => {
        posthog.capture('mutation_error', {
          error_code: error.code,
          error_message: error.message,
        })
      },
    },
  },
})

// Setup online manager to sync with NetInfo
onlineManager.setEventListener((setOnline) => {
  return NetInfo.addEventListener((state) => {
    setOnline(!!state.isConnected)
  })
})
