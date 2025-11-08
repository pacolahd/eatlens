import * as ImagePicker from 'expo-image-picker'
import * as ImageManipulator from 'expo-image-manipulator'
import ExpoImageCropTool from 'expo-image-crop-tool'

/**
 * Image optimization configuration
 */
const IMAGE_CONFIG = {
  maxWidth: 1024,
  maxHeight: 1024,
  quality: 0.8,
  format: ImageManipulator.SaveFormat.JPEG,
} as const

/**
 * Pick an image from the camera
 */
export async function pickImageFromCamera(): Promise<ImagePicker.ImagePickerAsset | null> {
  try {
    // Request camera permissions
    const { status } = await ImagePicker.requestCameraPermissionsAsync()

    if (status !== 'granted') {
      console.error('Camera permission denied')
      return null
    }

    // Launch camera
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: false, // Allow multiple angles/shots
      quality: 1, // We'll compress later
      exif: false, // Don't include EXIF data for privacy
    })

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null
    }

    return result.assets[0]
  } catch (error) {
    console.error('Error picking image from camera:', error)
    return null
  }
}

/**
 * Pick images from the gallery (multiple selection)
 */
export async function pickImagesFromGallery(maxImages: number = 5): Promise<ImagePicker.ImagePickerAsset[]> {
  try {
    // Request media library permissions
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()

    if (status !== 'granted') {
      console.error('Media library permission denied')
      return []
    }

    // Launch image picker
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      allowsMultipleSelection: true,
      selectionLimit: maxImages,
      quality: 1, // We'll compress later
      exif: false,
    })

    if (result.canceled || !result.assets) {
      return []
    }

    return result.assets
  } catch (error) {
    console.error('Error picking images from gallery:', error)
    return []
  }
}

/**
 * Optimize and compress an image
 * Resizes to max 1024x1024 and compresses to 80% quality
 */
export async function optimizeImage(uri: string): Promise<string> {
  try {
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [
        {
          resize: {
            width: IMAGE_CONFIG.maxWidth,
            height: IMAGE_CONFIG.maxHeight,
          },
        },
      ],
      {
        compress: IMAGE_CONFIG.quality,
        format: IMAGE_CONFIG.format,
      }
    )

    return result.uri
  } catch (error) {
    console.error('Error optimizing image:', error)
    // Return original URI if optimization fails
    return uri
  }
}

/**
 * Optimize multiple images in parallel
 */
export async function optimizeImages(uris: string[]): Promise<string[]> {
  try {
    const optimizedImages = await Promise.all(
      uris.map((uri) => optimizeImage(uri))
    )
    return optimizedImages
  } catch (error) {
    console.error('Error optimizing images:', error)
    return uris
  }
}

/**
 * Get file extension from URI
 */
export function getFileExtension(uri: string): string {
  const parts = uri.split('.')
  return parts[parts.length - 1].toLowerCase()
}

/**
 * Generate a unique filename for an image
 */
export function generateImageFilename(mealId: string, index: number = 0): string {
  const timestamp = Date.now()
  return `${mealId}_${index}_${timestamp}.jpg`
}

/**
 * Generate storage path for a meal image
 * Format: {userId}/{mealId}/{filename}
 */
export function generateImagePath(userId: string, mealId: string, index: number = 0): string {
  const filename = generateImageFilename(mealId, index)
  return `${userId}/${mealId}/${filename}`
}

/**
 * Validate image file size (max 10MB)
 */
export function validateImageSize(sizeInBytes: number, maxSizeInMB: number = 10): boolean {
  const maxSizeInBytes = maxSizeInMB * 1024 * 1024
  return sizeInBytes <= maxSizeInBytes
}

/**
 * Launch crop editor for an image
 * Opens expo-image-crop-tool's full-screen crop UI with zoom/pan/rotate
 */
export async function cropImage(uri: string): Promise<string | null> {
  try {
    const result = await ExpoImageCropTool.openCropperAsync({
      imageUri: uri,
      shape: 'rectangle',
      aspectRatio: 4/3, // Good ratio for food photos (4:3)
      format: 'jpeg',
      compressImageQuality: 0.9,
    })

    return result.path
  } catch (error) {
    // User cancelled - this is not an error, just return null silently
    if (error instanceof Error && error.message === 'Cancelled') {
      return null
    }

    // Actual error - log it
    console.error('Error cropping image:', error)
    return null
  }
}

/**
 * Rotate an image 90 degrees clockwise
 */
export async function rotateImage(uri: string): Promise<string | null> {
  try {
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [
        {
          rotate: 90,
        },
      ],
      {
        compress: 1, // Don't compress during rotation
        format: ImageManipulator.SaveFormat.JPEG,
      }
    )

    return result.uri
  } catch (error) {
    console.error('Error rotating image:', error)
    return null
  }
}
