import type { AuthError } from '@supabase/supabase-js'
import type { AppError, ErrorSeverity } from '@/types'
import { ZodError, type ZodIssue } from 'zod'
import { posthog } from './posthog'

// Supabase Auth error codes to user-friendly messages
export const AUTH_ERROR_MESSAGES: Record<string, string> = {
  // Sign in errors
  invalid_credentials: 'Incorrect email or password',
  email_not_confirmed: 'Please verify your email address',
  user_not_found: 'No account found with this email',
  invalid_grant: 'Your session has expired. Please sign in again',
  
  // Sign up errors
  user_already_exists: 'An account with this email already exists',
  weak_password: 'Password must be at least 6 characters',
  invalid_email: 'Please enter a valid email address',
  
  // Session errors
  session_not_found: 'Your session has expired. Please sign in again',
  refresh_token_not_found: 'Please sign in again',
  invalid_refresh_token: 'Your session is invalid. Please sign in again',
  
  // Network errors
  NETWORK_OFFLINE: 'No internet connection. Please check your network',
  FETCH_ERROR: 'Connection error. Please try again',
  NETWORK_TIMEOUT: 'Request timed out. Please try again',
  
  // Rate limiting
  over_request_rate_limit: 'Too many attempts. Please wait a moment',
  email_rate_limit_exceeded: 'Too many emails sent. Please try again later',
  
  // Server errors
  unexpected_failure: 'Something went wrong. Please try again',
}

function isRetryableError(code: string, statusCode?: number): boolean {
  // Network errors are retryable
  if (code === 'NETWORK_OFFLINE' || code === 'FETCH_ERROR' || code === 'NETWORK_TIMEOUT') {
    return true
  }
  
  // Rate limit errors are not immediately retryable
  if (code.includes('rate_limit')) return false
  
  // 500 errors are retryable (server issues)
  if (statusCode && statusCode >= 500) return true
  
  // 400 errors are generally not retryable (client errors)
  if (statusCode && statusCode >= 400 && statusCode < 500) return false
  
  return true
}

function getErrorSeverity(code: string, statusCode?: number): ErrorSeverity {
  // Rate limits are warnings
  if (code.includes('rate_limit')) return 'warning'
  
  // Server errors are errors
  if (statusCode && statusCode >= 500) return 'error'
  
  // Session errors are info (expected during normal flow)
  if (code.includes('session') || code.includes('refresh_token')) return 'info'
  
  // Invalid credentials are warnings (user mistake)
  if (code === 'invalid_credentials' || code === 'weak_password') return 'warning'
  
  return 'error'
}

/**
 * Handle Supabase Auth errors and convert to AppError
 */
export function handleAuthError(error: AuthError | Error | null): AppError {
  if (!error) {
    return {
      code: 'UNKNOWN_ERROR',
      message: 'An unknown error occurred',
      userMessage: 'Something went wrong. Please try again',
      severity: 'error',
      retryable: true,
      timestamp: new Date(),
    }
  }

  const authError = error as AuthError
  const code = authError.code || authError.name || 'UNKNOWN_ERROR'
  const statusCode = (authError as any).status

  const retryable = isRetryableError(code, statusCode)
  const severity = getErrorSeverity(code, statusCode)

  const appError: AppError = {
    code,
    message: error.message,
    userMessage: AUTH_ERROR_MESSAGES[code] || 'Something went wrong. Please try again',
    severity,
    retryable,
    originalError: error,
    timestamp: new Date(),
  }

  // Track error in PostHog
  posthog.capture('auth_error', {
    error_code: code,
    error_message: error.message,
    status_code: statusCode,
    retryable,
    severity,
  })

  return appError
}

/**
 * Handle network errors
 */
export function handleNetworkError(error: Error): AppError {
  const isTimeoutError = error.message.includes('timeout')
  
  const appError: AppError = {
    code: isTimeoutError ? 'NETWORK_TIMEOUT' : 'NETWORK_ERROR',
    message: error.message,
    userMessage: isTimeoutError 
      ? 'Request timed out. Please try again'
      : 'Connection error. Please check your internet',
    severity: 'error',
    retryable: true,
    originalError: error,
    timestamp: new Date(),
  }

  posthog.capture('network_error', {
    error_code: appError.code,
    error_message: error.message,
  })

  return appError
}

/**
 * Generic error handler for Supabase operations
 */
export function handleSupabaseError(error: any, operation: string): AppError {
  // Check if network error
  if (error.message?.includes('fetch') || error.message?.includes('network')) {
    return handleNetworkError(error)
  }
  
  // Check if auth error
  if (error.name === 'AuthError' || error.__isAuthError) {
    return handleAuthError(error)
  }
  
  // Generic error
  posthog.capture('supabase_error', {
    operation,
    error_code: error.code,
    error_message: error.message,
  })
  
  return {
    code: error.code || 'SUPABASE_ERROR',
    message: error.message,
    userMessage: 'Something went wrong. Please try again',
    severity: 'error',
    retryable: true,
    originalError: error,
    context: { operation },
    timestamp: new Date(),
  }
}

/**
 * Handle Zod validation errors
 */
export function handleValidationError(error: ZodError<any>, contextName?: string): AppError {
  const firstError = error.issues[0]
  const field = firstError.path.join('.')
  const message = firstError.message

  const userMessage = field
    ? `${field}: ${message}`
    : message

  const appError: AppError = {
    code: 'VALIDATION_ERROR',
    message: `Validation failed: ${userMessage}`,
    userMessage,
    severity: 'warning',
    retryable: false, // Validation errors require user action, not retry
    originalError: error,
    context: {
      field,
      validationErrors: error.issues as any,
      contextName,
    },
    timestamp: new Date(),
  }

  // Track validation error in PostHog
  posthog.capture('validation_error', {
    error_code: 'VALIDATION_ERROR',
    field,
    validation_message: message,
    context: contextName || '',
    error_count: error.issues.length,
  })

  return appError
}

/**
 * Check if error is a ZodError and handle it
 */
export function isValidationError(error: unknown): error is ZodError<any> {
  return error instanceof ZodError
}

/**
 * Log error to analytics and console
 */
export function logError(error: AppError, context?: Record<string, any>) {
  // Development logging
  if (__DEV__) {
    console.error('[ERROR]', error.code, error.message, context)
  }

  // Production logging to PostHog
  posthog.capture('app_error', {
    error_code: error.code,
    error_message: error.message,
    severity: error.severity,
    retryable: error.retryable,
    ...context,
  })
}
