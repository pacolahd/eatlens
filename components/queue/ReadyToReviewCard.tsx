import { Pressable, Image } from 'react-native'
import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { HStack } from '@/components/ui/hstack'
import { Text } from '@/components/ui/text'
import { CheckCircle, Eye } from 'lucide-react-native'
import { formatDistanceToNow } from 'date-fns'
import type { PendingReview } from '@/stores/pendingReviewStore'

interface ReadyToReviewCardProps {
  pendingReview: PendingReview
  onPress: () => void
}

/**
 * Card displaying an analyzed meal that's ready for user review
 * Visually distinct from queue items to show it's ready for action
 */
export function ReadyToReviewCard({ pendingReview, onPress }: ReadyToReviewCardProps) {
  const { aiResult, images, mealType, timestamp } = pendingReview

  // Format meal type
  const formatMealType = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1)
  }

  // Format time ago
  const formatTime = (ts: number) => {
    try {
      return formatDistanceToNow(new Date(ts), { addSuffix: true })
    } catch {
      return 'Recently'
    }
  }

  // Count images
  const imageCount = images?.length || 0
  const confidence = aiResult?.confidence ? Math.round(aiResult.confidence * 100) : 0

  // Get confidence color
  const getConfidenceColor = (conf: number) => {
    if (conf >= 70) return { bg: 'bg-success-100', text: 'text-success-700' }
    if (conf >= 40) return { bg: 'bg-warning-100', text: 'text-warning-700' }
    return { bg: 'bg-error-100', text: 'text-error-700' }
  }

  const confidenceColors = getConfidenceColor(confidence)

  return (
    <Pressable onPress={onPress}>
      <Box className="bg-success-50 rounded-xl overflow-hidden border-2 border-success-300 mb-3">
        {/* Status Header */}
        <Box className="bg-success-500 px-4 py-2">
          <HStack space="sm" className="items-center">
            <CheckCircle size={18} color="#ffffff" />
            <Text className="text-white font-semibold flex-1">Ready to Review</Text>
            <HStack space="xs" className="items-center bg-white/20 px-2 py-1 rounded-full">
              <Eye size={14} color="#ffffff" />
              <Text className="text-white text-xs font-medium">Tap to review</Text>
            </HStack>
          </HStack>
        </Box>

        {/* Content */}
        <HStack className="p-3" space="md">
          {/* Image Preview */}
          {images && images.length > 0 && (
            <Box className="relative">
              <Image
                source={{ uri: images[0].uri }}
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

          {/* Details */}
          <VStack className="flex-1" space="xs">
            {/* Meal Name */}
            <Text className="font-semibold text-typography-900 text-base" numberOfLines={2}>
              {aiResult?.name || formatMealType(mealType)}
            </Text>

            {/* Meal Type + Time */}
            <Text size="sm" className="text-typography-600">
              {formatMealType(mealType)} • {formatTime(timestamp)}
            </Text>

            {/* AI Confidence Badge */}
            <Box className={`${confidenceColors.bg} px-2 py-1 rounded-full self-start`}>
              <Text size="xs" className={`${confidenceColors.text} font-medium`}>
                AI Confidence: {confidence}%
              </Text>
            </Box>

            {/* Description Preview */}
            {aiResult?.description && (
              <Text size="sm" className="text-typography-700" numberOfLines={2}>
                {aiResult.description}
              </Text>
            )}
          </VStack>
        </HStack>
      </Box>
    </Pressable>
  )
}
