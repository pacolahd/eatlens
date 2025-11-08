import { QueryClient, onlineManager } from '@tanstack/react-query'
import NetInfo from '@react-native-community/netinfo'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import { posthog } from './posthog'

/**
 * Create AsyncStorage persister for offline-first mutations
 * Persists paused mutations so they survive app restarts
 */
export const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  throttleTime: 1000, // Throttle writes to storage (performance)
})

/**
 * Detect if an error is network-related
 */
function isNetworkError(error: any): boolean {
  // Check for common network error indicators
  if (error?.message && typeof error.message === 'string') {
    const lowerMessage = error.message.toLowerCase()
    return (
      lowerMessage.includes('network') ||
      lowerMessage.includes('timeout') ||
      lowerMessage.includes('connection') ||
      lowerMessage.includes('offline') ||
      lowerMessage.includes('fetch failed') ||
      lowerMessage.includes('failed to fetch')
    )
  }

  // Check error codes
  if (error?.code) {
    return (
      error.code === 'NETWORK_OFFLINE' ||
      error.code === 'NETWORK_ERROR' ||
      error.code === 'ETIMEDOUT' ||
      error.code === 'ECONNREFUSED' ||
      error.code === 'ENOTFOUND'
    )
  }

  // Check for AbortError (from timeout)
  if (error?.name === 'AbortError') {
    return true
  }

  return false
}

/**
 * Transform errors to be more user-friendly
 */
function transformError(error: any): Error {
  // If already a user-friendly error, keep it
  if (error?.userMessage) {
    return error
  }

  // Network errors
  if (isNetworkError(error)) {
    const networkError = new Error('Please check your internet connection and try again.')
    ;(networkError as any).originalError = error
    ;(networkError as any).isNetwork = true
    return networkError
  }

  // Timeout errors
  if (error?.message?.includes('timeout') || error?.message?.includes('timed out')) {
    const timeoutError = new Error('Request timed out. Please check your connection and try again.')
    ;(timeoutError as any).originalError = error
    ;(timeoutError as any).isTimeout = true
    return timeoutError
  }

  // Auth errors
  if (error?.code && error.code.includes('auth')) {
    const authError = new Error('Authentication failed. Please sign in again.')
    ;(authError as any).originalError = error
    ;(authError as any).isAuth = true
    return authError
  }

  // Generic error - keep original message
  return error instanceof Error ? error : new Error(String(error))
}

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

        // Don't retry if we're offline (TanStack Query detects this)
        if (!onlineManager.isOnline()) {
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
      // Network mode: offline-first (queue mutations when offline)
      // Mutations will pause when offline and auto-resume when connection returns
      networkMode: 'offlineFirst',

      // Disable automatic retries - let offline queue handle it
      retry: false,

      // Increase cache time so paused mutations persist longer
      // This gives users time to come back online even after hours
      gcTime: 1000 * 60 * 60 * 24, // 24 hours

      // Global error transformation and logging
      onError: (error: any) => {
        const transformedError = transformError(error)

        posthog.capture('mutation_error', {
          error_code: error.code,
          error_message: error.message,
          is_network: isNetworkError(error),
          transformed_message: transformedError.message,
        })

        // Only log non-network errors to console
        // Network errors are expected when offline and handled by queue
        if (!isNetworkError(error)) {
          console.error('Mutation error:', transformedError)
        }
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
