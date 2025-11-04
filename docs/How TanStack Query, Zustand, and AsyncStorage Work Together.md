
Let me explain the complete architecture and data flow of how these three tools complement each other in the app.

## 🎯 The Core Concept

Think of your app's data in **two categories**:

1. **Server Data** (lives in Supabase database)
    
    - User's meals
    - AI analysis results
    - User profile information
    - Push notification tokens
    - AI usage records
2. **Client Data** (lives in the app)
    
    - UI preferences (theme, selected filters)
    - Onboarding progress
    - Authentication state
    - App settings
    - Draft/temporary data

**The Rule:**

- **TanStack Query** manages server data
- **Zustand** manages client data
- **AsyncStorage** persists both when needed

---

## 📊 Architecture Overview

```
┌─────────────────────────────────────────────────┐
│                  USER INTERFACE                 │
│            (React Native Components)            │
└──────────────┬──────────────────┬───────────────┘
               │                  │
               │                  │
      ┌────────▼────────┐  ┌─────▼──────────┐
      │  TanStack Query │  │    Zustand     │
      │  (Server State) │  │ (Client State) │
      └────────┬────────┘  └─────┬──────────┘
               │                  │
        ┌──────▼──────┐    ┌─────▼──────┐
        │  In-Memory  │    │ In-Memory  │
        │    Cache    │    │   Store    │
        └──────┬──────┘    └─────┬──────┘
               │                  │
      ┌────────▼────────┐  ┌─────▼──────────┐
      │ AsyncStorage    │  │ AsyncStorage   │
      │ (Optional       │  │ (Middleware    │
      │  Persistence)   │  │  Persists)     │
      └────────┬────────┘  └─────┬──────────┘
               │                  │
               │         Device Storage
               └──────────────────┘
                       │
                       │
                ┌──────▼──────┐
                │  Supabase   │
                │  Database   │
                └─────────────┘
```

---

## 🔄 How Each Tool Works

### **TanStack Query (React Query)**

**Purpose:** Manages data that comes from and goes to the server

**What It Does:**

1. **Fetching Data:**
    
    - Makes API calls to Supabase
    - Stores results in memory cache
    - Provides loading/error states
    - Automatically manages request lifecycle
2. **Caching:**
    
    - Keeps data in memory (RAM)
    - Sets expiration times (staleTime)
    - Garbage collects old data (gcTime)
    - Shares data across components
3. **Background Updates:**
    
    - Refetches when data becomes stale
    - Refetches when window gains focus
    - Refetches when network reconnects
    - Keeps UI synchronized with server
4. **Mutations:**
    
    - Handles create/update/delete operations
    - Optimistic updates (UI updates before server confirms)
    - Automatic cache invalidation
    - Retry logic for failures
5. **Optional Persistence:**
    
    - Can save cache to AsyncStorage
    - Restores cache on app reopen
    - Provides offline access to data
    - Configurable per-query

**Example Use Cases in EatLens:**

- Fetching user's meal history
- Loading AI analysis results
- Querying user profile
- Syncing push tokens
- Retrieving insights data

---

### **Zustand**

**Purpose:** Manages app-level state that doesn't need to sync with server

**What It Does:**

1. **State Management:**
    
    - Stores JavaScript objects in memory
    - Provides reactive updates
    - Components re-render when state changes
    - Simple, direct access (no providers needed)
2. **Actions:**
    
    - Methods to update state
    - Can be sync or async
    - Can trigger side effects
    - Clean, predictable updates
3. **Middleware:**
    
    - Persist middleware saves to AsyncStorage
    - Automatically syncs changes to storage
    - Restores state on app launch
    - Selective persistence (choose what to save)
4. **Multiple Stores:**
    
    - Can have separate stores for different concerns
    - AuthStore, UIStore, OnboardingStore, etc.
    - Each manages its own domain
    - All work independently

**Example Use Cases in EatLens:**

- Current user authentication state
- Onboarding progress tracking
- UI preferences (filters, theme)
- Temporary form data
- Navigation state
- Feature flags

---

### **AsyncStorage**

**Purpose:** Persistent storage on the device (like a simple database)

**What It Does:**

1. **Key-Value Storage:**
    
    - Stores data as key-value pairs
    - Keys are strings
    - Values are strings (JSON for objects)
    - Simple API (get, set, delete)
2. **Persistence:**
    
    - Data survives app restarts
    - Data survives app updates
    - Data cleared only on app uninstall
    - Device-specific (not synced across devices)
3. **Performance:**
    
    - Asynchronous (doesn't block UI)
    - Takes ~50-100ms to read/write
    - Not suitable for frequent access
    - Best for infrequent saves
4. **Capacity:**
    
    - Usually ~6-10 MB limit
    - Enough for settings, small data
    - Not for large images or datasets
    - Text and JSON only

**Example Use Cases in EatLens:**

- Storing Zustand state (via persist middleware)
- Caching TanStack Query data (optional)
- Saving onboarding progress
- Remembering user preferences
- Storing feature flags
- Caching small data for offline use

---

## 🔀 How They Work Together

### **Pattern 1: Server Data Flow (TanStack Query)**

**Scenario: User opens their meal history**

```
Step-by-Step Flow:

1. Component mounts
   - Component calls useMeals() hook

2. TanStack Query checks cache
   - Is this data in memory?
   - Is it fresh or stale?
   
3. Decision:
   
   IF data in cache AND fresh:
     → Return cached data immediately
     → Component renders with data (instant!)
     → No server call needed
   
   ELSE IF data in cache BUT stale:
     → Return cached data first (instant render)
     → Make background request to server
     → When new data arrives, update cache
     → Component re-renders with fresh data
   
   ELSE (no cache):
     → Show loading state
     → Make request to Supabase
     → Store response in cache
     → Component renders with data

4. Optional: Persist to AsyncStorage
   - TanStack Query can save cache to AsyncStorage
   - On next app open, cache is restored
   - User sees old data while fresh data loads
   - Seamless offline experience

5. Background updates
   - If user switches to another app
   - When they return, TanStack Query refetches
   - Ensures data is always current
```

**Key Points:**

- Memory cache is primary (fast)
- AsyncStorage is backup (slower but persists)
- Server is source of truth
- Multiple layers of speed optimization

---

### **Pattern 2: Client Data Flow (Zustand + AsyncStorage)**

**Scenario: User changes UI preference (meal filter selection)**

```
Step-by-Step Flow:

1. User selects filter
   - Component calls Zustand action
   - Example: setMealFilter('week')

2. Zustand updates state
   - State changes in memory (instant)
   - All subscribed components re-render
   - UI updates immediately

3. Persist middleware activates
   - Detects state change
   - Serializes state to JSON string
   - Writes to AsyncStorage (background)
   - Takes ~50ms but doesn't block UI

4. AsyncStorage saves
   - Data written to device storage
   - Persists even if app crashes
   - Available on next app open

5. On app relaunch:
   - Zustand initializes
   - Persist middleware checks AsyncStorage
   - Finds saved state
   - Restores to memory
   - App continues where user left off
```

**Key Points:**

- Memory is primary (instant access)
- AsyncStorage is automatic backup
- User never waits for storage
- State survives app restarts

---

### **Pattern 3: Authentication State (Zustand + TanStack Query)**

**Scenario: User logs in**

```
Step-by-Step Flow:

1. User submits login form
   - App calls Supabase authentication

2. Supabase returns session
   - User object
   - Session token
   - Refresh token

3. Save to Zustand (client state)
   - Store: user object, session, isAuthenticated flag
   - Zustand persist middleware saves to AsyncStorage
   - App can check auth status instantly (from memory)

4. TanStack Query uses auth state
   - All API queries check: "is user authenticated?"
   - If yes: Include session token in requests
   - If no: Don't make authenticated requests
   - Token comes from Zustand (fast memory access)

5. Fetch user data with TanStack Query
   - Now that auth is confirmed
   - Fetch user profile, meals, preferences
   - TanStack Query manages this server data
   - Separate from auth state in Zustand

6. On app reopen:
   - Zustand restores auth state from AsyncStorage
   - App knows user is logged in (instant)
   - TanStack Query fetches fresh user data from server
   - Old cached data shown while loading (good UX)
```

**Key Points:**

- Auth state in Zustand (client concern)
- User data in TanStack Query (server data)
- Both can use AsyncStorage for persistence
- They coordinate but remain separate

---

### **Pattern 4: Onboarding Flow (All Three Together)**

**Scenario: User completes onboarding**

```
Step-by-Step Flow:

DURING ONBOARDING (Screens 3-6):

1. User selects goals
   - Save to Zustand: goals array
   - Zustand persist writes to AsyncStorage
   - NOT yet saved to Supabase

2. User sets reminders
   - Save to Zustand: notification preferences
   - Zustand persist writes to AsyncStorage
   - NOT yet saved to Supabase

3. If user closes app:
   - Zustand state preserved in AsyncStorage
   - On reopen: State restored from AsyncStorage
   - User can resume where they left off

AT COMPLETION (Screen 7):

4. Batch save to Supabase
   - Read all data from Zustand state
   - Use TanStack Query mutation
   - Send to Supabase: goals, preferences, completion flag
   - Server saves to database

5. On success:
   - TanStack Query updates cache with server data
   - Clear onboarding state from Zustand
   - Remove from AsyncStorage (no longer needed)
   - Mark user as onboarded in Zustand auth state

6. Result:
   - Server has permanent record
   - TanStack Query caches it
   - Zustand knows onboarding is complete
   - AsyncStorage cleaned up
```

**Key Points:**

- Zustand holds temporary onboarding data
- TanStack Query handles final save to server
- AsyncStorage provides resume capability
- Clean separation of concerns

---

### **Pattern 5: Creating a New Meal (Complex Flow)**

**Scenario: User captures and saves a meal**

```
Step-by-Step Flow:

1. User takes photo
   - Image stored temporarily in device memory
   - Not in any of our three systems yet

2. Upload image
   - Direct upload to Supabase Storage
   - Not managed by TanStack Query
   - Just a file upload API call
   - Returns image URL

3. Call AI analysis
   - Use TanStack Query mutation
   - Send image URL to Edge Function
   - Edge Function calls Gemini
   - Returns AI analysis

4. Show analysis results
   - TanStack Query provides loading state
   - When complete, analysis data in memory
   - User reviews and can edit

5. User saves meal
   - Use TanStack Query mutation again
   - Post to Supabase: image URL, AI data, user edits
   - Optimistic update: Meal appears in UI immediately
   - Even before server confirms

6. Server confirms save
   - Supabase returns meal record with ID
   - TanStack Query updates cache
   - Invalidates meal list cache (needs refresh)
   - Automatically refetches meal list
   - New meal appears in history

7. Update client state (Zustand)
   - Increment daily meal count
   - Update current streak
   - Zustand persist saves to AsyncStorage
   - These stats available instantly next time

8. Background: Update insights
   - TanStack Query invalidates insights cache
   - Next time insights viewed, will refetch
   - New meal included in calculations
```

**Key Points:**

- TanStack Query manages server operations
- Zustand tracks client-side counters
- Both coordinate but stay separate
- User sees instant feedback (optimistic updates)

---

## 🎯 Decision Framework: Which Tool to Use?

### **Use TanStack Query When:**

✅ Data comes from Supabase database ✅ Data needs to sync with server ✅ Data shared across many screens ✅ Data changes frequently ✅ Need loading/error states ✅ Want automatic refetching ✅ Need offline caching

**Examples:**

- Meals list
- User profile from database
- AI analysis history
- Push notification tokens
- Insights calculations
- Any CRUD operations

---

### **Use Zustand When:**

✅ Data is app-specific (doesn't go to server) ✅ Need global state across components ✅ UI preferences and settings ✅ Temporary/draft data ✅ Need instant synchronous access ✅ Want simple state management ✅ Need persistence across app restarts

**Examples:**

- Selected filter (day/week/month)
- Onboarding progress
- Current user session
- Theme preference
- Notification settings before save
- Form draft data
- Navigation state

---

### **Use AsyncStorage Directly When:**

✅ Simple key-value storage needed ✅ Don't need reactivity ✅ One-time save/load operations ✅ Feature flags ✅ App configuration ✅ Analytics preferences

**Examples:**

- "carousel_shown" flag
- "terms_accepted" timestamp
- App version for migrations
- Device-specific settings
- Debug flags

---

## 🔧 Practical Examples in EatLens

### **Example 1: Viewing Meal History**

**What happens when user opens History tab:**

```
1. Component calls useMeals() hook (TanStack Query)

2. TanStack Query checks:
   - Cache in memory? → Return immediately (instant)
   - If stale → Refetch in background
   
3. If no cache:
   - Show loading skeleton
   - Query Supabase for meals
   - Store in cache
   - Display results

4. Optional persistence:
   - TanStack Query can save meals to AsyncStorage
   - Next time: Load from AsyncStorage first (fast)
   - Then fetch fresh data from server (accurate)
   - User sees old data → smooth transition to new data

5. User's filter preference:
   - Stored in Zustand (selectedFilter: 'week')
   - Read from Zustand instantly
   - Applied to display
   - Filter choice doesn't go to server
```

**Data Sources:**

- Meals data: TanStack Query → Supabase
- Filter selection: Zustand → AsyncStorage
- Both displayed together in UI

---

### **Example 2: User Settings**

**Multiple data sources for one screen:**

```
Profile Screen shows:

┌─────────────────────────────────────┐
│ Name: Alex                          │ ← TanStack Query (from Supabase)
│ Email: alex@email.com               │ ← TanStack Query (from Supabase)
│                                     │
│ Trial Status: 4 days left           │ ← TanStack Query (calculated from Supabase)
│                                     │
│ Notification Preferences:           │
│ [✓] Meal reminders                  │ ← Zustand (local, but saved to Supabase eventually)
│ [ ] Weekly summary                  │ ← Zustand (local)
│                                     │
│ App Preferences:                    │
│ Theme: Dark                         │ ← Zustand (never goes to server)
│ Selected View: Week                 │ ← Zustand (never goes to server)
└─────────────────────────────────────┘

Data Flow:
1. Profile data: TanStack Query fetches from Supabase
2. Notification toggles: Read from Zustand
3. When toggle changed: Update Zustand, optionally save to Supabase
4. Theme: Only in Zustand + AsyncStorage (local preference)
```

---

### **Example 3: Offline Scenario**

**User has no internet connection:**

```
Scenario: User opens app offline

1. TanStack Query cache restoration:
   - If persistence enabled
   - Loads meals from AsyncStorage
   - User sees their meal history
   - Shows "(Cached)" indicator

2. Zustand restoration:
   - Loads auth state from AsyncStorage
   - Knows user is logged in
   - Loads UI preferences
   - App fully functional for viewing

3. User tries to add meal:
   - Camera works (local)
   - Photo captured (local)
   - AI analysis fails (needs internet)
   - Show: "Save without analysis?" option
   - User can save with manual entry
   
4. Save to local queue:
   - Meal object saved to AsyncStorage
   - In "pending_sync" queue
   - Appears in meal list immediately
   - Marked as "Syncing..."

5. When internet returns:
   - TanStack Query detects reconnection
   - Checks pending_sync queue
   - Uploads meals to Supabase
   - Updates cache
   - Removes from queue
   - Shows success indicator
```

**Key Points:**

- TanStack Query handles online/offline gracefully
- Zustand always works (local data)
- AsyncStorage provides offline capability
- Automatic sync when reconnected

---

## 🔍 Common Patterns

### **Pattern: Optimistic Updates**

**User deletes a meal:**

```
1. User taps delete on a meal

2. TanStack Query mutation:
   - IMMEDIATELY remove meal from UI (optimistic)
   - Update cache in memory
   - User sees meal disappear instantly
   
3. Background:
   - Send delete request to Supabase
   - If successful: Nothing more to do (UI already updated)
   - If failed: Rollback (restore meal to UI, show error)

4. Update related data:
   - Zustand: Decrement daily_meal_count
   - Zustand: Recalculate streak if needed
   - TanStack Query: Invalidate insights cache
```

---

### **Pattern: Computed Values**

**Displaying user's trial days remaining:**

```
Option 1: Compute in component (simple)
- Read trial_start_date from TanStack Query cache
- Calculate: 7 - (today - trial_start_date)
- Display result
- Recalculates on each render (fast enough)

Option 2: Compute in Zustand (if used frequently)
- Store computed value in Zustand
- Update when trial_start_date changes
- All components read from Zustand
- Single calculation, multiple uses
```

---

### **Pattern: Form State**

**User editing meal details:**

```
Temporary state (while editing):
- Local React state (useState)
- OR Zustand if shared across multiple screens
- NOT in TanStack Query (not saved yet)
- NOT in AsyncStorage (temporary)

On save:
- TanStack Query mutation
- Send to Supabase
- Update cache
- Clear temporary state
```

---

## 📦 What Gets Stored Where

### **AsyncStorage Contents:**

```
Keys in AsyncStorage:

1. "zustand-auth-store"
   - User object
   - Session token
   - Onboarding completion flag
   - Trial start date

2. "zustand-ui-store"
   - Selected meal filter
   - Theme preference
   - Other UI settings

3. "zustand-onboarding-store" (temporary)
   - Goals selection
   - Notification preferences
   - Current step
   - Deleted after onboarding complete

4. "REACT_QUERY_OFFLINE_CACHE" (if enabled)
   - Serialized TanStack Query cache
   - Recent meals
   - User profile
   - Insights data

5. "carousel_shown"
   - Simple boolean flag
   - Set after carousel viewed

6. "camera_tutorial_shown"
   - Boolean flag
   - Prevents showing tutorial again

Total size: Usually <1 MB
```

---

### **Memory (RAM) Contents:**

```
What's in memory while app running:

1. TanStack Query cache:
   - All fetched meals (up to limit)
   - User profile
   - Insights data
   - AI analysis results
   - Active queries and mutations

2. Zustand stores:
   - Auth state (user, session)
   - UI preferences
   - Onboarding state (if in progress)
   - Computed values

3. React component state:
   - Form inputs
   - Local UI state
   - Navigation state

4. Images:
   - Recently viewed meal photos
   - Camera preview

Memory cleared when:
- App force-closed
- Device restarts
- Low memory situations
```

---

### **Supabase Database Contents:**

```
What's permanently stored in Supabase:

1. profiles table:
   - User metadata
   - Trial information
   - Goals (after onboarding)
   - Notification preferences (after onboarding)
   - Streak data
   - All permanent user data

2. meals table:
   - All meal records
   - Image URLs
   - AI analysis results
   - Timestamps
   - Everything about meals

3. ai_usage table:
   - AI call logs
   - Cost tracking
   - Usage patterns

4. expo_push_tokens table:
   - Push notification tokens
   - Device information

This is the source of truth!
```

---

## 🎯 Key Takeaways

### **Division of Responsibilities:**

```
TanStack Query:
✓ Server data (meals, profiles, etc.)
✓ API calls and mutations
✓ Caching and synchronization
✓ Loading and error states
✓ Background refetching
✓ Offline support (optional)

Zustand:
✓ Client state (auth, UI preferences)
✓ Global app state
✓ Computed values
✓ Temporary data
✓ Persistence via middleware

AsyncStorage:
✓ Backup for both systems
✓ Device-specific persistence
✓ Offline capability
✓ Resume capability
✓ Simple key-value storage
```

---

### **Data Flow Summary:**

```
User Action
    ↓
Component
    ↓
┌────────────────┬─────────────────┐
│                │                 │
│ Server Data?   │  Client Data?   │
│      ↓         │       ↓         │
│ TanStack Query │    Zustand      │
│      ↓         │       ↓         │
│  Memory Cache  │  Memory Store   │
│      ↓         │       ↓         │
│ AsyncStorage   │  AsyncStorage   │
│  (optional)    │   (automatic)   │
│      ↓         │       ↓         │
│   Supabase     │  Device Only    │
└────────────────┴─────────────────┘
```

---

### **Performance Characteristics:**

```
Speed (fastest to slowest):

1. Memory (Zustand/TanStack cache):     <1ms
2. AsyncStorage:                        50-100ms
3. Supabase (with good connection):     200-1000ms
4. Supabase (with poor connection):     1000-5000ms

Strategy:
- Show cached data first (instant)
- Fetch fresh data in background
- Update UI when fresh data arrives
- User never waits
```

---

### **Why This Architecture Works:**

**Benefits:**

1. **Fast User Experience:**
    
    - Instant data access from memory
    - Smooth transitions
    - No loading spinners for cached data
2. **Offline Capability:**
    
    - AsyncStorage backup
    - View cached meals offline
    - Queue operations for sync
3. **Data Integrity:**
    
    - Server is source of truth
    - Automatic synchronization
    - Conflict resolution
4. **Simple Mental Model:**
    
    - Server data → TanStack Query
    - Client data → Zustand
    - Persistence → AsyncStorage
    - Clear separation
5. **Scalable:**
    
    - Add features easily
    - Each tool handles its concern
    - No conflicts or overlaps

---

That's how TanStack Query, Zustand, and AsyncStorage work together in your EatLens app! Each tool has a clear role, they complement each other perfectly, and together they create a fast, reliable, offline-capable experience. 🚀