# Ststem:

---

## 🎯 Overview

The AI analysis feature is the **core value proposition** of EatLens. When it fails, we need to:

1. **Gracefully degrade** - Don't block the user
2. **Provide alternatives** - Let them continue without AI
3. **Learn and improve** - Track failures for system improvement
4. **Maintain trust** - Transparent communication about what went wrong

---

## 📋 Types of AI Failures

### **Category 1: Technical Failures**

- Network connectivity issues
- API timeouts
- Server errors (500, 502, 503)
- Rate limiting (429)
- Authentication failures

### **Category 2: Content Failures**

- Low confidence analysis (AI not sure)
- Unrecognizable image (not food)
- Poor image quality (blurry, dark, etc.)
- Inappropriate content

### **Category 3: User Limit Failures**

- Daily free limit reached
- Trial expired
- Account issue

### **Category 4: System Failures**

- Image upload failed
- Storage full
- Database write failed
- Edge Function error

---

## 🔧 Failure Handling by Scenario

---

### **Scenario 1: Network Connection Failure**

**When It Happens:**

- User has no internet connection
- User has poor/unstable connection
- Request times out before reaching server

**Detection:**

- Network request fails with connection error
- Timeout after 30 seconds
- Unable to reach Supabase endpoint

**User Experience:**

**Immediate Response (During Loading):**

```
[Loading screen with spinner]

After 30 seconds timeout:

┌─────────────────────────────────────┐
│         📡                          │
│                                     │
│   Connection Issue                  │
│                                     │
│   We couldn't reach our servers.    │
│   Please check your connection      │
│   and try again.                    │
│                                     │
│   ┌─────────────────────────────┐  │
│   │     Try Again               │  │
│   └─────────────────────────────┘  │
│                                     │
│   ┌─────────────────────────────┐  │
│   │     Save Without Analysis   │  │ ← Alternative
│   └─────────────────────────────┘  │
│                                     │
└─────────────────────────────────────┘
```

**Algorithm:**

1. **Detect failure:**
    
    - Network request times out
    - OR connection error returned
2. **Check retry count:**
    
    - If first attempt: Auto-retry once immediately
    - If already retried: Show error to user
3. **Present options:**
    
    - **Try Again button:** Retry the AI analysis
    - **Save Without Analysis button:** Continue without AI
4. **If user chooses "Try Again":**
    
    - Show loading indicator again
    - Retry network request
    - Track: Event "ai_analysis_retry_attempted" (reason: 'network_error', attempt: 2)
    - If successful: Continue normal flow
    - If fails again: Show same error with stronger messaging
5. **If user chooses "Save Without Analysis":**
    
    - Navigate to meal entry form
    - All AI fields are empty/null
    - User manually fills in what they want
    - Image is still uploaded and saved
    - Track: Event "ai_analysis_skipped_due_to_error" (reason: 'network_failure')

**Data Handling:**

- Image already uploaded to Supabase Storage (this happens before AI call)
- Image URL saved
- Meal record created with:
    - image_url: saved
    - description: null
    - meal_type: null
    - ingredients: null
    - healthiness: null
    - ai_attempted: true
    - ai_failed: true
    - failure_reason: 'network_error'

**Analytics:**

```
Event: "ai_analysis_failed"
Properties:
  - error_type: 'network_error'
  - error_message: 'Request timeout'
  - user_id: [user_id]
  - is_premium: true/false
  - retry_count: 1
  - image_url: [url]
```

**Follow-up:**

- Show subtle banner on next app open: "You have 1 meal without AI analysis. Want to retry?"
- Offer bulk retry option in settings

---

### **Scenario 2: API Timeout (Gemini Takes Too Long)**

**When It Happens:**

- Gemini API responds slowly (>15 seconds)
- Complex image processing taking longer than expected
- Gemini service under heavy load

**Detection:**

- Edge Function times out after 15 seconds
- No response received from Gemini

**User Experience:**

**Immediate Response:**

```
[Loading screen shows]
"Analyzing your meal..."

After 15 seconds:

┌─────────────────────────────────────┐
│         ⏱️                          │
│                                     │
│   Taking Longer Than Usual          │
│                                     │
│   This image is taking extra time   │
│   to analyze. This happens          │
│   occasionally.                     │
│                                     │
│   ┌─────────────────────────────┐  │
│   │     Keep Waiting            │  │
│   └─────────────────────────────┘  │
│                                     │
│   ┌─────────────────────────────┐  │
│   │     Save Without Analysis   │  │
│   └─────────────────────────────┘  │
│                                     │
└─────────────────────────────────────┘
```

**Algorithm:**

1. **First timeout (15 seconds):**
    
    - Show "Taking longer" message
    - Continue waiting in background
    - Give user option to cancel
2. **If user chooses "Keep Waiting":**
    
    - Continue showing spinner
    - Wait up to 30 seconds total
    - Track: Event "ai_analysis_extended_wait" (duration: 15s)
3. **Second timeout (30 seconds):**
    
    - Stop waiting
    - Treat as failure
    - Show error: "Analysis timed out. Let's save this meal anyway."
    - Auto-navigate to manual entry form
4. **If user chooses "Save Without Analysis" at 15s:**
    
    - Cancel background request
    - Navigate to manual entry
    - Track: Event "ai_analysis_cancelled_by_user" (reason: 'timeout_impatience')

**Background Behavior:**

- Even if user cancels, keep request alive in background
- If response comes later (within 2 minutes):
    - Save analysis to database
    - Show notification: "Your earlier meal analysis is ready!"
    - Let user review and approve

**Data Handling:**

- Meal saved with ai_failed: true, failure_reason: 'timeout'
- If analysis arrives later: Update meal record with AI data
- Track both events separately

**Analytics:**

```
Event: "ai_analysis_timeout"
Properties:
  - timeout_duration: 15 or 30 seconds
  - user_action: 'cancelled' or 'waited'
  - image_size: [bytes]
  - eventually_succeeded: true/false
```

---

### **Scenario 3: Gemini API Returns Error (500, 502, 503)**

**When It Happens:**

- Gemini service is down
- Gemini rate limited us
- Internal Gemini error
- Invalid API key (config issue)

**Detection:**

- HTTP status code: 500, 502, 503, 429
- Error message from Gemini API
- Edge Function catches exception

**User Experience:**

**If Temporary Error (503, 502):**

```
┌─────────────────────────────────────┐
│         🔧                          │
│                                     │
│   Service Temporarily Unavailable   │
│                                     │
│   Our AI service is experiencing    │
│   issues. Don't worry - we're       │
│   working on it!                    │
│                                     │
│   ┌─────────────────────────────┐  │
│   │     Try Again               │  │
│   └─────────────────────────────┘  │
│                                     │
│   ┌─────────────────────────────┐  │
│   │     Save Without Analysis   │  │
│   └─────────────────────────────┘  │
│                                     │
└─────────────────────────────────────┘
```

**If Rate Limit Error (429):**

```
┌─────────────────────────────────────┐
│         ⚡                          │
│                                     │
│   High Demand Right Now             │
│                                     │
│   Too many people are using AI      │
│   analysis. Please try again in     │
│   a few moments.                    │
│                                     │
│   ┌─────────────────────────────┐  │
│   │     Try in 30 Seconds       │  │ ← Countdown
│   └─────────────────────────────┘  │
│                                     │
│   ┌─────────────────────────────┐  │
│   │     Save Without Analysis   │  │
│   └─────────────────────────────┘  │
│                                     │
└─────────────────────────────────────┘
```

**Algorithm:**

1. **Detect error type from status code:**
    
    - 500: Internal server error (Gemini issue)
    - 502: Bad gateway (Gemini unreachable)
    - 503: Service unavailable (Gemini down)
    - 429: Rate limited (too many requests)
2. **For 500, 502, 503:**
    
    - Auto-retry once after 3 seconds
    - If fails again: Show "Service Unavailable" message
    - Offer manual entry
3. **For 429 (rate limit):**
    
    - Don't retry immediately
    - Show countdown: "Try in 30 seconds"
    - Button disabled for 30 seconds
    - Track: Event "ai_rate_limited" (source: 'gemini')
4. **Save to retry queue:**
    
    - Store image URL and user ID in local retry queue
    - Background job attempts retry every 5 minutes
    - If succeeds: Notify user
    - If fails 3 times: Give up, mark as failed

**Data Handling:**

- Meal saved with:
    - ai_failed: true
    - failure_reason: 'api_error_503' or 'rate_limited'
    - retry_queued: true
    - retry_count: 0

**Background Retry System:**

- Check retry queue every 5 minutes
- For each queued item:
    - Attempt AI analysis again
    - If successful: Update meal, notify user
    - If failed: Increment retry_count
    - If retry_count > 3: Remove from queue, mark permanently failed

**Analytics:**

```
Event: "ai_api_error"
Properties:
  - status_code: 503
  - error_message: [from API]
  - retry_queued: true
  - user_id: [user_id]

Event: "ai_retry_succeeded" (when background retry works)
Properties:
  - original_failure_reason: 'api_error_503'
  - retry_count: 2
  - time_to_success: 10 minutes
```

**Alert System (for developers):**

- If error rate >5% in 10 minutes: Alert team
- If specific error (like 401 auth): Immediate alert
- Track in PostHog dashboard: "AI Error Rate" chart

---

### **Scenario 4: Low Confidence Analysis (AI Not Sure)**

**When It Happens:**

- Gemini returns analysis with confidence score <0.3
- Image is ambiguous (could be multiple things)
- Food is partially obscured
- Unusual or unfamiliar food

**Detection:**

- Gemini returns confidence score in response
- Check if confidence < 0.3 threshold
- Edge Function flags as "low_confidence"

**User Experience:**

**Show Analysis with Disclaimer:**

```
[AI Analysis Results Screen]

┌─────────────────────────────────────┐
│                                     │
│  [Image of meal]                    │
│                                     │
│  ⚠️ AI isn't fully confident        │
│  about this analysis                │
│                                     │
│  Here's what it found:              │
│                                     │
│  Description:                       │
│  "Possibly a rice bowl with          │
│   vegetables and protein"           │
│                                     │
│  Confidence: Low ⭐⭐☆☆☆           │
│                                     │
│  💡 You can edit any details below  │
│                                     │
│  Meal Type: [Lunch ▼]               │
│  Healthiness: [Moderate ▼]          │
│                                     │
│  [Text area for description]        │
│                                     │
│  ┌─────────────────────────────┐   │
│  │     Save Meal               │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │     Retake Photo            │   │
│  └─────────────────────────────┘   │
│                                     │
└─────────────────────────────────────┘
```

**Algorithm:**

1. **Receive analysis from Gemini:**
    
    - Parse response
    - Check confidence_score field
    - If confidence < 0.3: Flag as low confidence
2. **Present results with warning:**
    
    - Show all AI-generated data
    - Display confidence indicator (visual: stars, percentage)
    - Add banner: "AI isn't fully confident about this analysis"
    - Highlight that fields are editable
3. **Pre-populate form with AI data:**
    
    - Even with low confidence, show what AI found
    - User can accept, edit, or completely change
4. **Give clear options:**
    
    - **Save Meal:** Accept AI analysis (with or without edits)
    - **Retake Photo:** Go back to camera, try again with better angle/lighting
5. **Track user behavior:**
    
    - Did they accept low-confidence analysis as-is?
    - Did they edit it?
    - Did they retake photo?
    - Track: Event "low_confidence_analysis_shown" (confidence: 0.25, user_action: 'accepted'/'edited'/'retake')

**Data Handling:**

- Save meal with:
    - All AI fields (description, meal_type, etc.)
    - confidence_score: 0.25
    - low_confidence: true
    - user_edited: true/false (if they changed anything)

**Learning System:**

- If user edits low-confidence analysis:
    - Store original AI response
    - Store user's correction
    - This data can train/improve AI later
    - Track: Event "ai_correction_provided"

**Analytics:**

```
Event: "low_confidence_analysis"
Properties:
  - confidence_score: 0.25
  - user_action: 'accepted', 'edited', or 'retake'
  - fields_edited: ['description', 'meal_type']
  - image_quality_score: [from metadata]
```

---

### **Scenario 5: Unrecognizable Content (Not Food)**

**When It Happens:**

- User uploads photo of person, object, scenery
- Accidental photo capture
- QR code, menu, receipt
- Abstract art that AI thinks might be food

**Detection:**

- Gemini returns: "This doesn't appear to be food"
- Confidence for food classification < 0.1
- Content category: 'not_food'
- Edge Function catches this response

**User Experience:**

**Polite Redirection:**

```
┌─────────────────────────────────────┐
│         📸                          │
│                                     │
│   Hmm, This Doesn't Look Like Food │
│                                     │
│   I couldn't identify any food in   │
│   this image. Want to try again     │
│   with a meal photo?                │
│                                     │
│   ┌─────────────────────────────┐  │
│   │     Retake Photo            │  │
│   └─────────────────────────────┘  │
│                                     │
│   ┌─────────────────────────────┐  │
│   │     Save Anyway             │  │ ← Still give option
│   └─────────────────────────────┘  │
│                                     │
│   This sometimes happens with       │
│   packaged food or unusual angles.  │
│                                     │
└─────────────────────────────────────┘
```

**Algorithm:**

1. **Detect non-food content:**
    
    - Check Gemini response classification
    - If category = 'not_food': Flag it
2. **Show friendly message:**
    
    - Don't shame user ("What is this?")
    - Politely explain what happened
    - Give helpful tip for better results
3. **Provide options:**
    
    - **Retake Photo:** Most users will choose this
    - **Save Anyway:** Power user option, manual entry
4. **If user chooses "Save Anyway":**
    
    - Navigate to completely blank form
    - No AI data pre-filled
    - User enters everything manually
    - Track: Event "non_food_saved_manually"
5. **If user chooses "Retake":**
    
    - Return to camera
    - Delete the non-food image from storage
    - Track: Event "non_food_retake"

**Helpful Tips System:**

- After non-food error, show quick tip:
    
    ```
    💡 Tip: For best results- Capture in good lighting- Get close to the food- Avoid hands/people in frame
    ```
    

**Data Handling:**

- If saved anyway:
    - image_url: saved
    - is_food: false (flag for filtering)
    - All AI fields: null
    - manually_entered: true

**Analytics:**

```
Event: "non_food_detected"
Properties:
  - detected_category: 'person', 'scenery', 'object', 'unknown'
  - user_action: 'retake' or 'save_anyway'
  - image_url: [for debugging]
```

**False Positive Handling:**

- If user saves "non-food" and enters meal details:
    - This is actually food that AI missed
    - Flag for review: potential_false_negative
    - Can improve AI training

---

### **Scenario 6: Poor Image Quality**

**When It Happens:**

- Image too dark/blurry
- Motion blur
- Out of focus
- Over/under exposed
- Food too far away

**Detection:**

- Image metadata: sharpness score, brightness levels
- Gemini returns: "Image quality is poor"
- Confidence score low + quality flag

**User Experience:**

**Helpful Guidance:**

```
┌─────────────────────────────────────┐
│         💡                          │
│                                     │
│   Image Quality Could Be Better     │
│                                     │
│   This photo is a bit dark/blurry.  │
│   AI works best with clear photos.  │
│                                     │
│   [Shows analysis anyway below]     │
│                                     │
│   Here's what I could make out:     │
│   "A meal with multiple items..."   │
│                                     │
│   Confidence: Low ⭐⭐☆☆☆           │
│                                     │
│   ┌─────────────────────────────┐  │
│   │     Use This Photo          │  │
│   └─────────────────────────────┘  │
│                                     │
│   ┌─────────────────────────────┐  │
│   │     Take a Better Photo     │  │
│   └─────────────────────────────┘  │
│                                     │
│   📸 Tips for better photos:        │
│   • More light                      │
│   • Hold camera steady              │
│   • Get closer to the food          │
│                                     │
└─────────────────────────────────────┘
```

**Algorithm:**

1. **Assess image quality (before AI call):**
    
    - Check metadata: resolution, brightness, sharpness
    - If quality_score < 0.4: Flag as poor quality
2. **Warn user proactively (optional):**
    
    - Right after camera capture
    - Show preview: "This photo might be too dark. Retake?"
    - User can proceed or retake immediately
3. **If AI analysis attempted on poor image:**
    
    - Usually results in low confidence
    - Combine poor quality warning + low confidence message
4. **Show helpful tips:**
    
    - Specific tip based on issue detected:
        - Too dark: "More light"
        - Blurry: "Hold camera steady"
        - Too far: "Get closer"
5. **Give choice:**
    
    - **Use This Photo:** Accept despite quality
    - **Take Better Photo:** Retake with tips in mind

**Smart Camera Improvement:**

- After poor quality detection, enable camera guidance:
    - Show grid overlay
    - Auto-adjust exposure
    - Flash suggestion if too dark
    - Steady-hold indicator

**Data Handling:**

- Save with quality metadata:
    - image_quality_score: 0.3
    - quality_issues: ['low_light', 'blur']
    - user_chose_poor_quality: true/false

**Analytics:**

```
Event: "poor_image_quality_detected"
Properties:
  - quality_score: 0.3
  - issues: ['low_light', 'motion_blur']
  - user_action: 'proceed' or 'retake'
  - camera_settings: [ISO, shutter, flash status]
```

---

### **Scenario 7: Daily Limit Reached (Free Trial User)**

**When It Happens:**

- Free trial user has used 5 AI analyses today
- Attempting 6th analysis
- Rate limit check happens in Edge Function before calling Gemini

**Detection:**

- Edge Function queries database: count ai_usage for today
- If count >= 5 AND is_premium = false: Reject request

**User Experience:**

**Immediate Feedback (before image even uploads):**

```
┌─────────────────────────────────────┐
│         🎯                          │
│                                     │
│   Daily Limit Reached               │
│                                     │
│   You've used all 5 free AI         │
│   analyses for today.               │
│                                     │
│   Your limit resets in:             │
│   ⏰ 8 hours 23 minutes             │
│                                     │
│   ┌─────────────────────────────┐  │
│   │  ✨ Upgrade to Premium      │  │ ← Primary
│   │     Unlimited AI            │  │
│   │     $9.99/month             │  │
│   └─────────────────────────────┘  │
│                                     │
│   ┌─────────────────────────────┐  │
│   │  Save Meal Manually         │  │ ← Secondary
│   └─────────────────────────────┘  │
│                                     │
│   You can still save meals without  │
│   AI analysis!                      │
│                                     │
└─────────────────────────────────────┘
```

**Algorithm:**

1. **Check limit BEFORE capturing photo:**
    
    - When user opens camera screen
    - Query database for today's AI usage count
    - If at limit: Disable AI capture, show warning
2. **Prevent wasted effort:**
    
    - Don't let user take photo if limit reached
    - Show limit message immediately
    - Offer alternatives upfront
3. **Calculate reset time:**
    
    - Determine when midnight occurs in user's timezone
    - Display countdown: "X hours Y minutes"
    - Update countdown in real-time
4. **Present clear options:**
    
    - **Primary CTA: Upgrade to Premium**
        - Takes to subscription screen
        - Highlight unlimited AI as key benefit
        - Track: Event "upgrade_prompt_shown" (trigger: 'ai_limit_reached')
    - **Secondary option: Save Manually**
        - Navigate to camera with AI disabled
        - User can still photograph and manually describe
        - Track: Event "manual_entry_chosen" (reason: 'limit_reached')
5. **Show usage meter before limit:**
    
    - When user has used 3/5: Show gentle reminder
    - When user has used 4/5: Show stronger warning
    - Proactive communication prevents frustration

**Proactive Usage Display (In Camera Screen):**

```
[Top of camera screen when user has 1-2 remaining]

┌─────────────────────────────────────┐
│                                     │
│  AI Analyses: 4/5 used today        │
│  [████████░░] 1 remaining           │
│                                     │
└─────────────────────────────────────┘
```

**Data Handling:**

- Request blocked at Edge Function level
- No AI call made (saves cost)
- Log rejection:
    - user_id
    - timestamp
    - reason: 'daily_limit_reached'
    - current_count: 5

**Analytics:**

```
Event: "ai_limit_reached"
Properties:
  - user_id: [user_id]
  - trial_day: 3
  - daily_usage: 5
  - time_until_reset: 8.4 hours
  - user_action: 'upgrade_clicked' or 'manual_entry' or 'dismissed'

Event: "upgrade_prompt_shown"
Properties:
  - trigger: 'ai_limit_reached'
  - trial_day: 3
  - previous_limit_hits: 0 (first time)
```

**Conversion Optimization:**

- This is a **key monetization moment**
- A/B test different upgrade messaging
- Track conversion rate: limit reached → premium signup
- Optimize based on data

---

### **Scenario 8: Trial Expired**

**When It Happens:**

- User's 7-day trial ended
- User hasn't upgraded to premium
- Attempting to use AI analysis

**Detection:**

- Check: current_date > trial_start_date + 7 days
- AND is_premium = false
- Edge Function rejects request

**User Experience:**

**Clear, Non-Aggressive Message:**

```
┌─────────────────────────────────────┐
│         ⏰                          │
│                                     │
│   Your Trial Has Ended              │
│                                     │
│   Thanks for trying EatLens!        │
│   Your 7-day free trial ended       │
│   2 days ago.                       │
│                                     │
│   Continue with premium:            │
│   ✨ Unlimited AI analysis          │
│   📊 Advanced insights              │
│   🔥 Keep your 5-day streak         │
│                                     │
│   ┌─────────────────────────────┐  │
│   │   Continue with Premium     │  │
│   │   $9.99/month               │  │
│   └─────────────────────────────┘  │
│                                     │
│   ┌─────────────────────────────┐  │
│   │   Maybe Later               │  │
│   └─────────────────────────────┘  │
│                                     │
│   Without premium, you can still    │
│   view your meal history!           │
│                                     │
└─────────────────────────────────────┘
```

**Algorithm:**

1. **Detect trial expiration:**
    
    - Check on every AI request attempt
    - Calculate: days_since_trial_start = current_date - trial_start_date
    - If days_since_trial_start > 7 AND not premium: Trial expired
2. **Block AI access gracefully:**
    
    - Don't just show error
    - Remind user of value they got during trial:
        - "You logged 23 meals"
        - "You maintained a 5-day streak"
        - "You discovered patterns in your eating"
3. **Present upgrade prominently:**
    
    - Make premium CTA primary action
    - Show benefits, not just price
    - Create urgency: "Don't lose your streak!"
4. **Offer limited functionality:**
    
    - **Maybe Later** option available
    - User can still:
        - View meal history (read-only)
        - See past insights
        - Export data (if we offer this)
    - Cannot:
        - Add new meals with AI
        - Get new insights
5. **Track conversion funnel:**
    
    - Event: "trial_expired_paywall_shown"
    - Event: "premium_upgrade_clicked" (source: 'expired_trial')
    - Event: "trial_expired_dismissed"

**Grace Period Consideration:**

- Optional: Offer 1-2 day grace period
- "Your trial ended yesterday. Here's 1 more day to decide!"
- Can improve conversion vs hard cutoff

**Data Handling:**

- AI requests rejected at Edge Function
- No analysis performed
- Track rejection:
    - reason: 'trial_expired'
    - days_since_expiration: 2

**Analytics:**

```
Event: "ai_blocked_trial_expired"
Properties:
  - days_since_trial_start: 9
  - days_since_expiration: 2
  - total_meals_logged: 23
  - current_streak: 5
  - user_action: 'upgrade' or 'dismissed'

Event: "trial_expired_conversion"
Properties:
  - days_after_expiration: 2
  - meals_logged_during_trial: 23
  - engagement_score: high/medium/low
```

---

### **Scenario 9: Image Upload Failure**

**When It Happens:**

- Network fails during upload to Supabase Storage
- Storage quota exceeded
- Invalid file format
- File corrupted

**Detection:**

- Supabase Storage API returns error
- Upload progress stalls at X%
- File validation fails

**User Experience:**

**During Upload:**

```
[Progress bar]
Uploading image... 47%

[If stalls for >10 seconds]

┌─────────────────────────────────────┐
│         📤                          │
│                                     │
│   Upload Taking a While...          │
│                                     │
│   [Progress bar stuck at 47%]       │
│                                     │
│   ┌─────────────────────────────┐  │
│   │     Keep Waiting            │  │
│   └─────────────────────────────┘  │
│                                     │
│   ┌─────────────────────────────┐  │
│   │     Cancel & Retry          │  │
│   └─────────────────────────────┘  │
│                                     │
└─────────────────────────────────────┘
```

**If Upload Completely Fails:**

```
┌─────────────────────────────────────┐
│         ⚠️                          │
│                                     │
│   Couldn't Upload Image             │
│                                     │
│   We had trouble saving your photo. │
│   Please check your connection and  │
│   try again.                        │
│                                     │
│   ┌─────────────────────────────┐  │
│   │     Try Again               │  │
│   └─────────────────────────────┘  │
│                                     │
│   ┌─────────────────────────────┐  │
│   │     Use Different Photo     │  │
│   └─────────────────────────────┘  │
│                                     │
└─────────────────────────────────────┘
```

**Algorithm:**

1. **Attempt upload:**
    
    - Start uploading to Supabase Storage
    - Show progress bar with percentage
2. **Monitor progress:**
    
    - Track upload speed
    - If speed < 1KB/s for 10 seconds: Flag as stalled
    - If no progress for 15 seconds: Consider failed
3. **For stalled upload:**
    
    - Show "Taking a while" message
    - Give option to cancel and retry
    - Continue waiting in background
4. **For failed upload:**
    
    - Determine error type:
        - Network error: "Connection issue"
        - Storage full: "Storage limit reached"
        - Invalid file: "Image format not supported"
5. **Provide recovery options:**
    
    - **Try Again:** Retry upload (same image)
    - **Use Different Photo:** Go back to camera
    - For premium users: Auto-retry 3 times before showing error
6. **Fallback: Local storage:**
    
    - If upload continues failing
    - Store image locally on device
    - Queue for upload when connection improves
    - Show: "Image saved locally. Will upload when online."

**Local Queue System:**

- Failed uploads stored in local queue
- Background job attempts upload every 5 minutes when online
- User can manually trigger retry from settings
- Max queue size: 50 images

**Data Handling:**

- If upload succeeds eventually:
    - Proceed with AI analysis
    - Save meal record normally
- If upload fails permanently:
    - Save meal record with:
        - image_url: null
        - image_local_path: [local device path]
        - upload_failed: true
        - All other fields manually entered or null

**Analytics:**

```
Event: "image_upload_failed"
Properties:
  - error_type: 'network_error', 'storage_full', 'invalid_format'
  - file_size: 4.2 MB
  - progress_at_failure: 47%
  - retry_attempted: true
  - eventually_succeeded: false

Event: "image_queued_for_retry"
Properties:
  - queue_size: 3
  - estimated_retry_time: 5 minutes
```

---

### **Scenario 10: Database Write Failure**

**When It Happens:**

- Database connection lost
- Database full (unlikely with Supabase)
- Permission error
- Concurrent write conflict

**Detection:**

- Supabase insert/update returns error
- Database timeout
- Constraint violation

**User Experience:**

```
┌─────────────────────────────────────┐
│         💾                          │
│                                     │
│   Couldn't Save Meal                │
│                                     │
│   We had trouble saving your meal   │
│   to our servers. Your photo and    │
│   analysis are saved locally.       │
│                                     │
│   ┌─────────────────────────────┐  │
│   │     Try Saving Again        │  │
│   └─────────────────────────────┘  │
│                                     │
│   ┌─────────────────────────────┐  │
│   │     Save Locally Only       │  │ ← Graceful fallback
│   └─────────────────────────────┘  │
│                                     │
│   Don't worry - your meal won't     │
│   be lost!                          │
│                                     │
└─────────────────────────────────────┘
```

**Algorithm:**

1. **Attempt database write:**
    
    - Try to insert meal record
    - Include all data: image_url, AI analysis, user input
2. **If write fails:**
    
    - Catch error and determine type
    - Check if it's retryable (network) or permanent (constraint)
3. **For retryable errors:**
    
    - Auto-retry once after 2 seconds
    - If succeeds: Continue normally
    - If fails again: Show error to user
4. **Fallback to local storage:**
    
    - Save complete meal object to device storage
    - Store in "pending_sync" queue
    - Include all data: image, AI analysis, timestamps, etc.
5. **Background sync:**
    
    - When app reopens or connection restored:
    - Check pending_sync queue
    - Attempt to sync to database
    - Show success notification when synced
6. **User experience during local-only mode:**
    
    - Meal appears in history immediately (from local storage)
    - Subtle indicator: "Syncing..." or cloud icon
    - When synced: Icon changes to checkmark

**Local Storage Structure:**

```
pending_sync: [
  {
    id: 'local_temp_id_123',
    user_id: 'user_uuid',
    image_url: '...',
    description: '...',
    ai_analysis: {...},
    created_at: timestamp,
    sync_attempted: 0,
    last_sync_attempt: null
  }
]
```

**Sync Algorithm:**

```
Every app open or every 10 minutes:
1. Check if online
2. For each item in pending_sync queue:
   - Attempt database insert
   - If success:
     - Remove from queue
     - Update local meal record with server ID
     - Show notification: "1 meal synced"
   - If failure:
     - Increment sync_attempted
     - Update last_sync_attempt
     - If sync_attempted > 10: Flag for manual review
3. If queue empty: Nothing to do
```

**Data Handling:**

- Meal visible in app immediately (from local storage)
- Marked with sync_pending flag
- When synced: Replace temp local ID with server ID
- If never syncs: User can still access locally

**Analytics:**

```
Event: "database_write_failed"
Properties:
  - error_type: 'network_timeout', 'constraint_violation'
  - error_message: [from database]
  - retry_attempted: true
  - queued_for_sync: true

Event: "meal_synced_from_queue"
Properties:
  - time_in_queue: 23 minutes
  - sync_attempts: 3
  - original_failure_reason: 'network_timeout'
```

**Critical Alert:**

- If database write failures spike (>10% in 1 hour):
    - Alert development team immediately
    - Potential system issue

---

## 📊 Failure Analytics Dashboard

### **Key Metrics to Track:**

**Failure Rate by Type:**

```
Total AI Requests: 1000
├── Successful: 920 (92%)
├── Network Errors: 30 (3%)
├── API Errors: 15 (1.5%)
├── Low Confidence: 20 (2%)
├── Non-Food: 10 (1%)
├── Poor Quality: 5 (0.5%)
└── Daily Limit: (blocked before request)
```

**User Recovery Rate:**

```
When AI fails, user:
├── Retried successfully: 45%
├── Saved manually: 35%
├── Abandoned: 20%
```

**Time to Recovery:**

```
Average time from failure to successful analysis:
├── Network retry: 30 seconds
├── Quality improvement: 2 minutes
├── API error retry: 5 minutes
└── Background queue: 10 minutes
```

**Business Impact:**

```
AI failures leading to:
├── Churn (uninstall): 2% of failures
├── Downgrade sentiment: 5%
├── Neutral (continued use): 73%
└── Upgrade (saw value despite failure): 20%
```

---

## 🚨 Alert Thresholds

**Immediate Alerts (Page Developer):**

- AI error rate >10% in 15 minutes
- Authentication errors (API key issue)
- Database write failures >5% in 10 minutes
- Image upload failures >20% in 30 minutes

**Warning Alerts (Slack Notification):**

- AI error rate 5-10% sustained for 1 hour
- Average AI latency >10 seconds
- Retry queue size >100 items
- Low confidence rate >15%

**Information Alerts (Daily Email):**

- Total AI requests and success rate
- Breakdown of failure types
- User recovery patterns
- Cost per successful analysis

---

## 💡 User Education & Prevention

### **In-App Tips (Proactive):**

**After first AI success:**

```
💡 Tip for Better Results

For the best AI analysis:
✓ Capture in good lighting
✓ Fill frame with food
✓ Avoid hands in shot
✓ Hold camera steady

[Got it]
```

**After first failure:**

```
What Went Wrong?

AI works best with clear photos of food.
Here's what to avoid:
✗ Dark or blurry photos
✗ Photos from too far away
✗ Multiple dishes in one shot

Want to try again?
[Retake Photo] [Continue Anyway]
```

**In Settings - Help Section:**

```
Getting Better AI Results

Camera Tips:
• Natural lighting is best
• Get close to the food
• Center the meal in frame
• Hold steady when capturing

If AI Struggles:
• Try different angles
• Ensure good lighting
• Capture individual dishes
• Check your connection

Still having issues?
[Contact Support]
```

---

## 🔧 Developer Tools & Debugging

### **Admin Dashboard (Internal):**

**Real-Time Monitoring:**

```
AI System Health
├── Requests/minute: 23
├── Success rate: 94%
├── Average latency: 2.3s
├── Error rate: 6% ⚠️ (above threshold)
└── Queue size: 12 pending

Recent Failures:
1. [2 min ago] Network timeout - User: Alex - Auto-retrying
2. [5 min ago] Low confidence - User: Jamie - Accepted anyway
3. [8 min ago] Non-food detected - User: Sam - Retook photo

[View Full Log] [Export Data] [Clear Queue]
```

**Failure Investigation:**

```
Click any failure to see:
├── User ID (anonymized in production)
├── Image URL (for review)
├── AI request/response
├── Error stack trace
├── User's action (retry/manual/abandon)
└── Resolution outcome
```

**Testing Tools:**

```
Simulate Failures:
├── [Inject Network Error]
├── [Inject API Timeout]
├── [Force Low Confidence]
├── [Trigger Rate Limit]
└── [Test Offline Mode]

This helps QA team test all failure scenarios.
```

---

## ✅ Success Criteria

**Good AI Failure Handling System:**

1. **Success rate >90%** overall
2. **User recovery rate >70%** (retry or manual entry)
3. **Abandonment rate <20%** after failure
4. **Average time to recovery <2 minutes**
5. **Zero data loss** (all meals saved, even without AI)
6. **Clear user communication** (no confusing errors)
7. **Automatic recovery** where possible
8. **Learning from failures** (track patterns, improve)

**User Sentiment:**

- Users feel: "It failed but the app handled it well"
- Not: "This app is broken/unreliable"
- Key difference: Graceful degradation + clear options

---

## 🎯 Summary: Failure Handling Philosophy

**Core Principles:**

1. **Never Block the User**
    
    - Always provide alternative path
    - Can save meal without AI
    - Don't punish for AI failure
2. **Communicate Clearly**
    
    - Explain what happened (simply)
    - Explain why it happened (if helpful)
    - Explain what user can do
3. **Recover Gracefully**
    
    - Auto-retry when appropriate
    - Queue for background processing
    - Preserve all user data
4. **Learn and Improve**
    
    - Track all failures
    - Identify patterns
    - Fix systemic issues
    - Improve AI/system over time
5. **Maintain Trust**
    
    - Don't lie about what AI can do
    - Set realistic expectations
    - Celebrate when it works
    - Handle failures professionally

**Result:**

- Users trust the app even when AI fails
- Failure becomes learning opportunity
- System improves over time
- Business impact minimized

---

That's the complete AI failure handling system with all edge cases, recovery paths, user experiences, and technical approaches! Ready to implement? 🚀