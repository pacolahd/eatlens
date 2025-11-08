import { Animated } from 'react-native'
import { Box } from '@/components/ui/box'
import { HStack } from '@/components/ui/hstack'
import { Text } from '@/components/ui/text'
import { Button, ButtonText, ButtonIcon } from '@/components/ui/button'
import { CheckCircle, Eye } from 'lucide-react-native'
import { usePendingReviewStore } from '@/stores/pendingReviewStore'
import { useEffect, useRef } from 'react'

interface PendingReviewBannerProps {
  onReviewNow: () => void
}

/**
 * Banner that appears when a meal analysis completes in the background
 * Prompts user to review and save the analyzed meal
 */
export function PendingReviewBanner({ onReviewNow }: PendingReviewBannerProps) {
  const pendingReview = usePendingReviewStore((state) => state.pendingReview)

  // Animation for slide-in effect
  const slideAnim = useRef(new Animated.Value(-100)).current

  useEffect(() => {
    if (pendingReview) {
      // Slide in
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 8,
      }).start()
    } else {
      // Slide out
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 200,
        useNativeDriver: true,
      }).start()
    }
  }, [pendingReview])

  if (!pendingReview) {
    return null
  }

  return (
    <Animated.View
      style={{
        transform: [{ translateY: slideAnim }],
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
      }}
    >
      <Box className="bg-success-500 px-4 py-3 shadow-lg">
        <HStack className="items-center justify-between" space="md">
          <HStack className="flex-1 items-center" space="sm">
            <CheckCircle size={24} color="#ffffff" />
            <Box className="flex-1">
              <Text className="text-white font-semibold">
                Meal Analyzed!
              </Text>
              <Text className="text-white text-xs opacity-90">
                Review now or find it in History → Pending tab
              </Text>
            </Box>
          </HStack>

          <Button
            size="xs"
            variant="solid"
            onPress={onReviewNow}
            className="bg-white"
          >
            <ButtonIcon as={Eye} size="xs" color="#10b981" />
            <ButtonText className="text-success-600">Review</ButtonText>
          </Button>
        </HStack>
      </Box>
    </Animated.View>
  )
}
