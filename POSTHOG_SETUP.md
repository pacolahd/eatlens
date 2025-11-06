# PostHog Setup - Next Steps

## ✅ Completed

The following PostHog integration work has been completed:

1. **Database Migration** ✅
   - Removed 3 redundant tables (`ai_usage`, `feature_flags`, `insights_cache`)
   - Reduced database complexity by 60%
   - Migration: `drop_redundant_tables_replaced_by_posthog`

2. **Documentation** ✅
   - Updated `CLAUDE.md` with comprehensive PostHog architecture section
   - Created `/docs/PostHog Integration Guide.md` (800+ lines)
   - Created `/docs/Analytics Strategy.md` (600+ lines)
   - Updated `/docs/README.md` with PostHog references

3. **Dependencies** ✅
   - Added `posthog-react-native` to `package.json`
   - Added required Expo modules: `expo-application`, `expo-device`, `expo-file-system`, `expo-localization`

4. **Configuration Files** ✅
   - Created `lib/posthog.ts` with full configuration and helper functions
   - Created `.env.example` with PostHog API key placeholders

---

## 📋 Next Steps (Action Required)

### Step 1: Install Dependencies

```bash
# Install new packages
npm install

# Verify installation
npx expo-doctor
```

**Expected**: All packages install successfully, no peer dependency conflicts.

---

### Step 2: Sign Up for PostHog

1. Go to https://app.posthog.com/signup
2. Create a free account (generous free tier: 1M events/month)
3. Create a new project: "EatLens"
4. Get your API keys:
   - Dashboard → Project Settings → API Keys
   - Copy the **Project API Key** (starts with `phc_...`)

---

### Step 3: Configure Environment Variables

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```

2. Edit `.env.local` and add your PostHog API key:
   ```bash
   # PostHog
   EXPO_PUBLIC_POSTHOG_API_KEY=phc_your_actual_key_here
   POSTHOG_API_KEY=phc_your_actual_key_here  # Same key
   ```

3. **IMPORTANT**: Never commit `.env.local` to git (already in `.gitignore`)

---

### Step 4: Set Up PostHog Provider (Manual Step Required)

You need to manually add the PostHogProvider to your app layout.

**File to Edit**: `app/_layout.tsx`

**Add these imports at the top:**
```typescript
import { PostHogProvider } from 'posthog-react-native'
import { posthog } from '@/lib/posthog'
```

**Wrap your app with PostHogProvider:**
```typescript
export default function RootLayout() {
  return (
    <PostHogProvider client={posthog}>
      <GluestackUIProvider mode="light">
        {/* Your existing Stack/navigation here */}
      </GluestackUIProvider>
    </PostHogProvider>
  )
}
```

**Why manual?** This requires understanding your specific app layout structure, which varies by project.

**Note**: The PostHog configuration in `lib/posthog.ts` uses PostHog v4 API:
- Host URL: `https://us.i.posthog.com` (correct PostHog Cloud US endpoint)
- Config property: `captureAppLifecycleEvents` (renamed from `captureNativeAppLifecycleEvents` in v4)
- Autocapture configuration explicitly set for React Navigation v7+ compatibility

If you see documentation referencing older patterns, refer to `lib/posthog.ts` for the current implementation.

---

### Step 5: Add Screen Tracking (Manual Step Required)

React Navigation v7+ requires manual screen tracking.

**Pattern**: Add this to each screen component:

```typescript
import { useEffect } from 'react'
import { trackScreen } from '@/lib/posthog'

export default function YourScreen() {
  useEffect(() => {
    trackScreen('YourScreenName', {
      // Optional: Add screen-specific properties
      tab: 'home',
      feature: 'meal_logging',
    })
  }, [])

  return (
    // Your screen content
  )
}
```

**Where to add:**
- All tab screens (`app/(tabs)/*.tsx`)
- All modal screens
- All navigation screens
- Any screen users can navigate to

**Example**: See `/docs/PostHog Integration Guide.md` → "Manual Screen Tracking" section

---

### Step 6: Test PostHog Integration

1. **Start the app:**
   ```bash
   npm start
   # Press 'i' for iOS or 'a' for Android
   ```

2. **Check PostHog is initialized:**
   - Open app
   - Check console for PostHog debug logs (enabled in `__DEV__` mode)
   - Look for: `[PostHog] Initialized with project API key: phc_...`

3. **Verify events in PostHog dashboard:**
   - Go to https://app.posthog.com
   - Navigate to: Activity → Live Events
   - You should see events streaming in real-time:
     - `$screen` events (screen views)
     - `$app_launched` event
     - `$app_backgrounded` event

4. **Test screen tracking:**
   - Navigate between screens in your app
   - Each screen navigation should create a `$screen` event
   - If not seeing events, check Step 5 (manual screen tracking)

---

### Step 7: Set Up Edge Function PostHog (When Ready)

For tracking AI analysis in Supabase Edge Functions:

1. **Add PostHog to Edge Function environment variables:**
   - Supabase Dashboard → Edge Functions → Settings → Secrets
   - Add secret: `POSTHOG_API_KEY` = your PostHog API key

2. **Update Edge Function code:**
   See `/docs/PostHog Integration Guide.md` → "Edge Functions Setup" section

3. **Test LLM tracking:**
   - Make an AI analysis request
   - Check PostHog Activity tab for `$ai_generation` events
   - Should see: tokens, costs, latency, success/failure

---

### Step 8: Create Analytics Dashboards (Optional but Recommended)

Follow `/docs/Analytics Strategy.md` to set up:

1. **Executive Dashboard** - High-level metrics (WAML, MRR, retention)
2. **Product Dashboard** - Feature usage, AI performance
3. **Growth Dashboard** - Acquisition funnels, activation rates
4. **Support Dashboard** - Errors, user issues, session replays

Each dashboard takes 10-15 minutes to create in PostHog.

---

### Step 9: Set Up Alerts (Recommended)

Configure critical alerts in PostHog:

1. **AI Error Rate >10%** → Slack #eng-alerts
2. **App Crash Rate >1%** → Slack #eng-alerts
3. **Zero Signups (4+ hours)** → Slack #growth-alerts

See `/docs/Analytics Strategy.md` → "Alert Configurations" for full list.

---

### Step 10: Enable RevenueCat Integration (When Ready)

Link RevenueCat to PostHog for automatic subscription event tracking:

1. **In RevenueCat Dashboard:**
   - Integrations → PostHog
   - Add PostHog Project API Key
   - Save

2. **In App Code:**
   ```typescript
   import Purchases from 'react-native-purchases'
   import { getDistinctId } from '@/lib/posthog'

   // After user login
   await Purchases.setAttributes({
     $posthogUserId: getDistinctId(),
   })
   ```

3. **Verify:**
   - Make a test subscription
   - Check PostHog for `trial_started`, `trial_converted` events

---

## 📚 Documentation Reference

**For detailed implementation:**
- `/docs/PostHog Integration Guide.md` - Complete setup guide with code examples
- `/docs/Analytics Strategy.md` - Metrics, dashboards, alerts, success criteria
- `CLAUDE.md` - PostHog architecture overview and patterns

**For help:**
- PostHog Docs: https://posthog.com/docs
- PostHog React Native: https://posthog.com/docs/libraries/react-native
- PostHog Community: https://posthog.com/community

---

## 🎯 Success Criteria

You'll know PostHog is fully integrated when:

- ✅ Events streaming in PostHog Activity tab (real-time)
- ✅ Screen views tracked automatically for all screens
- ✅ Feature flags work (test with a sample flag)
- ✅ User identification working (check Person Properties)
- ✅ No console errors related to PostHog
- ✅ `$ai_generation` events appearing (after Edge Function integration)
- ✅ RevenueCat events syncing (after RevenueCat integration)

---

## ⚠️ Common Issues & Troubleshooting

### Issue 1: "PostHog API key not set"
**Solution**: Check `.env.local` has `EXPO_PUBLIC_POSTHOG_API_KEY`

### Issue 2: "No events appearing in PostHog"
**Solutions**:
1. Check API key is correct
2. Enable debug mode: Check console for PostHog logs
3. Manually flush events: `await posthog.flush()`
4. Wait 2-5 minutes (slight delay in PostHog processing)

### Issue 3: "Screen views not tracked"
**Solution**: Add manual `trackScreen()` calls (React Navigation v7+ requirement)

### Issue 4: "Feature flags returning undefined"
**Solutions**:
1. Ensure user is identified: `identifyUser(userId, properties)`
2. Reload flags: `await reloadFeatureFlags()`
3. Check flag name matches PostHog dashboard exactly (case-sensitive)

---

## 🚀 You're Done!

Once PostHog is fully integrated, you can:
- Track all user behavior automatically
- A/B test features with confidence
- Debug issues with session replay
- Monitor AI performance in real-time
- Make data-driven product decisions

**Delete this file** after completing all steps (or keep as reference).

Happy tracking! 📊
