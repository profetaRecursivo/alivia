import React from 'react';
import { Tabs } from 'expo-router';
import { AlertTriangle, Package } from 'lucide-react-native';
import { Colors, Typography } from '@/constants/theme';

/**
 * Navegación oficial de Alivia (Figma + Ley de Jakob):
 * SOLO 2 pestañas → Vencimientos y Stock.
 * Cada pestaña tiene su propia pila: Historial, Por Vencer, Vencidos, Detalle y
 * Configuración viven en la pila de Vencimientos; el Detalle y la Configuración
 * abiertos desde Stock viven en la pila de Stock.
 */
export default function TabLayout() {
  const theme = Colors.light;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textTertiary,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          borderTopWidth: 1,
          height: 60,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontFamily: Typography.fontFamilySemiBold,
          fontSize: Typography.scale.label,
        },
      }}
    >
      <Tabs.Screen
        name="(vencimientos)"
        options={{
          title: 'Vencimientos',
          tabBarIcon: ({ color, size }) => <AlertTriangle size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="(stock)"
        options={{
          title: 'Stock',
          tabBarIcon: ({ color, size }) => <Package size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
