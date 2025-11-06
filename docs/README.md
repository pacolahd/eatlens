# EatLens Documentation

## 📝 Living Documentation Policy

**IMPORTANT: These are living documents that evolve with the project.**

When working on this codebase:
- ✅ **UPDATE these docs** when you add, modify, or remove features
- ✅ **UPDATE CLAUDE.md** when architectural decisions or key patterns change
- ✅ **KEEP SYNCHRONIZED**: Ensure docs reflect the current state of the codebase
- ✅ **BE SPECIFIC**: Include implementation details, not just concepts

Future Claude Code sessions will rely on these documents to understand the project. Keeping them updated ensures consistent, high-quality development.

---

## 📚 Documentation Index

### Core Architecture & Planning

**[EatLens - Master Product Document.md](./EatLens%20-%20Master%20Product%20Document.md)**
- Complete product vision and value proposition
- Full tech stack with rationale
- 4-week development timeline
- Business model (7-day trial, $4.99/month premium)
- Database schema
- Feature prioritization

### State Management

**[How TanStack Query, Zustand, and AsyncStorage Work Together.md](./How%20TanStack%20Query%2C%20Zustand%2C%20and%20AsyncStorage%20Work%20Together.md)**
- Complete architecture of data flow
- When to use TanStack Query vs Zustand vs AsyncStorage
- Server data vs client data patterns
- Caching and persistence strategies
- Practical examples with code

### Analytics & Observability

**[PostHog Integration Guide.md](./PostHog%20Integration%20Guide.md)**
- Complete PostHog setup for React Native and Edge Functions
- LLM observability for Gemini API tracking (tokens, costs, latency)
- Feature flags with gradual rollouts and A/B testing
- Event tracking patterns and best practices
- Session replay configuration and privacy
- Error tracking and debugging
- Surveys (NPS, PMF) and user feedback
- RevenueCat integration for subscription events
- Cost optimization strategies

**[Analytics Strategy.md](./Analytics%20Strategy.md)**
- North Star Metric: Weekly Active Meal Loggers (WAML)
- Key metrics framework (acquisition, engagement, retention, monetization)
- Dashboard configurations (Executive, Product, Growth, Support)
- Funnel definitions and conversion targets
- Retention tracking and cohort analysis
- AI performance monitoring
- Alert configurations (critical, warning, growth alerts)
- Weekly review and monthly deep dive checklists
- Success criteria by stage (pre-launch through scale)

### User Flows

**[EatLens Onboarding Flow.md](./EatLens%20Onboarding%20Flow.md)**
- 7-step onboarding process
- Screen-by-screen breakdown
- Data collection and storage patterns
- Analytics tracking
- Resume capability for incomplete onboarding

### Image & AI Features

**[Multiple Images Support - Breakdown.md](./Multiple%20Images%20Support%20-%20Breakdown.md)**
- Camera flows for capturing 1-5 images per meal
- Single photo vs multiple photo flows
- Gallery selection flow
- AI prompt differences for single vs multiple images
- Database structure for image arrays
- Upload and performance considerations

**[AI Failure Handling System - Complete Design.md](./AI%20Failure%20Handling%20System%20-%20Complete%20Design.md)**
- 10 detailed failure scenarios with UX flows
- Low confidence analysis handling
- Poor image quality detection
- Non-food detection
- Offline scenarios
- API errors and rate limiting
- User guidance and education
- Error recovery patterns

### Special Features

**[Special Features Breakdown.md](./Special%20Features%20Breakdown.md)**
- **Feature 1**: AI Thought Process / Analysis Breakdown
- **Feature 2**: Basic Insights Dashboard
- **Feature 3**: Smart Error Handling & User Guidance
- **Feature 4**: Simple Contextual Reminders
- Implementation details, dev time, cost analysis for each
- What we're building vs what we're NOT building (scope management)

### Notifications & Automation

**[Time-Based Features, Notifications, and Automation.md](./Time-Based%20Features%2C%20Notifications%2C%20and%20Automation.md)**
- Complete notification architecture
- Expo Notifications for push and local reminders
- Resend for transactional emails
- Supabase pg_cron for scheduled jobs
- Database triggers for event automation
- Trial management system
- Weekly summary emails
- Re-engagement campaigns
- Streak tracking and notifications

---

## 🎯 Quick Reference

### Tech Stack
- **Frontend**: React Native + Expo 54, Expo Router v6
- **Styling**: NativeWind v4 + Gluestack UI
- **State**: TanStack Query + Zustand + AsyncStorage
- **Backend**: Supabase (Database, Auth, Storage, Edge Functions, Realtime)
- **AI**: Gemini 2.0 Flash via Supabase Edge Functions
- **Analytics**: PostHog (LLM observability, feature flags, product analytics, session replay)
- **Notifications**: Expo Notifications + Resend
- **Payments**: RevenueCat

### Key Patterns

**Server Data (TanStack Query):**
- Meals, AI analysis results, user profiles
- Automatic caching, background refetching
- Optimistic updates

**Client Data (Zustand):**
- Auth state, UI preferences, onboarding progress
- Persisted via AsyncStorage middleware
- Instant synchronous access

**Database Security:**
- Row Level Security (RLS) on all tables
- `SECURITY INVOKER` for functions
- `search_path = ''` to prevent injection
- Fully qualified object names

### Development Workflow

1. Read relevant docs before implementing features
2. Follow Supabase best practices (see CLAUDE.md)
3. Update docs when making architectural changes
4. Test with PostHog analytics events
5. Use MCP Supabase tools for database operations

---

## 💡 How to Use These Docs

**For New Features:**
1. Check if there's existing documentation
2. Read the relevant doc file completely
3. Implement following the patterns described
4. Update the doc with any changes or learnings

**For Bug Fixes:**
1. Understand the feature via docs
2. Identify where the pattern broke
3. Fix and update docs if the pattern was unclear

**For Architecture Changes:**
1. Update the affected doc files
2. Update CLAUDE.md if it's a core pattern
3. Consider impact on related features

---

## 🔄 Maintenance

These docs should be reviewed and updated:
- ✅ When adding new features
- ✅ When modifying existing features
- ✅ When changing tech stack decisions
- ✅ When discovering better patterns
- ✅ After major refactors

Keep documentation as a first-class concern, not an afterthought.
