
# EatLens Complete Final Onboarding Flow (Code-Free Version)

---

## 📊 Flow Overview

**Total Steps: 7 screens** **Estimated Time: 2-3 minutes** **Strategy: Carousel introduction → Account creation → Preference collection → Launch**

```
Carousel 1 → Carousel 2 → Carousel 3 (CTA) → Account → Goals → Reminders → Complete
   15s          15s           30s           45s      15s       30s         15s

  None        None         None          DB:       Local     Local      DB:
                                       Create     Save      Save      Batch
                                       User                          Update
```

---

## Screen-by-Screen Complete Flow

---

### **Carousel Slide 1: The Hook**

**Purpose:** Create emotional connection and intrigue

**What User Sees:**

**Visual:**

- Full-screen beautiful food photo (vibrant, colorful, appetizing meal - avocado toast with eggs, colorful salad, or sushi)
- Subtle semi-transparent overlay at bottom with text
- Gradient fade from image to text area
- Clean, minimal, breathing room

**Copy:**

```
Headline (large, bold):
"See Your Food.
Know Your Habits."

Subheadline (medium, lighter weight):
The easiest way to understand what you eat—
no counting, no stress, just snap and learn.
```

**UI Elements:**

- Progress dots at bottom: ●○○
- "Skip" link (top-right corner, subtle gray)
- Swipe gesture hint (subtle arrow or animation on first view)

**Interaction:**

- Swipe left → Go to Slide 2
- Tap anywhere on screen → Go to Slide 2
- Tap "Skip" → Jump directly to Slide 3 (CTA)
- Auto-advance after 5 seconds (optional)

**What Happens Behind the Scenes:**

- No data collected
- No database operations
- No local storage writes
- Just visual presentation

**Analytics to Track:**

- Event: "carousel_started" when screen loads
- Event: "carousel_slide_viewed" with properties (slide_number: 1, slide_name: 'hook')
- Track time spent on slide
- Track whether user swiped, tapped, or skipped

---

### **Carousel Slide 2: The Magic**

**Purpose:** Build trust in AI technology and show how it works

**What User Sees:**

**Visual:**

- Split-screen or sequential animation showing:
    - **Left/Top:** Phone mockup with camera viewfinder capturing a meal
    - **Right/Bottom:** AI analysis appearing (animated, like typing effect)

**Example of AI analysis displayed:**

```
"Grilled salmon with quinoa and roasted vegetables"

Ingredients: Salmon, quinoa, broccoli, carrots...
Meal Type: Dinner
Healthiness: ★★★★☆ Very Healthy
```

- Should feel fast, magical, effortless
- Use actual app UI design (not generic illustrations)
- Show confidence/accuracy indicators

**Copy:**

```
Headline:
"AI-Powered Insights
in Seconds"

Subheadline:
Take a photo. Our AI tells you what's in it,
how healthy it is, and helps you spot patterns.
```

**UI Elements:**

- Progress dots: ○●○
- "Skip" link (top-right)
- Back gesture available (swipe right or back button)

**Interaction:**

- Swipe left → Go to Slide 3
- Swipe right → Go back to Slide 1
- Tap "Skip" → Jump to Slide 3
- Auto-advance after 5 seconds (optional)

**What Happens Behind the Scenes:**

- No data collection
- No database operations
- Animation plays once, then loops subtly
- Track viewing time

**Analytics to Track:**

- Event: "carousel_slide_viewed" (slide_number: 2, slide_name: 'ai_magic')
- Property: time_on_slide (in seconds)
- Track if user went back to Slide 1
- Track skip rate from this slide

---

### **Carousel Slide 3: The Call to Action**

**Purpose:** Get user to sign up with clear value proposition

**What User Sees:**

**Visual:**

- Upper half: Dashboard/insights preview showing:
    - Small food photo grid (4-6 meals)
    - Stats: "12 meals logged" "5-day streak 🔥"
    - Graph showing meal distribution or healthiness over time
    - Should look achievable and aspirational

**Alternative visual:** Person smiling while using app (authentic photo, not obviously stock)

**Copy:**

```
Headline:
"Start Your Free Trial"

Subheadline:
7 days. Unlimited AI analysis. All features.
No credit card required.
```

**UI Elements:**

- Progress dots: ○○● (all three shown, last one filled)
- Large primary button (full width, prominent): "Get Started — It's Free"
- Secondary link below button (smaller, subtle): "Already have an account? Log in"
- "Skip" removed (this IS the destination)
- Can still swipe right to go back

**Interaction:**

- Tap "Get Started" → Navigate to Account Creation (Screen 4)
- Tap "Log in" → Show login modal/screen
- Swipe right → Go back to Slide 2
- Cannot swipe left (this is the final slide)

**What Happens Behind the Scenes:**

**When user taps "Get Started":**

1. Mark carousel as shown in local device storage
    - Store flag: "carousel_shown" = true
    - This prevents showing carousel again on next app open
2. Record analytics event:
    - Event: "carousel_completed"
    - Properties: total time spent on carousel, whether any slides were skipped
3. Navigate to Account Creation screen (Screen 4)

**When user taps "Log in":**

1. Present login modal or navigate to login screen
2. User enters email and password
3. Authenticate with backend
4. Check if user has completed onboarding before:
    - If yes: Go directly to main app
    - If no: Resume onboarding from where they left off
5. Track: "returning_user_login"

**Analytics to Track:**

- Event: "carousel_slide_viewed" (slide_number: 3, slide_name: 'cta')
- Event: "get_started_tapped" (source: 'carousel')
- Event: "login_tapped" (source: 'carousel_slide_3')
- Total carousel time from start to completion

---

### **Screen 4: Account Creation**

**Purpose:** Create user account and officially start trial

**What User Sees:**

**Visual:**

- Clean form design with good spacing
- Progress indicator at top: ●○○○ (Step 1 of 4 - after carousel)
- Back button (top-left) → Returns to Carousel Slide 3
- White/light background

**Copy:**

```
Headline:
"Create Your Account"

Subheadline:
Start your 7-day free trial
No credit card required
```

**Form Fields:**

1. **Name field:**
    
    - Label: "What's your name?"
    - Placeholder: "First Name"
    - Text input
    - Validation: 2-50 characters, required
2. **Email field:**
    
    - Label: "Email address"
    - Placeholder: "your@email.com"
    - Email input
    - Validation: Valid email format, required
    - Real-time check: Show error if email already registered
3. **Password field:**
    
    - Label: "Create password"
    - Placeholder: "At least 8 characters"
    - Password input with show/hide toggle (eye icon)
    - Validation: Minimum 8 characters, required
    - Helper: Password strength indicator (weak/medium/strong)
4. **Terms checkbox:**
    
    - "☐ I agree to Terms of Service & Privacy Policy"
    - Links open in modal or browser
    - Must be checked to continue

**UI Elements:**

- Primary button: "Create Account & Continue"
    - Disabled (gray) until all fields valid + checkbox checked
    - Shows loading spinner when submitting
- Back button (top-left arrow)

**Interaction & What Happens:**

**Client-side validation (before submission):**

1. Check all fields are filled
2. Validate email format (contains @, domain, etc.)
3. Validate password length (minimum 8 characters)
4. Check terms checkbox is checked
5. If any invalid: Show inline error message, don't submit
6. If all valid: Enable "Continue" button

**When user taps "Create Account":**

1. Show loading state:
    
    - Button shows spinning indicator
    - Disable all form inputs (prevent duplicate submission)
    - Show text: "Creating account..."
2. Submit to authentication service:
    
    - Send email and password to Supabase Auth
    - Request: Create new auth user
3. Handle possible errors:
    
    - **Duplicate email error:**
        - Show message: "This email is already registered. Would you like to log in?"
        - Keep form filled, don't clear
        - Offer "Log in instead" button
    - **Weak password error:**
        - Show message: "Please use a stronger password"
        - Highlight password field
        - Show requirements (8+ characters, etc.)
    - **Network error:**
        - Show message: "Connection failed. Please check your internet and try again."
        - Keep form filled
        - Allow retry
    - Show errors inline (near relevant field), not in popup
4. If authentication successful:
    
    - Receive user ID from auth system
    - Create corresponding profile record in database:
        - Insert new row in profiles table
        - Store: user_id (from auth), name, trial_start_date (current timestamp), is_premium (false), onboarding_completed (false)
5. Save to application memory:
    
    - Store user object in auth state manager
    - Store session token
    - Store trial start date (for countdown calculations)
6. Set up analytics:
    
    - Identify user in analytics system with user ID
    - Set user properties: email, name, signup_method ('email'), trial_start_date
7. Track events:
    
    - Event: "user_registered" with properties (signup_method: 'email', came_from: 'carousel')
8. Navigate to Screen 5 (Goals)
    

**What Gets Saved to Database at This Step:**

**auth.users table (managed by Supabase):**

- id: unique user identifier
- email: user's email
- encrypted_password: hashed password (never plain text)
- created_at: current timestamp

**profiles table (your custom table):**

- id: same as auth.users.id
- name: "Alex" (from form)
- trial_start_date: current timestamp (e.g., "2025-11-03 14:30:00")
- is_premium: false
- onboarding_completed: **false** ← User still in onboarding
- goals: null (not set yet)
- notification_preferences: null (not set yet)
- created_at: current timestamp

**If user taps back button:**

- Return to Carousel Slide 3
- Form data not saved anywhere
- No database changes made
- User can re-enter and try again

**If user closes app at this screen:**

- Account is NOT created (submission not completed)
- On next app open: Back to Carousel Slide 3
- Must complete account creation to proceed

**Analytics to Track:**

- Event: "onboarding_step_viewed" (step: 1, step_name: 'account_creation')
- Event: "user_registered" (on successful creation)
- Event: "signup_error" with property error_type ('duplicate_email', 'weak_password', 'network_error')
- Event: "onboarding_step_back" (if back button tapped)
- Time spent on this screen

---

### **Screen 5: Goals Selection**

**Purpose:** Understand user motivation (optional, improves personalization)

**What User Sees:**

**Visual:**

- Clean white background
- Progress indicator: ●●○○ (Step 2 of 4)
- Back button (top-left) → Returns to Screen 4 (user stays logged in)
- Skip button (top-right) → "Skip →"

**Copy:**

```
Headline:
"What brings you to EatLens?"

Subheadline:
Pick 1-2 that resonate with you
```

**Goal Cards (5 options):**

Each card displays:

- Emoji icon (decorative)
- Goal text
- Full card is tappable

```
1. 🥗  Build healthier eating habits
2. 📊  Understand my eating patterns
3. ✓   Stay consistent with journaling
4. 🧘  Be more mindful about food
5. 📸  Track what I eat visually
```

**Card Visual States:**

**Default (not selected):**

- White background
- Light gray border (1px)
- Gray text
- Gray icon

**Selected:**

- Light brand color background (e.g., light blue tint)
- Brand color border (2px)
- Brand color text
- Brand color icon
- Small checkmark in top-right corner of card

**Tap/Press feedback:**

- Slight scale animation (card grows 2% larger briefly)
- Haptic feedback (light vibration on mobile)

**UI Elements:**

- Primary button at bottom: "Continue"
    - Always enabled (can continue with 0, 1, or 2 selections)
- Skip button (top-right, subtle text link)

**Interaction Rules:**

- User can select 0, 1, or 2 goals
- Tap card → Toggle selection on/off
- If 0 selected: Can still continue (means "not sure yet")
- If 1 selected: Can select one more
- If 2 selected: Can deselect or tap 3rd card
    - If tapping 3rd: Automatically deselect the first one (maintain max of 2)
- Haptic feedback on each tap

**What Happens When User Taps "Continue":**

1. Read selected goals from UI state:
    
    - Get list of selected goal IDs (e.g., ['healthier', 'patterns'])
    - Or empty list if none selected
2. Save to local device storage:
    
    - Write to persistent local storage (AsyncStorage)
    - Store object: { goals: [...], step_completed: 5 }
    - This allows resume if user exits app
3. Save to in-memory state manager:
    
    - Update onboarding state store
    - Store same data in application memory for quick access
4. Track analytics:
    
    - Event: "onboarding_goals_selected"
    - Properties: goals (array of selected IDs), goal_count (number), step (2)
5. Navigate to Screen 6 (Reminders)
    
6. **Important: NO database write at this step**
    
    - Data only saved locally on device
    - Will batch-write to database at completion (Screen 7)

**What Happens When User Taps "Skip":**

1. Save empty goals to local storage:
    
    - Store: { goals: [], step_completed: 5 }
2. Track analytics:
    
    - Event: "onboarding_step_skipped"
    - Properties: step (2), step_name ('goals')
3. Navigate to Screen 6 (Reminders)
    

**If User Taps Back Button:**

- Return to Screen 4 (Account Creation screen)
- User remains logged in (session active)
- Local goals data discarded (not saved)
- Can re-enter Screen 5 and make different selections

**If User Closes App at This Screen:**

- Goals saved in local device storage
- User account still exists in database (from Screen 4)
- On next app open:
    - Detect user is logged in
    - Detect onboarding not completed
    - Check local storage for saved progress
    - Offer to resume from Screen 5 or restart

**What Gets Saved at This Step:**

**Local Device Storage Only:**

```
Key: "onboarding_state"
Value: {
  goals: ['healthier', 'patterns'],
  step_completed: 5
}
```

**In-Memory State:**

- Same data stored in application state manager (Zustand)

**Database: NO CHANGES**

- profiles table still has same data from Screen 4
- goals field still null
- Will update later at Screen 7

**Analytics to Track:**

- Event: "onboarding_step_viewed" (step: 2, step_name: 'goals')
- Event: "onboarding_goals_selected" (goals: [...], goal_count: 2)
- OR Event: "onboarding_step_skipped" (step: 2, step_name: 'goals')
- Time spent on screen
- Number of taps/changes before confirming

---

### **Screen 6: Meal Reminders**

**Purpose:** Configure notification preferences and request permission

**What User Sees:**

**Visual:**

- Clean white background
- Progress indicator: ●●●○ (Step 3 of 4)
- Back button (top-left) → Returns to Screen 5
- Skip button (top-right) → "Skip →"

**Copy:**

```
Headline:
"Build the Habit with Reminders"

Subheadline:
Gentle nudges help you stay consistent
```

**Initial State (Collapsed View):**

```
┌─────────────────────────────────────┐
│ 🔔 Enable meal reminders      [OFF]│  ← Toggle switch
└─────────────────────────────────────┘

💡 You can always change this in settings
```

**When Toggle Switched ON (Expanded View):**

```
┌─────────────────────────────────────┐
│ 🔔 Enable meal reminders       [ON]│
└─────────────────────────────────────┘

How many reminders per day?

┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐
│ 1 │ │ 2 │ │ 3 │ │ 4 │ │ 5+│  ← Segmented control
└───┘ └───┘ └───┘ └───┘ └───┘
         (3 is selected by default)

Customize your times:

┌─────────────────────────────────────┐
│ 🌅  Reminder 1     [08:00 AM ▼]    │  ← Tap to open time picker
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│ 🌞  Reminder 2     [01:00 PM ▼]    │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│ 🌙  Reminder 3     [07:00 PM ▼]    │
└─────────────────────────────────────┘

    [Use Suggested Times]  ← Optional reset button

💡 You can always change this in settings
```

**UI Elements Explained:**

1. **Toggle Switch:**
    
    - OFF by default (not enabled)
    - Tap to toggle on/off
    - Smooth animation when switching
    - When ON: View expands to show frequency picker and times
2. **Frequency Selector (shown when toggle ON):**
    
    - Horizontal segmented control or picker
    - Options: 1, 2, 3, 4, 5+
    - Default selection: 3
    - Tap any number to select
    - Changes number of time slots shown below
3. **Time Slots (number dynamically matches frequency):**
    
    - Each slot displays:
        
        - Emoji (decorative: 🌅 morning, 🌞 midday, 🌙 evening, 🍎🍪 snacks)
        - Label: "Reminder 1", "Reminder 2", etc.
        - Time: "08:00 AM"
        - Dropdown indicator: ▼
    - Tap any slot → Opens native time picker:
        
        - iOS: Wheel-style picker in modal
        - Android: Material Design time picker dialog
    - User selects time → Updates displayed time immediately
        
    - All times are fully customizable (no restrictions)
        
    - Default times (smart suggestions based on frequency):
        
        ```
        1 reminder:  7:00 PM (Dinner)
        2 reminders: 1:00 PM (Lunch), 7:00 PM (Dinner)
        3 reminders: 8:00 AM (Breakfast), 1:00 PM (Lunch), 7:00 PM (Dinner)
        4 reminders: 8:00 AM, 11:00 AM (Snack), 1:00 PM, 7:00 PM
        5 reminders: 8:00 AM, 11:00 AM, 1:00 PM, 4:00 PM (Snack), 7:00 PM
        ```
        
4. **"Use Suggested Times" Button:**
    
    - Subtle secondary button style
    - Resets all times to smart defaults based on frequency selected
    - Helpful if user customized but wants to revert
5. **Primary Button (bottom):**
    
    - "Continue"
    - Always enabled (can proceed with toggle on or off)
6. **Helper Text:**
    
    - "💡 You can always change this in settings"
    - Reassures users this isn't permanent

**Interaction Scenarios:**

**Scenario A: User Leaves Toggle OFF**

What happens when user taps "Continue" with toggle off:

1. Read current state:
    
    - Toggle is OFF
    - No reminder preferences to save
2. Save to local device storage:
    
    - Write object: { goals: [...from previous step], notification_preferences: { meal_reminders: false }, step_completed: 6 }
3. Save to in-memory state
    
4. Track analytics:
    
    - Event: "onboarding_notifications_disabled"
5. Navigate directly to Screen 7 (Complete)
    
    - NO notification permission request
    - User chose not to enable reminders

**Scenario B: User Enables Toggle and Continues**

What happens when user taps "Continue" with toggle on:

1. Read current state:
    
    - Toggle is ON
    - Frequency selected (e.g., 3)
    - Times configured (e.g., [08:00, 13:00, 19:00])
2. Request device notification permission:
    
    - Show native OS permission dialog
    - Text: "EatLens Would Like to Send You Notifications"
    - Options: "Don't Allow" / "Allow"
    - Wait for user decision
3. **If User Grants Permission:**
    
    a. Get push notification token from device:
    
    - Request unique device token for push notifications
    - This token allows sending push notifications to this specific device
    
    b. Save to local device storage:
    
    - Write object: { goals: [...], notification_preferences: { meal_reminders: true, frequency: 3, times: [ { time: '08:00', label: 'Reminder 1' }, { time: '13:00', label: 'Reminder 2' }, { time: '19:00', label: 'Reminder 3' } ] }, push_token: 'ExponentPushToken[xxx...]', device_type: 'ios' (or 'android'), step_completed: 6 }
    
    c. Save to in-memory state
    
    d. Track analytics:
    
    - Event: "notification_permission_granted"
    - Properties: frequency (3)
    
    e. Navigate to Screen 7
    
4. **If User Denies Permission:**
    
    a. Save preferences without token:
    
    - Write same object but push_token is null
    - Still save preferences (can enable later in settings)
    
    b. Show brief temporary message (toast):
    
    - Text: "No problem! You can enable notifications anytime in Settings"
    - Duration: 2-3 seconds
    - Don't block user or show error
    
    c. Track analytics:
    
    - Event: "notification_permission_denied"
    - Properties: frequency (3)
    
    d. Navigate to Screen 7 anyway
    
    - Don't block user from continuing
    - They can still use app without notifications

**Scenario C: User Taps "Skip"**

1. Same as Scenario A (toggle OFF)
2. Track: Event "onboarding_step_skipped" (step: 3, step_name: 'reminders')
3. Navigate to Screen 7

**If User Taps Back Button:**

- Return to Screen 5 (Goals)
- User remains logged in
- Local reminder data discarded (not saved)
- Can re-enter and make different selections

**If User Closes App at This Screen:**

- Reminder preferences saved in local device storage
- User account exists in database
- Goals saved in local storage (from Screen 5)
- On next app open:
    - Can resume from this step
    - All previous data loaded from local storage

**What Gets Saved at This Step:**

**Local Device Storage:**

```
Key: "onboarding_state"
Value: {
  goals: ['healthier', 'patterns'],  // from Screen 5
  notification_preferences: {
    meal_reminders: true,
    frequency: 3,
    times: [
      { time: '08:00', label: 'Reminder 1' },
      { time: '13:00', label: 'Reminder 2' },
      { time: '19:00', label: 'Reminder 3' }
    ]
  },
  push_token: 'ExponentPushToken[xxx]',  // or null if denied
  device_type: 'ios',
  step_completed: 6
}
```

**In-Memory State:**

- Same data in state manager

**Database: NO CHANGES**

- profiles table unchanged
- notification_preferences field still null
- Will batch-update at Screen 7

**Analytics to Track:**

- Event: "onboarding_step_viewed" (step: 3, step_name: 'reminders')
- Event: "onboarding_notifications_enabled" (frequency: 3, times_count: 3, custom_times: true if user changed defaults)
- Event: "notification_permission_granted" OR "notification_permission_denied" (frequency: 3)
- Event: "onboarding_step_skipped" (if skipped)
- Time spent on screen

---

### **Screen 7: Complete & Launch**

**Purpose:** Confirm setup, batch write all data to database, celebrate, launch into app

**What User Sees:**

**Visual:**

- Celebratory design (light, positive atmosphere)
- Progress indicator: ●●●● (Step 4 of 4 - all filled)
- **No back button** (onboarding is complete, can't go back)
- Centered content with breathing room

**Copy:**

```
Icon/Emoji:
✨ (sparkles or celebration animation)

Headline:
"You're All Set!"

Subheadline:
Your 7-day free trial is now active
```

**Completion Summary (Checklist showing what was set up):**

```
✓ Account created
✓ Goals set  (or "Goals: Not set yet" if skipped)
✓ Reminders enabled  (or "Reminders: Off" if disabled)
```

**What Happens Next Section:**

```
What happens next:
• Capture your first meal
• See AI analysis in seconds
• Build your food journal
• Track insights & patterns
```

**UI Elements:**

1. **Primary Button (large, prominent):**
    
    - Text: "📸 Capture Your First Meal"
    - Full width, brand colored
2. **Secondary Button (subtle, below primary):**
    
    - Text: "Explore the App First"
    - Outline style or text link style

**What Happens Automatically When This Screen Loads:**

**Critical: All these operations happen in background while user sees completion summary**

1. **Read all saved onboarding data from local storage:**
    
    - Get goals (array or empty)
    - Get notification_preferences (object)
    - Get push_token (string or null)
    - Get device_type (string)
2. **Batch update database (SINGLE transaction):**
    
    Update profiles table:
    
    - Find row where id matches current user
    - Update fields:
        - goals = array of selected goals
        - notification_preferences = complete preferences object
        - onboarding_completed = TRUE
        - onboarding_completed_at = current timestamp
    
    This is atomic operation (all updates happen together or none happen)
    
3. **If push_token exists, save it:**
    
    Insert into expo_push_tokens table:
    
    - user_id = current user id
    - token = push notification token
    - device_type = 'ios' or 'android'
    - created_at = current timestamp
    
    If row already exists (user logged in before), update token instead
    
4. **Schedule local notifications (if reminders enabled):**
    
    Algorithm:
    
    - Cancel any previously scheduled notifications for this app
    - For each reminder time in preferences:
        - Extract hour and minute (e.g., 08:00 → hour: 8, minute: 0)
        - Schedule daily repeating notification:
            - Title: "Time for [Reminder label]! 🍽️"
            - Body: "Ready to log your meal?"
            - Sound: enabled
            - Time: specified hour and minute
            - Repeat: daily
    
    These are LOCAL notifications (device-scheduled, work offline)
    
5. **Update application memory:**
    
    - Mark onboarding_completed = true in auth state manager
    - This prevents showing onboarding again
6. **Clear temporary onboarding data:**
    
    - Delete "onboarding_state" from local device storage
    - Clear onboarding state from in-memory store
    - Keep "carousel_shown" flag (don't show carousel again)
7. **Track analytics:**
    
    - Calculate total time from onboarding start to now
    - Event: "onboarding_completed"
    - Properties:
        - total_time_seconds (duration)
        - goals_set (boolean: true if goals were selected)
        - reminders_enabled (boolean)
        - notification_permission ('granted', 'denied', or 'not_requested')
        - came_from_carousel (true)

**All this happens in ~1-2 seconds while user reads the completion screen**

**When User Taps "Capture Your First Meal":**

1. Track analytics:
    
    - Event: "onboarding_first_action"
    - Property: action = 'capture_meal'
2. Navigate to main app:
    
    - Go to Camera tab (home/index screen)
    - Pass parameter: showTutorial = true
3. Show first-time tutorial:
    
    - Brief tooltip appears over camera capture button
    - Text: "👋 Tap here to capture a meal"
    - Automatically dismisses after 3 seconds or on first tap
    - Only shows once (save flag in local storage: "camera_tutorial_shown")

**When User Taps "Explore the App First":**

1. Track analytics:
    
    - Event: "onboarding_first_action"
    - Property: action = 'explore'
2. Navigate to main app:
    
    - Go to History tab or main home screen
3. Show empty state (since no meals logged yet):
    
    ```
    Visual: Empty state illustration
    
    Text: "No meals yet!"
    
    Subtext: "Start by capturing your first meal"
    
    Button: [Open Camera]
    ```
    

**Final Database State After Screen 7:**

**profiles table:**

- id: user unique identifier
- name: "Alex"
- email: from auth.users table
- trial_start_date: "2025-11-03 14:30:00" (from Screen 4)
- is_premium: false
- onboarding_completed: **TRUE** ← Updated!
- onboarding_completed_at: "2025-11-03 14:32:45" ← New!
- goals: ["healthier", "patterns"] ← Updated!
- notification_preferences: { meal_reminders: true, frequency: 3, times: [ {time: "08:00", label: "Reminder 1"}, {time: "13:00", label: "Reminder 2"}, {time: "19:00", label: "Reminder 3"} ] } ← Updated!
- created_at: "2025-11-03 14:30:00"

**expo_push_tokens table (if permission granted):**

- id: unique identifier
- user_id: user unique identifier
- token: "ExponentPushToken[xxx...]"
- device_type: "ios"
- created_at: "2025-11-03 14:32:45"

**Local Device Storage After Screen 7:**

```
"carousel_shown": true  ← Kept
"onboarding_state": DELETED  ← Removed
"camera_tutorial_shown": false  ← Will be set after first camera use
```

**Analytics to Track:**

- Event: "onboarding_step_viewed" (step: 4, step_name: 'complete')
- Event: "onboarding_completed" (total_time_seconds: 135, goals_set: true, reminders_enabled: true, notification_permission: 'granted')
- Event: "onboarding_first_action" (action: 'capture_meal' or 'explore')

---

## 🔄 Special Flows

### **Resume Flow (User Exits Mid-Onboarding)**

**Scenario:** User closes app during Screen 5 (Goals) or Screen 6 (Reminders)

**What's Already Saved:**

- ✅ User account created in database (from Screen 4)
- ✅ User authentication session (still logged in)
- ✅ Goals saved in local device storage (if Screen 5 was completed)
- ✅ Reminder preferences in local storage (if Screen 6 was completed)
- ✅ Step number tracking (which screen they left from)

**What Happens When User Reopens App:**

1. **Check authentication status:**
    
    - Query authentication service for current session
    - User is still logged in (session hasn't expired)
2. **Check onboarding completion status:**
    
    - Query database profiles table
    - Check field: onboarding_completed
    - Result: FALSE (user didn't finish)
3. **Check for saved progress:**
    
    - Read local device storage
    - Key: "onboarding_state"
    - Get saved data: {goals: [...], notification_preferences: {...}, step_completed: 5 or 6}
4. **Present resume option:**
    
    Show modal dialog:
    
    ```
    ┌───────────────────────────────────┐
    │                                   │
    │       Welcome Back! 👋            │
    │                                   │
    │   Let's finish setting up         │
    │   your account                    │
    │                                   │
    │   You left off at step X of 4     │
    │                                   │
    │   ┌─────────────────────────────┐ │
    │   │    Continue Setup           │ │ ← Primary button
    │   └─────────────────────────────┘ │
    │                                   │
    │         Start Over                │ ← Secondary link
    │                                   │
    └───────────────────────────────────┘
    ```
    
5. **If user chooses "Continue Setup":**
    
    - Load saved data from local storage into application memory
    - Restore onboarding state
    - Navigate to: step_completed + 1
        - If left at step 5 → Resume at Screen 6
        - If left at step 6 → Resume at Screen 7
    - Track: Event "onboarding_resumed" (from_step: 5 or 6)
6. **If user chooses "Start Over":**
    
    - Clear local storage: Delete "onboarding_state"
    - Clear in-memory onboarding state
    - Navigate to Screen 5 (Goals)
        - Can't redo account creation (already exists)
        - Start fresh from preferences
    - Track: Event "onboarding_restarted"

**Edge Case: Account Created But No Progress Saved**

If user closed app immediately after Screen 4:

- Account exists in database
- No local storage data (didn't reach Screen 5)
- Solution: Simply start onboarding from Screen 5
- Track: Event "onboarding_resumed" (from_step: 4)

---

### **Skip Carousel Flow**

**User taps "Skip" on Carousel Slide 1 or 2:**

1. Track which slide they skipped from:
    
    - Event: "carousel_skipped"
    - Property: on_slide (1 or 2)
2. Jump directly to Carousel Slide 3 (the CTA screen)
    
    - Don't mark carousel as completed
    - Just navigate to final slide
3. From there, user proceeds normally:
    
    - Taps "Get Started" → Screen 4 (Account Creation)

---

### **Login Flow (Returning Users)**

**User taps "Already have an account? Log in" on Carousel Slide 3:**

1. Present login screen (modal or full screen):
    
    ```
    Headline: "Welcome Back!"
    
    Field: Email
    [________________]
    
    Field: Password
    [________________] [Show/Hide toggle]
    
    Button: [Log In]
    
    Link: Forgot password?
    ```
    
2. User enters credentials and taps "Log In"
    
3. Authenticate with backend:
    
    - Send email and password to Supabase Auth
    - Verify credentials
4. If authentication successful:
    
    - Receive user object and session
    - Save to application memory
5. Check user's onboarding status:
    
    - Query database profiles table
    - Check field: onboarding_completed
6. Route based on status:
    
    - **If onboarding_completed = TRUE:**
        - User has used app before
        - Navigate directly to main app (skip all onboarding)
        - Track: Event "returning_user_login"
    - **If onboarding_completed = FALSE:**
        - User created account but never finished onboarding
        - Check local storage for saved progress
        - Offer to resume or restart onboarding
        - Track: Event "incomplete_user_login"
7. If authentication fails:
    
    - Show error: "Invalid email or password"
    - Keep email field filled
    - Clear password field
    - Allow retry

**Forgot Password Flow:**

1. User taps "Forgot password?" link
    
2. Show password reset screen:
    
    ```
    Headline: "Reset Your Password"
    
    Field: Email
    [________________]
    
    Button: [Send Reset Link]
    ```
    
3. User enters email and submits
    
4. Send password reset email via auth service
    
5. Show confirmation:
    
    ```
    "Check your email for a reset link"
    ```
    
6. User clicks link in email → Opens reset password page
    
7. User creates new password → Redirected to login
    

---

## 💾 Complete Data Flow Summary

**Visual Data Journey:**

```
Carousel Slides 1-3:
├── Local Storage: carousel_shown = true
└── Database: (no changes)

Screen 4 (Account Creation):
├── Local Storage: (no changes)
└── Database: ✅ INSERT new user in auth.users
              ✅ INSERT new profile in profiles
              (trial_start_date, onboarding_completed = false)

Screen 5 (Goals):
├── Local Storage: ✅ SAVE goals + step_completed
├── In-Memory: ✅ SAVE goals
└── Database: (no changes)

Screen 6 (Reminders):
├── Local Storage: ✅ UPDATE with notification_preferences, push_token
├── In-Memory: ✅ UPDATE with notification_preferences
└── Database: (no changes)

Screen 7 (Complete):
├── Local Storage: ✅ DELETE onboarding_state
├── In-Memory: ✅ CLEAR onboarding data
│              ✅ UPDATE onboarding_completed = true in auth state
└── Database: ✅ UPDATE profiles (goals, notification_preferences, 
              onboarding_completed = true)
              ✅ INSERT push token in expo_push_tokens
              ✅ Schedule local notifications on device

Result:
├── Total database writes: 2 (account creation + batch completion)
├── Efficient, atomic batch update
├── Resume capability via local storage
└── Clear completion state
```

---

## 📊 Complete Analytics Event List

### **Carousel Events:**

- carousel_started
- carousel_slide_viewed (properties: slide_number, slide_name, time_on_slide)
- carousel_next_tapped (property: from_slide)
- carousel_skipped (property: on_slide)
- carousel_completed (properties: total_time, skipped)
- get_started_tapped (property: source)
- login_tapped (property: source)

### **Onboarding Events:**

- onboarding_step_viewed (properties: step, step_name)
- user_registered (properties: signup_method, came_from)
- signup_error (property: error_type)
- onboarding_goals_selected (properties: goals, goal_count, step)
- onboarding_step_skipped (properties: step, step_name)
- onboarding_notifications_enabled (properties: frequency, times_count, custom_times)
- notification_permission_granted (property: frequency)
- notification_permission_denied (property: frequency)
- onboarding_completed (properties: total_time_seconds, goals_set, reminders_enabled, notification_permission, came_from_carousel)
- onboarding_first_action (property: action)

### **Resume & Navigation Events:**

- onboarding_resumed (property: from_step)
- onboarding_restarted
- onboarding_step_back (property: from_step)
- returning_user_login
- incomplete_user_login

### **First Meal Events (tracked after onboarding):**

- camera_tutorial_shown
- first_meal_captured
- first_meal_analyzed
- first_meal_saved
- first_meal_logged (property: time_since_signup_seconds)

---

## 🎯 Key Metrics Dashboard (PostHog)

### **Conversion Funnel:**

```
Step 1: carousel_started (100%)
Step 2: carousel_completed (70-80% target)
Step 3: user_registered (60-70% target)
Step 4: onboarding_goals_selected or skipped (90-95% target)
Step 5: notification_permission_granted or denied (50%+ target for granted)
Step 6: onboarding_completed (80-90% target)
Step 7: first_meal_logged within 24h (60%+ target)
```

### **Drop-off Analysis:**

- Where do users abandon? (which screen)
- Why do they abandon? (errors, confusion, time)
- Can we recover them? (email, push notification)

### **Time Metrics:**

- Average time per carousel slide
- Average time on account creation
- Total onboarding duration (target: <3 minutes)
- Time to first meal (target: <5 minutes from onboarding complete)

### **Permission Metrics:**

- Notification grant rate overall
- Grant rate: immediate vs asked again later
- Relationship between permission and retention

### **Resume Behavior:**

- Percentage of users who exit mid-onboarding
- Resume rate (continue vs start over)
- Completion rate: resumed vs fresh

### **Quality Metrics:**

- Account creation error rate
- Signup error types (duplicate email most common?)
- Network error frequency

---

## ✅ Success Criteria

**Onboarding is considered successful when:**

1. ✅ User sees carousel (engagement)
2. ✅ User completes account creation (conversion)
3. ✅ Account exists in database with trial_start_date
4. ✅ onboarding_completed flag = TRUE in database
5. ✅ User lands in main app (ready to use)
6. ✅ User logs first meal within 24 hours (activation)

**Target Benchmarks:**

- Carousel → Account creation: >60%
- Account creation → Onboarding complete: >80%
- Onboarding complete → First meal within 24h: >60%
- Overall carousel → First meal: >30%
- Notification permission grant: >50%

---

## 🎬 Complete User Experience Summary

**"As a new user, here's my complete journey:"**

1. **Open app** → See beautiful food photo with hook message (15 seconds)
    
2. **Swipe to learn about AI** → Understand how it works (15 seconds)
    
3. **See the free trial offer** → Decide to try it, tap "Get Started" (30 seconds)
    
4. **Fill out signup form** → Name, email, password, agree to terms (45 seconds)
    
    - Trial officially starts here!
5. **Pick my goals** → Or skip if not sure yet (15 seconds)
    
6. **Set up reminders** → Choose my times or skip (30 seconds)
    
    - If I enable: Grant notification permission
7. **See completion celebration** → Feel accomplished! (10 seconds)
    
    - All my data is saved to database
    - Notifications are scheduled
8. **Capture my first meal** → Experience the AI magic! (30 seconds)
    
    - Tutorial helps me know what to do

**Total journey: 3-4 minutes from download to first value**

**What I experience:**

- ✅ Beautiful, professional design
- ✅ Clear value proposition
- ✅ Minimal friction (only required step: account)
- ✅ Full control (can customize or skip)
- ✅ Celebration moments (completion, first meal)
- ✅ Instant gratification (AI analyzes my meal fast)

**What happens behind the scenes:**

- ✅ Only 2 database writes (efficient)
- ✅ Data safely stored locally for resume
- ✅ Every action tracked for optimization
- ✅ Permissions requested at right time
- ✅ Trial period clearly started and tracked

---

That's the complete onboarding flow with all algorithms, data handling, analytics, and user experience details - no code, just pure logic and explanations!

Ready to start building? 🚀





