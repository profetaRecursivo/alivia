import React from "react";
import { Tabs, usePathname, useRouter, type Href } from "expo-router";
import { VencimientosIcon, StockIcon } from "@/components/ui/TabIcons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors, Typography } from "@/constants/theme";
import {
  getLastVencimientosRoute,
  resetStockReturnRoute,
  setStockReturnRoute,
} from "@/lib/tab-history";

/**
 * Navegación oficial de Alivia (Figma + Ley de Jakob):
 * SOLO 2 pestañas → Vencimientos y Stock.
 * Historial, Por Vencer, Detalle, Venta y Descarte son pantallas apiladas.
 */
export default function TabLayout() {
  const theme = Colors.light;
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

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
          height: 68 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 10),
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontFamily: Typography.fontFamilySemiBold,
          fontSize: Typography.scale.label,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        listeners={{
          tabPress: (e) => {
            resetStockReturnRoute();
            const target = getLastVencimientosRoute();
            if (target !== "/") {
              e.preventDefault();
              router.push(target as Href);
            }
          },
        }}
        options={{
          title: "Vencimientos",
          tabBarIcon: ({ color, size }) => (
            <VencimientosIcon size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="stock"
        listeners={{
          tabPress: () => {
            if (pathname !== "/stock") setStockReturnRoute("/");
          },
        }}
        options={{
          title: "Stock",
          tabBarIcon: ({ color, size }) => (
            <StockIcon size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
