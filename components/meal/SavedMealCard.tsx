import { Pressable, Image } from 'react-native'
import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { HStack } from '@/components/ui/hstack'
import { Text } from '@/components/ui/text'
import { formatDistanceToNow } from 'date-fns'
import type { MealRecord } from '@/lib/api/meals'

interface SavedMealCardProps {
  meal: MealRecord
  onPress: (meal: MealRecord) => void
}

/**
 * Compact card showing a saved meal
 */
export function SavedMealCard({ meal, onPress }: SavedMealCardProps) {
  // Format meal type
  const formatMealType = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1)
  }

  // Format time ago
  const formatTime = (timestamp: string) => {
    try {
      return formatDistanceToNow(new Date(timestamp), { addSuffix: true })
    } catch {
      return 'Recently'
    }
  }

  // Get healthiness color and label
  const getHealthinessInfo = (healthiness: string | null) => {
    switch (healthiness) {
      case 'very_healthy':
        return { label: 'Very Healthy', color: '#10b981', bgColor: 'bg-success-100' }
      case 'healthy':
        return { label: 'Healthy', color: '#10b981', bgColor: 'bg-success-100' }
      case 'moderate':
        return { label: 'Moderate', color: '#f59e0b', bgColor: 'bg-warning-100' }
      case 'unhealthy':
        return { label: 'Unhealthy', color: '#ef4444', bgColor: 'bg-error-100' }
      case 'very_unhealthy':
        return { label: 'Very Unhealthy', color: '#ef4444', bgColor: 'bg-error-100' }
      default:
        return { label: 'Unknown', color: '#9ca3af', bgColor: 'bg-background-100' }
    }
  }

  const healthinessInfo = getHealthinessInfo(meal.healthiness)

  // Count images
  const imageCount = meal.image_urls?.length || 0

  return (
    <Pressable onPress={() => onPress(meal)}>
      <Box className="bg-background-50 rounded-xl overflow-hidden border border-background-300 mb-3">
        <HStack className="p-3" space="md">
          {/* Image Preview */}
          {meal.primary_image_url && (
            <Box className="relative">
              <Image
                source={{ uri: meal.primary_image_url }}
                style={{ width: 100, height: 100, borderRadius: 8 }}
                resizeMode="cover"
              />
              {imageCount > 1 && (
                <Box
                  style={{
                    position: 'absolute',
                    bottom: 4,
                    right: 4,
                    backgroundColor: 'rgba(0, 0, 0, 0.7)',
                    borderRadius: 12,
                    paddingHorizontal: 6,
                    paddingVertical: 2,
                  }}
                >
                  <Text className="text-white text-xs font-medium">+{imageCount - 1}</Text>
                </Box>
              )}
            </Box>
          )}

          {/* Content */}
          <VStack className="flex-1" space="xs">
            {/* Meal Name */}
            <Text className="font-semibold text-typography-900 text-base" numberOfLines={2}>
              {meal.name || formatMealType(meal.meal_type)}
            </Text>

            {/* Meal Type + Time */}
            <Text size="sm" className="text-typography-600">
              {formatMealType(meal.meal_type)} • {formatTime(meal.created_at)}
            </Text>

            {/* Description (if exists) */}
            {meal.description && (
              <Text size="sm" className="text-typography-700" numberOfLines={2}>
                {meal.description}
              </Text>
            )}

            {/* Healthiness Badge */}
            {meal.healthiness && (
              <HStack space="xs" className={`items-center self-start px-2 py-1 rounded-full ${healthinessInfo.bgColor} mt-1`}>
                <Box
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: healthinessInfo.color,
                  }}
                />
                <Text className="text-xs font-medium" style={{ color: healthinessInfo.color }}>
                  {healthinessInfo.label}
                </Text>
              </HStack>
            )}
          </VStack>
        </HStack>
      </Box>
    </Pressable>
  )
}
