
## Quick Reference

This master document contains high-level decisions and architecture. For implementation details, see:

📁 **Project Notes (Detailed Documentation made on Obsidian):**

- `AI Failure Handling System - Complete Design.md`
- `Multiple Images Support - Breakdown.md`
- `EatLens Onboarding Flow.md`
- `Special Features Breakdown.md`
- `How TanStack Query, Zustand, and AsyncStorage Work Together.md`
- `Time-Based Features, Notifications, and Automation.md`

---

## Product Overview

### Vision

**"See Your Food. Know Your Habits."**

EatLens is an AI-powered food journaling app that eliminates manual logging. Users photograph meals, AI instantly analyzes ingredients and healthiness, and the app reveals eating patterns over time.

### Core Value Proposition

- **No calorie counting** - Focus on patterns, not numbers
- **Camera-first** - Photo → AI analysis in 3-5 seconds
- **Pattern insights** - Understand eating habits automatically
- **Gamification** - Streaks and milestones drive engagement
- **Transparency** - AI shows its reasoning (trust-building)

### Target User

- Age: 25-45
- Health-conscious but not obsessive
- Frustrated with manual food tracking
- Comfortable with photo-first apps (Instagram users)
- Wants to improve eating habits without complexity

### Business Model

- **Free Trial:** 7 days, 5 AI analyses per day
- **Premium:** $9.99/month, unlimited AI analyses
- **Future:** Tiered pricing ($14.99, $19.99 with additional features)

---

## Technology Stack

### Frontend Development

**Core Framework:**

- React Native + Expo SDK 52+
- Expo Router (file-based navigation)

**UI & Styling:**

- **Gluestack UI** (component library with starter kit)
- **NativeWind** (Tailwind CSS for React Native - built into Gluestack)
- Custom theming via Gluestack configuration

**State Management:**

- **TanStack Query v5** - Server state (meals, profiles, insights from Supabase)
- **Zustand** - Client state (auth, UI preferences, onboarding)
- **AsyncStorage** - Persistent storage (backup for both)
    - _See: `How TanStack Query, Zustand, and AsyncStorage Work Together.md`_

**Camera & Image Processing:**

- `expo-camera` - Camera interface
- `expo-image-manipulator` - Resize, compress, rotate
- `react-native-image-crop-picker` - Native crop UI (optional user tool)

**Development Tools:**

- **IDE:** WebStorm
- **AI Assistant:** Claude Code (primary development tool)
- **Package Manager:** npm or yarn
- **Hot Reload:** Expo Go (development), EAS Build (production)

### Backend Infrastructure

**Backend-as-a-Service:**

- **Supabase** (complete backend solution)
    - PostgreSQL database
    - Authentication (email/password)
    - Storage (meal images)
    - Edge Functions (serverless, Deno runtime)
    - Real-time subscriptions (future use)

**Database Management:**

- **Supabase MCP** (Model Context Protocol)
- Direct database operations via Claude Code
- Schema migrations and management

### AI Integration

**AI Model:**

- **Google Gemini 2.0 Flash**
- Multimodal (text + images)
- Cost-effective (~$0.00003-$0.00008 per analysis)

**Architecture:**

- Server-side AI calls only (via Supabase Edge Functions)
- API keys never exposed to client
- Two prompt versions:
    - Single image prompt (1 photo)
    - Multiple image prompt (2-5 photos)

### Analytics & Monitoring

**Analytics:**

- **PostHog** (events, funnels, retention, session replay)
- Self-hosted or cloud option
- Privacy-focused

**Monitoring:**

- Supabase logs (Edge Functions, database)
- Expo error reporting
- Custom error tracking in PostHog

### Deployment

**Mobile Apps:**

- **Expo EAS Build** (native builds)
- **App Store** (iOS) - TestFlight for beta
- **Google Play Store** (Android)

**Backend:**

- Supabase hosting (managed)
- Edge Functions auto-deployed from Git

---

## Data Architecture

### Three-Tier State Management

**1. TanStack Query (Server State)**

- **Purpose:** Manage data from Supabase database
- **Use Cases:**
    - User's meal history
    - User profile data
    - Insights calculations
    - AI usage logs
- **Features:**
    - In-memory caching (configurable stale time)
    - Automatic refetching (on focus, reconnect)
    - Optimistic updates (instant UI feedback)
    - Optional persistence to AsyncStorage (offline access)
- **Configuration:**
    - Stale time: 5 minutes (meals), 1 hour (insights)
    - Cache time: 24 hours
    - Retry: 3 attempts with exponential backoff

**2. Zustand (Client State)**

- **Purpose:** App-level state not synced to server
- **Use Cases:**
    - Authentication state (user object, session, isAuthenticated)
    - UI preferences (selected filters, theme)
    - Onboarding progress (temporary, cleared after completion)
    - Streak tracking (current_streak, longest_streak, last_meal_date)
- **Stores:**
    - `authStore` - User session and trial status
    - `uiStore` - Preferences and filters
    - `onboardingStore` - Temporary, deleted post-onboarding
- **Middleware:**
    - `persist` - Auto-saves to AsyncStorage
    - Selective persistence (choose what to save)

**3. AsyncStorage (Persistence Layer)**

- **Purpose:** Device-local persistent storage
- **Use Cases:**
    - Backup for Zustand stores
    - Optional cache for TanStack Query
    - Simple flags (carousel_shown, camera_tutorial_shown)
- **Keys:**
    - `zustand-auth-store`
    - `zustand-ui-store`
    - `zustand-onboarding-store` (temporary)
    - `REACT_QUERY_OFFLINE_CACHE` (optional)
    - `carousel_shown`, `camera_tutorial_shown`

_Full architecture details: `How TanStack Query, Zustand, and AsyncStorage Work Together.md`_

---

## Database Schema

### Core Tables

**profiles**

```sql
id UUID PRIMARY KEY (references auth.users)
email TEXT
name TEXT
created_at TIMESTAMP

-- Trial & Subscription
trial_start_date TIMESTAMP
is_premium BOOLEAN DEFAULT false
onboarding_completed BOOLEAN DEFAULT false
onboarding_completed_at TIMESTAMP

-- Onboarding Data
goals TEXT[] (array of selected goals)
notification_preferences JSONB

-- Streak Tracking
last_meal_date DATE
current_streak INTEGER DEFAULT 0
longest_streak INTEGER DEFAULT 0
daily_meal_count_today INTEGER DEFAULT 0
```

**meals**

```sql
id UUID PRIMARY KEY
user_id UUID REFERENCES profiles(id)
created_at TIMESTAMP

-- Meal Data
meal_type TEXT (breakfast/lunch/dinner/snack)
description TEXT (AI-generated)
ingredients TEXT[] (array)
cuisine TEXT
healthiness TEXT (very-healthy/healthy/moderate/indulgent/very-indulgent)
notes TEXT (optional user notes)

-- Images (Multiple Support)
image_urls TEXT[] (array of Storage URLs)
image_count INTEGER
primary_image_url TEXT (first image, for thumbnails)

-- AI Metadata
confidence FLOAT (0.0 to 1.0)
ai_reasoning JSONB ({ingredient_identification, nutritional_balance, healthiness_factors})
ai_attempted BOOLEAN DEFAULT false
ai_failed BOOLEAN DEFAULT false
failure_reason TEXT

-- User Modifications
manually_edited BOOLEAN DEFAULT false
edited_fields TEXT[] (which fields user changed)
```

**ai_usage**

```sql
id UUID PRIMARY KEY
user_id UUID REFERENCES profiles(id)
created_at TIMESTAMP

-- Usage Tracking
image_count INTEGER (how many images analyzed)
analysis_successful BOOLEAN
error_type TEXT (if failed)
response_time_ms INTEGER
cost FLOAT (estimated cost)
```

**expo_push_tokens**

```sql
id UUID PRIMARY KEY
user_id UUID REFERENCES profiles(id)
token TEXT UNIQUE
device_type TEXT (ios/android)
created_at TIMESTAMP
last_used_at TIMESTAMP
```

### Indexes

```sql
CREATE INDEX idx_meals_user_date ON meals(user_id, created_at DESC);
CREATE INDEX idx_meals_meal_type ON meals(meal_type);
CREATE INDEX idx_profiles_trial ON profiles(trial_start_date);
CREATE INDEX idx_ai_usage_user ON ai_usage(user_id, created_at DESC);
```

---

## Core Features (MVP)

### 1. Authentication & Onboarding

**7-Step Onboarding Flow:**

1. **Carousel Slide 1:** The Hook - "See Your Food. Know Your Habits."
2. **Carousel Slide 2:** The Magic - AI demonstration
3. **Carousel Slide 3:** Call to Action - "Start Your Free Trial"
4. **Account Creation:** Name, email, password (DB write: create user)
5. **Goals Selection:** Optional, 0-2 goals (saved locally)
6. **Reminders Setup:** Optional, 1-5 reminders/day (saved locally)
7. **Completion:** Batch save to DB, schedule notifications, launch app

**Key Details:**

- Only 2 database writes (account creation + batch completion)
- Local storage enables resume if user exits mid-flow
- Trial starts at account creation (step 4)
- Onboarding takes 3-4 minutes average

_Full details: `EatLens Onboarding Flow.md`_

### 2. Camera & Image Capture

**Capture Modes:**

1. **Take Photo** - Single photo (80% of users, simplest flow)
2. **Take Multiple** - 2-5 photos from camera (detailed documentation)
3. **Choose from Gallery** - Multi-select from existing photos

**Image Processing:**

- Automatic resize to 1600px max (maintain aspect ratio)
- Compress to 80% JPEG quality
- **NO auto-cropping** (user controls their framing)
- Optional crop button (opens native crop UI)
- Optional rotate button (90° increments)
- Processing time: ~200ms per image

**User Flow:**

1. Camera opens (with optional framing guide)
2. User captures photo(s)
3. Preview screen with edit tools
4. User taps "Analyze with AI"
5. Upload + AI analysis (3-8 seconds)
6. Results screen

_Full details: `Multiple Images Support - Breakdown.md`_

### 3. AI Analysis System

**Architecture:**

```
User App → Supabase Storage (upload images)
         → Edge Function (analyze-meal)
         → Gemini 2.0 Flash API
         → Parse & Return JSON
         → App displays results
```

**Two AI Prompts:**

**Prompt A - Single Image (1 photo):**

- Standard meal analysis
- Returns: description, ingredients, meal_type, cuisine, healthiness, confidence, reasoning

**Prompt B - Multiple Images (2-5 photos):**

- Combined analysis from all angles
- Prompt: "Analyze these [X] photos of the same meal..."
- Higher confidence due to multiple perspectives
- Returns: same structure, comprehensive results

**AI Response Structure:**

```json
{
  "description": "Grilled salmon with quinoa and roasted vegetables",
  "meal_type": "dinner",
  "ingredients": ["salmon", "quinoa", "broccoli", "carrots"],
  "cuisine": "healthy",
  "healthiness": "very-healthy",
  "confidence": 0.92,
  "reasoning": {
    "ingredient_identification": "I identified salmon by...",
    "nutritional_balance": "This meal combines...",
    "healthiness_factors": "Rated very-healthy because..."
  }
}
```

**Rate Limiting:**

- Free users: 5 analyses per day (server-side enforcement)
- Premium users: Unlimited
- Reset at midnight (user timezone)
- Tracked in `ai_usage` table

**Cost:**

- Single image: ~$0.00003
- Multiple images (avg 2): ~$0.00004
- Multiple images (max 5): ~$0.00008
- Monthly (1000 users, 20k meals): ~$0.80

### 4. AI Failure Handling

**Comprehensive error handling system with graceful degradation:**

**Failure Types:**

- Network errors (timeout, no connection)
- API errors (500, 502, 503, 429)
- Content issues (low confidence, not food, poor quality)
- User limits (daily limit, trial expired)
- System failures (upload failed, database error)

**Response Strategy:**

- Contextual error messages (specific to issue type)
- Always provide fallback option (manual entry)
- Retry mechanisms where appropriate
- Background retry queue (3 attempts, 5-minute intervals)
- All failures tracked in PostHog

**Examples:**

- Low confidence (<0.3): Show results with disclaimer, allow editing
- Poor quality: "This photo is a bit dark. Try better lighting."
- Non-food: "This doesn't look like food. Want to try again?"
- Network error: "Connection issue. Try again or save without analysis."
- Daily limit: "Daily limit reached. Upgrade or save manually."

_Full details: `AI Failure Handling System - Complete Design.md`_

### 5. Food Journal

**Meal Storage:**

- Multiple images per meal (1-5 photos)
- All images stored as array in `image_urls`
- Primary image (first) used for thumbnails
- Complete AI analysis stored
- User can edit any field before/after saving

**History View:**

- Filter by time period (day/week/month/year)
- Swipeable date navigation
- Meal cards with primary image thumbnail
- Multi-image indicator ("+2 more")
- Tap to view full details

**Meal Detail View:**

- Swipeable carousel of all images
- Full AI analysis
- Expandable AI reasoning section
- Edit/delete options
- User notes field

### 6. Insights Dashboard

**Database-Driven Insights (No AI):**

**Weekly Summary:**

- Total meals logged this week
- Current streak (consecutive days with meals)
- Meal type distribution (breakfast/lunch/dinner/snack %)
- Most active day of week
- Average healthiness rating

**All-Time Stats:**

- Total meals logged
- Total days logging
- Longest streak ever
- Current streak status
- Healthiest meal type (by avg rating)
- Most frequently logged meal type

**Implementation:**

- SQL aggregations and GROUP BY queries
- Client-side streak calculation algorithm
- Cached for 1 hour in TanStack Query
- Invalidated when meal added/deleted
- Cost: $0 (no AI, just database)

_Streak algorithm details: `How TanStack Query, Zustand, and AsyncStorage Work Together.md`_

### 7. Notifications System

**Local Notifications (Work Offline):**

- User configures 1-5 reminders per day during onboarding
- Custom times for each reminder
- Scheduled locally on device (no server needed)
- Repeat daily at specified times

**Contextual Messages:** Messages adapt based on user state:

- **On Streak (≥3 days):** "🔥 Don't break your 5-day streak! Log breakfast."
- **Missed Yesterday:** "👋 Start fresh today! Log breakfast."
- **Multiple Today:** "✅ Great job logging 2 meals today! Ready for dinner?"
- **None Today:** "📸 Haven't logged today. Capture dinner."
- **Default:** "🍽️ Time for breakfast! Ready to log your meal?"

**Context Detection:**

- Simple algorithm checks: current_streak, last_meal_date, daily_meal_count_today
- Determines appropriate message template
- No AI needed
- Cost: $0

**Push Token Storage:**

- Tokens stored in database (future use)
- Can send server-triggered push notifications later
- Not used in MVP (local notifications sufficient)

_Full details: `Time-Based Features, Notifications, and Automation.md`_

### 8. Profile Management

**Display:**

- Name, email
- Trial status (days remaining) or Premium badge
- Notification preferences
- Goals (if set)

**Actions:**

- Edit name
- Update notification preferences (times, frequency)
- Change goals
- Logout
- Delete account (future)

---

## Special Features (MVP)

### 1. AI Thought Process / Reasoning

**What:** Transparent explanation of AI's decision-making process

**Implementation:**

- Enhanced Gemini prompt requests reasoning
- Returns 3 subsections in JSON:
    - 🔍 Ingredient Identification: "I identified avocado by its bright green color..."
    - ⚖️ Nutritional Balance: "This meal combines protein, healthy fats..."
    - ⭐ Healthiness Rating: "Rated 'Very Healthy' because..."
- Stored in `ai_reasoning` JSONB field
- Displayed as expandable section in results

**Cost Impact:**

- ~100 extra output tokens per analysis
- Increase: ~$0.000015 per meal
- Total: ~$0.30/month for 1000 users
- Negligible

**Value:**

- Builds trust ("AI shows its work")
- Educational for users
- Competitive differentiator
- Reduces "black box" concern

### 2. Basic Insights Dashboard

**What:** Data-driven patterns from meal history

**Implementation:**

- SQL queries and aggregations only
- No AI calls needed
- Metrics calculated in real-time
- Client-side streak algorithm

**Displayed Metrics:**

- Meal counts and distributions
- Streak tracking (current + longest)
- Average healthiness
- Most active day/time
- Eating frequency patterns

**Cost:** $0 (database queries only)

### 3. Smart Error Handling

**What:** Contextual guidance when AI struggles

**Implementation:**

- Enhanced Gemini prompt includes quality assessment
- Edge Function classifies error severity
- App displays specific, helpful messages
- Tips based on detected issues

**Error Types & Responses:**

- Low confidence: Show results + disclaimer + edit tools
- Poor quality: "Image is blurry. Hold camera steady next time."
- Non-food: "This doesn't appear to be food. Try again?"
- Network failure: Retry + manual entry option
- API timeout: Extended wait + save without analysis

**All failures logged in PostHog for system improvement**

### 4. Contextual Reminders

**What:** Notification messages personalized to user behavior

**Implementation:**

- Database tracks: last_meal_date, current_streak, daily_meal_count
- Simple algorithm determines context
- Select appropriate message template
- Schedule with context

**Cost:** $0 (no AI, simple logic)

_Full details: `Special Features Breakdown.md`_

---

## Analytics & Tracking (PostHog)

### Key Events

**Onboarding:**

- `carousel_started`, `carousel_slide_viewed`, `carousel_completed`
- `user_registered`, `onboarding_goals_selected`, `notification_permission_granted`
- `onboarding_completed`, `first_meal_captured`, `first_meal_saved`

**Core Usage:**

- `app_opened`, `camera_opened`, `photo_captured`
- `meal_analyzed`, `meal_saved`, `meal_edited`, `meal_deleted`
- `history_viewed`, `insights_viewed`

**AI Performance:**

- `ai_analysis_started`, `ai_analysis_succeeded`, `ai_analysis_failed`
- `ai_reasoning_expanded`, `low_confidence_analysis_shown`

**Engagement:**

- `streak_milestone_reached` (7, 14, 30, 100 days)
- `notification_tapped`, `insights_milestone`

**Monetization:**

- `trial_expired_paywall_shown`, `upgrade_prompt_shown`
- `premium_upgrade_clicked`, `subscription_completed`

### Success Metrics

**Activation:**

- Carousel → Account: >60%
- Account → First meal: >70%
- First meal within 24h: >60%

**Engagement:**

- DAU/MAU: >40%
- Meals per week: >3
- 7-day retention: >40%
- 30-day retention: >20%

**AI Quality:**

- Success rate: >90%
- Average confidence: >0.7
- User acceptance (no edit): >70%

**Monetization:**

- Trial → Premium: >10%
- Monthly churn: <5%
- LTV:CAC: >3:1

---

## Development Workflow

### Initial Setup

**1. WebStorm IDE Configuration:**

- Install Node.js 18+
- Install Expo CLI: `npm install -g expo-cli`
- Install EAS CLI: `npm install -g eas-cli`
- Configure React Native tools in WebStorm
- Set up Git integration

**2. Project Initialization:**

```bash
# Create Expo project with Gluestack starter kit
npx create-expo-app@latest -e with-gluestack-ui

# Navigate to project
cd [project-name]

# Install additional dependencies
npx expo install expo-router expo-camera expo-image-manipulator
npx expo install @tanstack/react-query zustand @react-native-async-storage/async-storage
```

**3. Supabase Setup:**

- Create new Supabase project
- Configure authentication (email/password)
- Create database schema via Supabase MCP (use Claude Code)
- Set up Storage bucket: `meal-images` (public)
- Create Edge Functions: `analyze-meal`
- Generate API keys (anon, service role)

**4. Environment Configuration:**

```bash
# .env file
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_key (Edge Functions only)
GEMINI_API_KEY=your_gemini_key (Edge Functions only)
EXPO_PUBLIC_POSTHOG_KEY=your_posthog_key
```

**5. PostHog Setup:**

- Create PostHog account
- Get project API key
- Install SDK: `npx expo install posthog-react-native`
- Configure in app initialization

### Development with Claude Code

**Primary Tool:** Claude Code (AI-assisted development)

**Workflow:**

1. Use Claude Code for feature implementation
2. Leverage Supabase MCP for database operations
3. WebStorm for editing, debugging, Git
4. Test with Expo Go on physical device
5. Build with EAS for production

**Claude Code Commands:**

- Database schema creation
- Edge Function implementation
- Component generation
- State management setup
- Navigation configuration

### Testing Strategy

**Development:**

- Expo Go on iOS/Android devices
- Hot reload for rapid iteration
- Console logs for debugging
- React Native Debugger

**Pre-Production:**

- EAS Build (development profile)
- TestFlight (iOS) / Internal testing (Android)
- Beta testers (friends, family)
- PostHog session replay

**Production:**

- EAS Build (production profile)
- App Store review
- Staged rollout (10% → 50% → 100%)
- Monitor analytics and errors

---

## 4-Week Development Timeline

### Week 1: Foundation

**Goal:** Project setup, authentication, basic navigation

- [ ] Initialize project with Gluestack starter kit
- [ ] Configure Supabase (database, auth, storage)
- [ ] Create database schema via Supabase MCP
- [ ] Implement authentication (register/login/logout)
- [ ] Set up Expo Router navigation structure
- [ ] Configure TanStack Query + Zustand
- [ ] Test authentication flow

### Week 2: Core Features

**Goal:** Camera, AI analysis, meal CRUD

- [ ] Implement camera capture (single photo)
- [ ] Build image processing (resize, compress)
- [ ] Set up Supabase Storage upload
- [ ] Create Edge Function: `analyze-meal`
- [ ] Integrate Gemini API (single image prompt)
- [ ] Display AI analysis results
- [ ] Implement meal save/edit/delete
- [ ] Build basic meal history view

### Week 3: User Experience

**Goal:** Onboarding, insights, profile

- [ ] Build 7-step onboarding flow (see `EatLens Onboarding Flow.md`)
- [ ] Implement history filtering (day/week/month/year)
- [ ] Create insights dashboard (SQL aggregations)
- [ ] Build profile screen
- [ ] Set up notification system
- [ ] Implement streak tracking algorithm
- [ ] Add multiple image support (see `Multiple Images Support - Breakdown.md`)
- [ ] Create multiple image prompt

### Week 4: Polish & Launch Prep

**Goal:** Special features, error handling, analytics

- [ ] Add AI reasoning display (expandable section)
- [ ] Implement error handling (see `AI Failure Handling System - Complete Design.md`)
- [ ] Add contextual notifications
- [ ] Integrate PostHog analytics
- [ ] Implement rate limiting (5/day free, unlimited premium)
- [ ] Test all flows end-to-end
- [ ] Fix bugs and polish UI
- [ ] Prepare app store assets (screenshots, descriptions)
- [ ] Submit to App Store / Play Store

---

## Post-MVP Roadmap

### Phase 2: Engagement (Months 2-3)

- Week-over-week comparison insights ("80% more vegetables this week!")
- Trend charts and visualizations
- Predictive reminders ("You usually snack at 3 PM")
- Achievements/badges system
- Social sharing (meal cards to Instagram)

### Phase 3: Intelligence (Months 3-4)

- AI pattern analysis ("You eat healthier on weekdays")
- Personalized meal recommendations
- Recipe suggestions
- Goal tracking (set specific nutrition goals)
- AI coaching

### Phase 4: Advanced Features (Months 4-6)

- Nutritional tracking (integrate nutrition database)
- Calorie and macro estimates
- Meal planning
- Shopping lists
- Integrations (Apple Health, Google Fit)
- Community features (friends, challenges)

### Phase 5: Monetization (Months 6-12)

- Premium tiers (Basic $9.99, Plus $14.99, Pro $19.99)
- B2B offerings (corporate wellness)
- Marketplace (meal kits, grocery delivery)
- Partnerships with nutritionists

---

## Key Design Principles

1. **Speed Over Perfection** - Ship MVP in 4 weeks, iterate based on feedback
2. **Camera-First Experience** - Photo → instant results, minimal friction
3. **Trust Through Transparency** - AI shows reasoning, builds user confidence
4. **Respect User Intent** - No forced features, user controls their experience
5. **Graceful Degradation** - Always provide fallback (manual entry, retry)
6. **Data Privacy** - Server-side AI, user data secure, no selling data

---

## Critical Reminders

### For Claude Code Development

**Tools Available:**

- WebStorm IDE for editing
- Claude Code for AI-assisted implementation
- Supabase MCP for database operations
- Expo Go for testing
- EAS Build for production

**UI Framework:**

- Gluestack UI components (built on NativeWind)
- NativeWind = Tailwind CSS for React Native
- Use Tailwind utility classes for styling
- Gluestack provides pre-built components (Button, Input, Card, etc.)

**State Management Pattern:**

- Server data → TanStack Query
- Client data → Zustand
- Persistence → AsyncStorage (automatic via middleware)
- _See: `How TanStack Query, Zustand, and AsyncStorage Work Together.md`_

**Image Processing:**

- NO auto-cropping (user controls framing)
- Only resize + compress automatically
- Optional crop/rotate tools (user-initiated)
- _See: `Multiple Images Support - Breakdown.md`_

**AI Integration:**

- Always server-side (Edge Functions)
- Two prompts (single vs multiple images)
- Rate limiting enforced server-side
- All failures handled gracefully
- _See: `AI Failure Handling System - Complete Design.md`_

### Key Trade-offs Made

**Chose Speed:**

- ❌ Not building: Complex meal planning, nutritional database, social features
- ✅ Building: Core camera → AI → insights flow
- **Reason:** Validate product-market fit fast

**Chose Simplicity:**

- ❌ Not building: Auto-crop, filters, image enhancement
- ✅ Building: Simple resize + optional user tools
- **Reason:** Respect user's framing choices

**Chose Database-Driven:**

- ❌ Not building: AI-generated insights (Phase 3)
- ✅ Building: SQL aggregation insights
- **Reason:** $0 cost, fast implementation

**Chose Local Notifications:**

- ❌ Not building: Server push notifications
- ✅ Building: Local scheduled notifications
- **Reason:** Simpler, works offline, sufficient for MVP

---

## Success Criteria

**MVP is successful if:**

1. ✅ Launched in 4 weeks
2. ✅ Users can capture meal → get AI analysis → save to journal (core flow works)
3. ✅ AI success rate >85% (may be lower initially, improve over time)
4. ✅ First 100 users complete onboarding
5. ✅ Activation rate >25% (signup → first meal)
6. ✅ At least 20% of trial users log 3+ meals in first week

**Validation metrics to watch:**

- Are users returning daily? (retention)
- Are users maintaining streaks? (engagement)
- Do users accept AI results? (AI quality)
- Would users pay? (willingness surveys, trial conversion)

---

## Next Immediate Steps

1. ⬜ **Review this master document** - Confirm all decisions captured
2. ⬜ **Create Supabase project** - Database, auth, storage
3. ⬜ **Initialize Expo app** - Gluestack starter kit
4. ⬜ **Configure Supabase MCP** - Database operations via Claude Code
5. ⬜ **Set up PostHog** - Analytics tracking
6. ⬜ **Begin development** - Follow timeline above

---

## Documentation Structure

```
📁 Project Root
└── 📁 Project Notes
    ├── 📄 "EatLens - Master Product Document" (This overview document)
    ├── 📝 AI Failure Handling System - Complete Design.md
    ├── 📝 Multiple Images Support - Breakdown.md
    ├── 📝 EatLens Onboarding Flow.md
    ├── 📝 Special Features Breakdown.md
    ├── 📝 How TanStack Query, Zustand, and AsyncStorage Work Together.md
    └── 📝 Time-Based Features, Notifications, and Automation.md
```

**How to use:**

- This document: High-level architecture and decisions
- Project notes: Step-by-step implementation details

---


**Build fast. Ship fast. Learn from real users. 🚀**