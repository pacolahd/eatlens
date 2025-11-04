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

### Key Tables
```sql
profiles             -- User data, trial info, streaks
meals                -- Meal records with AI analysis
ai_usage             -- AI call tracking for limits
expo_push_tokens     -- Push notification tokens
```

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

### Auth Flow
- Supabase Auth for signup/login
- Session stored in Zustand (persisted to AsyncStorage)
- Trial starts on first meal log
- `trial_start_date` in `profiles` table

### Trial Logic
- 7 days free, 5 AI analyses per day
- Daily reset at midnight (pg_cron job)
- In-app banner when 2 days remaining
- Email reminders Days 5, 6, 7 (via Resend)
- Trial expires → block AI analysis, prompt upgrade

### Premium Upgrade
- RevenueCat for subscriptions
- $4.99/month
- Unlimited AI analyses
- Update `is_premium` flag in database
- Remove trial banner immediately (Supabase Realtime)

---

## 📦 Development Commands

### Running the App
- `npm start` - Start Expo dev server
- `npm run android` - Run on Android
- `npm run ios` - Run on iOS
- `npm run web` - Run web version

### Building
- `npm run build` - Export web build to `dist/`
- `npx expo-doctor` - Health check

### Testing
- `npm test` - Run Jest tests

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

- Strict mode enabled
- Expo Router generates typed routes in `.expo/types/`
- Path aliases: `@/components`, `@/services`, etc.
- Generate Supabase types: `mcp__supabase__generate_typescript_types`

---

## 📈 Analytics (PostHog)

Track key events:
- `meal_added` - When user saves meal
- `ai_analysis_completed` - AI finishes analysis
- `ai_reasoning_expanded` - User views AI reasoning
- `insights_tab_viewed` - User checks insights
- `trial_banner_shown` - Trial warning displayed
- `upgrade_button_clicked` - User initiates upgrade
- `streak_milestone_reached` - 7, 30, 100 day streaks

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
