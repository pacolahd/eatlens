# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 📝 Living Documentation Policy

**IMPORTANT: This file should be updated as the project evolves.**

- When adding or modifying features, update this file to reflect architectural changes
- Keep this file concise - detailed implementation guides are in `/docs`
- Update `/docs` files when implementing features (see `/docs/README.md` for policy)
- This is a living document that should stay synchronized with the codebase

---

## 🎯 Product Overview

**EatLens** is an AI-powered food journaling mobile app that helps users track their meals through photo analysis.

### Value Proposition
- Capture meals with camera
- AI analyzes photos using Gemini 2.0 Flash (ingredients, healthiness, meal type)
- Track eating patterns and streaks
- Get insights about nutrition habits
- Simple, fast, educational experience

### Business Model
- 7-day free trial with 5 AI analyses per day
- Premium: $4.99/month for unlimited AI analyses
- Target: Health-conscious users who want meal awareness without manual calorie counting

### Detailed Documentation
See `/docs/EatLens - Master Product Document.md` for complete product vision, timeline, and feature breakdown.

---

## 🛠️ Tech Stack

### Frontend
- **React Native 0.81.5** with **Expo SDK 54**
- **Expo Router ~6.0.14** - File-based routing with typed routes
- **Expo Dev Client** - Custom development builds (enables notifications & native modules)
- **NativeWind 4.2** - Tailwind CSS for React Native
- **Gluestack UI 3.x** - Pre-built component library
- **React Native Reanimated 4.1** - Animations
- **React Native Gesture Handler ~2.28.0** - Required for gestures

### State Management
- **TanStack Query** - Server state (meals, AI results, user data from Supabase)
- **Zustand** - Client state (auth, UI preferences, onboarding progress)
- **AsyncStorage** - Persistence layer for both

**Pattern**: Server data → TanStack Query, Client data → Zustand, Persistence → AsyncStorage

See `/docs/How TanStack Query, Zustand, and AsyncStorage Work Together.md` for complete architecture.

### Backend
- **Supabase** - Database (PostgreSQL 17), Auth, Storage, Edge Functions, Realtime, pg_cron
- **Gemini 2.0 Flash** - AI image analysis (via Supabase Edge Functions)
- **Expo Notifications** - Push and local notifications
- **Resend** - Transactional emails
- **PostHog** - Analytics and feature flags
- **RevenueCat** - Subscription management (iOS + Android)

### Package Management
- Uses **npm** (not Yarn)
- Always run `npx expo-doctor` after installing packages
- Use `npx expo install <package>` for Expo-compatible packages

---

## 📂 Project Structure

### Routing (Expo Router v6)
```
app/
├── _layout.tsx           # Root layout (GluestackUI, navigation themes)
├── index.tsx             # Home screen
├── modal.tsx             # Example modal
└── (tabs)/              # Tab navigation group
    ├── _layout.tsx
    ├── index.tsx
    ├── history.tsx
    └── insights.tsx
```

**Key Concepts**:
- File-based routing in `app/` directory
- `(folder)` = route groups (won't appear in URL)
- `_layout.tsx` = nested layouts
- `[param].tsx` = dynamic routes

### Components
```
components/
├── ui/                  # 50+ Gluestack UI components
│   ├── button/
│   ├── card/
│   └── ...
└── [shared components]
```

### Path Aliases
- `@/` - Root directory (e.g., `@/components/ui/button`)
- Configured in both `babel.config.js` and `tsconfig.json`

---

## 🎨 Styling System

### Dual Approach
1. **NativeWind v4** - Tailwind classes via `className` prop
2. **Gluestack UI** - Component library with theming

### Usage
```tsx
// NativeWind
<View className="bg-primary-500 p-4 rounded-lg" />

// Gluestack UI
import { Button } from '@/components/ui/button'
<Button className="bg-secondary-600" />
```

### Color System
- Uses CSS variables: `rgb(var(--color-primary-500)/<alpha-value>)`
- Defined in `tailwind.config.js` and `global.css`
- Dark mode via `class` strategy
- Theme switching in `app/_layout.tsx`

### Platform-Specific Styling
- Use `.web.tsx` or `.native.tsx` file extensions
- Example: `component.web.tsx` for web-specific implementation

---

## 🗄️ Database Architecture (Supabase)

### Core Tables
```sql
profiles             -- User data, trial info, streaks
meals                -- Meal records with AI analysis
ai_corrections       -- User feedback on AI results (for model improvement)
expo_push_tokens     -- Push notification device tokens
notification_log     -- Compliance audit trail for sent notifications
```

### Removed Tables (Replaced by PostHog)
The following tables were removed in favor of PostHog's superior analytics capabilities:
- ❌ `ai_usage` → PostHog LLM observability (automatic Gemini tracking)
- ❌ `feature_flags` → PostHog feature flags (remote control, gradual rollouts)
- ❌ `insights_cache` → PostHog dashboards (automatic caching, real-time)

This reduced database complexity by 60% while adding more powerful capabilities.

### Supabase MCP Tools
This project has Supabase MCP integration. Use these tools for database operations:
- `mcp__supabase__list_tables` - View database schema
- `mcp__supabase__execute_sql` - Run SQL queries
- `mcp__supabase__apply_migration` - Create migrations
- `mcp__supabase__get_advisors` - Check for security/performance issues

**Always run `mcp__supabase__get_advisors` after DDL changes to catch missing RLS policies.**

### Database Best Practices

**Security**:
- Row Level Security (RLS) enabled on all tables
- Separate policies for `select`, `insert`, `update`, `delete`
- Use `(select auth.uid())` in policies for performance
- Functions: Default to `SECURITY INVOKER`, set `search_path = ''`
- Use fully qualified names: `public.users` not `users`

**SQL Style**:
- Lowercase SQL keywords (`select`, `from`, `where`)
- snake_case for tables and columns
- Plural table names (`users`, `meals`)
- Singular column names (`user_id`, `created_at`)
- ISO 8601 dates
- Add comprehensive comments

**Example RLS Policy**:
```sql
-- Enable RLS
alter table public.meals enable row level security;

-- Select policy
create policy "users_select_own_meals"
  on public.meals for select
  to authenticated
  using (user_id = (select auth.uid()));

-- Index for performance
create index meals_user_id_idx on public.meals(user_id);
```

See Supabase documentation section below for complete guidelines.

---

## 📊 PostHog Analytics Architecture

### Overview
PostHog is our primary analytics, experimentation, and observability platform. It replaces custom analytics infrastructure with a comprehensive, production-ready solution.

### Architecture Pattern: "Dual Write"
```
App Event → Write to Supabase (source of truth) → Also send to PostHog (analytics)
```

**Principle**: Supabase for operational data, PostHog for analytics and insights.

### Core Capabilities

**1. LLM Observability** (Critical for EatLens)
- Automatic Gemini API tracking via PostHog wrapper
- Tracks: tokens (input/output), costs, latency, errors, success rate
- Replaces: `ai_usage` table entirely
- Dashboards: AI cost trends, error rates, latency percentiles

```typescript
// Supabase Edge Function
import { PostHogGeminiWrapper } from 'posthog-node'

const wrappedGemini = new PostHogGeminiWrapper(gemini, {
  posthog: posthogClient,
  sessionId: userId,
  metadata: { userId, mealId }
})

const response = await wrappedGemini.generateContent(prompt)
// Automatically creates $ai_generation event with full telemetry
```

**2. Feature Flags**
- Remote control features without code deploys
- Gradual rollouts: 0% → 10% → 50% → 100%
- User targeting by properties/cohorts
- A/B testing with statistical significance
- Local evaluation (fast, works offline)
- Kill switches for broken features

```typescript
// React Native App
const hasUnlimitedAI = posthog.isFeatureEnabled('unlimited_ai_analysis')
const variant = posthog.getFeatureFlag('onboarding_experiment')
```

**3. Product Analytics**
- Funnels: Signup → Onboarding → First Meal → Retention
- Retention analysis: Day 1, 7, 30 cohorts
- User paths: Actual navigation patterns
- Correlation analysis: What drives conversions?
- Lifecycle: New, Returning, Resurrecting, Dormant
- Stickiness: How often users return
- Trends: DAU/WAU/MAU, feature usage

**4. Session Replay** (10% sampling)
- Visual debugging of user sessions
- See exactly what user did before bug/error
- Network requests included
- Privacy: Wireframe rendering (can't see food images)

**5. Error Tracking**
- Automatic JavaScript/React Native crash capture
- Error grouping by fingerprint
- Session replay integration
- Stack traces and breadcrumbs

**6. Surveys**
- NPS (Net Promoter Score) after 10 meals
- PMF (Product-Market Fit) at Week 1
- Feature feedback surveys
- Churn exit surveys

**7. Experiments**
- Statistical A/B testing
- Bayesian + Frequentist engines
- Secondary metrics tracking
- Minimum 100 users/variant

### Key Events Tracked

**User Lifecycle**:
- `account_created` - Signup complete
- `onboarding_completed` - Finished onboarding flow
- `trial_started` - First meal logged
- `premium_upgraded` - Subscription activated

**Meal Logging**:
- `photo_captured` - User took photo
- `meal_logged` - Meal saved to database
- `ai_analysis_completed` - Gemini API success
- `ai_analysis_failed` - Gemini API error
- `ai_correction` - User edited AI results

**Engagement**:
- `ai_reasoning_expanded` - User viewed AI thought process
- `insights_tab_viewed` - User checked insights dashboard
- `streak_milestone` - 7, 30, 100 day streaks
- `notification_opened` - Push notification tapped

**Monetization**:
- `trial_banner_shown` - Trial expiry warning displayed
- `upgrade_button_clicked` - User initiated upgrade
- `trial_converted` - Trial → Premium (via RevenueCat integration)
- `subscription_renewed` - Monthly renewal
- `subscription_cancelled` - Churn

**Technical**:
- `$ai_generation` - Gemini API call (automatic)
- `$exception` - Error/crash (automatic)
- `$screen` - Screen view (automatic)

### PostHog + Supabase Integration

**What's in PostHog**:
- All user events and analytics
- AI API telemetry (tokens, costs, latency)
- Feature flags state
- Session replays
- Error tracking
- Survey responses

**What's in Supabase**:
- User profiles and authentication
- Meal records (images, AI analysis)
- User corrections (for ML training)
- Notification audit trail (compliance)
- Push notification tokens

**Data Flow Example**:
```typescript
// When user logs meal:
// 1. Save to Supabase (source of truth)
await supabase.from('meals').insert({ ... })

// 2. Send event to PostHog (analytics)
posthog.capture('meal_logged', {
  meal_type: 'breakfast',
  ai_success: true,
  healthiness: 'healthy',
  image_count: 2
})
```

### Cost Management

**Free Tier** (Sufficient for months/years):
- 1M events/month
- 5K session replays/month
- 1M feature flag requests/month
- 100K error events/month

**Optimization Strategies**:
- Use local evaluation for feature flags (reduces requests by 80%)
- Sample session replays (10% → 2-5% if needed)
- Use anonymous events where possible (4x cheaper)
- Set billing limits to prevent overages

**Expected Costs**:
- Pre-launch - Year 1: $0/month (free tier)
- 5K active users: $50-85/month (with optimization)

### Integration Setup

**React Native**:
```typescript
// app/_layout.tsx
import { PostHogProvider } from 'posthog-react-native'

export default function RootLayout() {
  return (
    <PostHogProvider client={posthog}>
      <App />
    </PostHogProvider>
  )
}
```

**PostHog Configuration** (`lib/posthog.ts`):
```typescript
import PostHog from 'posthog-react-native'

export const posthog = new PostHog(
  process.env.EXPO_PUBLIC_POSTHOG_API_KEY!,
  {
    host: 'https://us.i.posthog.com',
    captureAppLifecycleEvents: true,  // Renamed from captureNativeAppLifecycleEvents in v4
    enableSessionReplay: true,
    preloadFeatureFlags: true,
  }
)
```

**Supabase Edge Functions**:
```typescript
import { PostHog } from 'npm:posthog-node@^4.0.0'

const posthog = new PostHog(
  Deno.env.get('POSTHOG_API_KEY'),
  { host: 'https://us.i.posthog.com' }  // or 'https://eu.i.posthog.com' for EU
)
```

### RevenueCat Integration

PostHog has native RevenueCat integration that automatically syncs:
- Trial starts, conversions, renewals
- Subscription upgrades, downgrades, cancellations
- Revenue amounts (auto-converted to USD)

Setup: Configure webhook in RevenueCat dashboard → PostHog

### Documentation

For detailed implementation guides:
- `/docs/PostHog Integration Guide.md` - Setup, patterns, best practices
- `/docs/Analytics Strategy.md` - Key metrics, dashboards, alerts

---

## 🤖 AI Integration

### Architecture
```
Mobile App → Supabase Edge Function → Gemini 2.0 Flash → Response
```

### Image Analysis Flow
1. User captures photo (1-5 images supported)
2. Upload to Supabase Storage
3. Call Edge Function with image URL(s)
4. Edge Function sends to Gemini 2.0 Flash
5. Parse JSON response (ingredients, healthiness, reasoning, quality assessment)
6. Return to app and save to database

### AI Response Structure
```json
{
  "description": "Brief meal description",
  "meal_type": "breakfast|lunch|dinner|snack",
  "ingredients": ["ingredient1", "ingredient2"],
  "cuisine": "cuisine type",
  "healthiness": "very-healthy|healthy|moderate|indulgent|very-indulgent",
  "confidence": 0.85,
  "reasoning": {
    "ingredient_identification": "How ingredients were identified...",
    "nutritional_balance": "Analysis of nutritional balance...",
    "healthiness_factors": "Why this healthiness rating..."
  },
  "quality_assessment": {
    "is_food": true,
    "image_quality": "good|fair|poor",
    "quality_issues": ["lighting_too_dark", "image_blurry"],
    "improvement_suggestions": ["Try better lighting"]
  }
}
```

### Multiple Images Support
- Users can capture 1-5 photos per meal
- All images sent in ONE API call
- Different prompts for single vs multiple images
- Database stores `image_urls` array, `image_count`, `primary_image_url`

See `/docs/Multiple Images Support - Breakdown.md` for detailed flows.

### Error Handling
- Low confidence: Show warning, allow editing
- Poor quality: Suggest retaking, show tips
- Non-food: Friendly message, option to retry

See `/docs/AI Failure Handling System - Complete Design.md` for all 10 failure scenarios.

---

## 🔔 Notifications & Automation

### Push Notifications (Expo)
- **Local notifications** for meal reminders (scheduled on device)
- **Push notifications** for trials, streaks, engagement
- Tokens stored in `expo_push_tokens` table

### Email (Resend)
- Welcome emails
- Trial expiration warnings (Day 5, 6, 7)
- Weekly insights summaries
- Re-engagement campaigns

### Scheduled Jobs (Supabase pg_cron)
```sql
-- Daily at 9 AM: Check trial expirations
-- Daily at midnight: Reset daily counters
-- Monday 10 AM: Send weekly summaries
-- Sunday 2 AM: Cleanup orphaned images
```

### Database Triggers
- Auto-update meal counts on insert
- Check AI limits and send warnings
- Calculate streaks on meal log

See `/docs/Time-Based Features, Notifications, and Automation.md` for complete architecture.

---

## 📊 State Management Patterns

### When to Use Each Tool

**TanStack Query** (Server Data):
- ✅ Meals from database
- ✅ User profile
- ✅ AI analysis results
- ✅ Insights calculations
- ✅ Any CRUD operations with Supabase

**Zustand** (Client Data):
- ✅ Authentication state
- ✅ Onboarding progress
- ✅ UI preferences (theme, filters)
- ✅ Temporary/draft data
- ✅ App settings

**AsyncStorage** (Direct Use):
- ✅ Simple flags ("carousel_shown")
- ✅ One-time configuration
- ✅ Debug settings

### Data Flow Example
```typescript
// Server data (TanStack Query)
const { data: meals } = useMeals(userId)

// Client data (Zustand)
const { selectedFilter, setFilter } = useUIStore()

// Both displayed together
<MealHistory meals={meals} filter={selectedFilter} />
```

See `/docs/How TanStack Query, Zustand, and AsyncStorage Work Together.md` for complete patterns and examples.

---

## 🎯 Key Features

### 1. AI Thought Process
- Shows WHY AI made its conclusions
- Expandable section with reasoning
- Educational and builds trust
- See `/docs/Special Features Breakdown.md` - Feature 1

### 2. Basic Insights Dashboard
- Meal count, streaks, meal type breakdown
- Most active day, average healthiness
- Database-calculated, cached with TanStack Query
- See `/docs/Special Features Breakdown.md` - Feature 2

### 3. Smart Error Handling
- Detects low confidence, poor quality, non-food
- Contextual guidance and tips
- Retake option with helpful advice
- See `/docs/Special Features Breakdown.md` - Feature 3
- Also see `/docs/AI Failure Handling System - Complete Design.md`

### 4. Contextual Reminders
- Notifications personalized by streak status
- "Don't break your 5-day streak!"
- "Start fresh today!" if missed yesterday
- Database-driven, no AI cost
- See `/docs/Special Features Breakdown.md` - Feature 4

---

## 👤 User Flows

### Onboarding (7 Steps)
1. Welcome splash
2. Problem explanation
3. Goal selection
4. Notification opt-in
5. Camera tutorial
6. Trial explanation
7. Ready to start

Data saved progressively to Zustand, batch saved to Supabase at end. Resume capability if user exits mid-flow.

See `/docs/EatLens Onboarding Flow.md` for complete breakdown.

### Adding a Meal
1. Tap "Add Meal"
2. Choose: Take Photo | Choose from Gallery | Take Multiple
3. Capture/select image(s)
4. Preview and edit (crop, rotate)
5. Analyze with AI (upload → Edge Function → Gemini)
6. Review AI results (can edit)
7. Save meal to database
8. Update streak, daily count (Zustand)
9. Invalidate insights cache (TanStack Query)

See `/docs/Multiple Images Support - Breakdown.md` for detailed flows.

---

## 🔐 Authentication & Trial System

### Auth Architecture

**Production-ready authentication with comprehensive error handling:**

- **Auth Store** (`stores/authStore.ts`) - Zustand store for auth state with persistence
- **Auth Utilities** (`lib/auth.ts`) - signUp, signIn, signOut, getSession, getCurrentUser
- **Type-Safe Client** (`lib/supabase.ts`) - Supabase client with full Database types
- **Error Handling** - All auth errors converted to user-friendly messages
- **Session Persistence** - AsyncStorage with auto-refresh via Zustand persist middleware

**Auth State:**
```typescript
const user = useAuthStore((state) => state.user)
const session = useAuthStore((state) => state.session)
const loading = useAuthStore((state) => state.loading)
const error = useAuthStore((state) => state.error)
const signIn = useAuthStore((state) => state.signIn)
const signOut = useAuthStore((state) => state.signOut)
const clearError = useAuthStore((state) => state.clearError)
```

### Auth Flow

1. **Sign Up/Sign In** - Supabase Auth (email/password) with Zod validation
2. **Session Management** - Zustand authStore manages session state
3. **Persistence** - AsyncStorage stores session across app restarts (Zustand persist)
4. **Auto-Refresh** - Supabase automatically refreshes expired tokens
5. **Error Handling** - Errors displayed via `ErrorDisplay` component
6. **Type Safety** - Full TypeScript types + runtime Zod validation

### Trial Logic

- 7 days free trial, 5 AI analyses per day
- Trial starts on account creation (`trial_start_date` in profiles)
- Daily reset at midnight (pg_cron job calls `reset_daily_counters()`)
- In-app banner when 2 days remaining
- Email reminders Days 5, 6, 7 (via Resend)
- Trial expires → block AI analysis, prompt upgrade
- Database function `can_user_use_ai()` enforces limits

### Premium Upgrade

- RevenueCat for subscription management
- $4.99/month unlimited AI analyses
- Update `is_premium` flag in database
- Remove trial banner immediately (realtime subscription)
- PostHog tracks conversion events

### Type Safety

**Generated Types** (`lib/database.types.ts`):
```typescript
// Regenerate after schema changes
npm run types:generate
```

**Typed Supabase Client:**
```typescript
import { supabase } from '@/lib/supabase'
// Full type inference for all queries
const { data } = await supabase.from('profiles').select('*')
// data is typed as Profile[]
```

**Domain Types** (`types/index.ts`):
- Profile, Meal, AICorrection, ExpoPushToken, NotificationLog
- AppError, AuthResponse, ErrorSeverity
- MealType, Healthiness, NotificationType

See `/docs/Authentication & Error Handling Guide.md` for complete implementation patterns.

---

## 🔧 Error Handling & Network Architecture

### Error Handling System

**Comprehensive error handling with user-friendly messages:**

**Error Flow:**
```
Supabase Error → handleAuthError/handleSupabaseError → AppError → ErrorDisplay → Toast
```

**AppError Type:**
```typescript
interface AppError {
  code: string              // Machine-readable error code
  message: string           // Technical error message
  userMessage: string       // User-friendly message
  severity: 'info' | 'warning' | 'error' | 'fatal'
  retryable: boolean        // Can user retry?
  context?: Record<string, unknown>
  originalError?: Error
  timestamp: Date
}
```

**Error Utilities** (`lib/errors.ts`):
- `handleAuthError()` - Maps 30+ Supabase auth error codes to user messages
- `handleNetworkError()` - Handles network/timeout errors
- `handleSupabaseError()` - Generic handler for all Supabase operations
- `logError()` - Logs errors to PostHog for monitoring

**Error Messages Map:**
- `invalid_credentials` → "Incorrect email or password"
- `user_already_exists` → "An account with this email already exists"
- `NETWORK_OFFLINE` → "No internet connection. Please check your network"
- `over_request_rate_limit` → "Too many attempts. Please wait a moment"
- And 25+ more...

**Error Display:**
```typescript
import { ErrorDisplay } from '@/components/ErrorDisplay'

<ErrorDisplay error={error} onDismiss={clearError} />
```

### Network Monitoring

**Real-time connectivity awareness:**

**Network Store** (`stores/networkStore.ts`):
```typescript
const isOffline = useNetworkStore((state) => state.isOffline)
const isConnected = useNetworkStore((state) => state.isConnected)
const connectionType = useNetworkStore((state) => state.connectionType)
```

**Features:**
- Real-time network state monitoring via `@react-native-community/netinfo`
- PostHog event tracking for connectivity changes
- Automatic integration with TanStack Query (pauses queries when offline)
- Zustand store auto-initialized on app start

**Network Status Indicator:**
```typescript
import { NetworkStatusBar } from '@/components/NetworkStatusBar'

<NetworkStatusBar />  // Shows warning banner when offline
```

**Network-Aware Operations:**
```typescript
import { withNetworkCheck } from '@/lib/supabase-client'

await withNetworkCheck(
  () => supabase.from('profiles').select('*'),
  'This action requires an internet connection'
)
```

### Retry Logic with TanStack Query

**Query Client Configuration** (`lib/query-client.ts`):

**Exponential Backoff:**
- Attempt 1: 1 second delay
- Attempt 2: 2 seconds delay
- Attempt 3: 4 seconds delay
- Max 3 retries for network/server errors

**Retry Strategy:**
- ✅ Retry: Network errors, 500+ server errors
- ❌ Don't Retry: Auth errors, 400-499 client errors
- ⏱️ Timeout: 30 seconds max delay

**Cache Management:**
- Stale time: 5 minutes (data considered fresh)
- GC time: 10 minutes (cache cleanup)
- Refetch on reconnect: Enabled
- Network mode: Online only (no offline fetching)

**Example Query Hook:**
```typescript
import { useQuery } from '@tanstack/react-query'
import { handleSupabaseError } from '@/lib/errors'

export function useProfile(userId: string | null) {
  return useQuery({
    queryKey: ['profile', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (error) throw handleSupabaseError(error, 'fetch_profile')
      return data  // Fully typed as Profile
    },
    enabled: !!userId,
  })
}
```

### UI Components

**ErrorDisplay** (`components/ErrorDisplay.tsx`):
- Toast-based error notifications
- Auto-dismiss after 5 seconds (except fatal errors)
- Shows retry hint for retryable errors
- Severity-based styling (info, warning, error)

**LoadingOverlay** (`components/LoadingOverlay.tsx`):
- Centered spinner with custom message
- Consistent loading state across app
- Blocks interaction during loading

**NetworkStatusBar** (`components/NetworkStatusBar.tsx`):
- Warning banner when offline
- Auto-hides when online
- Uses Gluestack Alert component

### PostHog Error Tracking

**All errors automatically tracked:**
```typescript
posthog.capture('auth_error', {
  error_code: 'invalid_credentials',
  status_code: 401,
  retryable: false,
  severity: 'warning'
})

posthog.capture('network_error', {
  error_code: 'NETWORK_TIMEOUT',
  error_message: 'Request timed out'
})

posthog.capture('mutation_error', {
  error_code: 'SUPABASE_ERROR',
  operation: 'update_profile'
})
```

**Benefits:**
- Monitor error rates in real-time
- Identify problematic error codes
- Track retry success rates
- Correlate errors with user cohorts

---

## 🗄️ State Management with Zustand

### Architecture Overview

**4 Zustand Stores for Client State:**

1. **Auth Store** (`stores/authStore.ts`) - Authentication state
2. **Network Store** (`stores/networkStore.ts`) - Network connectivity
3. **UI Store** (`stores/uiStore.ts`) - UI preferences (theme, filters, sort)
4. **Onboarding Store** (`stores/onboardingStore.ts`) - Onboarding progress

**Zustand + TanStack Query Pattern:**
- **Zustand** = Client state (auth, UI, onboarding)
- **TanStack Query** = Server state (meals, profiles from Supabase)
- **AsyncStorage** = Persistence for both

### Auth Store

**State:**
```typescript
interface AuthState {
  user: User | null
  session: Session | null
  loading: boolean
  error: AppError | null
  initialized: boolean
}
```

**Actions:**
```typescript
const signIn = useAuthStore((state) => state.signIn)
const signUp = useAuthStore((state) => state.signUp)
const signOut = useAuthStore((state) => state.signOut)
const clearError = useAuthStore((state) => state.clearError)
const initializeAuth = useAuthStore((state) => state.initializeAuth)
```

**Features:**
- Persisted to AsyncStorage (user, session)
- Auto-initialized on app start with `initializeAuth()`
- Supabase auth state listener for real-time updates
- Error handling integrated with `handleAuthError()`

**Usage:**
```typescript
import { useAuthStore } from '@/stores/authStore'

// Select specific state (optimal re-renders)
const user = useAuthStore((state) => state.user)
const loading = useAuthStore((state) => state.loading)

// Actions
const { signIn, signOut } = useAuthStore((state) => ({
  signIn: state.signIn,
  signOut: state.signOut,
}))

// Use in component
await signIn('email@example.com', 'password')
```

### Network Store

**State:**
```typescript
interface NetworkState {
  isConnected: boolean
  isInternetReachable: boolean | null
  connectionType: string | null
  isOffline: boolean
  initialized: boolean
}
```

**Features:**
- Auto-initialized with NetInfo listener on app start
- PostHog tracking for connectivity changes
- No persistence needed (real-time state)

**Usage:**
```typescript
const isOffline = useNetworkStore((state) => state.isOffline)
const connectionType = useNetworkStore((state) => state.connectionType)
```

### UI Store

**State:**
```typescript
interface UIState {
  colorMode: 'light' | 'dark'
  selectedHealthinessFilter: Healthiness | 'all'
  selectedMealTypeFilter: MealType | 'all'
  sortBy: 'recent' | 'healthiest' | 'least_healthy'
}
```

**Actions:**
```typescript
const toggleColorMode = useUIStore((state) => state.toggleColorMode)
const setHealthinessFilter = useUIStore((state) => state.setHealthinessFilter)
const setMealTypeFilter = useUIStore((state) => state.setMealTypeFilter)
const setSortBy = useUIStore((state) => state.setSortBy)
const resetFilters = useUIStore((state) => state.resetFilters)
```

**Features:**
- Fully persisted to AsyncStorage
- Used in `app/_layout.tsx` for theme management
- Used in history/insights screens for filters

**Important Note on Filters:**
- Healthiness and meal type filters use **existing meal data** (meals already have `healthiness` and `meal_type` fields)
- No new data collection required - these are UI convenience features
- Filter meals that have already been analyzed by AI
- Sort options also use existing meal data

**Usage:**
```typescript
const colorMode = useUIStore((state) => state.colorMode)
const toggleColorMode = useUIStore((state) => state.toggleColorMode)

<Fab onPress={toggleColorMode}>
  <FabIcon as={colorMode === 'dark' ? MoonIcon : SunIcon} />
</Fab>

// Filter meals by healthiness
const healthinessFilter = useUIStore((state) => state.selectedHealthinessFilter)
const setHealthinessFilter = useUIStore((state) => state.setHealthinessFilter)

<Button onPress={() => setHealthinessFilter('healthy')}>
  Show Healthy Meals
</Button>

// Sort meals
const sortBy = useUIStore((state) => state.sortBy)
const setSortBy = useUIStore((state) => state.setSortBy)

<Button onPress={() => setSortBy('healthiest')}>
  Sort by Healthiest
</Button>
```

### Onboarding Store

**State:**
```typescript
interface OnboardingState {
  completed: boolean
  currentStep: OnboardingStep  // 'welcome' | 'goals' | 'notifications' | 'complete'
  selectedGoals: HealthGoal[]   // Generic motivational goals (0-2 optional)
  notificationsEnabled: boolean
}

// Health Goals (Generic Motivational - as documented)
type HealthGoal =
  | 'build_healthier_habits'    // 🥗 Build healthier eating habits
  | 'understand_patterns'       // 📊 Understand my eating patterns
  | 'stay_consistent'           // ✓ Stay consistent with journaling
  | 'be_mindful'                // 🧘 Be more mindful about food
  | 'track_visually'            // 📸 Track what I eat visually
```

**Actions:**
```typescript
const nextStep = useOnboardingStore((state) => state.nextStep)
const previousStep = useOnboardingStore((state) => state.previousStep)
const toggleGoal = useOnboardingStore((state) => state.toggleGoal)
const setNotificationsEnabled = useOnboardingStore((state) => state.setNotificationsEnabled)
const completeOnboarding = useOnboardingStore((state) => state.completeOnboarding)
const resetOnboarding = useOnboardingStore((state) => state.resetOnboarding)
```

**Features:**
- Fully persisted to AsyncStorage (resume mid-onboarding)
- 4-step flow: welcome → goals → notifications → complete
- Goals are optional (0-2 selections, not required)
- Data saved progressively, batch saved to Supabase at end

**Usage:**
```typescript
const currentStep = useOnboardingStore((state) => state.currentStep)
const selectedGoals = useOnboardingStore((state) => state.selectedGoals)
const toggleGoal = useOnboardingStore((state) => state.toggleGoal)

<Checkbox
  checked={selectedGoals.includes('build_healthier_habits')}
  onPress={() => toggleGoal('build_healthier_habits')}
>
  🥗 Build healthier eating habits
</Checkbox>

// Complete onboarding with validation (goals are optional 0-2)
const result = completeOnboardingSchema.safeParse({
  selectedGoals,
  notificationsEnabled,
})

if (result.success) {
  await saveToSupabase(result.data)
  completeOnboarding()
}
```

### Zustand Best Practices

**1. Selector Pattern (Optimal Re-renders):**
```typescript
// ✅ Good - only re-renders when user changes
const user = useAuthStore((state) => state.user)

// ❌ Bad - re-renders on any state change
const { user } = useAuthStore()
```

**2. Actions with Error Handling:**
```typescript
// All store actions should handle errors
signIn: async (email: string, password: string) => {
  try {
    set({ loading: true, error: null })
    const { user, session } = await authSignIn(email, password)
    set({ user, session, loading: false })
  } catch (error) {
    const appError = handleAuthError(error, 'sign_in')
    set({ error: appError, loading: false })
    throw appError
  }
}
```

**3. Persist Middleware:**
```typescript
export const useUIStore = create<UIStore>()(
  persist(
    (set, get) => ({ /* store implementation */ }),
    {
      name: 'ui-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
)
```

---

## ✅ Runtime Validation with Zod

### Architecture Overview

**Validation Strategy:**
- **TypeScript** = Compile-time type checking (disappears at runtime)
- **Zod** = Runtime validation (actual JS validation code)

**Use Cases:**
1. **Form Validation** - Sign up, sign in, onboarding, settings
2. **AI Response Validation** - Catch malformed Gemini API responses
3. **Environment Validation** - Fail fast on misconfigured env vars
4. **Database Write Validation** - Optional, lower priority

### Folder Structure

```
zod_validators/
├── env.validators.ts         # Environment variables
├── auth.validators.ts        # Auth forms (sign up, sign in)
├── onboarding.validators.ts  # Onboarding steps
└── aiResponse.validators.ts  # Gemini AI responses
```

### Auth Validators

**Sign In:**
```typescript
import { signInSchema } from '@/zod_validators/auth.validators'

const result = signInSchema.safeParse({ email, password })
if (!result.success) {
  // Show validation errors
  const error = handleValidationError(result.error, 'sign_in')
  return
}

// Proceed with sign in
await signIn(result.data.email, result.data.password)
```

**Sign Up:**
```typescript
import { signUpSchema } from '@/zod_validators/auth.validators'

const result = signUpSchema.safeParse({
  email,
  password,
  confirmPassword,
  fullName,
})

if (!result.success) {
  const error = handleValidationError(result.error, 'sign_up')
  return
}

// Password requirements enforced by schema:
// - At least 8 characters
// - One uppercase letter
// - One lowercase letter
// - One number
```

### Onboarding Validators

**Goals Step (0-2 Optional):**
```typescript
import { goalsStepSchema } from '@/zod_validators/onboarding.validators'

const result = goalsStepSchema.safeParse({ selectedGoals })
if (!result.success) {
  // "Please select no more than 2 goals"
  // Note: Goals are optional (0-2), so no minimum required
}

// Example goals:
// - build_healthier_habits
// - understand_patterns
// - stay_consistent
// - be_mindful
// - track_visually
```

**Complete Onboarding:**
```typescript
import { completeOnboardingSchema } from '@/zod_validators/onboarding.validators'

// Validate all onboarding data before saving to Supabase
// Goals are optional (0-2), notifications required
const result = completeOnboardingSchema.safeParse({
  selectedGoals,        // Optional array (0-2 generic motivational goals)
  notificationsEnabled, // Required boolean
})

if (result.success) {
  await saveToSupabase(result.data)
}
```

### AI Response Validator

**Validate Gemini API Response:**
```typescript
import { validateAIResponse } from '@/zod_validators/aiResponse.validators'

// In Edge Function after parsing Gemini JSON
try {
  const validatedResponse = validateAIResponse(parsedJSON)
  // Safe to use - all required fields present and valid
  return validatedResponse
} catch (error) {
  // Malformed response - missing fields, invalid types, etc.
  console.error('AI response validation failed:', error.message)
  throw new Error('Invalid AI response structure')
}
```

**Schema validates:**
- `description` (10-500 characters)
- `meal_type` (enum: breakfast, lunch, dinner, snack)
- `ingredients` (array of strings, 1-50 items)
- `cuisine` (string or null)
- `healthiness` (enum: very-healthy → very-indulgent)
- `confidence` (number 0-1)
- `reasoning` (all fields min 10 chars)
- `quality_assessment` (is_food, image_quality, issues, suggestions)

### Environment Validator

**Validate at App Startup:**
```typescript
import { validateEnv } from '@/zod_validators/env.validators'

// In app/_layout.tsx or before Supabase client initialization
try {
  const env = validateEnv()
  // All required env vars present and valid
} catch (error) {
  // Missing or invalid env vars - app will not start
  console.error(error.message)
  throw error
}
```

**Validates:**
- `EXPO_PUBLIC_SUPABASE_URL` (must be valid URL)
- `EXPO_PUBLIC_SUPABASE_ANON_KEY` (required)
- `EXPO_PUBLIC_POSTHOG_API_KEY` (required)
- `EXPO_PUBLIC_POSTHOG_HOST` (must be valid URL)

### Error Handling for Zod

**handleValidationError** (`lib/errors.ts`):
```typescript
import { handleValidationError, isValidationError } from '@/lib/errors'

try {
  const result = signUpSchema.parse(formData)
} catch (error) {
  if (isValidationError(error)) {
    const appError = handleValidationError(error, 'sign_up')
    // appError.userMessage = "email: Please enter a valid email address"
    // appError.severity = 'warning'
    // appError.retryable = false
  }
}
```

**Features:**
- Converts Zod errors to AppError format
- Shows first validation error to user
- Logs all errors to PostHog
- Sets `retryable: false` (requires user action)
- Severity: `warning` (user input issue, not system error)

### Zod Best Practices

**1. Use safeParse() for User Input:**
```typescript
// ✅ Good - graceful error handling
const result = schema.safeParse(userInput)
if (!result.success) {
  handleValidationError(result.error)
  return
}

// ❌ Bad - throws exception
const validated = schema.parse(userInput)
```

**2. Use parse() for Internal Validation:**
```typescript
// ✅ Good - fail fast on internal data issues
const validated = aiResponseSchema.parse(geminiResponse)
```

**3. Refine for Cross-Field Validation:**
```typescript
const signUpSchema = z.object({
  password: z.string(),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
})
```

---

## 📦 Development Commands

### Running the App

**For Development with Expo Go:**
- `npm start` - Start Expo dev server
- Scan QR code in Expo Go app

**For Development Build (Recommended - Full Features):**
- `npx expo run:ios` - Build & run on iOS simulator/device
- `npx expo run:android` - Build & run on Android emulator/device
- `npx expo start --dev-client` - Start dev server for development build

**Important:** Use development builds to test features that don't work in Expo Go (notifications, custom native modules). See `/docs/Development Build Strategy.md` for full details.

### Building
- `npm run build` - Export web build to `dist/`
- `npx expo-doctor` - Health check

### Testing
- `npm test` - Run Jest tests

### Type Generation
- `npm run types:generate` - Regenerate database types from Supabase
  - **Run this after** any database schema changes (new tables, columns, etc.)
  - Outputs to `lib/database.types.ts`
  - Requires Supabase MCP or CLI configured

---

## 🎨 Styling Guidelines

### NativeWind
```tsx
<View className="bg-primary-500 p-4 rounded-lg dark:bg-primary-700" />
```

### Dark Mode
```tsx
import { useColorScheme } from 'nativewind'
const { colorScheme, setColorScheme } = useColorScheme()
setColorScheme('dark') // or 'light'
```

### Custom Colors
Add to both `tailwind.config.js` AND corresponding CSS variables in `global.css`

---

## 🧪 TypeScript

### Configuration
- **Strict mode enabled** - Full type safety enforced
- **Path aliases**: `@/` maps to root directory
- **Expo Router** generates typed routes in `.expo/types/`

### Database Types

**Generated from Supabase Schema:**
```bash
npm run types:generate
# or
mcp__supabase__generate_typescript_types
```

**File Structure:**
```
lib/
├── database.types.ts      # Generated: Database, Tables, Enums
└── supabase.ts            # Typed client: createClient<Database>()

types/
└── index.ts               # Domain types: Profile, Meal, AppError, etc.
```

**Type Inference:**
```typescript
// Supabase queries are fully typed
const { data } = await supabase
  .from('profiles')
  .select('*')
  .eq('id', userId)
  .single()
// data is typed as Profile

// Domain types
import type { Profile, Meal, AppError } from '@/types'
```

### Error Types

**AppError Structure:**
```typescript
interface AppError {
  code: string              // 'invalid_credentials', 'NETWORK_OFFLINE', etc.
  message: string           // Technical message
  userMessage: string       // User-friendly message
  severity: ErrorSeverity   // 'info' | 'warning' | 'error' | 'fatal'
  retryable: boolean
  context?: Record<string, unknown>
  originalError?: Error
  timestamp: Date
}
```

### When to Regenerate Types

**Run `npm run types:generate` after:**
- Adding/removing database tables
- Adding/removing columns
- Changing column types
- Adding/removing database functions
- Modifying RLS policies (if they affect return types)

---

## 📈 Analytics (PostHog)

See **PostHog Analytics Architecture** section above for comprehensive documentation on:
- LLM observability (automatic Gemini tracking)
- Feature flags and A/B testing
- Product analytics (funnels, retention, user paths)
- Session replay and error tracking
- All tracked events and implementation patterns

---

## 🔍 Common Tasks

### Adding a New Route
1. Create file in `app/` directory
2. Follow Expo Router conventions
3. Use TypeScript for type safety

### Creating a UI Component
1. Check `components/ui/` for existing components
2. Import: `import { Button } from '@/components/ui/button'`
3. Use NativeWind for custom styling

### Database Migration
1. Use `mcp__supabase__apply_migration` tool
2. Name: snake_case (e.g., `create_meals_table`)
3. Include RLS policies
4. Run `mcp__supabase__get_advisors` after to check for issues

### Adding an Edge Function
1. Create in Supabase dashboard or via MCP
2. Use Deno/TypeScript
3. Call from app via `supabase.functions.invoke()`

---

## 📚 Detailed Documentation

For implementation details, see `/docs`:

- **Product & Architecture**: `EatLens - Master Product Document.md`
- **State Management**: `How TanStack Query, Zustand, and AsyncStorage Work Together.md`
- **PostHog Integration**: `PostHog Integration Guide.md` ← Setup, patterns, best practices
- **Analytics Strategy**: `Analytics Strategy.md` ← Key metrics, dashboards, alerts
- **Onboarding**: `EatLens Onboarding Flow.md`
- **Multiple Images**: `Multiple Images Support - Breakdown.md`
- **AI Error Handling**: `AI Failure Handling System - Complete Design.md`
- **Special Features**: `Special Features Breakdown.md`
- **Notifications**: `Time-Based Features, Notifications, and Automation.md`

---

## 🚀 Supabase Best Practices Reference

### Functions
- Default to `SECURITY INVOKER`
- Always set `search_path = ''`
- Use fully qualified object names (`public.users`)
- Prefer `IMMUTABLE` or `STABLE` for optimization

### SQL Style
- Lowercase keywords (`select`, `from`, `where`)
- snake_case naming
- Plural tables, singular columns
- ISO 8601 dates
- Comprehensive comments

### RLS Policies
- Separate policies for each operation (select, insert, update, delete)
- Naming: `table_operation_description` (e.g., `meals_select_own`)
- Use `(select auth.uid())` for performance
- Index columns used in policies
- Prefer permissive over restrictive

### Migrations
- Descriptive snake_case names
- Include indexes for foreign keys and frequent queries
- Add appropriate constraints
- Document complex logic

---

## ⚙️ Configuration Files

- **babel.config.js**: Expo preset, NativeWind, path aliases, worklets
- **metro.config.js**: Expo default + NativeWind Metro plugin
- **tailwind.config.js**: Custom color scales, dark mode
- **app.json**: Expo Router, New Architecture enabled, typed routes
- **tsconfig.json**: Strict mode, path aliases

---

## 🔍 Quick Reference

### Authentication

**Use Auth Hook:**
```typescript
import { useAuth } from '@/contexts/AuthContext'

const { user, session, loading, error, signOut, clearError } = useAuth()
```

**Sign Up/Sign In:**
```typescript
import { signUp, signIn } from '@/lib/auth'

const { user, error } = await signIn(email, password)
if (error) {
  // Handle error with ErrorDisplay
}
```

**Display Auth Errors:**
```typescript
import { ErrorDisplay } from '@/components/ErrorDisplay'

<ErrorDisplay error={error} onDismiss={clearError} />
```

### Network Status

**Check Connectivity:**
```typescript
import { useNetwork } from '@/contexts/NetworkContext'

const { isOffline, isConnected, connectionType } = useNetwork()

if (isOffline) {
  // Show offline message
}
```

**Show Offline Indicator:**
```typescript
import { NetworkStatusBar } from '@/components/NetworkStatusBar'

<NetworkStatusBar />  // Auto-hides when online
```

### Data Fetching

**Create Query Hook:**
```typescript
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { handleSupabaseError } from '@/lib/errors'

export function useProfile(userId: string | null) {
  return useQuery({
    queryKey: ['profile', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (error) throw handleSupabaseError(error, 'fetch_profile')
      return data  // Fully typed as Profile
    },
    enabled: !!userId,
  })
}
```

**Use Query in Component:**
```typescript
const { data: profile, isLoading, error } = useProfile(user?.id)

if (isLoading) return <LoadingOverlay message="Loading profile..." />
if (error) return <ErrorDisplay error={error} />
// Use profile data
```

### Loading States

**Show Loading Overlay:**
```typescript
import { LoadingOverlay } from '@/components/LoadingOverlay'

if (loading) {
  return <LoadingOverlay message="Signing you in..." />
}
```

### Type Generation

**Regenerate Database Types:**
```bash
npm run types:generate
```

**When to Run:**
- After adding/removing tables
- After modifying columns
- After schema migrations

### Error Handling

**Handle Errors Gracefully:**
```typescript
import { handleAuthError, handleSupabaseError } from '@/lib/errors'

try {
  const { error } = await supabase.auth.signIn({ email, password })
  if (error) {
    const appError = handleAuthError(error)
    setError(appError)  // Display with ErrorDisplay
  }
} catch (err) {
  const appError = handleSupabaseError(err, 'sign_in')
  setError(appError)
}
```

### Network-Aware Operations

**Check Network Before Action:**
```typescript
import { withNetworkCheck } from '@/lib/supabase-client'

await withNetworkCheck(
  () => supabase.from('meals').insert(meal),
  'Cannot save meal while offline'
)
```

### File Structure Reference

```
lib/
├── database.types.ts      # Generated Supabase types
├── supabase.ts            # Typed Supabase client
├── auth.ts                # Auth utilities
├── errors.ts              # Error handling
├── query-client.ts        # TanStack Query config
└── supabase-client.ts     # Network wrapper

types/
└── index.ts               # Domain types

contexts/
├── AuthContext.tsx        # Auth state
└── NetworkContext.tsx     # Network state

components/
├── ErrorDisplay.tsx       # Error toasts
├── LoadingOverlay.tsx     # Loading states
└── NetworkStatusBar.tsx   # Offline indicator

hooks/
└── useProfile.ts          # Example query hook
```

---

## 🎯 Success Metrics

- User completes onboarding: >80%
- Daily active users with streaks: >40%
- Trial to paid conversion: >15%
- AI analysis confidence: >0.7 average
- Users expand AI reasoning: >40%
- Insights tab engagement: >60% weekly

---

## 💡 Development Philosophy

1. **User-first**: Fast, simple, educational experience
2. **Data quality**: Build trust through transparency (AI reasoning)
3. **Engagement**: Gamification (streaks), personalization (contextual notifications)
4. **Sustainability**: Low costs, scalable architecture
5. **Documentation**: Keep CLAUDE.md and `/docs` updated as project evolves

---

**Remember**: This is a living document. Update it when making architectural changes or discovering better patterns. Future Claude Code sessions depend on accurate documentation.
