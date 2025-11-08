import { useState, useCallback, useEffect } from 'react'
import { Modal, ScrollView, Pressable, Image, Alert } from 'react-native'
import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { HStack } from '@/components/ui/hstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { Button, ButtonText, ButtonSpinner, ButtonIcon } from '@/components/ui/button'
import { Camera, Image as ImageIcon, X, Trash2, Crop, RotateCw, RotateCcw, Sparkles, ChevronDown, WifiOff, Clock } from 'lucide-react-native'
import { pickImageFromCamera, pickImagesFromGallery, cropImage, rotateImage } from '@/lib/utils/imageUtils'
import { NetworkStatusBar } from '@/components/NetworkStatusBar'
import { ManualMealNotesModal } from './ManualMealNotesModal'
import { useNetworkStore } from '@/stores/networkStore'
import type { ImagePickerAsset } from 'expo-image-picker'
import type { ManualMealNotes } from '@/types/queue'

interface CameraModalProps {
  visible: boolean
  onClose: () => void
  onSubmit: (images: ImagePickerAsset[], mealType: MealType | null, manualNotes?: ManualMealNotes) => void
  onSuccess?: () => void
  isLoading?: boolean
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

// Extend ImagePickerAsset to track original URI before any edits
type ImageWithOriginal = ImagePickerAsset & {
  originalUri?: string // Stores the original URI before cropping
}

const MEAL_TYPES: { value: MealType | null; label: string; icon: string }[] = [
  { value: null, label: 'Let AI Decide', icon: '🤖' },
  { value: 'breakfast', label: 'Breakfast', icon: '🌅' },
  { value: 'lunch', label: 'Lunch', icon: '☀️' },
  { value: 'dinner', label: 'Dinner', icon: '🌙' },
  { value: 'snack', label: 'Snack', icon: '🍎' },
]

export function CameraModal({
  visible,
  onClose,
  onSubmit,
  onSuccess,
  isLoading = false,
}: CameraModalProps) {
  const [images, setImages] = useState<ImageWithOriginal[]>([])
  const [selectedMealType, setSelectedMealType] = useState<MealType | null>(null)
  const [editingImageIndex, setEditingImageIndex] = useState<number | null>(null)
  const [cameraLoading, setCameraLoading] = useState(false)
  const [showMealTypeDropdown, setShowMealTypeDropdown] = useState(false)
  const [showManualNotesModal, setShowManualNotesModal] = useState(false)

  const isOffline = useNetworkStore((state) => state.isOffline)

  // Reset state when modal closes
  useEffect(() => {
    if (!visible) {
      setImages([])
      setSelectedMealType(null)
      setShowMealTypeDropdown(false)
    }
  }, [visible])

  const handleCamera = useCallback(async () => {
    if (cameraLoading) {
      return // Prevent concurrent camera calls
    }

    setCameraLoading(true)
    const image = await pickImageFromCamera()
    setCameraLoading(false)

    if (image) {
      setImages((prev) => [...prev, image].slice(0, 5))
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

    // Edit the CURRENT version (cropped or original) for refinements
    const croppedUri = await cropImage(image.uri)
    setEditingImageIndex(null)

    if (croppedUri) {
      // Update the image with the cropped version
      // Preserve originalUri so it can be restored if needed
      setImages((prev) =>
        prev.map((img, i) =>
          i === index
            ? { ...img, uri: croppedUri, originalUri: img.originalUri || img.uri }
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
      // Preserve originalUri so user can re-edit with full image later
      setImages((prev) =>
        prev.map((img, i) =>
          i === index
            ? { ...img, uri: rotatedUri, originalUri: img.originalUri || img.uri }
            : img
        )
      )
    }
  }

  const handleResetImage = (index: number) => {
    const image = images[index]

    // Only reset if there's an original to reset to
    if (image.originalUri && image.originalUri !== image.uri) {
      setImages((prev) =>
        prev.map((img, i) =>
          i === index
            ? { ...img, uri: img.originalUri! }
            : img
        )
      )
    }
  }

  const handleSubmit = () => {
    if (images.length === 0) {
      Alert.alert('No images', 'Please add at least one image of your meal')
      return
    }

    if (isLoading) {
      return // Prevent double submission
    }

    // If offline, show manual notes modal
    if (isOffline) {
      setShowManualNotesModal(true)
      return
    }

    // Online: call mutation without manual notes
    // TanStack Query handles queueing if connection drops
    onSubmit(images, selectedMealType)
  }

  const handleManualNotesSubmit = (manualNotes: ManualMealNotes) => {
    setShowManualNotesModal(false)

    // Call unified mutation with manual notes
    // TanStack Query will queue this if still offline
    onSubmit(images, selectedMealType, manualNotes)

    // Reset form after submission
    setImages([])
    setSelectedMealType(null)
    setShowMealTypeDropdown(false)
  }

  const handleManualNotesCancel = () => {
    setShowManualNotesModal(false)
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
          <HStack className="items-center justify-between mb-3">
            <Heading size="xl" className="text-typography-900">
              Log Meal
            </Heading>
            <Pressable onPress={handleClose}>
              <X size={24} color="#6b7280" />
            </Pressable>
          </HStack>

          {/* Network Status Bar - shown inside modal */}
          <NetworkStatusBar />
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
                    isDisabled={images.length >= 5 || isLoading || cameraLoading}
                  >
                    <ButtonIcon as={Camera} />
                    <ButtonText>{cameraLoading ? 'Opening...' : 'Camera'}</ButtonText>
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="flex-1"
                    onPress={handleGallery}
                    isDisabled={images.length >= 5 || isLoading || cameraLoading}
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
                  <Box className="flex-row flex-wrap gap-2">
                    {images.map((image, index) => {
                      const isLastOddImage = index === images.length - 1 && images.length % 2 === 1
                      const imageWidth = isLastOddImage ? '100%' : '48%'
                      const imageHeight = isLastOddImage ? 200 : 150

                      return (
                        <Box
                          key={index}
                          style={{ width: imageWidth }}
                          className="mb-2"
                        >
                          <Box className="relative rounded-xl overflow-hidden bg-background-100">
                            <Image
                              source={{ uri: image.uri }}
                              style={{ width: '100%', height: imageHeight }}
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

                          {/* Edit and Reset Buttons */}
                          {editingImageIndex !== index && (
                            <HStack
                              space="xs"
                              style={{
                                position: 'absolute',
                                bottom: 8,
                                left: 8,
                              }}
                            >
                              {/* Edit button - edits current version */}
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
                                  <Text className="text-white text-xs">Edit</Text>
                                </HStack>
                              </Pressable>

                              {/* Reset button - only show if image has been edited */}
                              {image.originalUri && image.originalUri !== image.uri && (
                                <Pressable
                                  onPress={() => handleResetImage(index)}
                                  style={{
                                    backgroundColor: 'rgba(0, 0, 0, 0.6)',
                                    borderRadius: 20,
                                    padding: 8,
                                  }}
                                >
                                  <RotateCcw size={16} color="#ffffff" />
                                </Pressable>
                              )}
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
                      )
                    })}
                  </Box>
                </VStack>
              )}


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

                {/* Meal Type Selection */}
                <VStack space="sm">
                    <Text className="font-semibold text-typography-900">Meal Type</Text>
                    <Pressable onPress={() => setShowMealTypeDropdown(!showMealTypeDropdown)}>
                        <Box className="bg-background-50 border border-background-300 rounded-lg p-3">
                            <HStack className="items-center justify-between">
                                <Text className="text-typography-900">
                                    {MEAL_TYPES.find(t => t.value === selectedMealType)?.icon || '🤖'}{' '}
                                    {MEAL_TYPES.find(t => t.value === selectedMealType)?.label || 'Let AI Decide'}
                                </Text>
                                <ChevronDown size={20} color="#6b7280" />
                            </HStack>
                        </Box>
                    </Pressable>
                    {showMealTypeDropdown && (
                        <Box className="bg-background-50 border border-background-300 rounded-lg overflow-hidden">
                            {MEAL_TYPES.map((type) => (
                                <Pressable
                                    key={type.value || 'ai-decide'}
                                    onPress={() => {
                                        setSelectedMealType(type.value)
                                        setShowMealTypeDropdown(false)
                                    }}
                                >
                                    <Box className={`p-3 ${selectedMealType === type.value ? 'bg-primary-50' : ''}`}>
                                        <Text className={`${selectedMealType === type.value ? 'text-primary-600 font-medium' : 'text-typography-900'}`}>
                                            {type.icon} {type.label}
                                        </Text>
                                    </Box>
                                </Pressable>
                            ))}
                        </Box>
                    )}
                </VStack>
            </VStack>
          </Box>
        </ScrollView>

        {/* Footer with Submit Button */}
        <Box className="px-6 pt-4 mb-16 border-t border-background-300">
          <Button
            size="lg"
            className="bg-primary-500"
            onPress={handleSubmit}
            isDisabled={images.length === 0 || isLoading}
          >
            {isLoading && <ButtonSpinner />}
            {!isLoading && isOffline && <ButtonIcon as={Clock} />}
            {!isLoading && !isOffline && selectedMealType === null && (
              <ButtonIcon as={Sparkles} />
            )}
            <ButtonText>
              {isLoading
                ? 'Processing...'
                : isOffline
                ? 'Add Details & Queue'
                : selectedMealType
                ? `Analyze ${selectedMealType.charAt(0).toUpperCase() + selectedMealType.slice(1)}`
                : 'Analyze with AI'}
            </ButtonText>
          </Button>
        </Box>
      </Box>

      {/* Manual Notes Modal for Offline Flow */}
      <ManualMealNotesModal
        visible={showManualNotesModal}
        images={images}
        mealType={selectedMealType}
        onSubmit={handleManualNotesSubmit}
        onCancel={handleManualNotesCancel}
        isLoading={isLoading}
      />
    </Modal>
  )
}
