import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import '@/global.css';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from '@react-navigation/native';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Slot, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Fab, FabIcon } from '@/components/ui/fab';
import { MoonIcon, SunIcon } from '@/components/ui/icon';
import { PostHogProvider } from 'posthog-react-native';
import { posthog } from '@/lib/posthog';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/query-client';
import { useUIStore } from '@/stores/uiStore';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);
  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const pathname = usePathname();
  const colorMode = useUIStore((state) => state.colorMode);
  const toggleColorMode = useUIStore((state) => state.toggleColorMode);

  return (
    <PostHogProvider client={posthog}>
      <QueryClientProvider client={queryClient}>
        <GluestackUIProvider mode={colorMode}>
          <ThemeProvider value={colorMode === 'dark' ? DarkTheme : DefaultTheme}>
            <Slot />
            {pathname === '/' && (
              <Fab
                onPress={toggleColorMode}
                className="m-6"
                size="lg"
              >
                <FabIcon as={colorMode === 'dark' ? MoonIcon : SunIcon} />
              </Fab>
            )}
          </ThemeProvider>
        </GluestackUIProvider>
      </QueryClientProvider>
    </PostHogProvider>
  );
}
