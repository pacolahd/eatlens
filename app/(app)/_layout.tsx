import { useState } from 'react'
import { View, Alert } from 'react-native'
import { Tabs } from 'expo-router'
import { Home, Calendar, TrendingUp, User } from 'lucide-react-native'
import { useUIStore } from '@/stores/uiStore'
import { useAuthStore } from '@/stores/authStore'
import { CameraFAB } from '@/components/navigation/CameraFAB'
import { CameraModal } from '@/components/camera/CameraModal'
import { MealReviewModal, type EditedMealData } from '@/components/meal/MealReviewModal'
import { NonFoodDetectedModal } from '@/components/meal/NonFoodDetectedModal'
import { updateMealWithAIAnalysis } from '@/lib/api/ai'
import { analyzeMealWithAI } from '@/lib/api/ai'
import { posthog } from '@/lib/posthog'
import type { ImagePickerAsset } from 'expo-image-picker'
import type { MealType } from '@/components/camera/CameraModal'
import type { AIAnalysisResult } from '@/lib/api/ai'
import type { MealRecord } from '@/lib/api/meals'
import * as Crypto from 'expo-crypto'
import { supabase } from '@/lib/supabase'
import { optimizeImage, generateImagePath, validateImageSize } from '@/lib/utils/imageUtils'

export default function AppLayout() {
  const colorMode = useUIStore((state) => state.colorMode)
  const triggerTodayRefresh = useUIStore((state) => state.triggerTodayRefresh)
  const isDark = colorMode === 'dark'
  const user = useAuthStore((state) => state.user)

  const [cameraModalVisible, setCameraModalVisible] = useState(false)
  const [reviewModalVisible, setReviewModalVisible] = useState(false)
  const [nonFoodModalVisible, setNonFoodModalVisible] = useState(false)
  const [currentImages, setCurrentImages] = useState<ImagePickerAsset[]>([])
  const [currentMealTypeHint, setCurrentMealTypeHint] = useState<MealType | null>(null)
  const [aiResult, setAIResult] = useState<AIAnalysisResult | null>(null)
  const [uploadedImagePaths, setUploadedImagePaths] = useState<string[]>([])
  const [uploadedImageUrls, setUploadedImageUrls] = useState<string[]>([])
  const [tempMealId, setTempMealId] = useState<string>('')

  const handleOpenCamera = () => {
    setCameraModalVisible(true)
  }

  const handleCloseCamera = () => {
    setCameraModalVisible(false)
  }

  const handleSubmitMeal = async (images: ImagePickerAsset[], mealType: MealType | null) => {
    if (!user) {
      Alert.alert('Error', 'You must be logged in to log meals')
      return
    }

    // Store current state
    setCurrentImages(images)
    setCurrentMealTypeHint(mealType)

    // Generate temporary meal ID for image upload
    const mealId = Crypto.randomUUID()
    setTempMealId(mealId)

    // Upload images to storage
    const uploadResults = await Promise.all(
      images.map(async (image, index) => {
        try {
          // Optimize image
          const optimizedUri = await optimizeImage(image.uri)

          // Generate storage path
          const path = generateImagePath(user.id, mealId, index)

          // Read file as array buffer
          const response = await fetch(optimizedUri)
          const arrayBuffer = await response.arrayBuffer()

          // Validate size
          if (!validateImageSize(arrayBuffer.byteLength)) {
            console.error('Image too large:', arrayBuffer.byteLength)
            return null
          }

          // Upload to Supabase Storage
          const { data, error } = await supabase.storage
            .from('meal-images')
            .upload(path, arrayBuffer, {
              contentType: 'image/jpeg',
              upsert: false,
            })

          if (error) {
            console.error('Error uploading image:', error)
            return null
          }

          // Get signed URL
          const { data: urlData, error: urlError } = await supabase.storage
            .from('meal-images')
            .createSignedUrl(path, 31536000) // 1 year

          if (urlError) {
            console.error('Error creating signed URL:', urlError)
            return null
          }

          return { url: urlData.signedUrl, path: data.path }
        } catch (error) {
          console.error('Error processing image:', error)
          return null
        }
      })
    )

    const successfulUploads = uploadResults.filter((r) => r !== null) as { url: string; path: string }[]

    if (successfulUploads.length === 0) {
      throw new Error('Failed to upload images')
    }

    const imagePaths = successfulUploads.map((r) => r.path)
    const imageUrls = successfulUploads.map((r) => r.url)

    setUploadedImagePaths(imagePaths)
    setUploadedImageUrls(imageUrls)

    // Run AI analysis with optional meal type hint
    const analysisResult = await analyzeMealWithAI({
      mealId,
      userId: user.id,
      imagePaths,
      mealTypeHint: mealType,
    })

    if (!analysisResult.success || !analysisResult.data) {
      posthog.capture('ai_analysis_failed', {
        temp_meal_id: mealId,
        error: analysisResult.error?.message,
      })
      throw new Error(analysisResult.error?.message || 'AI analysis failed')
    }

    // Store AI result
    setAIResult(analysisResult.data)

    // Check if AI detected non-food
    const isFood = analysisResult.data.quality_assessment?.is_food ?? true

    if (!isFood) {
      // Non-food detected! Show non-food modal instead of review modal
      setCameraModalVisible(false)
      setNonFoodModalVisible(true)

      posthog.capture('non_food_detected', {
        temp_meal_id: mealId,
        confidence: analysisResult.data.confidence,
        quality_issues: analysisResult.data.quality_assessment?.quality_issues,
      })
    } else {
      // Success! Show review modal with AI results
      setCameraModalVisible(false)
      setReviewModalVisible(true)

      posthog.capture('ai_analysis_completed', {
        temp_meal_id: mealId,
        confidence: analysisResult.data.confidence,
        healthiness: analysisResult.data.healthiness,
      })
    }
  }

  const handleSaveFromReview = async (editedData: EditedMealData) => {
    if (!user) return

    try {
      // Create meal record in database with edited data
      const { data, error } = await supabase
        .from('meals')
        .insert({
          user_id: user.id,
          meal_type: editedData.meal_type,
          meal_date: new Date().toISOString().split('T')[0],
          name: editedData.name,
          description: editedData.description,
          ingredients: editedData.ingredients,
          cuisine: editedData.cuisine,
          healthiness: editedData.healthiness,
          notes: editedData.notes,
          image_urls: uploadedImageUrls,
          primary_image_url: uploadedImageUrls[0],
          image_metadata: {
            count: uploadedImageUrls.length,
            paths: uploadedImagePaths,
            uploadedAt: new Date().toISOString(),
          },
          confidence: aiResult?.confidence,
          ai_reasoning: aiResult?.reasoning,
          quality_assessment: aiResult?.quality_assessment,
          ai_attempted: true,
          ai_failed: false,
        })
        .select()
        .single()

      if (error) throw error

      // Success!
      posthog.capture('meal_saved', {
        meal_id: data.id,
        meal_type: editedData.meal_type,
        image_count: uploadedImageUrls.length,
        user_edited: JSON.stringify(editedData) !== JSON.stringify(aiResult),
      })

      // Reset state and close modals
      setReviewModalVisible(false)
      setCurrentImages([])
      setCurrentMealTypeHint(null)
      setAIResult(null)
      setUploadedImagePaths([])
      setUploadedImageUrls([])
      setTempMealId('')

      // Trigger refresh
      triggerTodayRefresh()
    } catch (error) {
      console.error('Error saving meal:', error)
      Alert.alert('Error', 'Failed to save meal. Please try again.')
    }
  }

  const handleRetake = () => {
    // Go back to camera modal
    setReviewModalVisible(false)
    setCameraModalVisible(true)

    // Keep current images and AI result in state so user doesn't lose work
    // They can be cleared when they successfully submit new images
  }

  const handleCloseReview = () => {
    Alert.alert(
      'Discard meal?',
      'Are you sure you want to discard this meal?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => {
            setReviewModalVisible(false)
            setCurrentImages([])
            setCurrentMealTypeHint(null)
            setAIResult(null)
            setUploadedImagePaths([])
            setUploadedImageUrls([])
            setTempMealId('')
          },
        },
      ]
    )
  }

  const handleRetakeFromNonFood = () => {
    // Close non-food modal and return to camera
    setNonFoodModalVisible(false)
    setCameraModalVisible(true)

    // Clear AI result since we're retaking
    setAIResult(null)

    posthog.capture('non_food_retake', {
      temp_meal_id: tempMealId,
    })
  }

  const handleSaveAnywayFromNonFood = () => {
    // User wants to manually enter non-food item
    // Clear AI result and open review modal with empty fields
    setNonFoodModalVisible(false)

    // Create minimal AI result for manual entry
    const manualEntryResult: AIAnalysisResult = {
      name: '',
      description: '',
      meal_type: currentMealTypeHint || 'snack',
      ingredients: [],
      cuisine: '',
      healthiness: 'moderate',
      confidence: 0,
      reasoning: {
        ingredient_identification: 'Manual entry - no AI analysis',
        nutritional_balance: 'Manual entry - no AI analysis',
        healthiness_factors: 'Manual entry - no AI analysis',
      },
      quality_assessment: aiResult?.quality_assessment || {
        is_food: false,
        image_quality: 'fair',
        quality_issues: [],
        improvement_suggestions: [],
      },
    }

    setAIResult(manualEntryResult)
    setReviewModalVisible(true)

    posthog.capture('non_food_save_anyway', {
      temp_meal_id: tempMealId,
    })
  }

  const handleCloseNonFood = () => {
    Alert.alert(
      'Discard meal?',
      'Are you sure you want to discard this meal?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => {
            setNonFoodModalVisible(false)
            setCurrentImages([])
            setCurrentMealTypeHint(null)
            setAIResult(null)
            setUploadedImagePaths([])
            setUploadedImageUrls([])
            setTempMealId('')
          },
        },
      ]
    )
  }

  const handleMealSuccess = () => {
    // This is now handled in handleSaveFromReview
  }

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: isDark ? '#10b981' : '#059669',
          tabBarInactiveTintColor: isDark ? '#9ca3af' : '#6b7280',
          tabBarStyle: {
            backgroundColor: isDark ? '#1f2937' : '#ffffff',
            borderTopColor: isDark ? '#374151' : '#e5e7eb',
          },
        }}
      >
        <Tabs.Screen
          name="(tabs)/index"
          options={{
            title: 'Today',
            tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="(tabs)/history"
          options={{
            title: 'History',
            tabBarIcon: ({ color, size }) => <Calendar size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="(tabs)/insights"
          options={{
            title: 'Insights',
            tabBarIcon: ({ color, size }) => <TrendingUp size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="(tabs)/profile"
          options={{
            title: 'Profile',
            tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
          }}
        />
      </Tabs>

      {/* Floating Camera Button */}
      <CameraFAB onPress={handleOpenCamera} />

      {/* Camera Modal */}
      <CameraModal
        visible={cameraModalVisible}
        onClose={handleCloseCamera}
        onSubmit={handleSubmitMeal}
        onSuccess={handleMealSuccess}
      />

      {/* Meal Review Modal */}
      <MealReviewModal
        visible={reviewModalVisible}
        images={currentImages}
        aiResult={aiResult}
        userMealTypeHint={currentMealTypeHint}
        onSave={handleSaveFromReview}
        onRetake={handleRetake}
        onClose={handleCloseReview}
      />

      {/* Non-Food Detected Modal */}
      <NonFoodDetectedModal
        visible={nonFoodModalVisible}
        images={currentImages}
        aiResult={aiResult}
        onRetake={handleRetakeFromNonFood}
        onSaveAnyway={handleSaveAnywayFromNonFood}
        onClose={handleCloseNonFood}
      />
    </View>
  )
}
