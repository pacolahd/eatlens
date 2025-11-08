import { useState, useEffect } from 'react'
import { Modal, ScrollView, Pressable, Image, TextInput } from 'react-native'
import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { HStack } from '@/components/ui/hstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { Button, ButtonText, ButtonIcon } from '@/components/ui/button'
import { X, ChevronDown, ChevronUp, Sparkles, Camera } from 'lucide-react-native'
import type { ImagePickerAsset } from 'expo-image-picker'
import type { AIAnalysisResult } from '@/lib/api/ai'
import type { MealType } from '@/components/camera/CameraModal'

interface MealReviewModalProps {
  visible: boolean
  images: ImagePickerAsset[]
  aiResult: AIAnalysisResult | null
  userMealTypeHint?: MealType
  onSave: (editedData: EditedMealData) => void
  onRetake: () => void
  onClose: () => void
}

export interface EditedMealData {
  name: string
  description: string
  meal_type: MealType
  ingredients: string[]
  cuisine: string
  healthiness: string
  notes?: string
}

const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack']
const HEALTHINESS_OPTIONS = ['very-healthy', 'healthy', 'moderate', 'indulgent', 'very-indulgent']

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

export function MealReviewModal({
  visible,
  images,
  aiResult,
  userMealTypeHint,
  onSave,
  onRetake,
  onClose,
}: MealReviewModalProps) {
  // Editable fields
  const [name, setName] = useState(aiResult?.name || '')
  const [description, setDescription] = useState(aiResult?.description || '')
  const [mealType, setMealType] = useState<MealType>(aiResult?.meal_type || userMealTypeHint || 'lunch')
  const [ingredients, setIngredients] = useState<string[]>(aiResult?.ingredients || [])
  const [cuisine, setCuisine] = useState(aiResult?.cuisine || '')
  const [healthiness, setHealthiness] = useState(aiResult?.healthiness || 'moderate')
  const [notes, setNotes] = useState('')
  const [newIngredient, setNewIngredient] = useState('')

  // UI state
  const [showReasoningSection, setShowReasoningSection] = useState(false)
  const [showMealTypeDropdown, setShowMealTypeDropdown] = useState(false)
  const [showHealthinessDropdown, setShowHealthinessDropdown] = useState(false)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)

  // Reset states when modal opens with new data
  useEffect(() => {
    if (visible && aiResult) {
      setName(aiResult.name || '')
      setDescription(aiResult.description || '')
      setMealType(aiResult.meal_type || userMealTypeHint || 'lunch')
      setIngredients(aiResult.ingredients || [])
      setCuisine(aiResult.cuisine || '')
      setHealthiness(aiResult.healthiness || 'moderate')
      setNotes('')
      setNewIngredient('')
      setCurrentImageIndex(0)
      setShowReasoningSection(false)
      setShowMealTypeDropdown(false)
      setShowHealthinessDropdown(false)
    }
  }, [visible, aiResult])

  // Safety check for empty images
  if (!visible || !images || images.length === 0) {
    return null
  }

  // Ensure currentImageIndex is in bounds
  const safeImageIndex = Math.min(currentImageIndex, images.length - 1)

  const confidence = aiResult?.confidence || 0
  const confidenceLevel = getConfidenceLevel(confidence)
  const confidenceColors = CONFIDENCE_COLORS[confidenceLevel]
  const healthinessColors = HEALTHINESS_COLORS[healthiness as keyof typeof HEALTHINESS_COLORS] || HEALTHINESS_COLORS.moderate

  const handleAddIngredient = () => {
    if (newIngredient.trim()) {
      setIngredients([...ingredients, newIngredient.trim()])
      setNewIngredient('')
    }
  }

  const handleRemoveIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, i) => i !== index))
  }

  const handleSave = () => {
    onSave({
      name,
      description,
      meal_type: mealType,
      ingredients,
      cuisine,
      healthiness,
      notes,
    })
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
            <HStack space="sm" className="items-center">
              <Sparkles size={24} color="#10b981" />
              <Heading size="xl" className="text-typography-900">
                Review & Save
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
              {/* Image Carousel */}
              <VStack space="md">
                <Text className="font-semibold text-typography-900">
                  {images.length === 1 ? 'Your Photo' : `Photo ${safeImageIndex + 1} of ${images.length}`}
                </Text>
                <Box className="rounded-xl overflow-hidden bg-background-100">
                  <Image
                    source={{ uri: images[safeImageIndex].uri }}
                    style={{ width: '100%', height: 200 }}
                    resizeMode="cover"
                  />
                </Box>

                {/* Image Navigation */}
                {images.length > 1 && (
                  <HStack space="sm" className="justify-center">
                    {images.map((_, index) => (
                      <Pressable
                        key={index}
                        onPress={() => setCurrentImageIndex(index)}
                      >
                        <Box
                          className={`w-2 h-2 rounded-full ${
                            index === safeImageIndex ? 'bg-primary-500' : 'bg-background-300'
                          }`}
                        />
                      </Pressable>
                    ))}
                  </HStack>
                )}
              </VStack>

              {/* Confidence Badge */}
              {aiResult && (
                <Box className={`${confidenceColors.bg} rounded-lg p-3 border ${confidenceColors.text.replace('text-', 'border-')}`}>
                  <Text size="sm" className={confidenceColors.text}>
                    AI Confidence: {(confidence * 100).toFixed(0)}% ({confidenceLevel})
                    {confidenceLevel === 'low' && ' - Please review carefully'}
                  </Text>
                </Box>
              )}

              {/* Name */}
              <VStack space="sm">
                <Text className="font-semibold text-typography-900">Meal Name</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="E.g., Grilled Chicken Caesar Salad"
                  className="bg-background-50 border border-background-300 rounded-lg p-3 text-typography-900"
                />
              </VStack>

              {/* Description */}
              <VStack space="sm">
                <Text className="font-semibold text-typography-900">Description</Text>
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Describe this meal..."
                  multiline
                  numberOfLines={3}
                  className="bg-background-50 border border-background-300 rounded-lg p-3 text-typography-900"
                  style={{ minHeight: 80, textAlignVertical: 'top' }}
                />
              </VStack>

              {/* Meal Type */}
              <VStack space="sm">
                <HStack className="items-center justify-between">
                  <Text className="font-semibold text-typography-900">Meal Type</Text>
                  {userMealTypeHint && userMealTypeHint !== mealType && (
                    <Text size="xs" className="text-typography-600">
                      You suggested: {userMealTypeHint}
                    </Text>
                  )}
                </HStack>
                <Pressable onPress={() => setShowMealTypeDropdown(!showMealTypeDropdown)}>
                  <Box className="bg-background-50 border border-background-300 rounded-lg p-3">
                    <HStack className="items-center justify-between">
                      <Text className="text-typography-900 capitalize">{mealType}</Text>
                      <ChevronDown size={20} color="#6b7280" />
                    </HStack>
                  </Box>
                </Pressable>
                {showMealTypeDropdown && (
                  <Box className="bg-background-50 border border-background-300 rounded-lg overflow-hidden">
                    {MEAL_TYPES.map((type) => (
                      <Pressable
                        key={type}
                        onPress={() => {
                          setMealType(type)
                          setShowMealTypeDropdown(false)
                        }}
                      >
                        <Box className={`p-3 ${mealType === type ? 'bg-primary-50' : ''}`}>
                          <Text className={`capitalize ${mealType === type ? 'text-primary-600 font-medium' : 'text-typography-900'}`}>
                            {type}
                          </Text>
                        </Box>
                      </Pressable>
                    ))}
                  </Box>
                )}
              </VStack>

              {/* Cuisine */}
              <VStack space="sm">
                <Text className="font-semibold text-typography-900">Cuisine</Text>
                <TextInput
                  value={cuisine}
                  onChangeText={setCuisine}
                  placeholder="E.g., Italian, Mexican, Asian..."
                  className="bg-background-50 border border-background-300 rounded-lg p-3 text-typography-900"
                />
              </VStack>

              {/* Healthiness */}
              <VStack space="sm">
                <Text className="font-semibold text-typography-900">Healthiness Rating</Text>
                <Pressable onPress={() => setShowHealthinessDropdown(!showHealthinessDropdown)}>
                  <Box className={`${healthinessColors.bg} border ${healthinessColors.border} rounded-lg p-3`}>
                    <HStack className="items-center justify-between">
                      <Text className={`${healthinessColors.text} capitalize font-medium`}>
                        {healthiness.replace('-', ' ')}
                      </Text>
                      <ChevronDown size={20} color="#6b7280" />
                    </HStack>
                  </Box>
                </Pressable>
                {showHealthinessDropdown && (
                  <Box className="bg-background-50 border border-background-300 rounded-lg overflow-hidden">
                    {HEALTHINESS_OPTIONS.map((option) => {
                      const colors = HEALTHINESS_COLORS[option as keyof typeof HEALTHINESS_COLORS]
                      return (
                        <Pressable
                          key={option}
                          onPress={() => {
                            setHealthiness(option)
                            setShowHealthinessDropdown(false)
                          }}
                        >
                          <Box className={`p-3 ${healthiness === option ? colors.bg : ''}`}>
                            <Text className={`capitalize ${healthiness === option ? `${colors.text} font-medium` : 'text-typography-900'}`}>
                              {option.replace('-', ' ')}
                            </Text>
                          </Box>
                        </Pressable>
                      )
                    })}
                  </Box>
                )}
              </VStack>

              {/* Ingredients */}
              <VStack space="sm">
                <Text className="font-semibold text-typography-900">Ingredients</Text>
                <HStack space="sm">
                  <TextInput
                    value={newIngredient}
                    onChangeText={setNewIngredient}
                    placeholder="Add ingredient..."
                    onSubmitEditing={handleAddIngredient}
                    returnKeyType="done"
                    className="flex-1 bg-background-50 border border-background-300 rounded-lg p-3 text-typography-900"
                  />
                  <Button size="md" onPress={handleAddIngredient} className="bg-primary-500">
                    <ButtonText>Add</ButtonText>
                  </Button>
                </HStack>
                <Box className="flex-row flex-wrap gap-2">
                  {ingredients.map((ingredient, index) => (
                    <Pressable
                      key={index}
                      onPress={() => handleRemoveIngredient(index)}
                    >
                      <Box className="bg-primary-50 border border-primary-200 rounded-full px-3 py-2">
                        <HStack space="xs" className="items-center">
                          <Text size="sm" className="text-primary-700">{ingredient}</Text>
                          <X size={14} color="#059669" />
                        </HStack>
                      </Box>
                    </Pressable>
                  ))}
                </Box>
              </VStack>

              {/* Notes */}
              <VStack space="sm">
                <Text className="font-semibold text-typography-900">Notes (Optional)</Text>
                <TextInput
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Any additional notes..."
                  multiline
                  numberOfLines={2}
                  className="bg-background-50 border border-background-300 rounded-lg p-3 text-typography-900"
                  style={{ minHeight: 60, textAlignVertical: 'top' }}
                />
              </VStack>

              {/* AI Reasoning Section */}
              {aiResult && (
                <VStack space="md">
                  <Pressable onPress={() => setShowReasoningSection(!showReasoningSection)}>
                    <Box className="bg-background-50 border border-background-300 rounded-lg p-4">
                      <HStack className="items-center justify-between">
                        <HStack space="sm" className="items-center">
                          <Sparkles size={20} color="#10b981" />
                          <Text className="font-medium text-typography-900">
                            How EatLens Analyzed This
                          </Text>
                        </HStack>
                        {showReasoningSection ? (
                          <ChevronUp size={20} color="#6b7280" />
                        ) : (
                          <ChevronDown size={20} color="#6b7280" />
                        )}
                      </HStack>
                    </Box>
                  </Pressable>

                  {showReasoningSection && aiResult.reasoning && (
                    <Box className="bg-background-50 border border-background-300 rounded-lg p-4">
                      <VStack space="md">
                        <VStack space="sm">
                          <Text className="font-medium text-typography-900">
                            🔍 Ingredient Identification
                          </Text>
                          <Text className="text-typography-700 text-sm">
                            {aiResult.reasoning.ingredient_identification}
                          </Text>
                        </VStack>

                        <VStack space="sm">
                          <Text className="font-medium text-typography-900">
                            ⚖️ Nutritional Balance
                          </Text>
                          <Text className="text-typography-700 text-sm">
                            {aiResult.reasoning.nutritional_balance}
                          </Text>
                        </VStack>

                        <VStack space="sm">
                          <Text className="font-medium text-typography-900">
                            ⭐ Healthiness Rating
                          </Text>
                          <Text className="text-typography-700 text-sm">
                            {aiResult.reasoning.healthiness_factors}
                          </Text>
                        </VStack>
                      </VStack>
                    </Box>
                  )}
                </VStack>
              )}
            </VStack>
          </Box>
        </ScrollView>

        {/* Footer Actions */}
        <Box className="px-6 pt-4 pb-safe border-t border-background-300 bg-background-0">
          <VStack space="sm">
            <Button
              size="lg"
              className="bg-primary-500"
              onPress={handleSave}
            >
              <ButtonText>Save Meal</ButtonText>
            </Button>

            <Button
              size="lg"
              variant="outline"
              onPress={onRetake}
            >
              <ButtonIcon as={Camera} />
              <ButtonText>Retake Photo</ButtonText>
            </Button>
          </VStack>
        </Box>
      </Box>
    </Modal>
  )
}
