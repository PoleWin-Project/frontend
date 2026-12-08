import '../global.css';

import { AuthProvider } from '@/providers/AuthContext';
import { SocketProvider } from '@/providers/SocketContext';
import { DemoProvider } from '@/providers/DemoContext';
import { NAV_THEME } from '@/lib/theme';
import { ThemeProvider } from '@react-navigation/native';
import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { Montserrat_400Regular, Montserrat_500Medium, Montserrat_600SemiBold, Montserrat_700Bold, Montserrat_700Bold_Italic } from '@expo-google-fonts/montserrat';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

SplashScreen.preventAutoHideAsync();

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

import { useAuth } from '@/providers/AuthContext';
import { useSegments, useRouter } from 'expo-router';
import { PushRegistrar } from '@/components/PushRegistrar';
import { PronoResultsNotifier } from '@/components/game/PronoResultsNotifier';
import { SeasonLaunchNotice } from '@/components/game/SeasonLaunchNotice';
import { TourGuideProvider } from 'rn-tourguide';
import { PoleWinTourProvider } from '@/hooks/usePoleWinTour';
import { PoleWinTooltip } from '@/components/onboarding/PoleWinTooltip';

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, isInitialized } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!isInitialized) return;

    const inAuthGroup = segments[0] === '(auth)';
    const protectedRoutes = ['messages', 'user', 'games', 'garage', 'leagues', 'onboarding'];
    const inProtectedRoute = segments.length > 0 && protectedRoutes.includes(segments[0]);

    const inResetPassword = segments[0] === '(auth)' && segments[1] === 'reset-password';

    if (!user && inProtectedRoute) {
      router.replace('/(auth)/sign-in');
    } else if (user && inAuthGroup && !inResetPassword) {
      // Vérifier si le profil est complet (onboarding terminé)
      const hasCompletedOnboarding = user.profile?.favoriteTeamCode || user.profile?.favoriteDriverCode;

      if (!hasCompletedOnboarding) {
        router.replace('/onboarding');
      } else {
        router.replace('/(tabs)');
      }
    }
  }, [user, isInitialized, segments]);

  return <>{children}</>;
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Inter: Inter_400Regular,
    Inter_Medium: Inter_500Medium,
    Inter_SemiBold: Inter_600SemiBold,
    Inter_Bold: Inter_700Bold,
    Montserrat: Montserrat_400Regular,
    Montserrat_Medium: Montserrat_500Medium,
    Montserrat_SemiBold: Montserrat_600SemiBold,
    Montserrat_Bold: Montserrat_700Bold,
    Montserrat_Bold_Italic: Montserrat_700Bold_Italic,
  });

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  if (!loaded && !error) {
    return null;
  }

  return (
    <ThemeProvider value={NAV_THEME['dark']}>
      <AuthProvider>
        <SocketProvider>
          <DemoProvider>
            <PoleWinTourProvider>
              <TourGuideProvider
                tooltipComponent={PoleWinTooltip}
                androidStatusBarVisible
                backdropColor="rgba(0,0,0,0.88)"
                maskOffset={8}
                animationDuration={300}
                wrapperStyle={{ flex: 1 }}
                // Conteneur de tooltip neutre : on retire le clipping/padding/fond
                // par défaut pour laisser déborder l'avatar et le halo pulsé.
                tooltipStyle={{
                  overflow: 'visible',
                  backgroundColor: 'transparent',
                  paddingHorizontal: 0,
                  paddingTop: 0,
                  paddingBottom: 0,
                  borderRadius: 0,
                }}
              >
                <AuthGuard>
                  <StatusBar style="auto" />
                  <PushRegistrar />
                  <PronoResultsNotifier />
                  {/* Annonce unique du passage au championnat (anciens joueurs de la bêta) */}
                  <SeasonLaunchNotice />
                  <Stack>
                    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                    <Stack.Screen name="(auth)" options={{ headerShown: false }} />
                    <Stack.Screen name="onboarding" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
                    <Stack.Screen name="messages" options={{ headerShown: false }} />
                    <Stack.Screen name="user" options={{ headerShown: false }} />
                    <Stack.Screen name="search" options={{ headerShown: false }} />
                    <Stack.Screen name="games" options={{ headerShown: false, animation: 'slide_from_right' }} />
                    <Stack.Screen name="leagues" options={{ headerShown: false, animation: 'slide_from_right' }} />
                    <Stack.Screen name="live-session/[sessionKey]" options={{ headerShown: false, animation: 'slide_from_bottom' }} />
                  </Stack>
                  <PortalHost />
                </AuthGuard>
              </TourGuideProvider>
            </PoleWinTourProvider>
          </DemoProvider>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
