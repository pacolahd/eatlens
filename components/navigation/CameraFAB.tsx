import { Pressable, View, StyleSheet } from 'react-native'
import { Camera } from 'lucide-react-native'

interface CameraFABProps {
  onPress?: () => void
}

export function CameraFAB({ onPress }: CameraFABProps) {
  const handlePress = () => {
    if (onPress) {
      onPress()
    } else {
      // Default action: Open camera modal (to be implemented)
      console.log('Camera FAB pressed - will open camera modal')
    }
  }

  return (
    <View style={styles.container}>
      <Pressable onPress={handlePress}>
        {({ pressed }) => (
          <View style={[styles.button, pressed && styles.pressed]}>
            <Camera size={28} color="#ffffff" strokeWidth={2.5} />
          </View>
        )}
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 120,
    right: 16,
    zIndex: 999,
  },
  button: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#10b981', // Green background
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  pressed: {
    opacity: 0.7,
  },
})
