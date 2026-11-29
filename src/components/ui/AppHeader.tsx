import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Settings, Syringe } from 'lucide-react-native';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { APP } from '@/lib/demo-data';

type Props = {
  /** Muestra la flecha de retroceso (Ley de Jakob). */
  back?: boolean;
  onBack?: () => void;
  /** Reemplaza el botón de ajustes de la derecha. */
  right?: React.ReactNode;
  /** Centra la marca horizontalmente, sin que los botones laterales la desplacen. */
  centerBrand?: boolean;
  /** Convierte la marca en un botón (por ejemplo, para volver al inicio). */
  onBrandPress?: () => void;
};

/**
 * Barra superior única de la app: marca + farmacia + ajustes.
 * Va fuera del scroll y aplica el safe-area superior.
 */
export function AppHeader({
  back = false,
  onBack,
  right,
  centerBrand = false,
  onBrandPress,
}: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const brandContent = (
    <>
      <View style={styles.logo}>
        <Syringe size={20} color={Colors.white} />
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

  const brand = onBrandPress ? (
    <Pressable
      style={styles.brand}
      onPress={onBrandPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`${APP.name}. ${APP.pharmacy}. Ir al inicio`}
    >
      {brandContent}
    </Pressable>
  ) : (
    <View style={styles.brand} accessibilityRole="header">
      {brandContent}
    </View>
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.row}>
        {back ? (
          <Pressable
            style={styles.iconButton}
            onPress={onBack ?? (() => router.back())}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Volver"
          >
            <ArrowLeft size={22} color={Colors.text} />
          </Pressable>
        ) : null}

        {centerBrand ? null : brand}

        <View style={styles.spacer} />

        {right ?? (
          <Pressable
            style={styles.iconButton}
            onPress={() => router.push('/configuracion')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Ajustes"
          >
            <Settings size={20} color={Colors.text} />
          </Pressable>
        )}

        {centerBrand ? (
          <View style={styles.brandCenter} pointerEvents="box-none">
            {brand}
          </View>
        ) : null}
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.gutter,
    paddingVertical: Spacing.two,
    gap: Spacing.two,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.canvasAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    flexShrink: 1,
  },
  brandCenter: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: { flexShrink: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  name: {
    fontSize: Typography.scale.brand,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
    letterSpacing: -0.2,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.success.accent,
  },
  pharmacy: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  spacer: { flex: 1 },
});
