import { Modal, ScrollView, Pressable, Image } from 'react-native'
import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { HStack } from '@/components/ui/hstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { Button, ButtonText, ButtonIcon } from '@/components/ui/button'
import { Camera, AlertCircle, X } from 'lucide-react-native'
import type { ImagePickerAsset } from 'expo-image-picker'
import type { AIAnalysisResult } from '@/lib/api/ai'

interface NonFoodDetectedModalProps {
  visible: boolean
  images: ImagePickerAsset[]
  aiResult: AIAnalysisResult | null
  onRetake: () => void
  onSaveAnyway: () => void
  onClose: () => void
}

export function NonFoodDetectedModal({
  visible,
  images,
  aiResult,
  onRetake,
  onSaveAnyway,
  onClose,
}: NonFoodDetectedModalProps) {
  // Safety check for empty images
  if (!visible || !images || images.length === 0) {
    return null
  }

  const qualityIssues = aiResult?.quality_assessment?.quality_issues || []
  const suggestions = aiResult?.quality_assessment?.improvement_suggestions || []
  const confidence = aiResult?.confidence || 0

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <Box className="flex-1 bg-background-0">
        {/* Header */}
        <Box className="px-6 pt-safe pb-4 border-b border-background-300">
          <HStack className="items-center justify-between">
            <HStack space="sm" className="items-center">
              <AlertCircle size={24} color="#f59e0b" />
              <Heading size="xl" className="text-typography-900">
                Not Food Detected
              </Heading>
            </HStack>
            <Pressable onPress={onClose}>
              <X size={24} color="#6b7280" />
            </Pressable>
          </HStack>
        </Box>

        <ScrollView className="flex-1">
          <Box className="px-6 py-6">
            <VStack space="xl">
              {/* Warning Banner */}
              <Box className="bg-warning-100 border border-warning-300 rounded-lg p-4">
                <VStack space="sm">
                  <HStack space="sm" className="items-center">
                    <AlertCircle size={20} color="#f59e0b" />
                    <Text className="font-semibold text-warning-800">
                      Hmm, This Doesn't Look Like Food
                    </Text>
                  </HStack>
                  <Text className="text-warning-700 text-sm">
                    Our AI analyzed the image and detected that this doesn't appear to be a meal.
                    {confidence > 0.7 && ` (${(confidence * 100).toFixed(0)}% confidence)`}
                  </Text>
                </VStack>
              </Box>

              {/* Image Preview */}
              <VStack space="md">
                <Text className="font-semibold text-typography-900">
                  {images.length === 1 ? 'Your Photo' : `Photos (${images.length})`}
                </Text>
                {images.map((image, index) => (
                  <Box key={index} className="rounded-xl overflow-hidden bg-background-100">
                    <Image
                      source={{ uri: image.uri }}
                      style={{ width: '100%', height: 200 }}
                      resizeMode="cover"
                    />
                  </Box>
                ))}
              </VStack>

              {/* Quality Issues */}
              {qualityIssues.length > 0 && (
                <VStack space="sm">
                  <Text className="font-semibold text-typography-900">
                    Detected Issues
                  </Text>
                  <Box className="bg-background-50 border border-background-300 rounded-lg p-3">
                    <VStack space="xs">
                      {qualityIssues.map((issue, index) => (
                        <Text key={index} className="text-typography-700 text-sm">
                          • {issue.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                        </Text>
                      ))}
                    </VStack>
                  </Box>
                </VStack>
              )}

              {/* Suggestions */}
              {suggestions.length > 0 && (
                <VStack space="sm">
                  <Text className="font-semibold text-typography-900">
                    Suggestions
                  </Text>
                  <Box className="bg-primary-50 border border-primary-200 rounded-lg p-3">
                    <VStack space="xs">
                      {suggestions.map((suggestion, index) => (
                        <Text key={index} className="text-primary-800 text-sm">
                          • {suggestion}
                        </Text>
                      ))}
                    </VStack>
                  </Box>
                </VStack>
              )}

              {/* Info Box */}
              <Box className="bg-background-50 border border-background-300 rounded-lg p-4">
                <VStack space="sm">
                  <Text className="font-medium text-typography-900">
                    What would you like to do?
                  </Text>
                  <Text className="text-typography-700 text-sm">
                    We recommend retaking the photo with your meal in clear view. However, if
                    you'd like to manually log this item, you can choose "Save Anyway" and fill
                    out the details yourself.
                  </Text>
                </VStack>
              </Box>
            </VStack>
          </Box>
        </ScrollView>

        {/* Footer Actions */}
        <Box className="px-6 pt-4 pb-safe border-t border-background-300 bg-background-0">
          <VStack space="sm">
            <Button
              size="lg"
              className="bg-primary-500"
              onPress={onRetake}
            >
              <ButtonIcon as={Camera} />
              <ButtonText>Retake Photo</ButtonText>
            </Button>

            <Button
              size="lg"
              variant="outline"
              onPress={onSaveAnyway}
            >
              <ButtonText>Save Anyway</ButtonText>
            </Button>
          </VStack>
        </Box>
      </Box>
    </Modal>
  )
}
