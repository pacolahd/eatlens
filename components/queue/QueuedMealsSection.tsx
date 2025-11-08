import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { HStack } from '@/components/ui/hstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { Button, ButtonText, ButtonIcon } from '@/components/ui/button'
import { Upload, CheckCircle, RefreshCcw } from 'lucide-react-native'
import { QueuedMealItem } from './QueuedMealItem'
import type { QueuedMutation } from '@/lib/offline-queue'

interface QueuedMealsSectionProps {
  queue: QueuedMutation[]
  isProcessing: boolean
  onRetry: (id: string) => void
  onDelete: (id: string) => void
  onManualSync: () => void
}

/**
 * Section showing queued meals with their status
 */
export function QueuedMealsSection({
  queue,
  isProcessing,
  onRetry,
  onDelete,
  onManualSync,
}: QueuedMealsSectionProps) {

  // Filter for pending/processing items (not permanently failed)
  const pendingQueue = queue.filter(
    (item) => item.status !== 'failed' || item.attempts < item.maxAttempts
  )
  const failedQueue = queue.filter(
    (item) => item.status === 'failed' && item.attempts >= item.maxAttempts
  )

  const totalCount = pendingQueue.length + failedQueue.length

  // Empty state
  if (totalCount === 0) {
    return (
      <Box className="bg-success-50 rounded-xl p-6 border border-success-200 mb-6">
        <VStack space="sm" className="items-center">
          <CheckCircle size={48} color="#10b981" />
          <Heading size="lg" className="text-success-700">
            All Caught Up!
          </Heading>
          <Text className="text-success-600 text-center">
            No pending uploads. All your meals are synced.
          </Text>
        </VStack>
      </Box>
    )
  }

  return (
    <VStack space="md">
      {/* Header */}
      <HStack className="items-center justify-between">
        <HStack space="sm" className="items-center">
          <Upload size={20} color="#3b82f6" />
          <Text size="sm" className="text-typography-600">
            {totalCount} meal{totalCount === 1 ? '' : 's'} waiting
            {failedQueue.length > 0 && ` • ${failedQueue.length} failed`}
          </Text>
        </HStack>

        {/* Manual Sync Button */}
        {pendingQueue.length > 0 && !isProcessing && (
          <Button
            size="xs"
            variant="solid"
            onPress={onManualSync}
            className="bg-primary-500"
          >
            <ButtonIcon as={RefreshCcw} size="xs" />
            <ButtonText>Sync Now</ButtonText>
          </Button>
        )}

        {/* Processing Indicator */}
        {isProcessing && (
          <HStack space="xs" className="items-center bg-primary-100 px-3 py-1.5 rounded-full">
            <RefreshCcw size={14} color="#3b82f6" className="animate-spin" />
            <Text size="xs" className="text-primary-600 font-medium">
              Syncing...
            </Text>
          </HStack>
        )}
      </HStack>

      {/* Queue List */}
      <VStack space="sm">
        {/* Pending/Processing Items */}
        {pendingQueue.length > 0 && (
          <>
            {pendingQueue.map((mutation) => (
              <QueuedMealItem
                key={mutation.id}
                mutation={mutation}
                onRetry={onRetry}
                onDelete={onDelete}
              />
            ))}
          </>
        )}

        {/* Failed Items */}
        {failedQueue.length > 0 && (
          <>
            {pendingQueue.length > 0 && (
              <Box className="mt-4 mb-2">
                <Text size="sm" className="text-error-600 font-semibold">
                  Failed Uploads
                </Text>
              </Box>
            )}
            {failedQueue.map((mutation) => (
              <QueuedMealItem
                key={mutation.id}
                mutation={mutation}
                onRetry={onRetry}
                onDelete={onDelete}
              />
            ))}
          </>
        )}
      </VStack>
    </VStack>
  )
}
