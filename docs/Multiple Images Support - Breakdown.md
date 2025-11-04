## 🎯 Core Decisions

**1. Image Processing:**

- Resize to max 1600px (keep aspect ratio)
- Compress to 80%
- User can crop/rotate if they want
- No auto-cropping

**2. Multiple Images:**

- Users can add 1-5 photos per meal
- All sent to Gemini in one API call

**3. Two AI Prompts:**

- **Prompt A:** For single image
- **Prompt B:** For multiple images (2-5)

---

## 📸 User Flow - Simple Steps

### **Step 1: Initial Choice**

**User opens the "Add Meal" flow and sees three options:**

1. **Take Photo** - Opens camera
2. **Choose from Gallery** - Opens photo picker
3. **Take Multiple** - Opens camera with multi-capture mode

Most users will choose "Take Photo" (single, simple flow).

---

### **Flow A: Single Photo (Simplest)**

**Step 1:** Camera opens

**Step 2:** User taps capture button

**Step 3:** Preview screen shows with:

- The photo they just took
- Crop button (optional)
- Rotate button (optional)
- Retake button
- "Analyze with AI" button

**Step 4:** User taps "Analyze with AI"

**Step 5:** Loading screen while:

- Image uploads to Supabase Storage
- AI analyzes (single image prompt)

**Step 6:** Results screen shows AI analysis

**Total time:** 5-8 seconds from capture to results

---

### **Flow B: Multiple Photos from Camera**

**Step 1:** User chooses "Take Multiple"

**Step 2:** Camera opens with indicator showing "Photo 1 of 5"

**Step 3:** User captures first photo

**Step 4:** Preview screen shows with:

- The photo they just took
- Crop/rotate buttons
- "Add Another Photo" button (primary action)
- "Done, Analyze These" button (if they want to stop)
- Retake button

**Step 5:** User taps "Add Another Photo"

**Step 6:** Camera reopens, now showing "Photo 2 of 5"

**Step 7:** User captures second photo

**Step 8:** Preview screen again

**Step 9:** User repeats until they have all the photos they want (or reaches 5)

**Step 10:** User taps "Done, Analyze These"

**Step 11:** Review screen shows all photos as thumbnails with:

- All captured photos in a grid
- Ability to tap any photo to preview full-size
- Ability to delete any photo
- Ability to add more photos (if under 5)
- "Analyze with AI" button

**Step 12:** User taps "Analyze with AI"

**Step 13:** Loading screen while:

- All images upload to Supabase Storage
- AI analyzes all together (multi-image prompt)

**Step 14:** Results screen shows AI analysis

---

### **Flow C: Gallery Selection**

**Step 1:** User chooses "Choose from Gallery"

**Step 2:** Native photo picker opens in multi-select mode

**Step 3:** User taps photos to select (shows count: "3 selected" with max 5)

**Step 4:** User taps "Done" in picker

**Step 5:** Review screen shows selected photos as thumbnails with:

- All selected photos in a grid
- Ability to tap any photo to preview
- Ability to remove photos
- "Analyze with AI" button

**Step 6:** User taps "Analyze with AI"

**Step 7:** Loading screen (upload + AI analysis)

**Step 8:** Results screen shows AI analysis

---

## 🤖 AI Implementation

### **Two Prompts:**

**Prompt A: Single Image**

```
System instructions to Gemini:

"Analyze this food image and provide detailed analysis.

Return JSON:
{
  "description": "Brief, appetizing meal description",
  "meal_type": "breakfast/lunch/dinner/snack",
  "ingredients": ["ingredient1", "ingredient2", ...],
  "cuisine": "cuisine type",
  "healthiness": "very-healthy/healthy/moderate/indulgent/very-indulgent",
  "confidence": 0.0-1.0,
  
  "reasoning": {
    "ingredient_identification": "How you identified ingredients...",
    "nutritional_balance": "Analysis of nutritional balance...",
    "healthiness_factors": "Why this healthiness rating..."
  }
}

Be specific, accurate, and educational."
```

**Prompt B: Multiple Images (2-5)**

```
System instructions to Gemini:

"Analyze these [X] photos of the same meal taken from different angles.

Provide ONE comprehensive analysis combining insights from all images.

Return JSON with same structure as single image, but:
- Combine all ingredients seen across all photos
- Use the clearest view for meal description
- Higher confidence due to multiple angles
- In reasoning, mention how multiple angles helped

Return same JSON format as single image analysis."
```

---

## 🔧 Technical Implementation

### **Edge Function Logic:**

```
Simplified algorithm:

1. Receive request from app:
   {
     imageUrls: ["url1", "url2", "url3"],
     userId: "user123"
   }

2. Count images:
   imageCount = imageUrls.length

3. Fetch all images from Supabase Storage:
   For each URL:
   - Download image
   - Convert to base64
   - Add to images array

4. Choose prompt based on count:
   If imageCount === 1:
     prompt = SINGLE_IMAGE_PROMPT
   Else:
     prompt = MULTIPLE_IMAGE_PROMPT
     (Replace [X] with actual count)

5. Call Gemini API:
   - Include prompt
   - Include all images (1 to 5)
   - Gemini processes all together

6. Receive and parse response:
   - Extract JSON from Gemini response
   - Validate structure
   - Return to app

7. Log usage to database for tracking
```

---

## 💾 Database Structure

### **meals table:**

```
Fields:

id - Unique meal ID
user_id - Who created this meal
created_at - When meal was logged

// Meal data
meal_type - breakfast/lunch/dinner/snack
description - AI-generated description
ingredients - Array of ingredient strings
cuisine - Cuisine type
healthiness - Health rating

// Image data (MULTIPLE IMAGES)
image_urls - Array of image URLs: ["url1.jpg", "url2.jpg", "url3.jpg"]
image_count - Number of images: 3
primary_image_url - First image for thumbnails: "url1.jpg"

// AI metadata
ai_reasoning - JSON object with reasoning
confidence - Confidence score
ai_attempted - Boolean
ai_failed - Boolean

// User input
manually_edited - Did user change AI results?
notes - Optional user notes
```

**Why this structure:**

- One meal record with multiple images (correct approach)
- image_urls array holds all photos
- primary_image_url for quick thumbnail access
- image_count for easy filtering/display

---

## 🎨 Display Logic

### **In History View:**

**Single image meal:**

- Show one thumbnail image
- Meal title and time
- Healthiness stars

**Multiple image meal:**

- Show first image as main thumbnail
- Small badge showing "+2 more" (or whatever count)
- Meal title and time
- Healthiness stars

**When user taps meal:**

- Opens detail view
- Shows all images in swipeable carousel
- Full meal details below

---

### **In Results View (After AI Analysis):**

**Single image:**

- Show the one image at top
- AI analysis below

**Multiple images:**

- Show first image as main image
- Small thumbnails of other images below it
- User can tap thumbnails to view full size
- AI analysis below
- Note: "Analyzed from X photos for better accuracy"

---

## 📊 Cost Breakdown

### **Gemini API Costs:**

**Single image meal:**

- 1 API call with 1 image
- Cost: ~$0.00003 per analysis

**Three image meal:**

- 1 API call with 3 images
- Cost: ~$0.00005 per analysis

**Five image meal:**

- 1 API call with 5 images
- Cost: ~$0.00008 per analysis

**Monthly (1000 users, average 2 images per meal):**

- 20,000 meals/month
- Average cost: $0.00004 per meal
- Total: $0.80/month

**Still extremely cheap!**

---

## ⚡ Performance Considerations

### **Upload Time:**

**Single image:**

- ~400KB file
- Upload time: 1-2 seconds

**Three images:**

- ~1.2MB total
- Upload time: 2-3 seconds (parallel upload)

**Five images:**

- ~2MB total
- Upload time: 3-4 seconds (parallel upload)

### **AI Processing Time:**

**Single image:**

- Gemini analysis: 2-3 seconds

**Multiple images:**

- Gemini analysis: 3-5 seconds
- Slightly longer but not proportional to image count
- Gemini processes them efficiently

### **Total Time:**

**Single image:** 3-5 seconds total **Multiple images:** 6-9 seconds total

Still fast enough for good UX!

---

## 🎯 User Experience Principles

### **1. Simple by Default:**

- Most users use single photo
- "Take Photo" is the most prominent option
- Advanced users can choose "Take Multiple"

### **2. No Friction:**

- Don't force users to take multiple photos
- Don't force users to review endlessly
- Quick path: Capture → Analyze → Done

### **3. Power When Needed:**

- If user wants multiple angles, easy to add
- If user wants to edit each photo, they can
- Advanced features available but not required

### **4. Clear Feedback:**

- Show image count: "3 photos selected"
- Show upload progress: "Uploading 2 of 3..."
- Show analysis status: "Analyzing from 3 photos..."

### **5. Flexibility:**

- Can use camera, gallery, or both
- Can add more after reviewing
- Can delete photos before analysis
- Full control without complexity

---

## 🔄 Quick Reference: All Three Flows

### **Flow 1: Single Photo (80% of users)**

1. Tap "Take Photo"
2. Capture
3. Preview (optional edits)
4. Tap "Analyze"
5. See results

**4 taps, 8 seconds**

### **Flow 2: Multiple Camera Photos (15% of users)**

1. Tap "Take Multiple"
2. Capture photo 1
3. Tap "Add Another"
4. Capture photo 2
5. Tap "Add Another"
6. Capture photo 3
7. Tap "Done"
8. Review all 3
9. Tap "Analyze"
10. See results

**9 taps, 30 seconds**

### **Flow 3: Gallery Selection (5% of users)**

1. Tap "Choose from Gallery"
2. Select photos (multi-tap)
3. Tap "Done"
4. Review selected
5. Tap "Analyze"
6. See results

**6+ taps, 20 seconds**

---

## ✅ Implementation Checklist

### **Mobile App:**

**Screens to build:**

1. Camera screen (with single/multi mode)
2. Photo preview screen (individual photo review)
3. Multi-photo review screen (grid of all photos)
4. Gallery picker (multi-select)
5. Loading screen (upload + analysis)
6. Results screen (shows analysis + all images)

**Key features:**

- Photo counter in camera (1 of 5)
- Thumbnail grid for review
- Tap to view full size
- Delete individual photos
- Crop/rotate per photo

### **Backend:**

**Edge Function:**

1. Accept array of image URLs
2. Download all images
3. Convert to base64
4. Choose appropriate prompt
5. Send to Gemini
6. Parse and return result

**Two prompts:**

1. Single image prompt
2. Multiple image prompt

### **Database:**

**meals table structure:**

- Standard meal fields
- image_urls (array)
- image_count (integer)
- primary_image_url (text)

---

## 💡 Key Simplifications

**What makes this simple:**

1. **One API call regardless of image count**
    
    - Not 3 calls for 3 images
    - Not combining results
    - Just one smart call
2. **Simple prompt logic**
    
    - If 1 image: Use Prompt A
    - If 2-5 images: Use Prompt B
    - That's it
3. **No complex image management**
    
    - Array of URLs in database
    - First one is primary
    - Display logic handles the rest
4. **Progressive enhancement**
    
    - Works great with 1 image
    - Works better with multiple
    - User chooses their flow
5. **Clear user paths**
    
    - Single photo: Simple and fast
    - Multiple photos: More steps but clear
    - Gallery: Familiar native picker

---

**That's it! Much simpler now. Build the basic single-photo flow first, then add multiple image support. The database structure supports both from day one.** 🚀