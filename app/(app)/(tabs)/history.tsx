import { useState, useEffect, useCallback } from 'react'
import { View, ScrollView, RefreshControl, useWindowDimensions } from 'react-native'
import { TabView, SceneMap, TabBar, Route } from 'react-native-tab-view'
import { useFocusEffect } from '@react-navigation/native'
import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { HStack } from '@/components/ui/hstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { useSyncEngine } from '@/hooks/useSyncEngine'
import { usePendingReviewStore } from '@/stores/pendingReviewStore'
import { useSyncEngineStore } from '@/stores/syncEngineStore'
import { useReviewContext } from '@/contexts/ReviewContext'
import { offlineQueue } from '@/lib/offline-queue'
import { QueuedMealsSection } from '@/components/queue/QueuedMealsSection'
import { ReadyToReviewCard } from '@/components/queue/ReadyToReviewCard'
import { SavedMealsList } from '@/components/meal/SavedMealsList'
import type { QueuedMutation } from '@/lib/offline-queue'

// Pending Tab Scene
function PendingMealsTab() {
  const { isProcessing, manualSync, retryMutation, removeMutation } = useSyncEngine()
  const queueCount = useSyncEngineStore((state) => state.queueCount)
  const pendingReview = usePendingReviewStore((state) => state.pendingReview)
  const { openReview } = useReviewContext()
  const [queue, setQueue] = useState<QueuedMutation[]>([])
  const [refreshing, setRefreshing] = useState(false)

  // Load queue on mount and when processing changes or queue count changes
  const loadQueue = async () => {
    const currentQueue = await offlineQueue.getQueue()
    setQueue(currentQueue)
  }

  useEffect(() => {
    loadQueue()
  }, [isProcessing, queueCount])

  // Handle pull-to-refresh
  const handleRefresh = async () => {
    setRefreshing(true)
    await loadQueue()
    await manualSync()
    setRefreshing(false)
  }

  // Handle retry
  const handleRetry = async (id: string) => {
    await retryMutation(id)
    await loadQueue()
  }

  // Handle delete
  const handleDelete = async (id: string) => {
    await removeMutation(id)
    await loadQueue()
  }

  return (
    <ScrollView
      className="flex-1 bg-background-0"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      <Box className="px-6 py-4">
        <VStack space="lg">
          {/* Ready to Review Section */}
          {pendingReview && (
            <VStack space="md">
              <Heading size="md" className="text-typography-900">
                Ready to Review
              </Heading>
              <ReadyToReviewCard
                pendingReview={pendingReview}
                onPress={openReview}
              />
            </VStack>
          )}

          {/* Processing Queue Section */}
          {queue.length > 0 && (
            <VStack space="md">
              <Heading size="md" className="text-typography-900">
                Processing
              </Heading>
              <QueuedMealsSection
                queue={queue}
                isProcessing={isProcessing}
                onRetry={handleRetry}
                onDelete={handleDelete}
                onManualSync={manualSync}
              />
            </VStack>
          )}
        </VStack>
      </Box>
    </ScrollView>
  )
}

// Saved Tab Scene
function SavedMealsTab() {
  return <SavedMealsList />
}

const renderScene = SceneMap({
  saved: SavedMealsTab,
  pending: PendingMealsTab,
})

export default function HistoryScreen() {
  const layout = useWindowDimensions()
  const { queueCount } = useSyncEngine()
  const pendingReview = usePendingReviewStore((state) => state.pendingReview)
  const refreshQueueCount = useSyncEngineStore((state) => state.refreshQueueCount)

  // Check if there are any pending items (queue OR ready-to-review)
  const hasPendingItems = queueCount > 0 || pendingReview !== null

  const [index, setIndex] = useState(0)
  const [routes] = useState([
    { key: 'saved', title: 'Saved' },
    { key: 'pending', title: 'Pending' },
  ])

  // Refresh queue count when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      refreshQueueCount()
    }, [refreshQueueCount])
  )

  // Custom Tab Bar
  const renderTabBar = (props: any) => (
    <Box className="bg-background-0">
      <TabBar
        {...props}
        indicatorStyle={{ backgroundColor: '#3b82f6' }}
        style={{ backgroundColor: 'transparent', elevation: 0, shadowOpacity: 0 }}
        labelStyle={{ fontWeight: '600', textTransform: 'none', fontSize: 16 }}
        activeColor="#3b82f6"
        inactiveColor="#9ca3af"
        renderLabel={({ route, focused, color }) => (
          <HStack space="xs" className="items-center">
            <Text
              style={{ color, fontWeight: focused ? '600' : '400' }}
              className="text-base"
            >
              {route.title}
            </Text>
            {route.key === 'pending' && hasPendingItems && (
              <Box
                style={{
                  backgroundColor: '#3b82f6',
                  borderRadius: 10,
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                  minWidth: 20,
                }}
              >
                <Text
                  style={{
                    color: '#ffffff',
                    fontSize: 12,
                    fontWeight: '600',
                    textAlign: 'center',
                  }}
                >
                  {queueCount + (pendingReview ? 1 : 0)}
                </Text>
              </Box>
            )}
          </HStack>
        )}
      />
    </Box>
  )

  // Conditional rendering: show simple view when no pending items
  if (!hasPendingItems) {
    return (
      <View className="flex-1 bg-background-0">
        {/* Header */}
        <Box className="px-6 pt-safe pb-4">
          <VStack space="sm" className="pt-4">
            <Heading size="3xl" className="text-typography-900">
              History
            </Heading>
            <Text className="text-typography-700">
              View your saved meals
            </Text>
          </VStack>
        </Box>

        {/* Simple Saved Meals List */}
        <SavedMealsList />
      </View>
    )
  }

  // Show tabbed view when there are pending meals
  return (
    <View className="flex-1 bg-background-0">
      {/* Header */}
      <Box className="px-6 pt-safe pb-4">
        <VStack space="sm" className="pt-4">
          <Heading size="3xl" className="text-typography-900">
            History
          </Heading>
          <Text className="text-typography-700">
            View your saved and pending meals
          </Text>
        </VStack>
      </Box>

      {/* Tab View */}
      <TabView
        navigationState={{ index, routes }}
        renderScene={renderScene}
        renderTabBar={renderTabBar}
        onIndexChange={setIndex}
        initialLayout={{ width: layout.width }}
      />
    </View>
  )
}
