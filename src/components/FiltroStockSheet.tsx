/**
 * FiltroStockSheet — bottom sheet de filtros para la pantalla Stock.
 * Dueño: Integrante 5.
 *
 * Basado en el patrón visual y de gestos de `src/components/ui/Sheet.tsx`
 * (PanGestureHandler en grabber/header para seguir el dedo al deslizar).
 *
 * Desviaciones documentadas:
 * - Figma muestra "Pomadas / Cremas" en la sección FORMA FARMACÉUTICA, pero
 *   STOCK_FORMS (demo-data.ts) no incluye esa forma; en su lugar tiene
 *   "Inhaladores". Se usa STOCK_FORMS para garantizar que el filtro matchee
 *   los datos reales. Desviación: "Pomadas / Cremas" no aparece; "Inhaladores" sí.
 * - Figma muestra "Refrigerador (Vacunas/Colirios)" en UBICACIÓN, pero la
 *   etiqueta en STOCK_LOCATIONS es "Refrigerador" (sin paréntesis).
 *   El lot.shelf es "Refrigerador". Se compara contra la parte antes de " (".
 * - Chip compartido no acepta accessibilityLabel prop: se usa role radio/checkbox
 *   y el label visible actúa como label accesible.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  GestureHandlerRootView,
  PanGestureHandler,
  State,
  type PanGestureHandlerGestureEvent,
  type PanGestureHandlerStateChangeEvent,
} from 'react-native-gesture-handler';
import { RotateCcw, X } from 'lucide-react-native';
import { Colors, Radius, Shadows, Spacing, Typography } from '@/constants/theme';
import { Chip } from '@/components/ui/Chip';
import { useBlur } from '@/components/ui/BlurSurface';
import { useLots } from '@/lib/repository';
import { STOCK_FORMS, STOCK_LOCATIONS } from '@/lib/demo-data';
import { normalizeSearch } from '@/lib/format';

/* ------------------------------------------------------------------ */
/* Tipos exportados (compartidos con stock.tsx)                        */
/* ------------------------------------------------------------------ */

export type FiltroStock = {
  expiry: '15' | '30' | '60' | null;
  locations: string[];
  forms: string[];
  stock: 'all' | 'withStock' | 'low';
};

export const EMPTY_FILTERS: FiltroStock = {
  expiry: null,
  locations: [],
  forms: [],
  stock: 'all',
};

/* ------------------------------------------------------------------ */
/* Helpers de etiqueta                                                 */
/* ------------------------------------------------------------------ */

/** Extrae la parte base de una etiqueta de ubicación ("Estante A (Genéricos)" → "Estante A"). */
function locationBase(label: string): string {
  const idx = label.indexOf(' (');
  return idx >= 0 ? label.slice(0, idx) : label;
}

/** Cuenta los filtros activos en un draft. */
function countActive(f: FiltroStock): number {
  let count = 0;
  if (f.expiry !== null) count += 1;
  count += f.locations.length;
  count += f.forms.length;
  if (f.stock !== 'all') count += 1;
  return count;
}

/* ------------------------------------------------------------------ */
/* Props                                                               */
/* ------------------------------------------------------------------ */

type Props = {
  visible: boolean;
  value: FiltroStock;
  resultCount: number;
  onApply: (next: FiltroStock) => void;
  onClose: () => void;
  /** Texto de búsqueda activo (opcional, para el conteo en vivo). */
  query?: string;
};

/* ------------------------------------------------------------------ */
/* Componente                                                          */
/* ------------------------------------------------------------------ */

export function FiltroStockSheet({
  visible,
  value,
  resultCount,
  onApply,
  onClose,
  query = '',
}: Props) {
  const insets = useSafeAreaInsets();
  const lots = useLots();
  const { show: showBlur, hide: hideBlur } = useBlur();

  useEffect(() => {
    if (!visible) return;
    showBlur();
    return () => hideBlur();
  }, [visible, showBlur, hideBlur]);

  // Draft interno: se inicializa desde `value` al abrir.
  const [draft, setDraft] = useState<FiltroStock>(value);
  const [prevVisible, setPrevVisible] = useState(visible);

  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setDraft(value);
    }
  }

  /* Animación y gesto de arrastre (idéntico a Sheet.tsx) */
  const [translateY] = useState(() => new Animated.Value(800));
  const [opacity] = useState(() => new Animated.Value(1));
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(enabled);
      })
      .catch(() => {
        if (mounted) setReduceMotion(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!visible || reduceMotion === null) return;

    if (reduceMotion) {
      translateY.setValue(0);
      opacity.setValue(0);
      const fade = Animated.timing(opacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver: false,
      });
      fade.start();
      return () => fade.stop();
    }

    translateY.setValue(800);
    opacity.setValue(1);
    const animation = Animated.timing(translateY, {
      toValue: 0,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [opacity, reduceMotion, translateY, visible]);

  const animateClose = useCallback(() => {
    if (reduceMotion) {
      onClose();
      return;
    }
    Animated.timing(translateY, {
      toValue: 800,
      duration: 180,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) onClose();
    });
  }, [onClose, reduceMotion, translateY]);

  const onGestureEvent = useCallback(
    (event: PanGestureHandlerGestureEvent) => {
      const next = Math.max(0, event.nativeEvent.translationY);
      translateY.setValue(next);
    },
    [translateY]
  );

  const onHandlerStateChange = useCallback(
    (event: PanGestureHandlerStateChangeEvent) => {
      if (event.nativeEvent.oldState !== State.ACTIVE) return;

      const { translationY: drag, velocityY } = event.nativeEvent;
      if (drag > 90 || velocityY > 600) {
        animateClose();
        return;
      }

      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: false,
        bounciness: 0,
        speed: 18,
      }).start();
    },
    [animateClose, translateY]
  );

  /* Conteo en vivo basado en el draft y los lotes reales */
  const liveCount = useMemo(() => {
    if (lots.length === 0) return resultCount;
    const needle = normalizeSearch(query);
    return lots.filter((lot) => {
      // Texto
      if (
        needle &&
        !normalizeSearch(
          `${lot.name} ${lot.lot} ${lot.laboratory} ${lot.description}`
        ).includes(needle)
      ) {
        return false;
      }
      // Vencimiento
      if (draft.expiry !== null) {
        const max = Number(draft.expiry);
        if (!(lot.daysToExpire >= 0 && lot.daysToExpire <= max)) return false;
      }
      // Ubicación (OR)
      if (draft.locations.length > 0) {
        const base = locationBase(lot.shelf);
        if (!draft.locations.some((loc) => base === loc || lot.shelf === loc)) {
          return false;
        }
      }
      // Forma (OR)
      if (draft.forms.length > 0) {
        if (!draft.forms.includes(lot.form)) return false;
      }
      // Stock
      if (draft.stock === 'withStock' && lot.stock <= 0) return false;
      if (draft.stock === 'low' && lot.stock >= 10) return false;
      return true;
    }).length;
  }, [lots, draft, query, resultCount]);

  const activeCount = countActive(draft);

  /* Helpers de mutación del draft */
  const setExpiry = useCallback((val: '15' | '30' | '60' | null) => {
    setDraft((prev) => ({
      ...prev,
      expiry: prev.expiry === val ? null : val,
    }));
  }, []);

  const toggleLocation = useCallback((base: string) => {
    setDraft((prev) => ({
      ...prev,
      locations: prev.locations.includes(base)
        ? prev.locations.filter((l) => l !== base)
        : [...prev.locations, base],
    }));
  }, []);

  const toggleForm = useCallback((form: string) => {
    setDraft((prev) => ({
      ...prev,
      forms: prev.forms.includes(form)
        ? prev.forms.filter((f) => f !== form)
        : [...prev.forms, form],
    }));
  }, []);

  const setStockFilter = useCallback((val: FiltroStock['stock']) => {
    setDraft((prev) => ({ ...prev, stock: val }));
  }, []);

  const handleReset = useCallback(() => {
    setDraft(EMPTY_FILTERS);
  }, []);

  const handleApply = useCallback(() => {
    onApply(draft);
    AccessibilityInfo.announceForAccessibility(`${liveCount} resultados`);
    onClose();
  }, [draft, liveCount, onApply, onClose]);

  /* Etiquetas del sheet */
  const EXPIRY_OPTIONS = [
    { value: '15' as const, label: '≤ 15 días', sublabel: 'Crítico' },
    { value: '30' as const, label: '≤ 30 días', sublabel: 'Atención' },
    { value: '60' as const, label: '≤ 60 días', sublabel: 'Regular' },
  ];

  const STOCK_OPTIONS: { value: FiltroStock['stock']; label: string }[] = [
    { value: 'all', label: 'Todos los lotes' },
    { value: 'withStock', label: 'Solo con stock' },
    { value: 'low', label: 'Stock bajo (< 10)' },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={animateClose}
      statusBarTranslucent
    >
      <GestureHandlerRootView style={styles.modalRoot}>
        {/* Scrim */}
        <Pressable
          style={styles.scrim}
          onPress={animateClose}
          accessibilityLabel="Cerrar filtros"
        />

        {/* Panel estilo Sheet.tsx */}
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.panel,
            { paddingBottom: insets.bottom + Spacing.lg },
            { transform: [{ translateY }], opacity },
          ]}
        >
          {/* Zona arrastrable: grabber + header */}
          <PanGestureHandler
            onGestureEvent={onGestureEvent}
            onHandlerStateChange={onHandlerStateChange}
            activeOffsetY={6}
            failOffsetX={[-24, 24]}
          >
            <View>
              <View style={styles.handle} />
              <View style={styles.header}>
                <View style={styles.headerLeft}>
                  <Text style={styles.title} accessibilityRole="header">
                    Filtros
                  </Text>
                  {activeCount > 0 ? (
                    <View style={styles.activeBadge}>
                      <Text style={styles.activeBadgeText}>
                        {activeCount} activos
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.headerRight}>
                  <Pressable
                    style={styles.resetBtn}
                    onPress={handleReset}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Restablecer filtros"
                  >
                    <RotateCcw size={14} color={Colors.primary} />
                    <Text style={styles.resetText}>Restablecer</Text>
                  </Pressable>
                  <TouchableOpacity
                    style={styles.closeBtn}
                    onPress={animateClose}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Cerrar"
                  >
                    <X size={16} color={Colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </PanGestureHandler>

          {/* Contenido scrolleable */}
          <ScrollView
            style={styles.scrollArea}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Sección 1: Criterio FEFO */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>CRITERIO FEFO (VENCIMIENTO)</Text>
              <View style={styles.chipRow}>
                {EXPIRY_OPTIONS.map((opt) => (
                  <View key={opt.value} style={styles.expiryChipWrap}>
                    <Chip
                      label={opt.label}
                      selected={draft.expiry === opt.value}
                      onPress={() => setExpiry(opt.value)}
                      role="radio"
                    />
                    <Text style={styles.chipSublabel}>{opt.sublabel}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Sección 2: Ubicación */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>UBICACIÓN FÍSICA EN FARMACIA</Text>
              <View style={styles.chipGrid}>
                {STOCK_LOCATIONS.map((loc) => {
                  const base = locationBase(loc);
                  return (
                    <Chip
                      key={loc}
                      label={loc}
                      selected={draft.locations.includes(base)}
                      onPress={() => toggleLocation(base)}
                      role="checkbox"
                    />
                  );
                })}
              </View>
            </View>

            {/* Sección 3: Forma farmacéutica */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>FORMA FARMACÉUTICA</Text>
              <View style={styles.chipGrid}>
                {STOCK_FORMS.map((form) => (
                  <Chip
                    key={form}
                    label={form}
                    selected={draft.forms.includes(form)}
                    onPress={() => toggleForm(form)}
                    role="checkbox"
                  />
                ))}
              </View>
            </View>

            {/* Sección 4: Estado del stock */}
            <View style={[styles.section, styles.sectionLast]}>
              <Text style={styles.sectionLabel}>ESTADO DEL STOCK</Text>
              <View style={styles.chipGrid}>
                {STOCK_OPTIONS.map((opt) => (
                  <Chip
                    key={opt.value}
                    label={opt.label}
                    selected={draft.stock === opt.value}
                    onPress={() => setStockFilter(opt.value)}
                    role="radio"
                  />
                ))}
              </View>
            </View>
          </ScrollView>

          {/* Footer fijo */}
          <View style={styles.footer}>
            <Pressable
              style={styles.cancelBtn}
              onPress={animateClose}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Cancelar, cerrar filtros sin aplicar"
            >
              <Text style={styles.cancelText}>Cancelar</Text>
            </Pressable>

            <Pressable
              style={styles.applyBtn}
              onPress={handleApply}
              accessibilityRole="button"
              accessibilityLabel={`Aplicar filtros, ${liveCount} resultados`}
            >
              <Text style={styles.applyText}>Aplicar filtros</Text>
              <View style={styles.resultPill}>
                <Text style={styles.resultPillText}>{liveCount} resultados</Text>
              </View>
            </Pressable>
          </View>
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Estilos                                                             */
/* ------------------------------------------------------------------ */

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.scrim,
  },
  panel: {
    maxHeight: '90%',
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.sheet,
    borderTopRightRadius: Radius.sheet,
    ...Shadows.sheet,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.borderStrong,
    alignSelf: 'center',
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.gutter,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  title: {
    fontSize: Typography.scale.modalTitle,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
  },
  activeBadge: {
    backgroundColor: Colors.info.bg,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  activeBadgeText: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyMedium,
    color: Colors.info.text,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: Spacing.touchTarget,
    justifyContent: 'center',
  },
  resetText: {
    fontSize: Typography.scale.body,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.primary,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.pill,
    backgroundColor: Colors.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    flexGrow: 0,
  },
  section: {
    paddingHorizontal: Spacing.gutter,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  sectionLast: {
    borderBottomWidth: 0,
  },
  sectionLabel: {
    fontSize: Typography.scale.micro,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.textSecondary,
    letterSpacing: 0.5,
    marginBottom: Spacing.md,
  },
  chipRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    flexWrap: 'nowrap',
  },
  expiryChipWrap: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  chipSublabel: {
    fontSize: Typography.scale.micro,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.textMuted,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.gutter,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  cancelBtn: {
    minHeight: Spacing.touchTarget + 4,
    minWidth: 88,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
  },
  cancelText: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.textSecondary,
  },
  applyBtn: {
    flex: 1,
    minHeight: Spacing.touchTarget + 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.lg,
  },
  applyText: {
    fontSize: Typography.scale.body,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.white,
  },
  resultPill: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  resultPillText: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.primary,
  },
});
