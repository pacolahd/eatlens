import { useState } from 'react'
import { View, Alert } from 'react-native'
import { Tabs } from 'expo-router'
import { Home, Calendar, TrendingUp, User } from 'lucide-react-native'
import { useUIStore } from '@/stores/uiStore'
import { useAuthStore } from '@/stores/authStore'
import { CameraFAB } from '@/components/navigation/CameraFAB'
import { CameraModal } from '@/components/camera/CameraModal'
import { createMeal } from '@/lib/api/meals'
import { analyzeAndUpdateMeal } from '@/lib/api/ai'
import { posthog } from '@/lib/posthog'
import type { ImagePickerAsset } from 'expo-image-picker'
import type { MealType } from '@/components/camera/CameraModal'

export default function AppLayout() {
  const colorMode = useUIStore((state) => state.colorMode)
  const triggerTodayRefresh = useUIStore((state) => state.triggerTodayRefresh)
  const isDark = colorMode === 'dark'
  const user = useAuthStore((state) => state.user)

  const [cameraModalVisible, setCameraModalVisible] = useState(false)

  const handleOpenCamera = () => {
    setCameraModalVisible(true)
  }

  const handleCloseCamera = () => {
    setCameraModalVisible(false)
  }

  const handleSubmitMeal = async (images: ImagePickerAsset[], mealType: MealType) => {
    if (!user) {
      Alert.alert('Error', 'You must be logged in to log meals')
      return
    }

    // Create meal with images
    const { success, meal, error } = await createMeal({
      userId: user.id,
      mealType,
      images,
    })

    if (!success || error || !meal) {
      throw error || new Error('Failed to create meal')
    }

    // Track meal creation
    posthog.capture('meal_created', {
      meal_type: mealType,
      image_count: images.length,
      meal_id: meal.id,
    })

    // Get image paths from meal metadata for AI analysis
    const imagePaths = meal.image_metadata?.paths || []

    if (imagePaths.length === 0) {
      throw new Error('No image paths found for AI analysis')
    }

    // Run AI analysis SYNCHRONOUSLY - user waits for results
    const aiResult = await analyzeAndUpdateMeal(meal.id, user.id, imagePaths)

    if (!aiResult.success) {
      // AI failed - throw error so CameraModal can offer retry
      posthog.capture('ai_analysis_failed', {
        meal_id: meal.id,
        ...(aiResult.error && { error: aiResult.error }),
      })
      throw new Error(aiResult.error || 'AI analysis failed')
    }

    // Success! AI analysis completed
    posthog.capture('meal_logged_with_ai', {
      meal_id: meal.id,
      meal_type: mealType,
      ...(aiResult.analysis?.confidence && { confidence: aiResult.analysis.confidence }),
      ...(aiResult.analysis?.healthiness && { healthiness: aiResult.analysis.healthiness }),
    })
  }

  const handleMealSuccess = () => {
    // Trigger refresh of Today screen to show the newly logged meal
    triggerTodayRefresh()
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
    </View>
  )
}
