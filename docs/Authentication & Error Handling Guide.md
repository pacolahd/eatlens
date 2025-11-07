# Authentication & Error Handling Guide

**Complete implementation reference for EatLens production-ready authentication system**

Last Updated: 2025-01-07

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [TypeScript Types](#typescript-types)
3. [Authentication Patterns](#authentication-patterns)
4. [Error Handling](#error-handling)
5. [Network Awareness](#network-awareness)
6. [Data Fetching with TanStack Query](#data-fetching-with-tanstack-query)
7. [UI Components](#ui-components)
8. [Best Practices](#best-practices)
9. [Common Patterns & Examples](#common-patterns--examples)
10. [Troubleshooting](#troubleshooting)

---

## Architecture Overview

### Three-Layer Auth System

```
┌─────────────────────────────────────────┐
│  AuthContext (React Context)            │
│  - Manages session state                │
│  - Provides useAuth() hook              │
│  - Handles error state                  │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│  Auth Utilities (lib/auth.ts)           │
│  - signUp(), signIn(), signOut()        │
│  - getSession(), getCurrentUser()       │
│  - resetPassword(), updatePassword()    │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│  Supabase Client (lib/supabase.ts)      │
│  - Type-safe client with Database types │
│  - AsyncStorage persistence             │
│  - Auto token refresh                   │
└─────────────────────────────────────────┘
```

### Error Handling Flow

```
Supabase Error
     ↓
handleAuthError() / handleSupabaseError()
     ↓
AppError (structured error object)
     ↓
ErrorDisplay component
     ↓
Toast notification (user-friendly message)
```

### Type Safety

All database operations are fully typed using generated types:

```typescript
// Database types generated from Supabase schema
lib/database.types.ts

// Typed Supabase client
const supabase = createClient<Database>(url, key)

// Full type inference
const { data } = await supabase.from('profiles').select('*')
// data is typed as Profile[]
```

---

## TypeScript Types

### Generating Database Types

**Command:**
```bash
npm run types:generate
```

**What it does:**
- Connects to Supabase project
- Reads database schema (tables, columns, functions)
- Generates TypeScript types
- Outputs to `lib/database.types.ts`

**When to run:**
- After creating/dropping tables
- After adding/removing/modifying columns
- After changing column types
- After adding database functions
- After modifying enums

### Database Types Structure

```typescript
// lib/database.types.ts (generated)
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: { /* all columns */ }
        Insert: { /* required + optional columns for insert */ }
        Update: { /* all optional columns for update */ }
      }
      // ... other tables
    }
    Functions: {
      can_user_use_ai: {
        Args: { user_uuid: string }
        Returns: boolean
      }
      // ... other functions
    }
  }
}
```

### Domain Types

```typescript
// types/index.ts
import type { Database } from '@/lib/database.types'

// Table types
export type Profile = Database['public']['Tables']['profiles']['Row']
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert']
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update']

export type Meal = Database['public']['Tables']['meals']['Row']
export type MealInsert = Database['public']['Tables']['meals']['Insert']
export type MealUpdate = Database['public']['Tables']['meals']['Update']

// Error types
export type ErrorSeverity = 'info' | 'warning' | 'error' | 'fatal'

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

// Auth types
export interface AuthResponse {
  user: User | null
  session: Session | null
  error: AuthError | null
}
```

---

## Authentication Patterns

### Using the Auth Hook

```typescript
import { useAuth } from '@/contexts/AuthContext'

function MyComponent() {
  const {
    user,          // Current user object (null if not signed in)
    session,       // Current session (null if not signed in)
    loading,       // true during initial session check
    error,         // AppError | null
    signOut,       // async function to sign out
    clearError,    // function to clear error state
  } = useAuth()

  if (loading) return <LoadingOverlay />
  if (!user) return <SignInScreen />

  return <AuthenticatedApp />
}
```

### Sign Up

```typescript
import { signUp } from '@/lib/auth'
import { handleAuthError } from '@/lib/errors'
import { useState } from 'react'

function SignUpScreen() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<AppError | null>(null)

  const handleSignUp = async (email: string, password: string, fullName: string) => {
    try {
      setLoading(true)
      setError(null)

      const { user, error: authError } = await signUp(email, password, fullName)

      if (authError) {
        const appError = handleAuthError(authError)
        setError(appError)
        return
      }

      // Success - user is now signed in
      // AuthContext will automatically update
    } catch (err) {
      const appError = handleAuthError(err as Error)
      setError(appError)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <ErrorDisplay error={error} onDismiss={() => setError(null)} />
      {/* Your sign up form */}
    </>
  )
}
```

### Sign In

```typescript
import { signIn } from '@/lib/auth'
import { handleAuthError } from '@/lib/errors'

const handleSignIn = async (email: string, password: string) => {
  try {
    setLoading(true)
    setError(null)

    const { user, error: authError } = await signIn(email, password)

    if (authError) {
      const appError = handleAuthError(authError)
      setError(appError)
      return
    }

    // Success - navigate or let AuthContext handle it
  } catch (err) {
    const appError = handleAuthError(err as Error)
    setError(appError)
  } finally {
    setLoading(false)
  }
}
```

### Sign Out

```typescript
import { useAuth } from '@/contexts/AuthContext'

function ProfileScreen() {
  const { signOut } = useAuth()
  const [loading, setLoading] = useState(false)

  const handleSignOut = async () => {
    try {
      setLoading(true)
      await signOut()
      // AuthContext will clear user/session automatically
    } catch (error) {
      // Error is already handled by AuthContext
      // Display with ErrorDisplay if needed
    } finally {
      setLoading(false)
    }
  }

  return <Button onPress={handleSignOut}>Sign Out</Button>
}
```

### Password Reset

```typescript
import { resetPassword } from '@/lib/auth'
import { handleAuthError } from '@/lib/errors'

const handleResetPassword = async (email: string) => {
  try {
    setLoading(true)
    setError(null)

    const { error } = await resetPassword(email)

    if (error) {
      const appError = handleAuthError(error)
      setError(appError)
      return
    }

    // Show success message
    Alert.alert(
      'Check your email',
      'We sent you a password reset link'
    )
  } catch (err) {
    const appError = handleAuthError(err as Error)
    setError(appError)
  } finally {
    setLoading(false)
  }
}
```

---

## Error Handling

### Error Utilities

**Location:** `lib/errors.ts`

#### handleAuthError()

Converts Supabase auth errors to user-friendly AppError objects.

```typescript
import { handleAuthError } from '@/lib/errors'

try {
  const { error } = await supabase.auth.signIn({ email, password })
  if (error) {
    const appError = handleAuthError(error)
    // appError.userMessage = "Incorrect email or password"
    setError(appError)
  }
} catch (err) {
  const appError = handleAuthError(err as Error)
  setError(appError)
}
```

**Error Code Mapping:**

| Supabase Error Code | User Message |
|---------------------|--------------|
| `invalid_credentials` | "Incorrect email or password" |
| `user_already_exists` | "An account with this email already exists" |
| `weak_password` | "Password must be at least 6 characters" |
| `session_not_found` | "Your session has expired. Please sign in again" |
| `over_request_rate_limit` | "Too many attempts. Please wait a moment" |
| And 25+ more... | |

#### handleNetworkError()

Handles network and timeout errors.

```typescript
import { handleNetworkError } from '@/lib/errors'

try {
  // Network operation
} catch (err) {
  if (err.message.includes('fetch') || err.message.includes('network')) {
    const appError = handleNetworkError(err)
    // appError.userMessage = "Connection error. Please check your internet"
    setError(appError)
  }
}
```

#### handleSupabaseError()

Generic handler for all Supabase operations.

```typescript
import { handleSupabaseError } from '@/lib/errors'

try {
  const { data, error } = await supabase.from('profiles').select('*')
  if (error) {
    throw handleSupabaseError(error, 'fetch_profiles')
  }
} catch (err) {
  // err is an AppError with user-friendly message
  setError(err)
}
```

### AppError Structure

```typescript
interface AppError {
  code: string              // Machine-readable (e.g., 'invalid_credentials')
  message: string           // Technical message from Supabase
  userMessage: string       // User-friendly message
  severity: ErrorSeverity   // 'info' | 'warning' | 'error' | 'fatal'
  retryable: boolean        // true if user can retry
  context?: Record<string, unknown>  // Additional context
  originalError?: Error     // Original error object
  timestamp: Date           // When error occurred
}
```

### Error Severity Levels

- **info**: Expected errors (session expired, etc.)
- **warning**: User mistakes (invalid credentials, weak password)
- **error**: System errors (network failure, server error)
- **fatal**: Critical errors (should almost never happen)

### PostHog Error Tracking

All errors are automatically tracked in PostHog:

```typescript
posthog.capture('auth_error', {
  error_code: 'invalid_credentials',
  status_code: 401,
  retryable: false,
  severity: 'warning'
})
```

---

## Network Awareness

### Network Context

```typescript
import { useNetwork } from '@/contexts/NetworkContext'

function MyComponent() {
  const {
    isConnected,         // boolean
    isOffline,           // boolean (opposite of isConnected)
    isInternetReachable, // boolean | null
    connectionType,      // 'wifi' | 'cellular' | 'ethernet' | etc.
  } = useNetwork()

  if (isOffline) {
    return <Text>You're offline. Check your connection.</Text>
  }

  return <OnlineContent />
}
```

### Network Status Indicator

```typescript
import { NetworkStatusBar } from '@/components/NetworkStatusBar'

function App() {
  return (
    <>
      <NetworkStatusBar />  {/* Shows warning when offline */}
      <YourContent />
    </>
  )
}
```

### Network-Aware Operations

```typescript
import { withNetworkCheck } from '@/lib/supabase-client'

const saveMeal = async (meal: MealInsert) => {
  try {
    await withNetworkCheck(
      () => supabase.from('meals').insert(meal),
      'Cannot save meal while offline'
    )
  } catch (err) {
    // err.userMessage = "Cannot save meal while offline"
    setError(err)
  }
}
```

---

## Data Fetching with TanStack Query

### Query Client Configuration

**Location:** `lib/query-client.ts`

**Features:**
- Exponential backoff retry (1s → 2s → 4s)
- Max 3 retries for network/server errors
- No retry for auth/client errors
- 5-minute stale time
- 10-minute cache time
- Synced with NetInfo for online/offline awareness

### Creating Query Hooks

**Pattern:**
```typescript
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { handleSupabaseError } from '@/lib/errors'
import type { Profile } from '@/types'

export function useProfile(userId: string | null) {
  return useQuery({
    queryKey: ['profile', userId],
    queryFn: async (): Promise<Profile> => {
      if (!userId) throw new Error('No user ID')

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (error) throw handleSupabaseError(error, 'fetch_profile')
      return data  // Fully typed as Profile
    },
    enabled: !!userId,  // Only run if userId exists
  })
}
```

### Using Query Hooks

```typescript
import { useProfile } from '@/hooks/useProfile'
import { useAuth } from '@/contexts/AuthContext'

function ProfileScreen() {
  const { user } = useAuth()
  const { data: profile, isLoading, error, refetch } = useProfile(user?.id)

  if (isLoading) {
    return <LoadingOverlay message="Loading profile..." />
  }

  if (error) {
    return (
      <>
        <ErrorDisplay error={error} onDismiss={() => refetch()} />
        <Button onPress={() => refetch()}>Retry</Button>
      </>
    )
  }

  return <ProfileView profile={profile} />
}
```

### Mutation Hooks

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { handleSupabaseError } from '@/lib/errors'
import type { ProfileUpdate } from '@/types'

export function useUpdateProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (update: ProfileUpdate) => {
      const { data, error } = await supabase
        .from('profiles')
        .update(update)
        .eq('id', update.id)
        .select()
        .single()

      if (error) throw handleSupabaseError(error, 'update_profile')
      return data
    },
    onSuccess: (data) => {
      // Invalidate and refetch profile query
      queryClient.invalidateQueries({ queryKey: ['profile', data.id] })
    },
  })
}

// Usage
const { mutate: updateProfile, isPending, error } = useUpdateProfile()

const handleUpdate = () => {
  updateProfile(
    { id: userId, name: 'New Name' },
    {
      onSuccess: () => {
        toast.show({ title: 'Profile updated!' })
      },
      onError: (err) => {
        setError(err)
      },
    }
  )
}
```

---

## UI Components

### ErrorDisplay

**Purpose:** Display errors as toast notifications

**Location:** `components/ErrorDisplay.tsx`

**Usage:**
```typescript
import { ErrorDisplay } from '@/components/ErrorDisplay'

function MyScreen() {
  const [error, setError] = useState<AppError | null>(null)

  return (
    <>
      <ErrorDisplay 
        error={error} 
        onDismiss={() => setError(null)} 
      />
      {/* Your content */}
    </>
  )
}
```

**Features:**
- Auto-dismisses after 5 seconds (except fatal errors)
- Shows retry hint for retryable errors
- Severity-based styling (info, warning, error)
- Calls `onDismiss` callback when dismissed

### LoadingOverlay

**Purpose:** Consistent loading state across app

**Location:** `components/LoadingOverlay.tsx`

**Usage:**
```typescript
import { LoadingOverlay } from '@/components/LoadingOverlay'

if (loading) {
  return <LoadingOverlay message="Loading profile..." />
}
```

**Features:**
- Centered spinner
- Custom message
- Blocks interaction
- Uses Gluestack UI Spinner

### NetworkStatusBar

**Purpose:** Show offline indicator

**Location:** `components/NetworkStatusBar.tsx`

**Usage:**
```typescript
import { NetworkStatusBar } from '@/components/NetworkStatusBar'

function App() {
  return (
    <>
      <NetworkStatusBar />
      <YourContent />
    </>
  )
}
```

**Features:**
- Auto-hides when online
- Warning banner style
- Uses Gluestack UI Alert

---

## Best Practices

### 1. Always Use Type-Safe Supabase Client

✅ **Good:**
```typescript
import { supabase } from '@/lib/supabase'

const { data } = await supabase.from('profiles').select('*')
// data is typed as Profile[]
```

❌ **Bad:**
```typescript
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(url, key)  // Not typed
```

### 2. Handle Errors at Component Level

✅ **Good:**
```typescript
const { data, error } = await signIn(email, password)
if (error) {
  const appError = handleAuthError(error)
  setError(appError)
  return
}
```

❌ **Bad:**
```typescript
const { data } = await signIn(email, password)
// Ignoring errors
```

### 3. Show Loading States

✅ **Good:**
```typescript
if (loading) return <LoadingOverlay />
if (error) return <ErrorDisplay error={error} />
return <Content data={data} />
```

❌ **Bad:**
```typescript
return data ? <Content data={data} /> : null
```

### 4. Clear Errors on User Action

✅ **Good:**
```typescript
<ErrorDisplay 
  error={error} 
  onDismiss={() => setError(null)} 
/>

<Button onPress={() => {
  setError(null)  // Clear error before retry
  refetch()
}}>
  Retry
</Button>
```

### 5. Check Network Before Critical Operations

✅ **Good:**
```typescript
await withNetworkCheck(
  () => supabase.from('meals').insert(meal),
  'Cannot save meal while offline'
)
```

### 6. Use Query Keys Consistently

✅ **Good:**
```typescript
// Query
queryKey: ['profile', userId]

// Invalidate
queryClient.invalidateQueries({ queryKey: ['profile', userId] })
```

---

## Common Patterns & Examples

### Sign In Screen with Error Handling

```typescript
import { useState } from 'react'
import { signIn } from '@/lib/auth'
import { handleAuthError } from '@/lib/errors'
import { ErrorDisplay } from '@/components/ErrorDisplay'
import { LoadingOverlay } from '@/components/LoadingOverlay'
import type { AppError } from '@/types'

export function SignInScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<AppError | null>(null)

  const handleSignIn = async () => {
    try {
      setLoading(true)
      setError(null)

      const { user, error: authError } = await signIn(email, password)

      if (authError) {
        const appError = handleAuthError(authError)
        setError(appError)
        return
      }

      // Success - navigate or let AuthContext handle it
    } catch (err) {
      const appError = handleAuthError(err as Error)
      setError(appError)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <LoadingOverlay message="Signing you in..." />
  }

  return (
    <>
      <ErrorDisplay error={error} onDismiss={() => setError(null)} />
      <Input value={email} onChangeText={setEmail} placeholder="Email" />
      <Input 
        value={password} 
        onChangeText={setPassword} 
        placeholder="Password"
        secureTextEntry 
      />
      <Button onPress={handleSignIn}>Sign In</Button>
    </>
  )
}
```

### Data Fetching with Loading/Error States

```typescript
import { useProfile } from '@/hooks/useProfile'
import { useAuth } from '@/contexts/AuthContext'
import { ErrorDisplay } from '@/components/ErrorDisplay'
import { LoadingOverlay } from '@/components/LoadingOverlay'

export function ProfileScreen() {
  const { user } = useAuth()
  const { data: profile, isLoading, error, refetch } = useProfile(user?.id)

  if (isLoading) {
    return <LoadingOverlay message="Loading your profile..." />
  }

  if (error) {
    return (
      <View>
        <ErrorDisplay error={error} onDismiss={() => refetch()} />
        <Text>Failed to load profile</Text>
        <Button onPress={() => refetch()}>Retry</Button>
      </View>
    )
  }

  return (
    <View>
      <Text>Name: {profile.name}</Text>
      <Text>Email: {profile.email}</Text>
      {/* ... */}
    </View>
  )
}
```

### Network-Aware Form Submission

```typescript
import { useState } from 'react'
import { useNetwork } from '@/contexts/NetworkContext'
import { withNetworkCheck } from '@/lib/supabase-client'
import { handleSupabaseError } from '@/lib/errors'

export function MealForm() {
  const { isOffline } = useNetwork()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<AppError | null>(null)

  const handleSubmit = async (meal: MealInsert) => {
    try {
      setLoading(true)
      setError(null)

      await withNetworkCheck(
        () => supabase.from('meals').insert(meal),
        'Cannot save meal while offline. Please check your connection.'
      )

      // Success
      navigation.goBack()
    } catch (err) {
      setError(err as AppError)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <NetworkStatusBar />
      <ErrorDisplay error={error} onDismiss={() => setError(null)} />
      
      {isOffline && (
        <Alert action="warning">
          <AlertText>You're offline. Meal cannot be saved.</AlertText>
        </Alert>
      )}

      <Form onSubmit={handleSubmit} disabled={isOffline || loading} />
    </>
  )
}
```

---

## Troubleshooting

### TypeScript Errors After Schema Changes

**Problem:** After adding a new column to a table, TypeScript shows errors.

**Solution:**
```bash
npm run types:generate
```

Then restart your TypeScript server in your IDE.

### Network Detection Not Working

**Problem:** `isConnected` always returns `true`.

**Solution:** 
1. Check that `@react-native-community/netinfo` is installed
2. Ensure NetworkProvider wraps your app in `_layout.tsx`
3. On iOS simulator, network state may not update in real-time

### Errors Not Displaying

**Problem:** Errors occur but ErrorDisplay doesn't show anything.

**Solution:**
1. Verify ErrorDisplay is rendered: `<ErrorDisplay error={error} onDismiss={...} />`
2. Check that `error` state is set: `setError(appError)`
3. Check that error is an AppError object (has `userMessage` property)

### Queries Not Retrying

**Problem:** Failed queries don't retry.

**Solution:**
- Auth errors (4xx) don't retry by design
- Check error code: `error.code`
- Network errors should retry automatically
- Verify QueryClientProvider wraps your app

### Session Not Persisting

**Problem:** User gets signed out on app restart.

**Solution:**
1. Check AsyncStorage is configured in supabase client
2. Verify `autoRefreshToken: true` in Supabase client config
3. Check that session is valid (not expired beyond refresh window)

### Type Errors in Queries

**Problem:** TypeScript errors when querying database.

**Solution:**
```typescript
// Make sure you're importing typed client
import { supabase } from '@/lib/supabase'  // ✅ Typed
// NOT
import { createClient } from '@supabase/supabase-js'  // ❌ Not typed

// Regenerate types if schema changed
npm run types:generate
```

---

## Summary

You now have a production-ready authentication system with:

✅ **Full Type Safety** - Database types generated from schema  
✅ **Error Handling** - 30+ error codes mapped to user messages  
✅ **Network Awareness** - Real-time connectivity monitoring  
✅ **Retry Logic** - Exponential backoff with smart retry decisions  
✅ **User Feedback** - Toast notifications, loading states, offline indicators  
✅ **Analytics** - PostHog tracking for errors and network changes  

For quick reference, see the [Quick Reference section in CLAUDE.md](../CLAUDE.md#-quick-reference).
