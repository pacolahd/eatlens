import { useState } from 'react'
import { Platform } from 'react-native'
import DateTimePicker from '@react-native-community/datetimepicker'
import { Box } from '@/components/ui/box'
import { Text } from '@/components/ui/text'
import { Button, ButtonText } from '@/components/ui/button'
import { Pressable } from '@/components/ui/pressable'
import { Modal, ModalBackdrop, ModalContent, ModalHeader, ModalBody, ModalFooter } from '@/components/ui/modal'
import { Heading } from '@/components/ui/heading'
import { Clock } from 'lucide-react-native'
import type { NotificationTime } from '@/stores/onboardingStore'

interface TimePickerProps {
  label: string
  time: string // HH:mm format
  onChange: (time: string) => void
}

export function TimePicker({ label, time, onChange }: TimePickerProps) {
  const [showPicker, setShowPicker] = useState(false)
  const [tempDate, setTempDate] = useState(() => {
    // Convert time string (HH:mm) to Date object
    const [hours, minutes] = time.split(':').map(Number)
    const date = new Date()
    date.setHours(hours, minutes, 0, 0)
    return date
  })

  const formatTimeDisplay = (timeStr: string) => {
    const [hours, minutes] = timeStr.split(':').map(Number)
    const period = hours >= 12 ? 'PM' : 'AM'
    const displayHours = hours % 12 || 12
    return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`
  }

  const handleTimeChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowPicker(false)
    }

    if (selectedDate) {
      setTempDate(selectedDate)

      if (Platform.OS === 'android') {
        // Android: immediately apply the change
        const hours = selectedDate.getHours().toString().padStart(2, '0')
        const minutes = selectedDate.getMinutes().toString().padStart(2, '0')
        onChange(`${hours}:${minutes}`)
      }
    }
  }

  const handleConfirm = () => {
    const hours = tempDate.getHours().toString().padStart(2, '0')
    const minutes = tempDate.getMinutes().toString().padStart(2, '0')
    onChange(`${hours}:${minutes}`)
    setShowPicker(false)
  }

  const handleCancel = () => {
    setShowPicker(false)
  }

  return (
    <>
      <Pressable onPress={() => setShowPicker(true)}>
        <Box className="flex-row items-center justify-between bg-background-50 rounded-xl p-4 border border-background-300">
          <Box className="flex-row items-center gap-3">
            <Clock size={20} color="#6b7280" />
            <Text className="text-typography-900">{label}</Text>
          </Box>
          <Text className="text-primary-500 font-semibold">
            {formatTimeDisplay(time)}
          </Text>
        </Box>
      </Pressable>

      {/* iOS: Modal with DateTimePicker */}
      {Platform.OS === 'ios' && showPicker && (
        <Modal isOpen={showPicker} onClose={handleCancel}>
          <ModalBackdrop />
          <ModalContent className="max-w-[90%]">
            <ModalHeader>
              <Heading size="lg">{label}</Heading>
            </ModalHeader>
            <ModalBody>
              <Box className="items-center py-4">
                <DateTimePicker
                  value={tempDate}
                  mode="time"
                  is24Hour={false}
                  display="spinner"
                  onChange={handleTimeChange}
                />
              </Box>
            </ModalBody>
            <ModalFooter className="gap-3">
              <Button variant="outline" onPress={handleCancel} className="flex-1">
                <ButtonText>Cancel</ButtonText>
              </Button>
              <Button onPress={handleConfirm} className="flex-1 bg-primary-500">
                <ButtonText>Confirm</ButtonText>
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      )}

      {/* Android: Native DateTimePicker Dialog */}
      {Platform.OS === 'android' && showPicker && (
        <DateTimePicker
          value={tempDate}
          mode="time"
          is24Hour={false}
          display="default"
          onChange={handleTimeChange}
        />
      )}
    </>
  )
}
