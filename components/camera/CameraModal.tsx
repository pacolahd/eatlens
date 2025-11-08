import { useState, useCallback } from 'react'
import { Modal, ScrollView, Pressable, Image, Alert } from 'react-native'
import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { HStack } from '@/components/ui/hstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { Button, ButtonText, ButtonSpinner, ButtonIcon } from '@/components/ui/button'
import { Camera, Image as ImageIcon, X, Trash2, Crop, RotateCw, Sparkles } from 'lucide-react-native'
import { pickImageFromCamera, pickImagesFromGallery, cropImage, rotateImage } from '@/lib/utils/imageUtils'
import type { ImagePickerAsset } from 'expo-image-picker'

interface CameraModalProps {
  visible: boolean
  onClose: () => void
  onSubmit: (images: ImagePickerAsset[], mealType: MealType | null) => Promise<void>
  onSuccess?: () => void
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

const MEAL_TYPES: { value: MealType | null; label: string; icon: string }[] = [
  { value: null, label: 'Let AI Decide', icon: '🤖' },
  { value: 'breakfast', label: 'Breakfast', icon: '🌅' },
  { value: 'lunch', label: 'Lunch', icon: '☀️' },
  { value: 'dinner', label: 'Dinner', icon: '🌙' },
  { value: 'snack', label: 'Snack', icon: '🍎' },
]

export function CameraModal({ visible, onClose, onSubmit, onSuccess }: CameraModalProps) {
  const [images, setImages] = useState<ImagePickerAsset[]>([])
  const [selectedMealType, setSelectedMealType] = useState<MealType | null>(null)
  const [loading, setLoading] = useState(false)
  const [editingImageIndex, setEditingImageIndex] = useState<number | null>(null)
  const [cameraLoading, setCameraLoading] = useState(false)

  const handleCamera = useCallback(async () => {
    if (cameraLoading) {
      console.log('Camera already in use, ignoring duplicate call')
      return // Prevent concurrent camera calls
    }

    setCameraLoading(true)
    console.log('Opening camera...')

    const image = await pickImageFromCamera()

    setCameraLoading(false)
    console.log('Camera closed, image received:', !!image)

    if (image) {
      setImages((prev) => {
        const newImages = [...prev, image].slice(0, 5)
        console.log('Images updated, count:', newImages.length)
        return newImages
      })
    }
  }, [cameraLoading])

  const handleGallery = async () => {
    const maxImages = 5 - images.length
    if (maxImages <= 0) {
      Alert.alert('Maximum images', 'You can only add up to 5 images per meal')
      return
    }

    const selectedImages = await pickImagesFromGallery(maxImages)
    if (selectedImages.length > 0) {
      setImages((prev) => [...prev, ...selectedImages].slice(0, 5))
    }
  }

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index))
  }

  const handleCropImage = async (index: number) => {
    const image = images[index]
    setEditingImageIndex(index)
    const croppedUri = await cropImage(image.uri)
    setEditingImageIndex(null)

    if (croppedUri) {
      // Update the image with the cropped version
      setImages((prev) =>
        prev.map((img, i) =>
          i === index
            ? { ...img, uri: croppedUri }
            : img
        )
      )
    }
  }

  const handleRotateImage = async (index: number) => {
    const image = images[index]
    setEditingImageIndex(index)
    const rotatedUri = await rotateImage(image.uri)
    setEditingImageIndex(null)

    if (rotatedUri) {
      // Update the image with the rotated version
      setImages((prev) =>
        prev.map((img, i) =>
          i === index
            ? { ...img, uri: rotatedUri }
            : img
        )
      )
    }
  }

  const handleSubmit = async () => {
    if (images.length === 0) {
      Alert.alert('No images', 'Please add at least one image of your meal')
      return
    }

    try {
      setLoading(true)
      await onSubmit(images, selectedMealType)

      // Success! Reset state and close modal
      setImages([])
      setSelectedMealType(null)
      setLoading(false)
      onClose()

      // Navigate to Today tab after modal closes (with small delay for animation)
      setTimeout(() => {
        onSuccess?.()
      }, 300)
    } catch (error) {
      setLoading(false)

      console.error('Error submitting meal:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to log meal'

      // Offer retry or dismiss
      Alert.alert(
        'Analysis Failed',
        errorMessage,
        [
          {
            text: 'Try Again',
            onPress: () => handleSubmit(), // Retry
          },
          {
            text: 'Cancel',
            style: 'cancel',
          },
        ]
      )
    }
  }

  const handleClose = () => {
    if (images.length > 0) {
      Alert.alert(
        'Discard meal?',
        'You have unsaved images. Are you sure you want to close?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              setImages([])
              setSelectedMealType(null)
              onClose()
            },
          },
        ]
      )
    } else {
      onClose()
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <Box className="flex-1 bg-background-0">
        {/* Header */}
        <Box className="px-6 pt-safe pb-4 border-b border-background-300">
          <HStack className="items-center justify-between">
            <Heading size="xl" className="text-typography-900">
              Log Meal
            </Heading>
            <Pressable onPress={handleClose}>
              <X size={24} color="#6b7280" />
            </Pressable>
          </HStack>
        </Box>

        <ScrollView className="flex-1">
          <Box className="px-6 py-6">
            <VStack space="xl">
              {/* Camera/Gallery Buttons */}
              <VStack space="md">
                <Text className="font-semibold text-typography-900">
                  Add Photos ({images.length}/5)
                </Text>
                <HStack space="md">
                  <Button
                    size="lg"
                    variant="outline"
                    className="flex-1"
                    onPress={handleCamera}
                    isDisabled={images.length >= 5 || loading || cameraLoading}
                  >
                    <ButtonIcon as={Camera} />
                    <ButtonText>{cameraLoading ? 'Opening...' : 'Camera'}</ButtonText>
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="flex-1"
                    onPress={handleGallery}
                    isDisabled={images.length >= 5 || loading || cameraLoading}
                  >
                    <ButtonIcon as={ImageIcon} />
                    <ButtonText>Gallery</ButtonText>
                  </Button>
                </HStack>
              </VStack>

              {/* Image Preview Grid */}
              {images.length > 0 && (
                <VStack space="md">
                  <Text className="font-semibold text-typography-900">Preview</Text>
                  <Box>
                    {images.map((image, index) => (
                      <Box key={index} className="mb-3">
                        <Box className="relative rounded-xl overflow-hidden bg-background-100">
                          <Image
                            source={{ uri: image.uri }}
                            style={{ width: '100%', height: 200 }}
                            resizeMode="cover"
                          />
                          {/* Remove Button */}
                          <Pressable
                            onPress={() => handleRemoveImage(index)}
                            style={{
                              position: 'absolute',
                              top: 8,
                              right: 8,
                              backgroundColor: 'rgba(0, 0, 0, 0.6)',
                              borderRadius: 20,
                              padding: 8,
                            }}
                          >
                            <Trash2 size={20} color="#ffffff" />
                          </Pressable>

                          {/* Edit Buttons */}
                          {editingImageIndex !== index && (
                            <HStack
                              space="sm"
                              style={{
                                position: 'absolute',
                                bottom: 8,
                                left: 8,
                              }}
                            >
                              <Pressable
                                onPress={() => handleCropImage(index)}
                                style={{
                                  backgroundColor: 'rgba(0, 0, 0, 0.6)',
                                  borderRadius: 20,
                                  padding: 8,
                                  paddingHorizontal: 12,
                                }}
                              >
                                <HStack space="xs" className="items-center">
                                  <Crop size={16} color="#ffffff" />
                                  <Text className="text-white text-xs">Crop</Text>
                                </HStack>
                              </Pressable>
                              <Pressable
                                onPress={() => handleRotateImage(index)}
                                style={{
                                  backgroundColor: 'rgba(0, 0, 0, 0.6)',
                                  borderRadius: 20,
                                  padding: 8,
                                  paddingHorizontal: 12,
                                }}
                              >
                                <HStack space="xs" className="items-center">
                                  <RotateCw size={16} color="#ffffff" />
                                  <Text className="text-white text-xs">Rotate</Text>
                                </HStack>
                              </Pressable>
                            </HStack>
                          )}

                          {/* Editing Indicator */}
                          {editingImageIndex === index && (
                            <Box
                              style={{
                                position: 'absolute',
                                bottom: 8,
                                left: 8,
                                backgroundColor: 'rgba(0, 0, 0, 0.6)',
                                borderRadius: 20,
                                padding: 8,
                                paddingHorizontal: 12,
                              }}
                            >
                              <Text className="text-white text-xs">Processing...</Text>
                            </Box>
                          )}
                        </Box>
                      </Box>
                    ))}
                  </Box>
                </VStack>
              )}

              {/* Meal Type Selection */}
              <VStack space="md">
                <Text className="font-semibold text-typography-900">Meal Type</Text>
                <HStack space="sm" className="flex-wrap">
                  {MEAL_TYPES.map((type) => (
                    <Pressable
                      key={type.value}
                      onPress={() => setSelectedMealType(type.value)}
                      style={{ marginBottom: 8 }}
                    >
                      <Box
                        className={`px-4 py-3 rounded-xl border-2 ${
                          selectedMealType === type.value
                            ? 'bg-primary-50 border-primary-500'
                            : 'bg-background-50 border-background-300'
                        }`}
                      >
                        <HStack space="sm" className="items-center">
                          <Text className="text-xl">{type.icon}</Text>
                          <Text
                            className={`font-medium ${
                              selectedMealType === type.value
                                ? 'text-primary-600'
                                : 'text-typography-700'
                            }`}
                          >
                            {type.label}
                          </Text>
                        </HStack>
                      </Box>
                    </Pressable>
                  ))}
                </HStack>
              </VStack>

              {/* Info Message */}
              {images.length === 0 && (
                <Box className="bg-background-50 rounded-xl p-4 border border-background-300">
                  <VStack space="sm" className="items-center">
                    <Camera size={32} color="#9ca3af" />
                    <Text className="text-typography-700 text-center">
                      Take a photo or select from gallery to get started
                    </Text>
                  </VStack>
                </Box>
              )}
            </VStack>
          </Box>
        </ScrollView>

        {/* Footer with Submit Button */}
        <Box className="px-6 pt-4 mb-16 border-t border-background-300" >
          <Button
            size="lg"
            className="bg-primary-500"
            onPress={handleSubmit}
            isDisabled={images.length === 0 || loading}
          >
            {loading && <ButtonSpinner />}
            {!loading && selectedMealType === null && <ButtonIcon as={Sparkles} />}
            <ButtonText>
              {loading
                ? 'Analyzing...'
                : selectedMealType
                ? `Analyze ${selectedMealType.charAt(0).toUpperCase() + selectedMealType.slice(1)}`
                : 'Analyze with AI'}
            </ButtonText>
          </Button>
        </Box>
      </Box>
    </Modal>
  )
}
