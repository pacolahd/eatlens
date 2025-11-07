import NetInfo from '@react-native-community/netinfo'
import type { AppError } from '@/types'

/**
 * Wrapper to check network connectivity before Supabase operations
 */
export async function withNetworkCheck<T>(
  operation: () => Promise<T>,
  errorMessage: string = 'This action requires an internet connection'
): Promise<T> {
  const state = await NetInfo.fetch()
  
  if (!state.isConnected) {
    throw {
      code: 'NETWORK_OFFLINE',
      message: 'No internet connection',
      userMessage: errorMessage,
      severity: 'error',
      retryable: true,
      timestamp: new Date(),
    } as AppError
  }
  
  return operation()
}
