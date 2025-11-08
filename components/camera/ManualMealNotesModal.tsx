import { useState } from 'react'
import { Modal, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native'
import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { HStack } from '@/components/ui/hstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { Button, ButtonText, ButtonIcon } from '@/components/ui/button'
import { Input, InputField } from '@/components/ui/input'
import { Textarea, TextareaInput } from '@/components/ui/textarea'
import { AlertCircle, WifiOff, X } from 'lucide-react-native'
import { Alert as AlertUI, AlertText, AlertIcon } from '@/components/ui/alert'
import type { ImagePickerAsset } from 'expo-image-picker'
import type { MealType } from './CameraModal'
import type { ManualMealNotes } from '@/types/queue'
import { Image } from 'expo-image'

interface ManualMealNotesModalProps {
  visible: boolean
  images: ImagePickerAsset[]
  mealType: MealType | null
  onSubmit: (notes: ManualMealNotes) => void
  onCancel: () => void
  isLoading?: boolean
}

/**
 * Modal for entering manual meal notes when offline
 * Shows when user tries to log a meal without internet connection
 */
export function ManualMealNotesModal({
  visible,
  images,
  mealType,
  onSubmit,
  onCancel,
  isLoading = false,
}: ManualMealNotesModalProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [ingredientsText, setIngredientsText] = useState('')
  const [notes, setNotes] = useState('')

  const handleSubmit = () => {
    // Parse ingredients from comma-separated text
    const ingredients = ingredientsText
      .split(',')
      .map((i) => i.trim())
      .filter((i) => i.length > 0)

    const manualNotes: ManualMealNotes = {
      name: name.trim() || undefined,
      description: description.trim() || undefined,
      ingredients: ingredients.length > 0 ? ingredients : undefined,
      notes: notes.trim() || undefined,
    }

    // Check if user entered any data
    if (!manualNotes.name && !manualNotes.description && !manualNotes.ingredients && !manualNotes.notes) {
      Alert.alert(
        'Add Some Details',
        'Please add at least a meal name or description so you can identify this meal later.',
        [{ text: 'OK' }]
      )
      return
    }

    onSubmit(manualNotes)

    // Reset form
    setName('')
    setDescription('')
    setIngredientsText('')
    setNotes('')
  }

  const handleCancel = () => {
    // Reset form
    setName('')
    setDescription('')
    setIngredientsText('')
    setNotes('')

    onCancel()
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleCancel}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <Box className="flex-1 bg-background-0">
          {/* Header */}
          <Box className="px-6 pt-6 pb-4 border-b border-outline-100">
            <HStack className="items-center justify-between mb-3">
              <Heading size="xl">Add Meal Details</Heading>
              <Button variant="link" size="sm" onPress={handleCancel} isDisabled={isLoading}>
                <ButtonIcon as={X} />
              </Button>
            </HStack>

            {/* Offline Warning */}
            <AlertUI action="warning" variant="outline" className="mb-2">
              <AlertIcon as={WifiOff} />
              <AlertText>
                You're offline. Add some details about this meal and we'll analyze it with AI when you're
                back online.
              </AlertText>
            </AlertUI>
          </Box>

          {/* Content */}
          <ScrollView className="flex-1">
            <VStack space="lg" className="p-6">
              {/* Image Preview */}
              {images.length > 0 && (
                <Box>
                  <Text size="sm" className="text-typography-700 mb-2 font-medium">
                    Selected Photos ({images.length})
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <HStack space="md">
                      {images.map((image, index) => (
                        <Image
                          key={index}
                          source={{ uri: image.uri }}
                          style={{ width: 100, height: 100, borderRadius: 8 }}
                          contentFit="cover"
                        />
                      ))}
                    </HStack>
                  </ScrollView>
                </Box>
              )}

              {/* Meal Type */}
              {mealType && (
                <Box>
                  <Text size="sm" className="text-typography-700 mb-1 font-medium">
                    Meal Type
                  </Text>
                  <Text className="text-typography-500 capitalize">{mealType}</Text>
                </Box>
              )}

              {/* Meal Name */}
              <Box>
                <Text size="sm" className="text-typography-700 mb-2 font-medium">
                  Meal Name
                </Text>
                <Input>
                  <InputField
                    placeholder="e.g., Chicken Salad"
                    value={name}
                    onChangeText={setName}
                    editable={!isLoading}
                  />
                </Input>
              </Box>

              {/* Description */}
              <Box>
                <Text size="sm" className="text-typography-700 mb-2 font-medium">
                  Description (Optional)
                </Text>
                <Textarea>
                  <TextareaInput
                    placeholder="Briefly describe the meal..."
                    value={description}
                    onChangeText={setDescription}
                    editable={!isLoading}
                  />
                </Textarea>
              </Box>

              {/* Ingredients */}
              <Box>
                <Text size="sm" className="text-typography-700 mb-2 font-medium">
                  Ingredients (Optional)
                </Text>
                <Textarea>
                  <TextareaInput
                    placeholder="Enter ingredients separated by commas (e.g., chicken, lettuce, tomatoes)"
                    value={ingredientsText}
                    onChangeText={setIngredientsText}
                    editable={!isLoading}
                  />
                </Textarea>
                <Text size="xs" className="text-typography-500 mt-1">
                  Separate multiple ingredients with commas
                </Text>
              </Box>

              {/* Additional Notes */}
              <Box>
                <Text size="sm" className="text-typography-700 mb-2 font-medium">
                  Additional Notes (Optional)
                </Text>
                <Textarea>
                  <TextareaInput
                    placeholder="Any other details you'd like to add..."
                    value={notes}
                    onChangeText={setNotes}
                    editable={!isLoading}
                  />
                </Textarea>
              </Box>

              {/* Info Alert */}
              <AlertUI action="info" variant="outline">
                <AlertIcon as={AlertCircle} />
                <AlertText>
                  When you're back online, AI will analyze your photos and validate these details. You can
                  review and edit before saving.
                </AlertText>
              </AlertUI>
            </VStack>
          </ScrollView>

          {/* Actions */}
          <Box className="px-6 py-4 border-t border-outline-100">
            <VStack space="md">
              <Button onPress={handleSubmit} isDisabled={isLoading}>
                <ButtonText>{isLoading ? 'Queueing...' : 'Queue for Upload'}</ButtonText>
              </Button>
              <Button variant="outline" onPress={handleCancel} isDisabled={isLoading}>
                <ButtonText>Cancel</ButtonText>
              </Button>
            </VStack>
          </Box>
        </Box>
      </KeyboardAvoidingView>
    </Modal>
  )
}
