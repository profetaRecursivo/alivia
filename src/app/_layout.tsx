import React, { useEffect } from 'react';
import { View } from 'react-native';
import { Stack, usePathname, useSegments } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GlobalTabBar } from '@/components/GlobalTabBar';
import { BlurProvider } from '@/components/ui';
import { configureNotificationHandler } from '@/lib/notifications';
import { initLocalDb } from '@/lib/sqlite';
import { setLastVencimientosRoute } from '@/lib/tab-history';
// Arranca hidratación, outbox y watcher de sync aunque la pantalla aún no use hooks.
import '@/lib/repository';

configureNotificationHandler();
SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

export default function RootLayout() {
  const segments = useSegments();
  const pathname = usePathname();
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  useEffect(() => {
    // Inicializar SQLite local
    initLocalDb().catch((err) => console.error('Error inicializando SQLite:', err));
  }, []);

  useEffect(() => {
    // Si la fuente falla, igual mostramos la app (evita quedarse en el splash).
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  const root = segments[0];
  const showGlobalTabs =
    root === 'por-vencer' ||
    root === 'vencidos' ||
    root === 'historial' ||
    root === 'detalle' ||
    root === 'configuracion';

  useEffect(() => {
    if (pathname === '/' || showGlobalTabs) {
      setLastVencimientosRoute(pathname);
    }
  }, [pathname, showGlobalTabs]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <BlurProvider>
          <StatusBar style="dark" />
          <View style={{ flex: 1 }}>
            <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="por-vencer"
              options={{
                headerShown: false,
                presentation: 'card',
              }}
            />
            <Stack.Screen
              name="vencidos"
              options={{
                headerShown: false,
                presentation: 'card',
              }}
            />
            <Stack.Screen
              name="historial"
              options={{
                headerShown: false,
                presentation: 'card',
              }}
            />
            <Stack.Screen
              name="detalle/[id]"
              options={{
                headerShown: false,
                presentation: 'card',
              }}
            />
            <Stack.Screen
              name="configuracion"
              options={{
                headerShown: false,
                presentation: 'card',
              }}
            />
            <Stack.Screen
              name="venta/[id]"
              options={{
                headerShown: false,
                presentation: 'transparentModal',
                animation: 'fade',
                gestureEnabled: true,
              }}
            />
            <Stack.Screen
              name="descartar/[id]"
              options={{
                headerShown: false,
                presentation: 'transparentModal',
                animation: 'fade',
                gestureEnabled: true,
              }}
            />
            <Stack.Screen
              name="venta-exitosa"
              options={{
                headerShown: false,
                presentation: 'transparentModal',
                animation: 'fade',
              }}
            />
            <Stack.Screen
              name="descarte-exitoso"
              options={{
                headerShown: false,
                presentation: 'transparentModal',
                animation: 'fade',
              }}
            />
            </Stack>
            {showGlobalTabs ? <GlobalTabBar active="vencimientos" /> : null}
          </View>
        </BlurProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
