import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { usePathname, useRouter, type Href } from "expo-router";
import {
  resetStockReturnRoute,
  setStockReturnRoute,
} from "@/lib/tab-history";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { VencimientosIcon, StockIcon } from "@/components/ui/TabIcons";
import { Colors, Spacing, Typography } from "@/constants/theme";

type TabKey = "vencimientos" | "stock";

const TABS: {
  key: TabKey;
  label: string;
  href: Href;
  Icon: typeof VencimientosIcon;
}[] = [
  {
    key: "vencimientos",
    label: "Vencimientos",
    href: "/",
    Icon: VencimientosIcon,
  },
  { key: "stock", label: "Stock", href: "/stock", Icon: StockIcon },
];

type Props = {
  active?: TabKey;
};

/**
 * Barra global para las pantallas apiladas que en Figma conservan la navegación
 * Vencimientos | Stock (Por Vencer, Historial, Detalle, Configuración).
 * En las pestañas nativas no se monta: ahí la dibuja el Tabs de Expo Router.
 */
export function GlobalTabBar({ active = "vencimientos" }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  const go = (href: Href) => {
    if (href === "/stock") {
      setStockReturnRoute(pathname);
      router.push(href);
      return;
    }

    resetStockReturnRoute();
    router.navigate(href);
  };

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {TABS.map(({ key, label, href, Icon }) => {
        const selected = active === key;
        return (
          <Pressable
            key={key}
            onPress={() => {
              if (!selected) go(href);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={selected ? `${label}, sección actual` : label}
            style={styles.item}
          >
            <Icon
              size={24}
              color={selected ? Colors.primary : Colors.textTertiary}
            />
            <Text style={[styles.label, selected && styles.labelActive]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    minHeight: 60,
    flexDirection: "row",
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 6,
    zIndex: 10,
    elevation: 10,
  },
  item: {
    flex: 1,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.half,
    paddingVertical: Spacing.xs,
  },
  label: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.textTertiary,
  },
  labelActive: {
    color: Colors.primary,
  },
});
