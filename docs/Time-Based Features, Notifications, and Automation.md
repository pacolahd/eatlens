
## Notification & Automation Architecture

### **1. Push Notifications**

**For Mobile Push:**

- **Expo Notifications** ✅ USE THIS
    - Built into Expo
    - Handles iOS (APNs) and Android (FCM) automatically
    - Schedule local notifications
    - Handle push notification tokens
    - Background notification handling

**Flow:**

```
User opts-in → Store push token in Supabase → 
Edge Function sends push → Expo handles delivery
```

**What you store in Supabase:**

```sql
-- Store push tokens
expo_push_tokens table:
- user_id
- token (Expo push token)
- device_type (ios/android)
- created_at
```

### **2. Email Notifications**

**Resend** ✅ YOU'RE USING THIS - Great choice!

**When to use:**

- Trial ending reminders (Day 5, 6, 7)
- Welcome emails
- Weekly summaries/insights
- Payment confirmations
- Re-engagement campaigns

**Triggered by:**

- Supabase Edge Functions
- Database triggers
- Cron jobs

### **3. Scheduled Jobs (Cron)**

**For Your App, You Need:**

**Option A: Supabase pg_cron** ✅ RECOMMENDED

- Built into Supabase (PostgreSQL extension)
- Runs SQL on schedule
- Perfect for database-level tasks
- Free (included in Supabase)

**Use Cases:**

```sql
-- Daily job: Check trial expirations
-- Run at 9 AM UTC daily
SELECT cron.schedule(
  'check-trial-expiration',
  '0 9 * * *',
  $$
  SELECT send_trial_ending_notifications();
  $$
);

-- Daily job: Calculate user streaks
SELECT cron.schedule(
  'calculate-streaks',
  '0 0 * * *',
  $$
  UPDATE profiles 
  SET longest_streak = calculate_streak(id);
  $$
);

-- Weekly job: Generate insights summaries
SELECT cron.schedule(
  'weekly-insights',
  '0 10 * * 1', -- Monday 10 AM
  $$
  SELECT generate_weekly_summary();
  $$
);
```

**Option B: Supabase Edge Functions + External Cron**

- For complex logic that needs JavaScript
- Trigger via services like:
    - **Cron-job.org** (free, simple)
    - **EasyCron**
    - **GitHub Actions** (free, if you're already on GitHub)

**Use Cases:**

- Sending batched emails via Resend
- Complex data aggregations
- Third-party API calls

### **4. Real-Time Features**

**Supabase Realtime** ✅ YOU'RE USING THIS

**Use Cases for Your App:**

**a) Live AI Usage Updates:**

```typescript
// Listen to AI usage changes
supabase
  .channel('ai-usage')
  .on('postgres_changes', 
    { 
      event: 'INSERT', 
      schema: 'public', 
      table: 'ai_usage',
      filter: `user_id=eq.${userId}`
    },
    (payload) => {
      // Update UI immediately when user uses AI
      updateUsageCount(payload.new)
    }
  )
  .subscribe()
```

**b) Collaborative Features (Future):**

- Family meal sharing
- Real-time comments
- Shared meal plans

**c) Trial Status Updates:**

```typescript
// Watch for premium upgrade
supabase
  .channel('profile-changes')
  .on('postgres_changes',
    {
      event: 'UPDATE',
      schema: 'public',
      table: 'profiles',
      filter: `id=eq.${userId}`
    },
    (payload) => {
      if (payload.new.is_premium) {
        // Remove trial banner immediately
        showPremiumFeatures()
      }
    }
  )
  .subscribe()
```

### **5. Database Triggers**

**Supabase PostgreSQL Triggers** ✅ USE THESE

**Use Cases:**

**a) Auto-calculate insights on meal insert:**

```sql
-- Trigger: Update meal count when new meal added
CREATE OR REPLACE FUNCTION update_meal_stats()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE profiles
  SET 
    total_meals = total_meals + 1,
    last_meal_at = NEW.created_at
  WHERE id = NEW.user_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_meal_insert
  AFTER INSERT ON meals
  FOR EACH ROW
  EXECUTE FUNCTION update_meal_stats();
```

**b) Send notification when AI limit reached:**

```sql
-- Trigger: Notify when approaching daily limit
CREATE OR REPLACE FUNCTION check_ai_limit()
RETURNS TRIGGER AS $$
DECLARE
  usage_count INTEGER;
  is_premium BOOLEAN;
BEGIN
  -- Count today's usage
  SELECT COUNT(*), p.is_premium INTO usage_count, is_premium
  FROM ai_usage a
  JOIN profiles p ON p.id = NEW.user_id
  WHERE a.user_id = NEW.user_id 
    AND a.date = CURRENT_DATE
  GROUP BY p.is_premium;
  
  -- If non-premium user hits 4 uses (limit is 5)
  IF NOT is_premium AND usage_count = 4 THEN
    -- Call Edge Function to send push notification
    PERFORM net.http_post(
      url := current_setting('app.edge_function_url') || '/send-limit-warning',
      headers := '{"Content-Type": "application/json"}'::jsonb,
      body := json_build_object('user_id', NEW.user_id)::jsonb
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_ai_usage_insert
  AFTER INSERT ON ai_usage
  FOR EACH ROW
  EXECUTE FUNCTION check_ai_limit();
```

**c) Auto-expire trials:**

```sql
-- Trigger: Check trial expiration on profile access
CREATE OR REPLACE FUNCTION check_trial_status()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.trial_start_date + INTERVAL '7 days' < NOW() 
     AND NOT NEW.is_premium THEN
    NEW.trial_expired := TRUE;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

### **6. Background Jobs Architecture**

**Job Types You Need:**

|Job Type|Frequency|Tool|Purpose|
|---|---|---|---|
|**Trial Check**|Daily 9 AM|pg_cron|Send trial ending emails|
|**Streak Calculation**|Daily midnight|pg_cron|Update user streaks|
|**Weekly Summary**|Monday 10 AM|pg_cron → Edge Fn|Email weekly insights|
|**Cleanup Old Images**|Weekly|pg_cron|Delete orphaned images|
|**Usage Analytics**|Hourly|pg_cron|Aggregate AI usage stats|
|**Meal Reminders**|User-defined|Expo Notifications|Local scheduled notifications|

### **7. Complete Tech Stack for Automation**

```
┌─────────────────────────────────────────┐
│  SCHEDULING & AUTOMATION                │
├─────────────────────────────────────────┤
│ ✅ Supabase pg_cron                     │ Database-level cron jobs
│ ✅ Supabase Database Triggers           │ Event-driven automation
│ ✅ Supabase Edge Functions              │ Complex business logic
│ ✅ Expo Notifications                   │ Push & local notifications
│ ✅ Resend                               │ Transactional emails
│ ✅ Supabase Realtime                    │ Live updates
└─────────────────────────────────────────┘
```

### **8. Notification Strategy**

**Push Notifications (Expo):**

- ✅ Meal reminders (breakfast at 8 AM, lunch at 1 PM, dinner at 7 PM)
- ✅ "You're almost at your daily goal!" (if user logs 2 meals, remind for 3rd)
- ✅ Streak notifications ("Don't break your 7-day streak!")
- ✅ AI limit warning ("1 AI analysis remaining today")

**Email Notifications (Resend):**

- ✅ Welcome email (triggered on signup)
- ✅ Trial Day 5: "2 days left in your trial"
- ✅ Trial Day 6: "Last day tomorrow!"
- ✅ Trial Day 7: "Your trial ends today - upgrade now"
- ✅ Weekly insights summary (every Monday)
- ✅ Re-engagement (if no meals logged in 7 days)
- ✅ Payment confirmations

**In-App Notifications:**

- ✅ Trial banner (when 2 days remaining)
- ✅ AI limit indicator (updating in real-time via Realtime)
- ✅ Achievement toasts ("5-day streak achieved! 🔥")

### **9. Meal Reminder System**

**How It Works:**

**User Setup (Onboarding):**

```
User selects:
- Breakfast time: 8:00 AM
- Lunch time: 1:00 PM  
- Dinner time: 7:00 PM
- Enable reminders: YES
```

**Implementation:**

```typescript
// Store in Supabase
notification_preferences: {
  meal_reminders: true,
  breakfast_time: "08:00",
  lunch_time: "13:00",
  dinner_time: "19:00",
  timezone: "America/Los_Angeles"
}

// Schedule with Expo (client-side local notifications)
import * as Notifications from 'expo-notifications'

const scheduleReminders = async (preferences) => {
  // Cancel existing
  await Notifications.cancelAllScheduledNotificationsAsync()
  
  // Schedule daily breakfast reminder
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Time for breakfast! 🍳",
      body: "Log your morning meal and keep your streak going",
    },
    trigger: {
      hour: 8,
      minute: 0,
      repeats: true,
    }
  })
  
  // Repeat for lunch, dinner...
}
```

**Why Local (not push from server)?**

- Runs offline
- No server costs
- Battery efficient
- More reliable

### **10. Trial Management System**

**Daily Cron Job:**

```sql
-- pg_cron: Check trials every day at 9 AM
SELECT cron.schedule(
  'trial-management',
  '0 9 * * *',
  $$
  -- Find users with 2 days left in trial
  WITH trial_users AS (
    SELECT id, email, name,
           7 - EXTRACT(DAY FROM NOW() - trial_start_date) as days_left
    FROM profiles
    WHERE NOT is_premium
      AND trial_start_date + INTERVAL '7 days' > NOW()
      AND trial_start_date + INTERVAL '5 days' < NOW()
  )
  -- Call Edge Function to send emails
  SELECT net.http_post(
    url := 'YOUR_EDGE_FUNCTION_URL/send-trial-emails',
    body := jsonb_build_object('users', json_agg(trial_users))
  );
  $$
);
```

**Edge Function (sends emails via Resend):**

```typescript
// Triggered by cron job
// Sends personalized emails via Resend
const users = req.body.users

for (const user of users) {
  await resend.emails.send({
    from: 'FoodJournal <hello@yourapp.com>',
    to: user.email,
    subject: `${user.name}, ${user.days_left} days left in your trial!`,
    html: trialReminderTemplate(user)
  })
}
```

### **11. Weekly Summary System**

**Cron Job (Monday 10 AM):**

```sql
SELECT cron.schedule(
  'weekly-summaries',
  '0 10 * * 1',
  $$
  SELECT net.http_post(
    url := 'YOUR_EDGE_FUNCTION_URL/send-weekly-summaries',
    body := '{}'::jsonb
  );
  $$
);
```

**Edge Function:**

```typescript
// Generate weekly summary for each active user
const users = await supabase
  .from('profiles')
  .select('id, email, name')
  .eq('weekly_summary_enabled', true)

for (const user of users) {
  // Get last 7 days of meals
  const stats = await generateWeeklyStats(user.id)
  
  // Send via Resend
  await resend.emails.send({
    from: 'FoodJournal <insights@yourapp.com>',
    to: user.email,
    subject: 'Your week in meals 📊',
    html: weeklySummaryTemplate(user, stats)
  })
}
```

### **12. Re-engagement System**

**Cron Job (Daily):**

```sql
-- Find inactive users (no meals in 7 days)
SELECT cron.schedule(
  'reengage-users',
  '0 11 * * *',
  $$
  WITH inactive_users AS (
    SELECT p.id, p.email, p.name
    FROM profiles p
    LEFT JOIN meals m ON m.user_id = p.id 
      AND m.created_at > NOW() - INTERVAL '7 days'
    WHERE m.id IS NULL
      AND p.created_at < NOW() - INTERVAL '7 days'
  )
  SELECT net.http_post(
    url := 'YOUR_EDGE_FUNCTION_URL/send-reengagement',
    body := jsonb_build_object('users', json_agg(inactive_users))
  );
  $$
);
```

### **13. Image Cleanup Job**

**Weekly Cleanup:**

```sql
SELECT cron.schedule(
  'cleanup-orphaned-images',
  '0 2 * * 0', -- Sunday 2 AM
  $$
  -- Delete images not linked to any meal (older than 24 hours)
  DELETE FROM storage.objects
  WHERE bucket_id = 'meal-images'
    AND created_at < NOW() - INTERVAL '24 hours'
    AND name NOT IN (
      SELECT SUBSTRING(image_url FROM '.*/([^/]+)$')
      FROM meals
    );
  $$
);
```

### **14. What You DON'T Need**

❌ **Separate job queue system** (BullMQ, etc.) - pg_cron is enough for MVP ❌ **Separate notification service** (OneSignal, Firebase) - Expo handles it ❌ **Separate email service** (SendGrid, Mailgun) - Resend is perfect ❌ **Redis** - Not needed for your scale ❌ **Separate websocket server** - Supabase Realtime handles it

### **15. Cost Breakdown**

|Service|Cost|Usage|
|---|---|---|
|**Supabase**|Free → $25/mo|Database, cron, triggers, realtime, edge functions|
|**Resend**|Free → $20/mo|3000 emails free, then $1/1000|
|**Expo Notifications**|Free|Unlimited|
|**PostHog**|Free → $20/mo|1M events free|

**Total for MVP: $0-50/month** (depending on scale)

### **16. Complete Feature Matrix**

|Feature|Technology|When It Runs|
|---|---|---|
|Meal reminders|Expo local notifications|User-defined times|
|Trial warnings|Resend + pg_cron|Daily 9 AM|
|AI limit warnings|Database trigger + Push|Real-time on usage|
|Weekly summaries|pg_cron + Edge Fn + Resend|Monday 10 AM|
|Streak updates|Database trigger|On meal insert|
|Re-engagement|pg_cron + Resend|Daily 11 AM|
|Live usage updates|Supabase Realtime|Real-time|
|Image cleanup|pg_cron|Sunday 2 AM|
|Analytics aggregation|pg_cron|Hourly|

## Summary: Your Complete Stack

```
✅ Expo Notifications - Push & local notifications
✅ Resend - Transactional emails
✅ Supabase pg_cron - Scheduled jobs
✅ Supabase Database Triggers - Event automation
✅ Supabase Edge Functions - Complex logic
✅ Supabase Realtime - Live updates
✅ PostHog - Analytics & monitoring
```

**This stack gives you:**

- ✅ Everything you need for automation
- ✅ Minimal cost (mostly free tier)
- ✅ Easy to maintain (no separate services)
- ✅ Scales to 10K+ users easily
- ✅ No complex infrastructure

**Architecture is complete and production-ready!** You have all the pieces you need.

**Questions:**

1. Want me to map out the exact cron job schedule?
2. Need help designing the email templates for Resend?
3. Want the complete notification permission flow for Expo?