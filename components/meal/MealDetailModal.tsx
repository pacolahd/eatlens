import { useState } from 'react'
import { Modal, ScrollView, Pressable, Image, Alert } from 'react-native'
import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { HStack } from '@/components/ui/hstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { Button, ButtonText, ButtonIcon } from '@/components/ui/button'
import { X, ChevronDown, ChevronUp, Edit, Trash2, Share2 } from 'lucide-react-native'
import type { MealRecord } from '@/lib/api/meals'

interface MealDetailModalProps {
  visible: boolean
  meal: MealRecord | null
  onClose: () => void
  onDelete: (mealId: string) => void
  onEdit: (mealId: string) => void
}

const HEALTHINESS_COLORS = {
  'very-healthy': { bg: 'bg-success-100', text: 'text-success-700', border: 'border-success-300' },
  'healthy': { bg: 'bg-success-50', text: 'text-success-600', border: 'border-success-200' },
  'moderate': { bg: 'bg-warning-100', text: 'text-warning-700', border: 'border-warning-300' },
  'indulgent': { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-300' },
  'very-indulgent': { bg: 'bg-error-100', text: 'text-error-700', border: 'border-error-300' },
}

const CONFIDENCE_COLORS = {
  high: { bg: 'bg-success-100', text: 'text-success-700' },
  medium: { bg: 'bg-warning-100', text: 'text-warning-700' },
  low: { bg: 'bg-error-100', text: 'text-error-700' },
}

function getConfidenceLevel(confidence: number): 'high' | 'medium' | 'low' {
  if (confidence >= 0.7) return 'high'
  if (confidence >= 0.3) return 'medium'
  return 'low'
}

function formatMealTime(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

function formatMealDate(dateString: string): string {
  const date = new Date(dateString)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  if (date.toDateString() === today.toDateString()) {
    return 'Today'
  } else if (date.toDateString() === yesterday.toDateString()) {
    return 'Yesterday'
  } else {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }
}

export function MealDetailModal({ visible, meal, onClose, onDelete, onEdit }: MealDetailModalProps) {
  const [showReasoningSection, setShowReasoningSection] = useState(false)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)

  // Safety check
  if (!visible || !meal) {
    return null
  }

  const confidenceLevel = meal.confidence ? getConfidenceLevel(meal.confidence) : 'low'
  const healthinessColors = HEALTHINESS_COLORS[meal.healthiness as keyof typeof HEALTHINESS_COLORS] || HEALTHINESS_COLORS['moderate']

  const handleDelete = () => {
    Alert.alert(
      'Delete Meal',
      'Are you sure you want to delete this meal? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete(meal.id),
        },
      ]
    )
  }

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
            <VStack>
              <Heading size="xl" className="text-typography-900 capitalize">
                {meal.name || meal.meal_type}
              </Heading>
              <Text size="sm" className="text-typography-600">
                {formatMealDate(meal.created_at)} • {formatMealTime(meal.created_at)}
              </Text>
            </VStack>
            <Pressable onPress={onClose}>
              <X size={24} color="#6b7280" />
            </Pressable>
          </HStack>
        </Box>

        <ScrollView className="flex-1">
          <Box className="px-6 py-6">
            <VStack space="xl">
              {/* Image Gallery */}
              {meal.image_urls && meal.image_urls.length > 0 && (
                <VStack space="md">
                  <Image
                    source={{ uri: meal.image_urls[currentImageIndex] }}
                    style={{ width: '100%', height: 300, borderRadius: 12 }}
                    resizeMode="cover"
                  />
                  {meal.image_urls.length > 1 && (
                    <HStack space="sm" className="justify-center">
                      {meal.image_urls.map((_, index) => (
                        <Pressable
                          key={index}
                          onPress={() => setCurrentImageIndex(index)}
                        >
                          <Box
                            className={`w-2 h-2 rounded-full ${
                              index === currentImageIndex
                                ? 'bg-primary-500'
                                : 'bg-background-300'
                            }`}
                          />
                        </Pressable>
                      ))}
                    </HStack>
                  )}
                </VStack>
              )}

              {/* Description */}
              {meal.description && (
                <VStack space="sm">
                  <Text className="font-semibold text-typography-900">Description</Text>
                  <Text className="text-typography-700">{meal.description}</Text>
                </VStack>
              )}

              {/* Metadata Row */}
              <HStack space="md" className="flex-wrap">
                {/* Healthiness Badge */}
                {meal.healthiness && (
                  <Box
                    className={`px-3 py-1.5 rounded-full border ${healthinessColors.bg} ${healthinessColors.border}`}
                  >
                    <Text className={`text-xs font-medium capitalize ${healthinessColors.text}`}>
                      {meal.healthiness.replace('-', ' ')}
                    </Text>
                  </Box>
                )}

                {/* Confidence Badge */}
                {meal.confidence !== null && (
                  <Box
                    className={`px-3 py-1.5 rounded-full ${CONFIDENCE_COLORS[confidenceLevel].bg}`}
                  >
                    <Text className={`text-xs font-medium ${CONFIDENCE_COLORS[confidenceLevel].text}`}>
                      {Math.round(meal.confidence * 100)}% Confidence
                    </Text>
                  </Box>
                )}
              </HStack>

              {/* Ingredients */}
              {meal.ingredients && meal.ingredients.length > 0 && (
                <VStack space="sm">
                  <Text className="font-semibold text-typography-900">Ingredients</Text>
                  <VStack space="xs">
                    {meal.ingredients.map((ingredient, index) => (
                      <HStack key={index} space="sm" className="items-center">
                        <Box className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                        <Text className="text-typography-700 capitalize">{ingredient}</Text>
                      </HStack>
                    ))}
                  </VStack>
                </VStack>
              )}

              {/* Cuisine */}
              {meal.cuisine && (
                <VStack space="sm">
                  <Text className="font-semibold text-typography-900">Cuisine</Text>
                  <Text className="text-typography-700">{meal.cuisine}</Text>
                </VStack>
              )}

              {/* Notes */}
              {meal.notes && (
                <VStack space="sm">
                  <Text className="font-semibold text-typography-900">Notes</Text>
                  <Text className="text-typography-700">{meal.notes}</Text>
                </VStack>
              )}

              {/* AI Reasoning (Collapsible) */}
              {meal.ai_reasoning && (
                <VStack space="sm">
                  <Pressable onPress={() => setShowReasoningSection(!showReasoningSection)}>
                    <HStack className="items-center justify-between">
                      <Text className="font-semibold text-typography-900">AI Reasoning</Text>
                      {showReasoningSection ? (
                        <ChevronUp size={20} color="#6b7280" />
                      ) : (
                        <ChevronDown size={20} color="#6b7280" />
                      )}
                    </HStack>
                  </Pressable>
                  {showReasoningSection && (
                    <Box className="bg-background-50 rounded-lg p-4">
                      <VStack space="md">
                        {meal.ai_reasoning.ingredient_identification && (
                          <VStack space="sm">
                            <Text className="font-medium text-typography-900 text-sm">
                              Ingredient Identification
                            </Text>
                            <Text className="text-typography-700 text-sm">
                              {meal.ai_reasoning.ingredient_identification}
                            </Text>
                          </VStack>
                        )}
                        {meal.ai_reasoning.nutritional_balance && (
                          <VStack space="sm">
                            <Text className="font-medium text-typography-900 text-sm">
                              Nutritional Balance
                            </Text>
                            <Text className="text-typography-700 text-sm">
                              {meal.ai_reasoning.nutritional_balance}
                            </Text>
                          </VStack>
                        )}
                        {meal.ai_reasoning.healthiness_factors && (
                          <VStack space="sm">
                            <Text className="font-medium text-typography-900 text-sm">
                              Healthiness Factors
                            </Text>
                            <Text className="text-typography-700 text-sm">
                              {meal.ai_reasoning.healthiness_factors}
                            </Text>
                          </VStack>
                        )}
                      </VStack>
                    </Box>
                  )}
                </VStack>
              )}
            </VStack>
          </Box>
        </ScrollView>

        {/* Footer Actions */}
        <Box className="px-6 pb-safe pt-4 border-t border-background-300 bg-background-0">
          <HStack space="sm">
            <Button
              size="md"
              variant="outline"
              className="flex-1"
              onPress={() => onEdit(meal.id)}
            >
              <ButtonIcon as={Edit} />
              <ButtonText>Edit</ButtonText>
            </Button>
            <Button
              size="md"
              variant="outline"
              className="flex-1"
              onPress={handleDelete}
            >
              <ButtonIcon as={Trash2} />
              <ButtonText>Delete</ButtonText>
            </Button>
            <Button
              size="md"
              variant="outline"
              className="flex-1"
              onPress={() => {
                // TODO: Implement share functionality
                Alert.alert('Coming Soon', 'Share functionality will be available soon!')
              }}
            >
              <ButtonIcon as={Share2} />
              <ButtonText>Share</ButtonText>
            </Button>
          </HStack>
        </Box>
      </Box>
    </Modal>
  )
}
