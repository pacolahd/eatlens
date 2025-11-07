import type { Database } from '@/lib/database.types'
import type { AuthError, Session, User } from '@supabase/supabase-js'

// Database table types
export type Profile = Database['public']['Tables']['profiles']['Row']
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert']
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update']

export type Meal = Database['public']['Tables']['meals']['Row']
export type MealInsert = Database['public']['Tables']['meals']['Insert']
export type MealUpdate = Database['public']['Tables']['meals']['Update']

export type AICorrection = Database['public']['Tables']['ai_corrections']['Row']
export type ExpoPushToken = Database['public']['Tables']['expo_push_tokens']['Row']
export type NotificationLog = Database['public']['Tables']['notification_log']['Row']
export type NotificationPreferences = Database['public']['Tables']['profiles']['Row']['notification_preferences']

// Meal-specific types
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'
export type Healthiness = 'very-healthy' | 'healthy' | 'moderate' | 'indulgent' | 'very-indulgent'

// Notification types
export type NotificationType = 
  | 'meal_reminder'
  | 'trial_warning'
  | 'streak_milestone'
  | 'ai_limit_warning'
  | 'weekly_summary'
  | 'reengagement'

export type NotificationChannel = 'push' | 'email' | 'in_app'

// Subscription types
export type SubscriptionStatus = 'active' | 'past_due' | 'canceled' | 'trialing'

// Auth response types
export interface AuthResponse {
  user: User | null
  session: Session | null
  error: AuthError | null
}

// Error severity levels
export type ErrorSeverity = 'info' | 'warning' | 'error' | 'fatal'

// Application error type
export interface AppError {
  code: string
  message: string
  userMessage: string
  severity: ErrorSeverity
  retryable: boolean
  context?: Record<string, unknown>
  originalError?: Error
  timestamp: Date
}

// Auth-specific error state
export interface AuthErrorState {
  code: string
  message: string
  userMessage: string
  timestamp: Date
  retryable: boolean
}

// Network error state
export interface NetworkErrorState {
  isOffline: boolean
  lastChecked: Date
  message: string
}

// AI reasoning structure
export interface AIReasoning {
  ingredient_identification: string
  nutritional_balance: string
  healthiness_factors: string
}

// Quality assessment structure
export interface QualityAssessment {
  is_food: boolean
  image_quality: 'good' | 'fair' | 'poor'
  quality_issues: string[]
  improvement_suggestions: string[]
}

// Complete AI analysis response
// Note: Edge Function has its own copy of this interface since it can't reference app types
export interface AIAnalysisResponse {
  description: string
  meal_type: MealType
  ingredients: string[]
  cuisine: string | null
  healthiness: Healthiness
  confidence: number
  reasoning: AIReasoning
  quality_assessment: QualityAssessment
}
