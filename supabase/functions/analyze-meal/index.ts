/**
 * Analyze Meal Images with Gemini Vision API
 *
 * This Edge Function:
 * 1. Checks user's AI usage rate limits (5/day for free, unlimited for premium)
 * 2. Fetches meal images from Supabase Storage
 * 3. Sends images to Gemini 2.0 Flash for analysis
 * 4. Returns structured meal data (ingredients, healthiness, confidence, etc.)
 *
 * Rate Limits (Gemini Free Tier):
 * - 15 RPM (requests per minute)
 * - 200 RPD (requests per day)
 * - 1M TPM (tokens per minute)
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { GoogleGenerativeAI } from 'https://esm.sh/@google/generative-ai@0.21.0'

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// AI Response Interface
interface AIAnalysisResponse {
  name: string
  description: string
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  ingredients: string[]
  cuisine: string
  healthiness: 'very-healthy' | 'healthy' | 'moderate' | 'indulgent' | 'very-indulgent'
  confidence: number
  reasoning: {
    ingredient_identification: string
    nutritional_balance: string
    healthiness_factors: string
  }
  quality_assessment: {
    is_food: boolean
    image_quality: 'good' | 'fair' | 'poor'
    quality_issues: string[]
    improvement_suggestions: string[]
  }
}

// Error Response Interface
interface ErrorResponse {
  error: string
  code: string
  message: string
  details?: Record<string, any>
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Get request body
    const { image_paths, user_id, meal_id, meal_type_hint, user_notes } = await req.json()

    // Validate inputs
    if (!image_paths || !Array.isArray(image_paths) || image_paths.length === 0) {
      return new Response(
        JSON.stringify({
          error: 'invalid_request',
          code: 'MISSING_IMAGES',
          message: 'At least one image path is required',
        } as ErrorResponse),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (image_paths.length > 5) {
      return new Response(
        JSON.stringify({
          error: 'invalid_request',
          code: 'TOO_MANY_IMAGES',
          message: 'Maximum 5 images allowed per meal',
        } as ErrorResponse),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!user_id) {
      return new Response(
        JSON.stringify({
          error: 'unauthorized',
          code: 'MISSING_USER_ID',
          message: 'User ID is required',
        } as ErrorResponse),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Initialize Supabase client with service role key
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Check rate limit using database function
    const { data: canUseAI, error: rateLimitError } = await supabase
      .rpc('can_user_use_ai', { user_uuid: user_id })

    if (rateLimitError) {
      console.error('Rate limit check error:', rateLimitError)
      return new Response(
        JSON.stringify({
          error: 'internal_error',
          code: 'RATE_LIMIT_CHECK_FAILED',
          message: 'Failed to check AI usage limits',
          details: { error: rateLimitError.message },
        } as ErrorResponse),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!canUseAI) {
      // Get user's trial info for better error message
      const { data: profile } = await supabase
        .from('profiles')
        .select('is_premium, trial_start_date, ai_uses_today')
        .eq('id', user_id)
        .single()

      const isPremium = profile?.is_premium || false
      const usesToday = profile?.ai_uses_today || 0

      return new Response(
        JSON.stringify({
          error: 'rate_limit_exceeded',
          code: isPremium ? 'RATE_LIMIT_EXCEEDED' : 'DAILY_LIMIT_REACHED',
          message: isPremium
            ? 'Rate limit exceeded. Please try again in a moment.'
            : `You've reached your daily limit of 5 AI analyses. Upgrade to Premium for unlimited analyses.`,
          details: {
            isPremium,
            usesToday,
            dailyLimit: isPremium ? 'unlimited' : 5,
            resetTime: new Date().toISOString().split('T')[0] + 'T00:00:00Z', // Midnight UTC
          },
        } as ErrorResponse),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Fetch images from Supabase Storage and convert to base64
    const imageDataArray: Array<{ inlineData: { data: string; mimeType: string } }> = []

    for (const imagePath of image_paths) {
      try {
        // Download image from storage
        const { data: imageBlob, error: downloadError } = await supabase
          .storage
          .from('meal-images')
          .download(imagePath)

        if (downloadError) {
          console.error('Image download error:', downloadError)
          return new Response(
            JSON.stringify({
              error: 'storage_error',
              code: 'IMAGE_DOWNLOAD_FAILED',
              message: `Failed to download image: ${imagePath}`,
              details: { error: downloadError.message, path: imagePath },
            } as ErrorResponse),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }

        // Convert blob to base64 (chunk-based to avoid stack overflow)
        const arrayBuffer = await imageBlob.arrayBuffer()
        const bytes = new Uint8Array(arrayBuffer)

        // Process in chunks to avoid "Maximum call stack size exceeded"
        const chunkSize = 8192
        let binary = ''
        for (let i = 0; i < bytes.length; i += chunkSize) {
          const chunk = bytes.subarray(i, i + chunkSize)
          binary += String.fromCharCode.apply(null, Array.from(chunk))
        }
        const base64 = btoa(binary)

        // Detect mime type from file extension
        const ext = imagePath.split('.').pop()?.toLowerCase()
        const mimeType = ext === 'png' ? 'image/png'
          : ext === 'heic' || ext === 'heif' ? 'image/heic'
          : ext === 'webp' ? 'image/webp'
          : 'image/jpeg'

        imageDataArray.push({
          inlineData: {
            data: base64,
            mimeType,
          },
        })
      } catch (error) {
        console.error('Image processing error:', error)
        return new Response(
          JSON.stringify({
            error: 'processing_error',
            code: 'IMAGE_PROCESSING_FAILED',
            message: `Failed to process image: ${imagePath}`,
            details: { error: String(error), path: imagePath },
          } as ErrorResponse),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

    // Initialize Gemini API
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY')
    if (!geminiApiKey) {
      console.error('GEMINI_API_KEY not configured')
      return new Response(
        JSON.stringify({
          error: 'configuration_error',
          code: 'GEMINI_API_KEY_MISSING',
          message: 'AI service is not configured',
        } as ErrorResponse),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const genAI = new GoogleGenerativeAI(geminiApiKey)
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' })

    // Build prompt based on number of images
    const isSingleImage = imageDataArray.length === 1
    const prompt = isSingleImage
      ? buildSingleImagePrompt(meal_type_hint, user_notes)
      : buildMultiImagePrompt(imageDataArray.length, meal_type_hint, user_notes)

    // Call Gemini API with timeout
    const timeoutMs = 30000 // 30 seconds
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

    let result
    try {
      result = await model.generateContent([
        prompt,
        ...imageDataArray,
      ])
      clearTimeout(timeoutId)
    } catch (error) {
      clearTimeout(timeoutId)
      console.error('Gemini API error:', error)

      // Handle specific error types
      if (error.name === 'AbortError') {
        return new Response(
          JSON.stringify({
            error: 'timeout',
            code: 'API_TIMEOUT',
            message: 'AI analysis timed out. Please try again.',
            details: { timeout: timeoutMs },
          } as ErrorResponse),
          { status: 504, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      return new Response(
        JSON.stringify({
          error: 'ai_service_error',
          code: 'GEMINI_API_FAILED',
          message: 'AI analysis failed. Please try again.',
          details: { error: String(error) },
        } as ErrorResponse),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Parse Gemini response
    const responseText = result.response.text()
    console.log('Gemini raw response:', responseText)

    // Extract JSON from markdown code blocks if present
    let jsonText = responseText
    if (responseText.includes('```json')) {
      const match = responseText.match(/```json\n([\s\S]*?)\n```/)
      if (match) {
        jsonText = match[1]
      }
    } else if (responseText.includes('```')) {
      const match = responseText.match(/```\n([\s\S]*?)\n```/)
      if (match) {
        jsonText = match[1]
      }
    }

    let analysis: AIAnalysisResponse
    try {
      analysis = JSON.parse(jsonText)
    } catch (parseError) {
      console.error('JSON parse error:', parseError, 'Raw text:', jsonText)
      return new Response(
        JSON.stringify({
          error: 'parsing_error',
          code: 'INVALID_AI_RESPONSE',
          message: 'Failed to parse AI response',
          details: { error: String(parseError), raw: responseText.substring(0, 500) },
        } as ErrorResponse),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Validate response structure
    const isFood = analysis.quality_assessment?.is_food ?? true

    // Always require confidence and quality_assessment
    if (analysis.confidence === undefined || !analysis.quality_assessment) {
      console.error('Incomplete AI response (missing confidence or quality_assessment):', analysis)
      return new Response(
        JSON.stringify({
          error: 'validation_error',
          code: 'INCOMPLETE_AI_RESPONSE',
          message: 'AI response is missing required fields (confidence or quality_assessment)',
          details: { analysis },
        } as ErrorResponse),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Only require name, description and ingredients if it's actually food
    if (isFood && (!analysis.name || !analysis.description || !analysis.ingredients)) {
      console.error('Incomplete AI response (missing name, description or ingredients for food):', analysis)
      return new Response(
        JSON.stringify({
          error: 'validation_error',
          code: 'INCOMPLETE_AI_RESPONSE',
          message: 'AI response is missing required fields for food items (name, description, or ingredients)',
          details: { analysis },
        } as ErrorResponse),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Return successful analysis
    return new Response(
      JSON.stringify({
        success: true,
        data: analysis,
        metadata: {
          meal_id,
          user_id,
          image_count: imageDataArray.length,
          analyzed_at: new Date().toISOString(),
        },
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Unexpected error:', error)
    return new Response(
      JSON.stringify({
        error: 'internal_error',
        code: 'UNEXPECTED_ERROR',
        message: 'An unexpected error occurred',
        details: { error: String(error) },
      } as ErrorResponse),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

// Single image analysis prompt
function buildSingleImagePrompt(mealTypeHint?: string, userNotes?: any): string {
  const hintText = mealTypeHint
    ? `\n\nNote: The user suggested this might be "${mealTypeHint}". Please verify and determine the actual meal type based on the image content and time context.`
    : ''

  // Build user notes text if provided (offline flow)
  let userNotesText = ''
  if (userNotes && Object.keys(userNotes).length > 0) {
    const notesParts = []
    if (userNotes.name) notesParts.push(`Name: "${userNotes.name}"`)
    if (userNotes.description) notesParts.push(`Description: "${userNotes.description}"`)
    if (userNotes.ingredients && userNotes.ingredients.length > 0) {
      notesParts.push(`Ingredients: ${userNotes.ingredients.join(', ')}`)
    }
    if (userNotes.notes) notesParts.push(`Additional notes: "${userNotes.notes}"`)

    if (notesParts.length > 0) {
      userNotesText = `\n\nUSER PROVIDED NOTES (validate against images):\n${notesParts.join('\n')}\n\nPlease validate these user-provided details against what you see in the images. If the user's notes are accurate, incorporate them into your analysis. If you see discrepancies, prioritize what you observe in the images but acknowledge the user's input in your reasoning.`
    }
  }

  return `Analyze this food image and provide a comprehensive meal analysis.${hintText}${userNotesText}

Return ONLY valid JSON (no markdown, no code blocks) in this exact format:

{
  "name": "Concise, appetizing meal name (3-8 words, e.g., 'Grilled Chicken Caesar Salad', 'Avocado Toast with Eggs')",
  "description": "Brief 1-2 sentence description providing context about ingredients and preparation",
  "meal_type": "breakfast|lunch|dinner|snack",
  "ingredients": ["ingredient1", "ingredient2", ...],
  "cuisine": "Cuisine type (e.g., Italian, Mexican, Asian, American, etc.)",
  "healthiness": "very-healthy|healthy|moderate|indulgent|very-indulgent",
  "confidence": 0.85,
  "reasoning": {
    "ingredient_identification": "Explain how you identified each ingredient and what visual cues you used",
    "nutritional_balance": "Analyze the nutritional balance - proteins, carbs, fats, vitamins, fiber, etc.",
    "healthiness_factors": "Explain why you chose this healthiness rating - consider cooking method, ingredients, portions"
  },
  "quality_assessment": {
    "is_food": true,
    "image_quality": "good|fair|poor",
    "quality_issues": ["lighting_too_dark", "image_blurry", "food_partially_obscured"],
    "improvement_suggestions": ["Try better lighting", "Get closer to the food", "Remove hands from frame"]
  }
}

Guidelines:
- name: Should be a concise, specific title for the dish (like a menu item name)
- description: Provide more detailed context about ingredients, preparation, presentation
- confidence: 0.0-1.0 (0.7+ is high, 0.3-0.7 is medium, <0.3 is low)
- Be specific with ingredients (e.g., "grilled chicken breast" not just "chicken")
- For healthiness, consider: cooking method, ingredient quality, portion size, nutritional balance
- If image quality is poor, reflect that in confidence score and quality_assessment
- If this is NOT food, set is_food: false and use these minimal values:
  - name: "Not a Food Item"
  - description: "This image does not appear to contain food"
  - ingredients: []
  - meal_type: "snack"
  - cuisine: "Unknown"
  - healthiness: "moderate"
  - confidence: 0.9+ (high confidence it's NOT food)
  - Include quality_issues explaining why it's not food
  - Include improvement_suggestions like "Please take a photo of your meal"
- Be honest about limitations - don't hallucinate ingredients you can't see

Return ONLY the JSON object, no additional text.`
}

// Multiple images analysis prompt
function buildMultiImagePrompt(imageCount: number, mealTypeHint?: string, userNotes?: any): string {
  const hintText = mealTypeHint
    ? `\n\nNote: The user suggested this might be "${mealTypeHint}". Please verify and determine the actual meal type based on the image content and time context.`
    : ''

  // Build user notes text if provided (offline flow)
  let userNotesText = ''
  if (userNotes && Object.keys(userNotes).length > 0) {
    const notesParts = []
    if (userNotes.name) notesParts.push(`Name: "${userNotes.name}"`)
    if (userNotes.description) notesParts.push(`Description: "${userNotes.description}"`)
    if (userNotes.ingredients && userNotes.ingredients.length > 0) {
      notesParts.push(`Ingredients: ${userNotes.ingredients.join(', ')}`)
    }
    if (userNotes.notes) notesParts.push(`Additional notes: "${userNotes.notes}"`)

    if (notesParts.length > 0) {
      userNotesText = `\n\nUSER PROVIDED NOTES (validate against images):\n${notesParts.join('\n')}\n\nPlease validate these user-provided details against what you see in the images. If the user's notes are accurate, incorporate them into your analysis. If you see discrepancies, prioritize what you observe in the images but acknowledge the user's input in your reasoning.`
    }
  }

  return `Analyze these ${imageCount} photos of the SAME MEAL taken from different angles.${hintText}${userNotesText}

Provide ONE comprehensive analysis combining insights from ALL images.

Return ONLY valid JSON (no markdown, no code blocks) in this exact format:

{
  "name": "Concise, appetizing meal name (3-8 words, e.g., 'Grilled Chicken Caesar Salad', 'Avocado Toast with Eggs')",
  "description": "Brief 1-2 sentence description providing context about ingredients and preparation",
  "meal_type": "breakfast|lunch|dinner|snack",
  "ingredients": ["ingredient1", "ingredient2", ...],
  "cuisine": "Cuisine type (e.g., Italian, Mexican, Asian, American, etc.)",
  "healthiness": "very-healthy|healthy|moderate|indulgent|very-indulgent",
  "confidence": 0.90,
  "reasoning": {
    "ingredient_identification": "Explain how multiple angles helped identify ingredients and what you saw in each view",
    "nutritional_balance": "Analyze the nutritional balance - proteins, carbs, fats, vitamins, fiber, etc.",
    "healthiness_factors": "Explain why you chose this healthiness rating - consider cooking method, ingredients, portions"
  },
  "quality_assessment": {
    "is_food": true,
    "image_quality": "good|fair|poor",
    "quality_issues": [],
    "improvement_suggestions": []
  }
}

Guidelines:
- name: Should be a concise, specific title for the dish (like a menu item name)
- description: Provide more detailed context about ingredients, preparation, presentation
- COMBINE ingredients seen across ALL photos - multiple angles reveal more details
- Use the CLEAREST view for meal description and name
- HIGHER confidence due to multiple perspectives (typically 0.1-0.2 higher than single image)
- In reasoning.ingredient_identification, mention how different angles helped
- Average the image quality across all photos
- If any image shows quality issues, note them but don't let one bad photo dominate
- Be specific with ingredients (e.g., "grilled chicken breast" not just "chicken")
- For healthiness, consider: cooking method, ingredient quality, portion size, nutritional balance
- If this is NOT food, set is_food: false and use these minimal values:
  - name: "Not a Food Item"
  - description: "This image does not appear to contain food"
  - ingredients: []
  - meal_type: "snack"
  - cuisine: "Unknown"
  - healthiness: "moderate"
  - confidence: 0.9+ (high confidence it's NOT food)
  - Include quality_issues explaining why it's not food
  - Include improvement_suggestions like "Please take a photo of your meal"

Return ONLY the JSON object, no additional text.`
}
