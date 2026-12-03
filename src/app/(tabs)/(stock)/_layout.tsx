import React from 'react';
import { Stack } from 'expo-router';

/**
 * Pila propia de la pestaña Stock. El detalle se declara también acá para que
 * la ruta compartida `/detalle/[id]` se abra dentro de esta pila cuando se
 * navega desde Stock.
 */
export const unstable_settings = {
  anchor: 'stock',
};

export default function StockStackLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="stock" />
      <Stack.Screen name="detalle/[id]" />
    </Stack>
  );
}
