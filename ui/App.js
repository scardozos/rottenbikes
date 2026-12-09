import { useFonts, SchibstedGrotesk_400Regular, SchibstedGrotesk_800ExtraBold } from '@expo-google-fonts/schibsted-grotesk';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { ToastProvider } from './src/context/ToastContext';
import { ThemeProvider } from './src/context/ThemeContext';
import { SessionProvider } from './src/context/SessionContext';
import { LanguageProvider } from './src/context/LanguageContext';
import AppNavigator from './src/navigation/AppNavigator';
import OnboardingGate from './src/components/OnboardingGate';
import ErrorBoundary from './src/components/ErrorBoundary';
import { installWebZoom } from './src/utils/viewport';
import { installWebStyles } from './src/utils/webStyles';

// Big web screens draw the app larger (see utils/viewport).
installWebZoom();
// Focus rings, selection and caret colours for web (see utils/webStyles).
installWebStyles();

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ SchibstedGrotesk_400Regular, SchibstedGrotesk_800ExtraBold });

  // Hold the first frame until the typeface is ready (or failed, then fall back to system).
  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <ThemeProvider>
          <LanguageProvider>
            <ToastProvider>
              <AuthProvider>
                <SessionProvider>
                  <OnboardingGate>
                    <AppNavigator />
                  </OnboardingGate>
                </SessionProvider>
              </AuthProvider>
            </ToastProvider>
          </LanguageProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
