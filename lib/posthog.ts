/**
 * PostHog Analytics Configuration for EatLens
 *
 * PostHog is our primary analytics, experimentation, and observability platform.
 * This file configures the PostHog client for React Native.
 *
 * For detailed integration guide, see: /docs/PostHog Integration Guide.md
 */

import PostHog from 'posthog-react-native'
import Constants from 'expo-constants'

// Initialize PostHog client
export const posthog = new PostHog(
  process.env.EXPO_PUBLIC_POSTHOG_API_KEY || '',
  {
    // PostHog Cloud US
    // Use 'https://us.i.posthog.com' for US hosting
    // Use 'https://eu.i.posthog.com' for EU hosting (GDPR compliance)
    host: 'https://us.i.posthog.com',

    // Automatically capture app lifecycle events
    // Note: v4+ uses captureAppLifecycleEvents (captureNativeAppLifecycleEvents was removed)
    captureAppLifecycleEvents: true,

    // Note: Autocapture configuration (touch events, screen tracking) is set up
    // via posthog.initReactNativeNavigation() or PostHogProvider's autocapture prop,
    // not through the constructor options. See React Navigation setup in app/_layout.tsx

    // Session replay configuration
    enableSessionReplay: true,
    sessionReplayConfig: {
      // Privacy: Mask all text inputs (hide user-entered data)
      maskAllTextInputs: true,

      // Privacy: Mask all images (hide food photos)
      maskAllImages: true,

      // Note: Session replay sampling is controlled server-side in PostHog dashboard
      // The React Native SDK does not support client-side sampling configuration
    },

    // Offline queue configuration
    // Events are stored locally when offline and synced when online
    persistence: 'file', // Required for offline support
    maxQueueSize: 1000, // Max events stored before oldest are deleted
    flushAt: 20, // Batch size for network efficiency
    flushInterval: 30, // Seconds between auto-flushes

    // Feature flags configuration
    preloadFeatureFlags: true, // Load flags on SDK init for instant access
    // Local evaluation reduces API requests by 80%

    // Note: Debug logging is not configurable via options in React Native SDK
    // Use React Native debugger to inspect PostHog network requests

    // Opt in/out configuration
    // Set to false to require explicit opt-in (GDPR compliance)
    defaultOptIn: true,
  }
)

/**
 * Identify User
 *
 * Call this after user logs in to link events to a specific user.
 * User properties are used for feature flag targeting and analytics segmentation.
 *
 * @param userId - Unique user ID (from Supabase auth.users.id)
 * @param properties - User properties (email, name, subscription_tier, etc.)
 *
 * @example
 * ```ts
 * identifyUser(user.id, {
 *   email: user.email,
 *   name: user.name,
 *   subscription_tier: user.is_premium ? 'premium' : 'free',
 *   trial_start_date: user.trial_start_date,
 *   is_premium: user.is_premium,
 *   onboarding_completed: user.onboarding_completed,
 *   timezone: user.timezone,
 * })
 * ```
 */
export function identifyUser(
  userId: string,
  properties?: {
    email?: string
    name?: string
    subscription_tier?: 'free' | 'premium'
    trial_start_date?: string
    is_premium?: boolean
    onboarding_completed?: boolean
    timezone?: string
    [key: string]: any // Allow additional properties
  }
) {
  posthog.identify(userId, {
    // Core user properties (only include if defined)
    ...(properties?.email && { email: properties.email }),
    ...(properties?.name && { name: properties.name }),

    // Subscription properties (used for feature flag targeting)
    subscription_tier: properties?.subscription_tier || 'free',
    is_premium: properties?.is_premium || false,
    ...(properties?.trial_start_date && { trial_start_date: properties.trial_start_date }),

    // User state
    onboarding_completed: properties?.onboarding_completed || false,
    timezone: properties?.timezone || 'UTC',

    // App metadata
    app_version: Constants.expoConfig?.version || '1.0.0',
    platform: Constants.platform?.ios ? 'ios' : 'android',

    // Additional custom properties (filter out undefined values)
    ...Object.fromEntries(
      Object.entries(properties || {}).filter(([_, v]) => v !== undefined)
    ),
  })
}

/**
 * Track Screen View
 *
 * Manually track screen views (required for React Navigation v7+).
 * PostHog autocapture doesn't work with React Navigation v7+.
 *
 * Call this in useEffect on screen mount.
 *
 * @param screenName - Name of the screen (e.g., 'Home', 'MealDetail', 'Settings')
 * @param properties - Additional screen-specific properties
 *
 * @example
 * ```ts
 * // In screen component
 * useEffect(() => {
 *   trackScreen('MealDetail', { mealId })
 * }, [mealId])
 * ```
 */
export function trackScreen(
  screenName: string,
  properties?: Record<string, any>
) {
  posthog.screen(screenName, {
    // Include timestamp for debugging
    timestamp: new Date().toISOString(),

    // Include app context
    app_version: Constants.expoConfig?.version || '1.0.0',

    // Additional screen-specific properties
    ...properties,
  })
}

/**
 * Capture Custom Event
 *
 * Track custom events with properties.
 * Use this for tracking user actions, milestones, errors, etc.
 *
 * @param eventName - Name of the event (e.g., 'meal_logged', 'trial_started')
 * @param properties - Event-specific properties
 *
 * @example
 * ```ts
 * captureEvent('meal_logged', {
 *   meal_type: 'breakfast',
 *   ai_success: true,
 *   healthiness: 'healthy',
 *   confidence: 0.85,
 *   image_count: 2,
 * })
 * ```
 */
export function captureEvent(
  eventName: string,
  properties?: Record<string, any>
) {
  posthog.capture(eventName, {
    // Include timestamp
    timestamp: new Date().toISOString(),

    // Additional event properties
    ...properties,
  })
}

/**
 * Check Feature Flag
 *
 * Check if a feature flag is enabled for the current user.
 * Uses local evaluation (cached for 5 minutes) for fast, offline-capable checks.
 *
 * @param flagKey - Feature flag key (from PostHog dashboard)
 * @returns boolean - true if enabled, false otherwise
 *
 * @example
 * ```ts
 * const hasUnlimitedAI = isFeatureEnabled('unlimited_ai_analysis')
 * if (!hasUnlimitedAI && dailyAICallCount >= 3) {
 *   navigation.navigate('Paywall')
 * }
 * ```
 */
export function isFeatureEnabled(flagKey: string): boolean {
  return posthog.isFeatureEnabled(flagKey) || false
}

/**
 * Get Feature Flag Variant
 *
 * Get the variant for a multivariate feature flag (for A/B testing).
 *
 * @param flagKey - Feature flag key (from PostHog dashboard)
 * @returns string | boolean - Variant key or boolean
 *
 * @example
 * ```ts
 * const onboardingVariant = getFeatureFlag('onboarding_experiment')
 * // Returns: 'control', 'variant_3_steps', 'variant_5_steps', or false
 *
 * if (onboardingVariant === 'variant_3_steps') {
 *   return <ThreeStepOnboarding />
 * } else if (onboardingVariant === 'variant_5_steps') {
 *   return <FiveStepOnboarding />
 * } else {
 *   return <ControlOnboarding />
 * }
 * ```
 */
export function getFeatureFlag(flagKey: string): string | boolean {
  return posthog.getFeatureFlag(flagKey) || false
}

/**
 * Reload Feature Flags
 *
 * Force reload feature flags from PostHog.
 * Useful after user logs in or subscription changes.
 *
 * @example
 * ```ts
 * // After user upgrades to premium
 * await reloadFeatureFlags()
 * const hasUnlimitedAI = isFeatureEnabled('unlimited_ai_analysis')
 * ```
 */
export async function reloadFeatureFlags(): Promise<void> {
  await posthog.reloadFeatureFlags()
}

/**
 * Reset PostHog
 *
 * Clear all user data and session info.
 * Call this when user logs out.
 *
 * @example
 * ```ts
 * async function handleLogout() {
 *   await supabase.auth.signOut()
 *   resetPostHog()
 *   navigation.navigate('Login')
 * }
 * ```
 */
export function resetPostHog(): void {
  posthog.reset()
}

/**
 * Opt Out of Tracking
 *
 * Stop all event capture for this user.
 * Use this for GDPR compliance / user privacy settings.
 *
 * @example
 * ```ts
 * // In Settings screen
 * const handlePrivacyToggle = (optOut: boolean) => {
 *   if (optOut) {
 *     optOutOfTracking()
 *   } else {
 *     optInToTracking()
 *   }
 * }
 * ```
 */
export function optOutOfTracking(): void {
  posthog.optOut()
}

/**
 * Opt In to Tracking
 *
 * Resume event capture after user opted out.
 */
export function optInToTracking(): void {
  posthog.optIn()
}

/**
 * Flush Events
 *
 * Manually flush queued events to PostHog.
 * Useful before app backgrounding or critical actions.
 *
 * @example
 * ```ts
 * // Before app exits
 * useEffect(() => {
 *   return () => {
 *     flushEvents()
 *   }
 * }, [])
 * ```
 */
export async function flushEvents(): Promise<void> {
  await posthog.flush()
}

/**
 * Register Super Properties
 *
 * Set properties that are included in every event automatically.
 * Useful for global context like app version, platform, etc.
 *
 * Note: Already set in initialization, but you can add more.
 *
 * @param properties - Properties to register
 *
 * @example
 * ```ts
 * registerSuperProperties({
 *   app_theme: 'dark',
 *   experiment_group: 'control',
 * })
 * ```
 */
export function registerSuperProperties(
  properties: Record<string, any>
): void {
  posthog.register(properties)
}

/**
 * Get Distinct ID
 *
 * Get the current user's PostHog distinct ID.
 * Useful for linking with other services (e.g., RevenueCat).
 *
 * @returns string - PostHog distinct ID
 *
 * @example
 * ```ts
 * import Purchases from 'react-native-purchases'
 *
 * // Link RevenueCat user to PostHog
 * await Purchases.setAttributes({
 *   $posthogUserId: getDistinctId(),
 * })
 * ```
 */
export function getDistinctId(): string {
  return posthog.getDistinctId() || 'unknown'
}

/**
 * Set Person Properties for Feature Flags
 *
 * Override person properties used for feature flag evaluation.
 * Useful when evaluating flags with properties that haven't been ingested yet.
 *
 * Note: Properties are set for the entire session and are additive.
 * Feature flags are automatically reloaded after setting properties.
 *
 * @param properties - Person properties to set
 *
 * @example
 * ```ts
 * // Evaluate flags with updated properties
 * setPersonPropertiesForFlags({
 *   subscription_tier: 'premium',
 *   trial_days_remaining: 5,
 * })
 * ```
 */
export function setPersonPropertiesForFlags(
  properties: Record<string, any>
): void {
  posthog.setPersonPropertiesForFlags(properties)
}

/**
 * Reset Person Properties for Feature Flags
 *
 * Clear all overridden person properties for feature flag evaluation.
 *
 * @example
 * ```ts
 * resetPersonPropertiesForFlags()
 * ```
 */
export function resetPersonPropertiesForFlags(): void {
  posthog.resetPersonPropertiesForFlags()
}

/**
 * Set Group Properties for Feature Flags
 *
 * Override group properties used for feature flag evaluation.
 * Properties are automatically attached to the current group (set via posthog.group()).
 *
 * Note: When you change the group, these properties are reset.
 * Feature flags are automatically reloaded after setting properties.
 *
 * @param groupType - Group type (e.g., 'company', 'organization')
 * @param properties - Group properties to set
 *
 * @example
 * ```ts
 * // Set group and override properties
 * posthog.group('company', 'company_123')
 * setGroupPropertiesForFlags('company', {
 *   plan_tier: 'enterprise',
 *   employee_count: 500,
 * })
 * ```
 */
export function setGroupPropertiesForFlags(
  groupType: string,
  properties: Record<string, any>
): void {
  posthog.setGroupPropertiesForFlags({ [groupType]: properties })
}

/**
 * Reset Group Properties for Feature Flags
 *
 * Clear all overridden group properties for feature flag evaluation.
 *
 * @example
 * ```ts
 * resetGroupPropertiesForFlags()
 * ```
 */
export function resetGroupPropertiesForFlags(): void {
  posthog.resetGroupPropertiesForFlags()
}

// Export the PostHog instance as default for advanced usage
export default posthog
