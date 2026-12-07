import React from 'react';
import { Stack } from 'expo-router';

/**
 * Pila propia de la pestaña Stock. La ruta compartida `/detalle/[id]` se
 * declara también acá para que el detalle abierto desde Stock permanezca en
 * esta pila.
 */
export const unstable_settings = {
  anchor: 'stock',
};

export default function StockStackLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="stock" />
      <Stack.Screen name="detalle/[id]" />
      <Stack.Screen name="configuracion" />
    </Stack>
  );
}
