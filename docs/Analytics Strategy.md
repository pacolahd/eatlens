# EatLens Analytics Strategy

## Table of Contents
1. [Overview](#overview)
2. [North Star Metric](#north-star-metric)
3. [Key Metrics Framework](#key-metrics-framework)
4. [Dashboard Configurations](#dashboard-configurations)
5. [Funnel Definitions](#funnel-definitions)
6. [Retention Tracking](#retention-tracking)
7. [Monetization Metrics](#monetization-metrics)
8. [AI Performance Monitoring](#ai-performance-monitoring)
9. [Alert Configurations](#alert-configurations)
10. [Weekly Review Checklist](#weekly-review-checklist)
11. [Monthly Deep Dive](#monthly-deep-dive)
12. [Success Criteria by Stage](#success-criteria-by-stage)

---

## Overview

This document defines EatLens's analytics strategy, including key metrics, dashboards, alerts, and review cadences. All metrics are tracked in PostHog.

**Philosophy**: Focus on metrics that drive user value and business outcomes, not vanity metrics.

---

## North Star Metric

### Definition
**Weekly Active Meal Loggers (WAML)**: Number of unique users who log at least one meal per week.

### Why This Metric?
- Directly correlates with user value (engaged users find the app useful)
- Leading indicator of retention and monetization
- Balanced (not too easy like DAU, not too hard like premium conversions)

### Target Progression
- **Month 1**: 100 WAML
- **Month 3**: 500 WAML
- **Month 6**: 2,000 WAML
- **Month 12**: 10,000 WAML

### PostHog Query
```sql
-- Weekly Active Meal Loggers
SELECT count(DISTINCT person_id) as waml
FROM events
WHERE event = 'meal_logged'
  AND timestamp >= now() - INTERVAL 7 DAY
```

---

## Key Metrics Framework

### Acquisition Metrics

| Metric | Definition | Target | PostHog Event |
|--------|------------|--------|---------------|
| **New Signups** | Accounts created | +20%/month | `account_created` |
| **Signup Conversion Rate** | Landing page → Signup | >30% | Funnel: `landing_page_viewed` → `account_created` |
| **Attribution Source** | Where users came from | - | Property: `signup_source` |
| **Cost Per Acquisition (CPA)** | Marketing spend ÷ Signups | <$5 | Calculated externally |

### Activation Metrics

| Metric | Definition | Target | PostHog Event |
|--------|------------|--------|---------------|
| **Onboarding Completion Rate** | % who finish onboarding | >80% | Funnel: `account_created` → `onboarding_completed` |
| **Time to First Meal** | Signup → First meal logged | <24 hours | `trial_started` (first meal) |
| **First Week Meals** | Meals in first 7 days | >5 meals | Trend: `meal_logged` filtered by signup date |

### Engagement Metrics

| Metric | Definition | Target | PostHog Event |
|--------|------------|--------|---------------|
| **Daily Active Users (DAU)** | Unique users per day | Growing +5%/week | `$screen` event (any interaction) |
| **Weekly Active Users (WAU)** | Unique users per week | Growing +20%/month | `$screen` event (any interaction) |
| **Monthly Active Users (MAU)** | Unique users per month | 10K by Month 12 | `$screen` event (any interaction) |
| **DAU/MAU Ratio** | Stickiness measure | >20% (1-2x/week usage) | DAU ÷ MAU |
| **Meals Per Week** | Avg meals per active user | >7 (1 meal/day) | Trend: count(`meal_logged`) / count(distinct person_id) |
| **AI Reasoning View Rate** | % who expand AI reasoning | >40% | `ai_reasoning_expanded` / `meal_logged` |
| **Insights Tab Engagement** | % who view insights weekly | >60% | Weekly count(distinct person_id where `insights_tab_viewed`) / WAU |

### Retention Metrics

| Metric | Definition | Target | Measurement |
|--------|------------|--------|-------------|
| **Day 1 Retention** | % active on day after signup | >60% | Retention analysis (PostHog) |
| **Day 7 Retention** | % active 7 days after signup | >40% | Retention analysis |
| **Day 30 Retention** | % active 30 days after signup | >20% | Retention analysis |
| **Churn Rate** | % who stop logging meals (30+ days inactive) | <10%/month | Lifecycle analysis (Dormant %) |

### Monetization Metrics

| Metric | Definition | Target | PostHog Event |
|--------|------------|--------|---------------|
| **Trial Conversion Rate** | Trial → Premium | >15% | Funnel: `trial_started` → `trial_converted` (RevenueCat) |
| **Monthly Recurring Revenue (MRR)** | Total monthly subscription revenue | $10K by Month 12 | RevenueCat integration |
| **Average Revenue Per User (ARPU)** | MRR ÷ MAU | >$1 | Calculated: MRR / MAU |
| **Customer Lifetime Value (LTV)** | Avg revenue per user lifetime | >$30 (6 months retention) | Calculated from churn rate |
| **Paywall Conversion Rate** | Paywall view → Upgrade | >25% | Funnel: `upgrade_button_clicked` → `trial_converted` |

### Product Health Metrics

| Metric | Definition | Target | PostHog Event |
|--------|------------|--------|---------------|
| **AI Success Rate** | % successful AI analyses | >95% | `ai_analysis_completed` / total attempts |
| **AI Confidence** | Average confidence score | >0.7 | Average of `confidence` property |
| **AI Correction Rate** | % meals users edit AI results | <20% (lower is better) | `ai_correction` / `meal_logged` |
| **App Crash Rate** | Crashes per 1000 sessions | <1% | `$exception` count / session count |
| **Error Rate** | Errors per 1000 events | <5% | `$exception` count / total events |

---

## Dashboard Configurations

### 1. Executive Dashboard (CEO/Founder View)

**Purpose**: High-level business health at a glance

**Metrics**:
- North Star: Weekly Active Meal Loggers (WAML) - Trend (last 12 weeks)
- New Signups - Trend (last 4 weeks)
- MRR - Trend (last 6 months)
- Trial Conversion Rate - Single number + trend
- Day 7 Retention - Single number + trend
- Top 3 Issues - Error count + links to session replays

**Update Frequency**: Real-time (auto-refresh every hour)

**PostHog Setup**:
1. Dashboard → New Dashboard → "Executive Dashboard"
2. Add Insights:
   - Trend: `meal_logged` event, unique users, weekly, last 12 weeks
   - Trend: `account_created` event, total count, weekly, last 4 weeks
   - Number: Total revenue (from RevenueCat integration properties)
   - Funnel: `trial_started` → `trial_converted`, conversion rate
   - Retention: D7 cohort retention
   - Table: Top errors by count, with session replay links

### 2. Product Dashboard (PM/Engineering View)

**Purpose**: Feature usage, engagement, and product quality

**Metrics**:
- Meals Logged - Trend (daily, last 30 days)
- Feature Usage - Bar chart (AI reasoning views, insights views, notifications opened)
- AI Performance:
  - Success rate - Line chart
  - Avg confidence - Line chart
  - Correction rate - Line chart
  - Cost per meal - Line chart
- User Paths - Top 5 common flows
- Session Replays - Filters: errors, low engagement users

**Update Frequency**: Daily

**PostHog Setup**:
1. Dashboard → "Product Dashboard"
2. Add Insights:
   - Trend: `meal_logged`, count, daily, last 30 days
   - Horizontal bar: Events (`ai_reasoning_expanded`, `insights_tab_viewed`, `notification_opened`), count, last 7 days
   - Trend: `$ai_generation` where `$ai_status = 'success'`, percentage, daily
   - Trend: Average of `confidence` property from `meal_logged`, daily
   - Formula: `ai_correction` count / `meal_logged` count, percentage, daily
   - Trend: Sum of `$ai_cost` property / `meal_logged` count, daily
   - Paths: Starting from `onboarding_completed`, top 5 paths
   - Session replays: Filter by `$exception` present OR `meal_logged` count = 0

### 3. Growth Dashboard (Marketing/Growth View)

**Purpose**: Acquisition, activation, and virality

**Metrics**:
- Acquisition Funnel:
  - Landing page views → Signups → Onboarding completed → First meal
- Attribution Breakdown - Pie chart (signup sources)
- Activation Rate - Trend (% who log first meal within 24 hours)
- Viral Coefficient - Calculated (invites sent × invite conversion rate)
- CAC vs LTV - Comparison chart

**Update Frequency**: Weekly

**PostHog Setup**:
1. Dashboard → "Growth Dashboard"
2. Add Insights:
   - Funnel: `landing_page_viewed` → `account_created` → `onboarding_completed` → `trial_started`
   - Pie chart: `account_created` event, breakdown by `signup_source` property
   - Formula: `trial_started` count where `signup_date - now()` < 24 hours / `account_created` count
   - (Manual calculation for now, will track `invite_sent` and `invite_converted` events later)
   - Manual chart comparing CAC (from ad spend) vs LTV (from retention modeling)

### 4. Support Dashboard (Support Team View)

**Purpose**: Identify and debug user issues

**Metrics**:
- Top Errors - Table (error type, count, affected users, links to replays)
- User Complaints - Survey responses (filtered by negative NPS)
- AI Failures - Trend (failed analyses by error type)
- Slow Requests - Table (API latency p95, p99)
- Support Tickets - Count (manual integration or webhook to support tool)

**Update Frequency**: Real-time

**PostHog Setup**:
1. Dashboard → "Support Dashboard"
2. Add Insights:
   - Table: `$exception` event, group by `$exception_type`, count, affected users, session replay links
   - Table: Survey responses where score <= 6, list of comments
   - Trend: `$ai_generation` where `$ai_status = 'error'`, breakdown by `$ai_error_message`, stacked bar chart
   - Table: `$ai_generation` event, p95 and p99 of `$ai_latency_ms` property, last 7 days
   - (Manual or webhook integration for support ticket count)

---

## Funnel Definitions

### 1. Signup to First Meal Funnel (Activation)

**Steps**:
1. `account_created` - User signs up
2. `onboarding_completed` - User finishes onboarding
3. `trial_started` - User logs first meal

**Target Conversion**:
- Step 1 → 2: >80%
- Step 2 → 3: >70%
- Overall: >55%

**Drop-Off Analysis**:
- If drop-off at Step 1 → 2: Onboarding too long/confusing
- If drop-off at Step 2 → 3: Camera/AI issues, unclear value prop

**PostHog Setup**:
```
Funnels → New Funnel → "Activation Funnel"
- Step 1: account_created
- Step 2: onboarding_completed (within 1 day of step 1)
- Step 3: trial_started (within 1 day of step 2)
- Breakdown by: signup_source, platform (iOS vs Android)
```

### 2. Free to Premium Funnel (Monetization)

**Steps**:
1. `trial_started` - First meal logged
2. `trial_banner_shown` - Trial expiry warning shown
3. `upgrade_button_clicked` - User clicked upgrade
4. `trial_converted` - User subscribed (RevenueCat event)

**Target Conversion**:
- Step 1 → 2: ~100% (everyone sees banner)
- Step 2 → 3: >30%
- Step 3 → 4: >50%
- Overall: >15%

**Drop-Off Analysis**:
- If drop-off at Step 2 → 3: Banner not compelling, poor timing
- If drop-off at Step 3 → 4: Paywall friction, pricing issues, payment failures

**PostHog Setup**:
```
Funnels → "Monetization Funnel"
- Step 1: trial_started
- Step 2: trial_banner_shown (within 7 days of step 1)
- Step 3: upgrade_button_clicked (within 1 day of step 2)
- Step 4: trial_converted (within 1 hour of step 3)
- Breakdown by: trial_days_remaining, meals_logged_during_trial
```

### 3. Meal Logging Funnel (Core Loop)

**Steps**:
1. `photo_captured` - User takes photo
2. `ai_analysis_completed` - AI successfully analyzes
3. `meal_logged` - User saves meal

**Target Conversion**:
- Step 1 → 2: >98% (AI should rarely fail)
- Step 2 → 3: >90% (users should rarely abandon after AI analysis)
- Overall: >88%

**Drop-Off Analysis**:
- If drop-off at Step 1 → 2: AI failures, network issues, poor image quality
- If drop-off at Step 2 → 3: Low confidence, dissatisfaction with AI results

**PostHog Setup**:
```
Funnels → "Meal Logging Funnel"
- Step 1: photo_captured
- Step 2: ai_analysis_completed (within 30 seconds of step 1)
- Step 3: meal_logged (within 5 minutes of step 2)
- Breakdown by: meal_type, image_count, confidence score
```

---

## Retention Tracking

### Cohort Retention Analysis

**Definition**: % of users from a signup cohort who return on Day N.

**Key Cohorts**:
1. **Weekly Signup Cohorts**: Users who signed up in Week 1, Week 2, etc.
2. **Monthly Signup Cohorts**: Users who signed up in January, February, etc.

**Retention Periods**:
- Day 1, 3, 7, 14, 30, 60, 90

**PostHog Setup**:
```
Product Analytics → Retention → New Retention Insight
- Cohort: account_created event
- Return event: meal_logged event
- Retention period: Daily, show 90 days
- Breakdown by: signup_source, platform
```

### Retention Targets

| Retention Period | Target | Benchmark (Food/Health Apps) |
|------------------|--------|------------------------------|
| Day 1 | >60% | 40-50% |
| Day 7 | >40% | 20-30% |
| Day 30 | >20% | 10-15% |
| Day 90 | >10% | 5-8% |

### Lifecycle Segmentation

Track users by lifecycle stage:

1. **New**: First week after signup
2. **Returning**: Logged meal in last 7 days (not dormant before)
3. **Resurrecting**: Dormant (>30 days inactive), now active again
4. **Dormant**: No meal logged in last 30 days

**PostHog Setup**:
```
Product Analytics → Lifecycle → New Lifecycle Insight
- Target event: meal_logged
- Returning period: 7 days
- Dormant period: 30 days
- Show as percentage or absolute count
```

**Target Distribution** (for healthy app):
- New: 10-20%
- Returning: 60-70%
- Resurrecting: 5-10%
- Dormant: 10-20%

If Dormant > 30%, focus on re-engagement campaigns.

---

## Monetization Metrics

### Trial Conversion Tracking

**Metric**: % of trial users who convert to premium

**Calculation**:
```sql
SELECT
  count(DISTINCT person_id WHERE event = 'trial_converted') /
  count(DISTINCT person_id WHERE event = 'trial_started')
FROM events
WHERE timestamp >= start_date
```

**Cohort Analysis**: Break down by:
- Signup source (organic, paid, referral)
- Trial length (7 days, 14 days if testing)
- Meals logged during trial (0-2, 3-5, 6-10, 11+)
- AI reasoning views during trial (0, 1-3, 4+)

**Hypothesis**: Users who log 7+ meals during trial AND view AI reasoning 3+ times have 3x higher conversion rate.

### Revenue Metrics

**Monthly Recurring Revenue (MRR)**:
- Tracked via RevenueCat integration
- PostHog event: `subscription_renewed` or `trial_converted`
- Property: `revenue` (in USD)

**Annual Recurring Revenue (ARR)**:
- Formula: MRR × 12

**Churn Rate**:
- % of paying users who cancel per month
- Formula: Cancelled subscribers / Total subscribers at start of month

**Customer Lifetime Value (LTV)**:
- Formula: ARPU / Churn Rate
- Example: $4.99 ARPU / 10% monthly churn = $49.90 LTV

**LTV to CAC Ratio**:
- Target: >3:1 (for every $1 spent acquiring user, get $3 back)

---

## AI Performance Monitoring

### AI Success Metrics

| Metric | Definition | Target | Alert Threshold |
|--------|------------|--------|------------------|
| **AI Success Rate** | % of analyses that succeed | >95% | <90% |
| **AI Latency p50** | Median response time | <3 seconds | >5 seconds |
| **AI Latency p95** | 95th percentile response time | <8 seconds | >12 seconds |
| **AI Confidence** | Average confidence score | >0.75 | <0.60 |
| **AI Cost per Meal** | Avg cost per analysis | <$0.002 | >$0.005 |

### AI Error Tracking

**Error Types** (from `$ai_error_message` property):
- `network_error`: Network timeout/failure
- `api_timeout`: Gemini API took >30 seconds
- `low_confidence`: Confidence < 0.5
- `non_food`: Image doesn't contain food
- `poor_quality`: Image too dark/blurry
- `rate_limit`: Hit Gemini API rate limit
- `service_error`: Gemini API internal error

**PostHog Insight**:
```
Trends → New Trend Insight
- Event: $ai_generation where $ai_status = 'error'
- Breakdown by: $ai_error_message
- Chart type: Stacked bar chart
- Time period: Last 30 days, daily
```

### AI Cost Monitoring

**Dashboard Widget**:
```sql
-- Daily AI cost
SELECT
  date(timestamp) as date,
  sum(properties.$ai_cost) as total_cost,
  count() as total_calls,
  avg(properties.$ai_cost) as avg_cost_per_call
FROM events
WHERE event = '$ai_generation'
  AND timestamp >= now() - INTERVAL 30 DAY
GROUP BY date
ORDER BY date DESC
```

**Alert**: If daily AI cost > $50, send Slack notification.

---

## Alert Configurations

### Critical Alerts (Immediate Action Required)

| Alert | Trigger | Destination | Action |
|-------|---------|-------------|--------|
| **AI Error Rate >10%** | Hourly check | Slack #eng-alerts | Investigate Gemini API status |
| **App Crash Rate >1%** | Hourly check | Slack #eng-alerts | Check error logs, deploy hotfix |
| **Zero Signups (4+ hours)** | Every 4 hours | Slack #growth-alerts | Check landing page, ads, payment processor |
| **Payment Processor Down** | Real-time | Email + Slack #critical | Contact RevenueCat support |
| **Database Down** | Real-time | Email + Slack #critical | Contact Supabase support |

### Warning Alerts (Monitor Closely)

| Alert | Trigger | Destination | Action |
|-------|---------|-------------|--------|
| **AI Success Rate <95%** | Daily check | Slack #eng | Review error logs, consider fallback |
| **Trial Conversion <10%** | Weekly check | Slack #growth | Review paywall messaging, pricing |
| **D7 Retention <30%** | Weekly check | Slack #product | Analyze churn reasons, improve onboarding |
| **AI Cost >$100/day** | Daily check | Slack #eng | Optimize prompts, reduce image sizes |

### Growth Alerts (Celebrate Wins!)

| Alert | Trigger | Destination | Action |
|-------|---------|-------------|--------|
| **New Premium Subscription** | Real-time | Slack #revenue | 🎉 Celebrate! |
| **100th Meal of the Day** | Daily | Slack #general | Share milestone with team |
| **WAU Growth >20%** | Weekly | Slack #general | Analyze what drove growth |

### PostHog Alert Setup

```
Alerts → New Alert → "AI Error Rate Critical"
- Insight: Trend of $ai_generation where $ai_status = 'error', percentage
- Threshold: >10%
- Frequency: Check every hour
- Notification: Slack webhook to #eng-alerts
- Message: "🚨 AI error rate is {value}%! Investigate immediately."
```

---

## Weekly Review Checklist

**When**: Every Monday 10 AM

**Attendees**: Founder, PM, Engineering Lead

**Duration**: 30 minutes

**Agenda**:
1. **North Star Metric** (5 min)
   - WAML this week vs last week
   - Trend over last 4 weeks
   - Goal for next week

2. **Acquisition** (5 min)
   - New signups this week
   - Top acquisition channels
   - CAC (if running ads)

3. **Engagement** (5 min)
   - DAU, WAU, MAU
   - Meals logged this week
   - Feature engagement (AI reasoning views, insights views)

4. **Retention** (5 min)
   - D7 retention for last week's signup cohort
   - Churn rate (dormant %)

5. **Monetization** (5 min)
   - MRR growth
   - Trial conversions this week
   - Paywall conversion rate

6. **Product Health** (5 min)
   - AI success rate
   - Top 3 errors
   - Session replays of confused users

7. **Action Items** (5 min)
   - What experiments to run this week?
   - What to fix/improve?
   - Who owns what?

**Output**: Notion doc with decisions + action items

---

## Monthly Deep Dive

**When**: First Monday of each month

**Attendees**: Full team

**Duration**: 2 hours

**Agenda**:

1. **30-Day Metric Review** (30 min)
   - All key metrics vs targets
   - Cohort retention analysis
   - User feedback (NPS, PMF scores)

2. **What Worked** (20 min)
   - Top 3 wins
   - What drove growth?
   - Lessons learned

3. **What Didn't Work** (20 min)
   - Top 3 failures/misses
   - What didn't move the needle?
   - Why did experiments fail?

4. **User Research** (20 min)
   - Survey results (NPS, PMF)
   - Session replay findings
   - Support ticket themes

5. **Roadmap Adjustments** (20 min)
   - Based on data, what to prioritize?
   - What to deprioritize/kill?
   - Next month's experiments

6. **Goals for Next Month** (10 min)
   - Specific, measurable targets
   - Who owns what?

**Output**: Updated roadmap + goals doc

---

## Success Criteria by Stage

### Pre-Launch (Month 0)

**Goal**: Validate product-market fit hypothesis

- [ ] 50 beta users signed up
- [ ] 30+ DAU (60% of beta users active)
- [ ] D7 retention >40%
- [ ] NPS score >30
- [ ] PMF score: >40% "very disappointed" if EatLens shut down
- [ ] <5 critical bugs

### Early Traction (Months 1-3)

**Goal**: Achieve sustainable growth

- [ ] 1,000 total signups
- [ ] 200 WAU
- [ ] D7 retention >35%
- [ ] Trial conversion >12%
- [ ] MRR >$500
- [ ] AI success rate >95%
- [ ] NPS >35

### Growth (Months 4-6)

**Goal**: Scale user acquisition

- [ ] 5,000 total signups
- [ ] 1,000 WAU
- [ ] D30 retention >20%
- [ ] Trial conversion >15%
- [ ] MRR >$3,000
- [ ] LTV:CAC ratio >2:1
- [ ] NPS >40

### Scale (Months 7-12)

**Goal**: Optimize for profitability

- [ ] 25,000 total signups
- [ ] 5,000 WAU
- [ ] D90 retention >10%
- [ ] MRR >$10,000
- [ ] LTV:CAC ratio >3:1
- [ ] Gross margin >70% (revenue - AI costs - hosting)
- [ ] NPS >45

---

## Appendix: PostHog Query Library

### Query 1: Power Users (Log 10+ Meals/Week)

```sql
SELECT
  person_id,
  person.properties.email,
  count() as meals_logged
FROM events
WHERE event = 'meal_logged'
  AND timestamp >= now() - INTERVAL 7 DAY
GROUP BY person_id
HAVING meals_logged >= 10
ORDER BY meals_logged DESC
```

### Query 2: Churn Risk Users (No Meal in 14 Days)

```sql
SELECT
  person_id,
  person.properties.email,
  max(timestamp) as last_meal_date
FROM events
WHERE event = 'meal_logged'
GROUP BY person_id
HAVING last_meal_date < now() - INTERVAL 14 DAY
  AND last_meal_date > now() - INTERVAL 30 DAY
ORDER BY last_meal_date ASC
```

### Query 3: Most Corrected AI Results (Quality Issues)

```sql
SELECT
  count() as correction_count,
  properties.field_corrected as field
FROM events
WHERE event = 'ai_correction'
  AND timestamp >= now() - INTERVAL 30 DAY
GROUP BY field
ORDER BY correction_count DESC
```

---

**This is a living document. Update monthly based on learnings and evolving business needs.**
