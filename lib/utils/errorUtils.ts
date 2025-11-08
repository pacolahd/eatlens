/**
 * Utility functions for error handling and classification
 */

/**
 * Check if an error is network-related
 * Used to determine if a mutation should be queued for retry
 */
export function checkIfNetworkError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error)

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
  ]

  return networkKeywords.some((keyword) =>
    message.toLowerCase().includes(keyword.toLowerCase())
  )
}
