# PostHog Integration Guide for EatLens

## Table of Contents
1. [Overview](#overview)
2. [Installation](#installation)
3. [React Native Setup](#react-native-setup)
4. [Edge Functions Setup](#edge-functions-setup)
5. [LLM Observability (Gemini Tracking)](#llm-observability-gemini-tracking)
6. [Feature Flags](#feature-flags)
7. [Event Tracking Patterns](#event-tracking-patterns)
8. [Session Replay](#session-replay)
9. [Error Tracking](#error-tracking)
10. [Surveys](#surveys)
11. [A/B Testing](#ab-testing)
12. [RevenueCat Integration](#revenuecat-integration)
13. [Cost Optimization](#cost-optimization)
14. [Troubleshooting](#troubleshooting)

---

## Overview

PostHog is EatLens's primary analytics, experimentation, and observability platform. It replaces custom analytics infrastructure and provides:

- **LLM Observability**: Automatic Gemini API tracking (tokens, costs, latency, errors)
- **Feature Flags**: Remote control, gradual rollouts, A/B testing
- **Product Analytics**: Funnels, retention, user paths, correlation analysis
- **Session Replay**: Visual debugging of user sessions
- **Error Tracking**: Crash and error monitoring
- **Surveys**: NPS, PMF, custom feedback

**Architecture Principle**: "Dual Write" - Supabase for operational data, PostHog for analytics.

---

## Installation

### React Native Packages

```bash
# PostHog React Native SDK + required Expo modules
npx expo install posthog-react-native expo-file-system expo-application expo-device expo-localization
```

### Edge Functions Package

```bash
# In supabase/functions directory
# Note: Deno uses URL imports, no npm install needed
# Import in code: import { PostHog } from 'npm:posthog-node@^4.0.0'
```

### Environment Variables

Add to `.env.local`:
```bash
# PostHog Configuration
EXPO_PUBLIC_POSTHOG_API_KEY=phc_your_project_api_key_here
POSTHOG_API_KEY=phc_your_project_api_key_here  # For Edge Functions
```

Add to `.env.example`:
```bash
EXPO_PUBLIC_POSTHOG_API_KEY=
POSTHOG_API_KEY=
```

**Important**: Never commit actual API keys. Get keys from PostHog dashboard → Project Settings → API Keys.

---

## React Native Setup

### 1. Create PostHog Configuration File

**File**: `lib/posthog.ts`

```typescript
import PostHog from 'posthog-react-native'

export const posthog = new PostHog(
  process.env.EXPO_PUBLIC_POSTHOG_API_KEY!,
  {
    // PostHog Cloud US
    host: 'https://us.i.posthog.com',

    // PostHog Cloud EU (if needed for GDPR)
    // host: 'https://eu.i.posthog.com',

    // Capture app lifecycle events automatically
    // Note: Property renamed from 'captureNativeAppLifecycleEvents' in PostHog v4
    captureAppLifecycleEvents: true,

    // Autocapture configuration for React Navigation v7+
    autocapture: {
      captureScreens: false,  // Manual tracking required for React Nav v7+
      captureTouches: true,   // Auto-capture touch events
      customLabelProp: 'ph-label',
      noCaptureProp: 'ph-no-capture',
      propsToCapture: ['testID'],
    },

    // Enable session replay
    enableSessionReplay: true,
    sessionReplayConfig: {
      // Mask all text inputs for privacy
      maskAllTextInputs: true,
      // Mask all images (food photos)
      maskAllImages: true,
      // Sample 10% of sessions (reduce to 2-5% if approaching free tier limits)
      sampleRate: 0.10,
    },

    // Offline queue configuration
    persistence: 'file', // Required for offline support
    maxQueueSize: 1000,
    flushAt: 20, // Batch size for network efficiency
    flushInterval: 30, // Seconds between auto-flushes

    // Feature flags configuration
    preloadFeatureFlags: true, // Load flags on SDK init

    // Debug mode (disable in production)
    debug: __DEV__,
  }
)

// User identification helper
export function identifyUser(userId: string, properties?: Record<string, any>) {
  posthog.identify(userId, {
    email: properties?.email,
    name: properties?.name,
    subscription_tier: properties?.subscription_tier || 'free',
    trial_start_date: properties?.trial_start_date,
    is_premium: properties?.is_premium || false,
    ...properties,
  })
}

// Screen tracking helper (manual tracking required for React Navigation v7+)
export function trackScreen(screenName: string, properties?: Record<string, any>) {
  posthog.screen(screenName, properties)
}

// Reset on logout
export function resetPostHog() {
  posthog.reset()
}
```

### 2. Wrap App with PostHogProvider

**File**: `app/_layout.tsx`

```typescript
import { PostHogProvider } from 'posthog-react-native'
import { posthog } from '@/lib/posthog'

export default function RootLayout() {
  return (
    <PostHogProvider client={posthog}>
      <GluestackUIProvider mode="light">
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          {/* Other screens */}
        </Stack>
      </GluestackUIProvider>
    </PostHogProvider>
  )
}
```

### 3. Manual Screen Tracking (React Navigation v7+ limitation)

PostHog autocapture doesn't work with React Navigation v7+. Must manually track screens.

**Pattern 1: Track in layout files**

```typescript
// app/(tabs)/_layout.tsx
import { useEffect } from 'react'
import { trackScreen } from '@/lib/posthog'

export default function TabLayout() {
  // Track initial screen on mount
  useEffect(() => {
    trackScreen('TabsLayout')
  }, [])

  return (
    <Tabs>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="insights" />
    </Tabs>
  )
}
```

**Pattern 2: Track in screen components**

```typescript
// app/(tabs)/insights.tsx
import { useEffect } from 'react'
import { trackScreen } from '@/lib/posthog'

export default function InsightsScreen() {
  useEffect(() => {
    trackScreen('Insights', {
      tab: 'insights',
      timestamp: new Date().toISOString()
    })
  }, [])

  return (
    <View>
      {/* Screen content */}
    </View>
  )
}
```

### 4. User Identification on Login

```typescript
// services/auth.ts
import { identifyUser } from '@/lib/posthog'

async function handleLogin(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  })

  if (data.user) {
    // Fetch user profile from Supabase
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single()

    // Identify user in PostHog
    identifyUser(data.user.id, {
      email: profile.email,
      name: profile.name,
      subscription_tier: profile.is_premium ? 'premium' : 'free',
      trial_start_date: profile.trial_start_date,
      is_premium: profile.is_premium,
      onboarding_completed: profile.onboarding_completed,
      timezone: profile.timezone,
    })
  }

  return { data, error }
}
```

### 5. Reset on Logout

```typescript
// services/auth.ts
import { resetPostHog } from '@/lib/posthog'

async function handleLogout() {
  await supabase.auth.signOut()
  resetPostHog() // Clear PostHog user data
}
```

### 6. Privacy Props for Autocapture

PostHog's autocapture can be controlled per-component using special props. This is useful for protecting sensitive data or customizing element labels.

#### Custom Labels (ph-label)

Use `ph-label` to give meaningful names to UI elements in touch events:

```typescript
import { View, Text, Pressable } from 'react-native'

export default function MealCard({ meal }) {
  return (
    <Pressable ph-label="meal-card-container">
      <View ph-label="meal-header">
        <Text ph-label="meal-name">{meal.name}</Text>
        <Text ph-label="meal-healthiness">{meal.healthiness}</Text>
      </View>

      <Pressable
        ph-label="view-ai-reasoning-button"
        onPress={() => navigation.navigate('AIReasoning', { mealId: meal.id })}
      >
        <Text>View AI Reasoning</Text>
      </Pressable>
    </Pressable>
  )
}
```

When user taps "View AI Reasoning", PostHog captures a touch event with element hierarchy including these labels. This makes it easy to identify which specific button was tapped in analytics.

#### Prevent Capture (ph-no-capture)

Use `ph-no-capture` to exclude sensitive data from autocapture:

```typescript
import { View, Text, TextInput } from 'react-native'

export default function ProfileScreen({ user }) {
  return (
    <View>
      {/* This entire section won't be captured */}
      <View ph-no-capture>
        <Text>Email: {user.email}</Text>
        <Text>Phone: {user.phone}</Text>
      </View>

      {/* User input won't be captured */}
      <TextInput
        ph-no-capture
        placeholder="Enter your notes"
        value={notes}
        onChangeText={setNotes}
      />

      {/* This will be captured normally */}
      <Text>Subscription: {user.subscription_tier}</Text>
    </View>
  )
}
```

**Note**: Session replay already masks all text inputs and images (configured in `lib/posthog.ts`). Use `ph-no-capture` for additional protection in touch event autocapture.

#### Props to Capture

By default, PostHog captures `testID` prop (useful for connecting analytics to automated tests). You can customize this in `lib/posthog.ts`:

```typescript
autocapture: {
  propsToCapture: ['testID', 'accessibilityLabel', 'data-tracking-id'],
}
```

---

## Edge Functions Setup

### Supabase Edge Function with PostHog

**File**: `supabase/functions/_shared/posthog.ts`

```typescript
import { PostHog } from 'npm:posthog-node@^4.0.0'

// Singleton instance
let posthogInstance: PostHog | null = null

export function getPostHog(): PostHog {
  if (!posthogInstance) {
    const apiKey = Deno.env.get('POSTHOG_API_KEY')
    if (!apiKey) {
      throw new Error('POSTHOG_API_KEY environment variable not set')
    }

    posthogInstance = new PostHog(apiKey, {
      // Use correct PostHog API host
      host: 'https://us.i.posthog.com',  // or 'https://eu.i.posthog.com' for EU
      // Flush events immediately in Edge Functions (short-lived)
      flushAt: 1,
      flushInterval: 0,
    })
  }

  return posthogInstance
}

// Graceful shutdown helper
export async function shutdownPostHog() {
  if (posthogInstance) {
    await posthogInstance.shutdown()
  }
}
```

---

## LLM Observability (Gemini Tracking)

### Automatic Gemini API Tracking

PostHog's LLM wrapper automatically tracks:
- Input/output tokens
- Cost calculations
- Latency (response time)
- Error tracking
- Success/failure status

**File**: `supabase/functions/analyze-meal/index.ts`

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { GoogleGenerativeAI } from 'npm:@google/generative-ai@^0.1.3'
import { getPostHog, shutdownPostHog } from '../_shared/posthog.ts'
import { PostHogGeminiWrapper } from 'npm:posthog-node@^4.0.0'

serve(async (req) => {
  const posthog = getPostHog()

  try {
    const { userId, mealId, imageUrls, prompt } = await req.json()

    // Initialize Gemini
    const genAI = new GoogleGenerativeAI(Deno.env.get('GEMINI_API_KEY')!)
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' })

    // Wrap Gemini with PostHog for automatic tracking
    const wrappedGemini = new PostHogGeminiWrapper(model, {
      posthog,
      sessionId: userId,
      metadata: {
        userId,
        mealId,
        imageCount: imageUrls.length,
        model: 'gemini-2.0-flash',
      },
      // Optional: Capture prompts/responses (be mindful of privacy + event size)
      capturePrompt: false,  // Set true only for debugging
      captureResponse: false,
    })

    // Make Gemini API call - automatically tracked!
    const result = await wrappedGemini.generateContent({
      contents: [
        { role: 'user', parts: [{ text: prompt }] },
        ...imageUrls.map(url => ({ role: 'user', parts: [{ inlineData: { mimeType: 'image/jpeg', data: url } }] }))
      ]
    })

    // PostHog automatically created $ai_generation event with:
    // - $ai_input_tokens, $ai_output_tokens, $ai_total_tokens
    // - $ai_cost (calculated from Gemini pricing)
    // - $ai_latency_ms
    // - $ai_model: "gemini-2.0-flash"
    // - $ai_status: "success"
    // - metadata: userId, mealId, imageCount

    const response = result.response.text()
    const parsedResponse = JSON.parse(response)

    return new Response(JSON.stringify(parsedResponse), {
      headers: { 'Content-Type': 'application/json' }
    })

  } catch (error) {
    // Error is automatically captured by PostHog wrapper
    // But you can also manually track additional context
    posthog.capture({
      distinctId: userId || 'unknown',
      event: 'ai_analysis_failed',
      properties: {
        error_type: error.name,
        error_message: error.message,
        mealId,
      }
    })

    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })

  } finally {
    // Flush events before function terminates
    await shutdownPostHog()
  }
})
```

### Custom AI Event Tracking (Alternative)

If PostHog's Gemini wrapper doesn't exist or you want custom tracking:

```typescript
const startTime = Date.now()

try {
  const result = await model.generateContent(prompt)
  const endTime = Date.now()

  // Track successful AI call
  posthog.capture({
    distinctId: userId,
    event: '$ai_generation',  // Use PostHog's standard event name
    properties: {
      $ai_model: 'gemini-2.0-flash',
      $ai_input_tokens: result.usage.promptTokens,
      $ai_output_tokens: result.usage.candidatesTokens,
      $ai_total_tokens: result.usage.totalTokens,
      $ai_latency_ms: endTime - startTime,
      $ai_cost: calculateCost(result.usage.totalTokens), // Your pricing logic
      $ai_status: 'success',
      // Custom properties
      userId,
      mealId,
      imageCount: imageUrls.length,
    }
  })
} catch (error) {
  const endTime = Date.now()

  // Track failed AI call
  posthog.capture({
    distinctId: userId,
    event: '$ai_generation',
    properties: {
      $ai_model: 'gemini-2.0-flash',
      $ai_latency_ms: endTime - startTime,
      $ai_status: 'error',
      $ai_error_message: error.message,
      userId,
      mealId,
    }
  })
}

// Helper: Calculate Gemini cost
function calculateCost(totalTokens: number): number {
  // Gemini 2.0 Flash pricing (as of 2025): $0.075 per 1M input tokens, $0.30 per 1M output tokens
  // Simplified: Average $0.15 per 1M tokens
  return (totalTokens / 1_000_000) * 0.15
}
```

---

## Feature Flags

### Check Feature Flags

```typescript
import { posthog } from '@/lib/posthog'

// Boolean flag
const hasUnlimitedAI = posthog.isFeatureEnabled('unlimited_ai_analysis')

if (!hasUnlimitedAI && dailyAICallCount >= 3) {
  // Show upgrade modal
  navigation.navigate('Paywall')
  return
}

// Multivariate flag (for A/B testing)
const onboardingVariant = posthog.getFeatureFlag('onboarding_experiment')

if (onboardingVariant === 'variant_3_steps') {
  return <ThreeStepOnboarding />
} else if (onboardingVariant === 'variant_5_steps') {
  return <FiveStepOnboarding />
} else {
  return <ControlOnboarding />  // 'control' variant
}
```

### Overriding Person Properties for Feature Flags

When you need to evaluate feature flags with properties that haven't been ingested yet, you can override person properties locally. This is useful for testing or dynamic property changes.

```typescript
import { setPersonPropertiesForFlags, resetPersonPropertiesForFlags } from '@/lib/posthog'

// Example: Evaluate flags as if user just upgraded to premium
setPersonPropertiesForFlags({
  subscription_tier: 'premium',
  is_premium: true,
  trial_days_remaining: 0,
})

// Now feature flags will be evaluated with these properties
const hasUnlimitedAI = posthog.isFeatureEnabled('unlimited_ai_analysis')
// Returns true because subscription_tier is now 'premium'

// Reset overrides back to actual ingested properties
resetPersonPropertiesForFlags()
```

**Note**: Properties are set for the entire session and are additive. Feature flags automatically reload when you set person properties (unless you pass `reloadFlags: false`).

### Overriding Group Properties for Feature Flags

Similar to person properties, you can override group properties for feature flag evaluation.

```typescript
import { setGroupPropertiesForFlags, resetGroupPropertiesForFlags } from '@/lib/posthog'

// First, set the group
posthog.group('company', 'company_123')

// Then override group properties
setGroupPropertiesForFlags('company', {
  plan_tier: 'enterprise',
  employee_count: 500,
  features_enabled: ['advanced_analytics', 'custom_branding'],
})

// Feature flags will be evaluated with these group properties
const hasCustomBranding = posthog.isFeatureEnabled('custom_branding')

// Reset group property overrides
resetGroupPropertiesForFlags()
```

**Note**: When you change the group (call `posthog.group()` with different ID), property overrides are automatically reset.

### Feature Flag Best Practices

**1. Use local evaluation for performance**

Local evaluation caches flags for 5 minutes, reducing API requests by 80%.

```typescript
// lib/posthog.ts - already configured
posthog.init({
  // ... other config
  preloadFeatureFlags: true,  // Load flags on SDK init
})
```

**2. Bootstrap flags for instant availability**

For instant flag checks on app launch (no loading delay), use bootstrapping:

```typescript
// Fetch flags from your backend on app load
const { data } = await supabase.functions.invoke('get-feature-flags', {
  body: { userId }
})

posthog.init({
  // ... other config
  bootstrap: {
    distinctId: userId,
    featureFlags: data.flags,  // { 'unlimited_ai_analysis': true, ... }
  }
})
```

**3. Target by user properties**

In PostHog dashboard, target flags by user properties:
- `subscription_tier = 'premium'` → Enable unlimited AI
- `onboarding_completed = false` → Show onboarding tips
- `trial_days_remaining <= 2` → Show trial expiry banner

**4. Gradual rollout pattern**

For new features, use gradual rollout:
1. Start: 0% (disabled for all)
2. Internal testing: 10% (team only)
3. Beta users: 25%
4. General availability: 50% → 100%

**5. Kill switches**

For features that may break:
```typescript
const enableNotifications = posthog.isFeatureEnabled('enable_notifications')

if (!enableNotifications) {
  // Notification service is down, disable feature
  return null
}
```

---

## Event Tracking Patterns

### Core Events

**User Lifecycle**:
```typescript
// Signup
posthog.capture('account_created', {
  signup_method: 'email',  // or 'google', 'apple'
})

// Onboarding complete
posthog.capture('onboarding_completed', {
  steps_completed: 7,
  time_taken_seconds: 120,
  goals_selected: ['weight_loss', 'healthier_eating'],
  notifications_enabled: true,
})

// Trial start (first meal logged)
posthog.capture('trial_started', {
  days_since_signup: 2,
})
```

**Meal Logging**:
```typescript
// Photo captured
posthog.capture('photo_captured', {
  source: 'camera',  // or 'gallery'
  image_count: 2,
})

// Meal logged
posthog.capture('meal_logged', {
  meal_type: 'breakfast',
  image_count: 2,
  ai_success: true,
  healthiness: 'healthy',
  confidence: 0.85,
  ingredients_count: 5,
  manually_edited: false,
})

// AI correction
posthog.capture('ai_correction', {
  mealId,
  field_corrected: 'ingredients',  // or 'healthiness', 'meal_type'
  original_value: ['eggs', 'toast'],
  corrected_value: ['eggs', 'toast', 'avocado'],
  confidence: 0.85,
})
```

**Engagement**:
```typescript
// AI reasoning expanded
posthog.capture('ai_reasoning_expanded', {
  mealId,
  section: 'healthiness_factors',
})

// Insights viewed
posthog.capture('insights_tab_viewed', {
  total_meals: 45,
  current_streak: 7,
})

// Streak milestone
posthog.capture('streak_milestone', {
  streak_days: 30,
  milestone_type: '30_day_streak',
})
```

**Monetization**:
```typescript
// Trial banner shown
posthog.capture('trial_banner_shown', {
  days_remaining: 2,
  ai_uses_today: 3,
})

// Upgrade button clicked
posthog.capture('upgrade_button_clicked', {
  source: 'trial_banner',  // or 'settings', 'paywall'
  trial_days_remaining: 2,
})

// Note: Trial conversion is tracked automatically via RevenueCat integration
```

### Event Properties Best Practices

**1. Use consistent naming**: snake_case for event names and properties

**2. Include context**: Add properties that help analysis
```typescript
posthog.capture('meal_logged', {
  // User context
  subscription_tier: 'free',
  days_since_signup: 14,
  total_meals_logged: 42,

  // Meal context
  meal_type: 'dinner',
  healthiness: 'moderate',
  confidence: 0.92,

  // Technical context
  platform: Platform.OS,
  app_version: '1.0.0',
})
```

**3. Avoid PII**: Never send sensitive data
```typescript
// ❌ BAD
posthog.capture('meal_logged', {
  user_email: 'john@example.com',  // PII!
  credit_card: '1234-5678-9012-3456',  // PII!
})

// ✅ GOOD
posthog.capture('meal_logged', {
  user_id: 'uuid-here',  // Already identified via posthog.identify()
  meal_id: 'meal-uuid',
})
```

**4. Use super properties for global context**

Super properties are included in every event automatically:

```typescript
// Set once on app init
posthog.register({
  app_version: '1.0.0',
  platform: Platform.OS,
  device_model: Device.modelName,
})

// Now every event includes these properties automatically
posthog.capture('meal_logged', { meal_type: 'breakfast' })
// Event will have: { meal_type: 'breakfast', app_version: '1.0.0', platform: 'ios', ... }
```

---

## Session Replay

Session replay records user sessions as wireframe animations (not pixel-perfect screenshots).

### Configuration

Already configured in `lib/posthog.ts`:
```typescript
sessionReplayConfig: {
  maskAllTextInputs: true,  // Hide user input
  maskAllImages: true,      // Hide food photos
  sampleRate: 0.10,         // Record 10% of sessions
}
```

### Conditional Replay (Record only error sessions)

```typescript
import { posthog } from '@/lib/posthog'

// Start replay only on error
function handleCriticalError(error: Error) {
  // Start recording session if not already recording
  posthog.startSessionRecording()

  // Capture error with session replay link
  posthog.capture('critical_error', {
    error_type: error.name,
    error_message: error.message,
    stack_trace: error.stack,
  })
}
```

### Privacy Best Practices

1. **Mask sensitive data**: Already configured to mask all text inputs and images
2. **Inform users**: Add to privacy policy: "We may record session replays for debugging"
3. **Respect opt-out**: Check user consent before enabling replay
4. **Sample wisely**: 2-10% sampling balances cost and coverage

---

## Error Tracking

PostHog automatically captures unhandled errors. You can also manually capture errors.

### Automatic Error Capture

Already enabled via SDK initialization.

### Manual Error Capture

```typescript
import { posthog } from '@/lib/posthog'

try {
  await uploadImageToSupabase(imageUri)
} catch (error) {
  // Capture error with context
  posthog.capture('$exception', {
    $exception_type: error.name,
    $exception_message: error.message,
    $exception_stack_trace: error.stack,
    // Custom context
    operation: 'image_upload',
    image_uri: imageUri,
    user_id: userId,
  })

  // Re-throw or handle
  throw error
}
```

### Error Grouping

PostHog groups errors by fingerprint. To customize grouping:

```typescript
posthog.capture('$exception', {
  $exception_type: 'ImageUploadError',
  $exception_message: error.message,
  $exception_fingerprint: ['image_upload', imageUri],  // Custom grouping
})
```

---

## Surveys

### In-App Surveys

PostHog surveys are configured in the PostHog dashboard, not in code.

**Survey Types**:
1. **NPS**: "How likely are you to recommend EatLens?" (0-10 scale)
2. **PMF**: "How disappointed would you be if EatLens shut down?" (Very, Somewhat, Not at all)
3. **Custom**: Open-ended questions

**Targeting**:
- Trigger after 10 meals logged
- Show to users with subscription_tier = 'free'
- Don't show if already responded

**Implementation**:
1. Go to PostHog dashboard → Surveys → Create survey
2. Set targeting rules (e.g., `total_meals_logged >= 10`)
3. Design survey UI
4. Survey automatically appears in app (PostHog SDK handles display)

**Dismissal**:
Users can dismiss surveys. PostHog tracks:
- `survey_shown`
- `survey_dismissed`
- `survey_completed`

---

## A/B Testing

### Create Experiment

1. **In PostHog Dashboard**:
   - Go to Experiments → Create experiment
   - Name: "Onboarding Flow Experiment"
   - Feature flag key: `onboarding_experiment`
   - Variants: `control`, `variant_3_steps`, `variant_5_steps`
   - Target audience: `onboarding_completed = false`
   - Primary metric: `onboarding_completed` (conversion rate)
   - Secondary metrics: `meal_logged`, `trial_started`

2. **In Code**:
```typescript
import { posthog } from '@/lib/posthog'

export default function OnboardingScreen() {
  const variant = posthog.getFeatureFlag('onboarding_experiment')

  if (variant === 'variant_3_steps') {
    return <ThreeStepOnboarding />
  } else if (variant === 'variant_5_steps') {
    return <FiveStepOnboarding />
  } else {
    return <ControlOnboarding />  // 'control'
  }
}
```

3. **Track Conversion**:
```typescript
// When user completes onboarding
posthog.capture('onboarding_completed', {
  variant: posthog.getFeatureFlag('onboarding_experiment'),
  steps_completed: stepCount,
})
```

### Experiment Best Practices

1. **Statistical significance**: Wait for 100+ conversions per variant
2. **Run time**: 1-2 weeks minimum for mobile apps
3. **One experiment at a time**: Don't stack experiments on same users
4. **Track secondary metrics**: Conversion isn't everything (check retention, engagement)

---

## RevenueCat Integration

### Setup

1. **In RevenueCat Dashboard**:
   - Go to Integrations → PostHog
   - Add PostHog Project API Key
   - Configure event mapping

2. **In Code** (set PostHog user ID in RevenueCat):
```typescript
import Purchases from 'react-native-purchases'
import { posthog } from '@/lib/posthog'

// After user login
await Purchases.setAttributes({
  $posthogUserId: posthog.getDistinctId(),  // Link RevenueCat user to PostHog user
})
```

### Events Automatically Tracked

RevenueCat sends these events to PostHog:
- `trial_started`: User begins trial
- `trial_converted`: Trial → Paid subscription
- `renewal`: Subscription renewed
- `cancellation`: User cancelled subscription
- `billing_issue`: Payment failed

### Revenue Properties

Each event includes:
- `revenue`: Amount in USD
- `product_id`: 'premium_monthly'
- `subscription_status`: 'active', 'expired', 'in_trial'

---

## Cost Optimization

### Free Tier Limits

- 1M events/month
- 5K session replays/month
- 1M feature flag requests/month
- 100K error events/month

### Strategies to Stay Under Limits

**1. Use local evaluation for feature flags**

Reduces flag requests by 80%:
```typescript
// Already configured in lib/posthog.ts
posthog.init({
  preloadFeatureFlags: true,
})
```

**2. Sample session replays**

Reduce from 10% to 2-5%:
```typescript
sessionReplayConfig: {
  sampleRate: 0.02,  // 2% of sessions
}
```

**3. Use anonymous events where possible**

Anonymous events cost 4x less:
```typescript
// Don't identify user for low-value events
posthog.capture('page_viewed', { page: 'home' })  // Anonymous

// Only identify for critical events
posthog.identify(userId, { email })
posthog.capture('meal_logged', { meal_type: 'breakfast' })  // Identified
```

**4. Set billing limits**

In PostHog dashboard → Billing → Set limits:
- Product Analytics: $50/month max
- Session Replay: $25/month max
- Feature Flags: $50/month max

When limit hit, PostHog pauses data collection (app continues with cached flags).

**5. Monitor usage**

Weekly check: PostHog dashboard → Usage & Billing → Current usage

---

## Troubleshooting

### Events Not Appearing

**Problem**: Events sent but don't show up in PostHog

**Solutions**:
1. Check API key: `console.log(process.env.EXPO_PUBLIC_POSTHOG_API_KEY)`
2. Enable debug mode: `posthog.init({ debug: true })`
3. Check network requests in dev tools
4. Flush events manually: `await posthog.flush()`
5. Wait 2-5 minutes (PostHog has slight delay)

### Feature Flags Not Working

**Problem**: `isFeatureEnabled()` returns undefined or wrong value

**Solutions**:
1. Ensure user is identified: `posthog.identify(userId)`
2. Wait for flags to load: `await posthog.reloadFeatureFlags()`
3. Check flag name matches dashboard exactly (case-sensitive)
4. Use local evaluation: `preloadFeatureFlags: true`
5. Inspect flags: `console.log(posthog.getAllFlags())`

### Session Replay Not Recording

**Problem**: No replays in PostHog dashboard

**Solutions**:
1. Check sampling rate: `sampleRate: 0.10` means 90% of sessions are NOT recorded
2. Ensure replay enabled: `enableSessionReplay: true`
3. iOS limitation: Some UI elements don't render in replay
4. Check privacy policy compliance (inform users about recording)

### High Costs

**Problem**: Exceeding free tier limits

**Solutions**:
1. Reduce session replay sampling: 10% → 2%
2. Use local evaluation for flags
3. Sample events: Only track 50% of low-value events
4. Check for event loops (events triggering events)
5. Set billing limits to hard-cap costs

### React Navigation v7 Autocapture Issue

**Problem**: Screens not tracked automatically

**Solution**: Manual screen tracking required (see React Native Setup section)

---

## Next Steps

1. ✅ Installation complete
2. ✅ React Native setup
3. ✅ Edge Functions setup
4. 📍 **You are here**: Configure LLM observability for Gemini
5. ⏭️ Set up feature flags
6. ⏭️ Create analytics dashboards (see Analytics Strategy.md)
7. ⏭️ Plan first A/B test

---

**This is a living document. Update as you discover new patterns or best practices.**
