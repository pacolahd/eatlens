import { Image, Alert } from 'react-native'
import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { HStack } from '@/components/ui/hstack'
import { Text } from '@/components/ui/text'
import { Button, ButtonText, ButtonIcon } from '@/components/ui/button'
import { RefreshCcw, Trash2, Clock, AlertCircle, CheckCircle, Loader } from 'lucide-react-native'
import type { QueuedMutation } from '@/lib/offline-queue'
import type { AnalyzeMealData } from '@/lib/offline-queue'

interface QueuedMealItemProps {
  mutation: QueuedMutation
  onRetry: (id: string) => void
  onDelete: (id: string) => void
}

/**
 * Display a single queued meal with status and actions
 */
export function QueuedMealItem({ mutation, onRetry, onDelete }: QueuedMealItemProps) {
  // Get first image for preview
  const data = mutation.data as AnalyzeMealData
  const firstImage = data.images?.[0]
  const imageCount = data.images?.length || 0

  // Format timestamp
  const formatTime = (timestamp: number) => {
    const diff = Date.now() - timestamp
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (days > 0) return `${days}d ago`
    if (hours > 0) return `${hours}h ago`
    if (minutes > 0) return `${minutes}m ago`
    return 'Just now'
  }

  // Get status info
  const getStatusInfo = () => {
    if (mutation.status === 'processing') {
      return {
        label: 'Processing',
        icon: Loader,
        color: '#3b82f6', // blue
        bgColor: 'bg-blue-100',
        borderColor: 'border-blue-300',
      }
    }

    if (mutation.status === 'failed' || mutation.attempts >= mutation.maxAttempts) {
      return {
        label: `Failed (${mutation.attempts}/${mutation.maxAttempts})`,
        icon: AlertCircle,
        color: '#ef4444', // red
        bgColor: 'bg-error-100',
        borderColor: 'border-error-300',
      }
    }

    return {
      label: mutation.attempts > 0 ? `Retrying (${mutation.attempts}/${mutation.maxAttempts})` : 'Pending',
      icon: Clock,
      color: '#f59e0b', // amber
      bgColor: 'bg-warning-100',
      borderColor: 'border-warning-300',
    }
  }

  const statusInfo = getStatusInfo()
  const StatusIcon = statusInfo.icon

  // Get meal type label
  const getMealTypeLabel = () => {
    if (!data.mealType) return 'Meal'
    return data.mealType.charAt(0).toUpperCase() + data.mealType.slice(1)
  }

  // Handle delete with confirmation
  const handleDelete = () => {
    Alert.alert(
      'Delete Queued Meal?',
      'This will remove the meal from the queue. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete(mutation.id),
        },
      ]
    )
  }

  // Handle retry
  const handleRetry = () => {
    onRetry(mutation.id)
  }

  const isFailed = mutation.status === 'failed' || mutation.attempts >= mutation.maxAttempts
  const isProcessing = mutation.status === 'processing'

  return (
    <Box className={`bg-background-50 rounded-xl overflow-hidden border ${statusInfo.borderColor} mb-3`}>
      <HStack className="p-3" space="md">
        {/* Image Preview */}
        {firstImage && (
          <Box className="relative">
            <Image
              source={{ uri: firstImage.uri }}
              style={{ width: 80, height: 80, borderRadius: 8 }}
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

        {/* Content */}
        <VStack className="flex-1" space="xs">
          {/* Meal Type */}
          <Text className="font-semibold text-typography-900">
            {getMealTypeLabel()}
          </Text>

          {/* Status Badge */}
          <HStack space="xs" className={`items-center self-start px-2 py-1 rounded-full ${statusInfo.bgColor}`}>
            <StatusIcon size={12} color={statusInfo.color} />
            <Text className="text-xs font-medium" style={{ color: statusInfo.color }}>
              {statusInfo.label}
            </Text>
          </HStack>

          {/* Timestamp */}
          <Text size="xs" className="text-typography-600">
            Queued {formatTime(mutation.timestamp)}
          </Text>

          {/* Error Message (if failed) */}
          {isFailed && mutation.lastError && (
            <Text size="xs" className="text-error-600 mt-1">
              {mutation.lastError}
            </Text>
          )}

          {/* Action Buttons */}
          <HStack space="xs" className="mt-2">
            {isFailed && (
              <Button
                size="xs"
                variant="outline"
                onPress={handleRetry}
                className="border-primary-500"
              >
                <ButtonIcon as={RefreshCcw} size="xs" />
                <ButtonText className="text-primary-600">Retry</ButtonText>
              </Button>
            )}

            <Button
              size="xs"
              variant="outline"
              onPress={handleDelete}
              className="border-error-500"
              isDisabled={isProcessing}
            >
              <ButtonIcon as={Trash2} size="xs" />
              <ButtonText className="text-error-600">Delete</ButtonText>
            </Button>
          </HStack>
        </VStack>
      </HStack>
    </Box>
  )
}
