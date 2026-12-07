import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Settings } from "lucide-react-native";
import Svg, { Path } from "react-native-svg";
import { Colors, Radius, Spacing, Typography } from "@/constants/theme";
import { APP } from "@/lib/demo-data";
import {
  resetStockReturnRoute,
  resetVencimientosRoute,
} from "@/lib/tab-history";

type Props = {
  /** Muestra la flecha de retroceso (Ley de Jakob). */
  back?: boolean;
  onBack?: () => void;
  /** Reemplaza el botón de ajustes de la derecha. */
  right?: React.ReactNode;
  /** Compatibilidad: este layout ya centra la marca siempre. */
  centerBrand?: boolean;
  /** Convierte la marca en un botón (p. ej. para volver al inicio). */
  onBrandPress?: () => void;
};

/**
 * Barra superior única de la app: marca + farmacia + ajustes.
 * Va fuera del scroll y aplica el safe-area superior.
 */
export function AppHeader({ back = false, onBack, right, onBrandPress }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  const handleBrandPress = () => {
    resetStockReturnRoute();
    resetVencimientosRoute();
    if (onBrandPress) {
      onBrandPress();
      return;
    }
    if (pathname === "/") return;
    if (router.canDismiss()) {
      router.dismissTo("/");
    } else {
      router.navigate("/");
    }
  };

  const brandContent = (
    <>
      <View style={styles.logo}>
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path
            d="M10.5 3.5a7.071 7.071 0 0 1 10 10l-7 7a7.071 7.071 0 0 1-10-10z"
            fill="none"
            stroke={Colors.white}
            strokeWidth={2}
          />
          <Path
            d="m7 7 10 10-3.5 3.5a7.071 7.071 0 0 1-10-10z"
            fill={Colors.white}
          />
        </Svg>
      </View>
      <View style={styles.brandText}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {APP.name}
          </Text>
          <View style={styles.dot} />
        </View>
        <Text style={styles.pharmacy} numberOfLines={1}>
          {APP.pharmacy}
        </Text>
      </View>
    </>
  );

  const brand = (
    <Pressable
      style={styles.brand}
      onPress={handleBrandPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`${APP.name}. ${APP.pharmacy}. Ir al inicio`}
    >
      {brandContent}
    </Pressable>
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.row}>
        <View style={styles.side}>
          {back ? (
            <Pressable
              style={styles.iconButton}
              onPress={() => {
                if (onBack) {
                  onBack();
                  return;
                }
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace("/");
                }
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Volver"
            >
              <ArrowLeft size={22} color={Colors.text} />
            </Pressable>
          ) : null}
        </View>

        {brand}

        <View style={styles.side}>
          {right ?? (
            <Pressable
              style={styles.iconButton}
              onPress={() => router.push("/configuracion")}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Ajustes"
            >
              <Settings size={20} color={Colors.text} />
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  row: {
    minHeight: 69,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.gutter,
    paddingVertical: Spacing.two,
  },
  side: {
    width: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.field,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  brand: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.two,
  },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  brandText: { flexShrink: 1 },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
  },
  name: {
    fontSize: Typography.scale.brand,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
    letterSpacing: -0.2,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.success.accent,
  },
  pharmacy: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.textSecondary,
    marginTop: 1,
  },
});