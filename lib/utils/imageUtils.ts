import * as ImagePicker from 'expo-image-picker'
import * as ImageManipulator from 'expo-image-manipulator'
import { Directory, File, Paths } from 'expo-file-system'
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

/**
 * Copy images from temporary URIs to permanent storage
 * This ensures images survive app restarts for offline mutations
 *
 * @returns New ImagePickerAsset[] with permanent URIs
 */
export async function copyImagesToPermanentStorage(
  images: ImagePicker.ImagePickerAsset[]
): Promise<ImagePicker.ImagePickerAsset[]> {
  try {
    // Create Directory instance for meal-images
    const directory = new Directory(Paths.document, 'meal-images')

    // Ensure directory exists
    if (!directory.exists) {
      await directory.create()
    }

    // Copy each image to permanent storage
    const permanentImages = await Promise.all(
      images.map(async (image, index) => {
        try {
          // Generate unique filename
          const timestamp = Date.now()
          const filename = `temp_${timestamp}_${index}.jpg`

          // Create File instances for source and destination
          const sourceFile = new File(image.uri)
          const destFile = new File(directory.uri, filename)

          // Copy file to permanent location
          await sourceFile.copy(destFile)

          // Return new asset with permanent URI
          return {
            ...image,
            uri: destFile.uri,
          }
        } catch (error) {
          console.error('Error copying image to permanent storage:', error)
          // Fallback to original URI if copy fails
          return image
        }
      })
    )

    return permanentImages
  } catch (error) {
    console.error('Error creating permanent storage directory:', error)
    // Return original images if directory creation fails
    return images
  }
}

/**
 * Cleanup permanently stored images after successful upload
 *
 * @param images Images with permanent URIs to delete
 */
export async function cleanupPermanentImages(
  images: ImagePicker.ImagePickerAsset[]
): Promise<void> {
  try {
    await Promise.all(
      images.map(async (image) => {
        try {
          // Only delete if it's a permanent URI (in our meal-images directory)
          if (image.uri.includes('meal-images/')) {
            const file = new File(image.uri)

            // Check if file exists before attempting to delete
            if (file.exists) {
              await file.delete()
            }
          }
        } catch (error) {
          console.error('Error deleting permanent image:', error)
          // Don't throw - cleanup is best-effort
        }
      })
    )
  } catch (error) {
    console.error('Error cleaning up permanent images:', error)
    // Don't throw - cleanup failures shouldn't break the flow
  }
}
