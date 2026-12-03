import React from 'react';
import { Stack } from 'expo-router';

/**
 * Pila propia de la pestaña Vencimientos. Mantiene el Dashboard como raíz y
 * apila Por Vencer, Historial y el Detalle sin perder el estado al cambiar de
 * pestaña.
 */
export const unstable_settings = {
  anchor: 'index',
};

export default function VencimientosStackLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="por-vencer" />
      <Stack.Screen name="historial" />
      <Stack.Screen name="detalle/[id]" />
    </Stack>
  );
}
