/**
 * Utility functions for error handling and classification
 */

/**
 * Check if an error is network-related
 * Used to determine if a mutation should be queued for retry
 */
export function checkIfNetworkError(error: unknown): boolean {
  // Extract error message from various possible error structures
  let message = ''

  if (error instanceof Error) {
    // Standard Error object
    message = error.message
  } else if (typeof error === 'object' && error !== null) {
    // Handle Supabase PostgrestError or other error objects
    const errorObj = error as any

    // Try different properties that might contain the error message
    message = errorObj.message || errorObj.error || errorObj.hint || errorObj.details || ''

    // Also check the code property for Supabase error codes
    const code = errorObj.code || ''
    if (code === 'PGRST301' || code === 'ECONNREFUSED') {
      return true
    }
  } else {
    // Fallback for other types
    message = String(error)
  }

  const networkKeywords = [
    'network',
    'fetch',
    'NetworkError',
    'Failed to fetch',
    'timeout',
    'ECONNREFUSED',
    'ENOTFOUND',
    'ETIMEDOUT',
    'Network request failed',
    'Connection failed',
    'net::ERR_',
    'offline',
    'no internet',
    'not connected',
  ]

  return networkKeywords.some((keyword) =>
    message.toLowerCase().includes(keyword.toLowerCase())
  )
}
