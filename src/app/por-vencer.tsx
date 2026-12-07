import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, History, PackageSearch, X } from 'lucide-react-native';
import {
  AppHeader,
  Badge,
  Button,
  Card,
  EmptyState,
  Screen,
  ScreenHeader,
  UndoSnackbar,
  useBlur,
} from '@/components/ui';
import { SyncBanner } from '@/components/SyncBanner';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { countAvailableByBand, filterAvailableExpiringLots } from '@/lib/domain';
import { toneForDays, type Lot } from '@/lib/demo-data';
import { daysLabel, formatQty } from '@/lib/format';
import { undoLast, useHydrated, useLots } from '@/lib/repository';
import { useUndoSnackbar } from '@/hooks/use-undo-snackbar';

type Tab = '15' | '30' | '60';

const TABS: Tab[] = ['15', '30', '60'];

const BAND_TONE: Record<Tab, 'critical' | 'attention' | 'regular'> = {
  '15': 'critical',
  '30': 'attention',
  '60': 'regular',
};

function normalizeTab(value: string | undefined): Tab {
  return value === '30' || value === '60' ? value : '15';
}

function countLabel(tab: Tab, count: number): string {
  if (tab === '15') return `${count} crítico${count === 1 ? '' : 's'}`;
  if (tab === '30') return `${count} en atención`;
  return `${count} regular${count === 1 ? '' : 'es'}`;
}

function tabAccessibilityLabel(tab: Tab, count: number): string {
  return `${tab} días, ${count} ${count === 1 ? 'producto' : 'productos'}`;
}

type CardProps = {
  name: string;
  lot: string;
  presentation: string;
  stock: number;
  unit: string;
  days: number;
  onOpen: () => void;
  onSell: () => void;
  onDiscard: () => void;
};

function ExpiringCard({
  name,
  lot,
  presentation,
  stock,
  unit,
  days,
  onOpen,
  onSell,
  onDiscard,
}: CardProps) {
  const tone = toneForDays(days);

  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`${name}, lote ${lot}, ${daysLabel(days)}, ${formatQty(stock, unit)}`}
      style={({ pressed }) => [styles.cardPress, pressed && styles.cardPressed]}
    >
      <Card style={styles.card}>
        <View style={styles.cardInfo}>
          <View style={styles.badgeRow}>
            <Badge label={daysLabel(days)} tone={tone} />
          </View>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            Lote {lot} · {presentation}
          </Text>
          <Text style={styles.qty}>Cantidad: {formatQty(stock, unit)}</Text>
        </View>

        <View style={styles.cardActions}>
          <Button
            label="Vender"
            onPress={onSell}
            variant="primary"
            icon={<Check size={14} color={Colors.white} />}
            style={styles.compactButton}
          />
          <Button
            label="Descartar"
            onPress={onDiscard}
            variant="secondary"
            icon={<X size={14} color={Colors.textSecondary} />}
            style={styles.compactButton}
          />
        </View>
      </Card>
    </Pressable>
  );
}

export default function PorVencerScreen() {
  const router = useRouter();
  const { show: showBlur } = useBlur();
  const { tab: tabParam, undo: undoParam } = useLocalSearchParams<{
    tab?: string;
    undo?: string;
  }>();
  const lots = useLots();
  const hydrated = useHydrated();
  const [activeTab, setActiveTab] = useState<Tab>(() => normalizeTab(tabParam));
  const [prevTabParam, setPrevTabParam] = useState(tabParam);

  if (tabParam !== prevTabParam) {
    setPrevTabParam(tabParam);
    setActiveTab(normalizeTab(tabParam));
  }
  const [tabsWidth, setTabsWidth] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [indicatorX] = useState(() => new Animated.Value(0));
  const [listOpacity] = useState(() => new Animated.Value(1));
  const [listOffsetY] = useState(() => new Animated.Value(0));
  const listRef = useRef<FlatList<Lot>>(null);
  const { visible: undoVisible, message: undoMessage, show: showUndo, runUndo } =
    useUndoSnackbar();

  useEffect(() => {
    if (undoParam !== '1') return;
    showUndo({
      message: 'Listo, quitado de la lista',
      commit: () => undefined,
      undo: () => {
        undoLast();
      },
    });
  }, [undoParam, showUndo]);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(enabled);
      })
      .catch(() => {
        // Si el sistema no responde, se mantiene la animación.
      });
    return () => {
      mounted = false;
    };
  }, []);

  const tabWidth =
    tabsWidth > 0 ? (tabsWidth - Spacing.xs * 4) / TABS.length : 0;

  useEffect(() => {
    const target = TABS.indexOf(activeTab) * (tabWidth + Spacing.xs);
    if (reduceMotion || tabWidth === 0) {
      indicatorX.setValue(target);
      return;
    }
    Animated.spring(indicatorX, {
      toValue: target,
      useNativeDriver: true,
      friction: 9,
      tension: 90,
    }).start();
  }, [activeTab, indicatorX, reduceMotion, tabWidth]);

  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
    if (reduceMotion) {
      listOpacity.setValue(1);
      listOffsetY.setValue(0);
      return;
    }
    listOpacity.setValue(0);
    listOffsetY.setValue(6);
    Animated.parallel([
      Animated.timing(listOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(listOffsetY, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  }, [activeTab, listOffsetY, listOpacity, reduceMotion]);

  const counts = useMemo(() => countAvailableByBand(lots), [lots]);

  const items = useMemo(
    () => filterAvailableExpiringLots(lots, activeTab),
    [lots, activeTab]
  );

  const activeCount = counts[activeTab];
  const badgeTone = activeCount === 0 ? 'success' : BAND_TONE[activeTab];

  const historyLink = (
    <Pressable
      onPress={() => router.push('/historial')}
      accessibilityRole="link"
      style={styles.historyLink}
    >
      <History size={16} color={Colors.primaryContainerText} />
      <Text style={styles.historyText} numberOfLines={1}>
        Ver historial de movimientos
      </Text>
    </Pressable>
  );

  return (
    <Screen
      header={
        <>
          <AppHeader back />
          <SyncBanner />
        </>
      }
      scroll={false}
    >
      <ScreenHeader
        title="Por Vencer"
        subtitle="Revisa y marca según lo que vendas o retires"
        right={
          hydrated ? (
            <Badge label={countLabel(activeTab, activeCount)} tone={badgeTone} />
          ) : null
        }
      />

      <View
        style={styles.tabs}
        onLayout={(event) => setTabsWidth(event.nativeEvent.layout.width)}
      >
        {tabWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.tabIndicator,
              {
                width: tabWidth,
                transform: [{ translateX: indicatorX }],
              },
            ]}
          />
        ) : null}
        {TABS.map((tab) => {
          const selected = activeTab === tab;
          return (
            <Pressable
              key={tab}
              onPress={() => setActiveTab(tab)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={tabAccessibilityLabel(tab, counts[tab])}
              style={styles.tab}
            >
              <Text style={[styles.tabLabel, selected && styles.tabLabelActive]}>
                {tab} días
              </Text>
            </Pressable>
          );
        })}
      </View>

      {hydrated ? (
        <Animated.View
          style={[
            styles.list,
            {
              opacity: listOpacity,
              transform: [{ translateY: listOffsetY }],
            },
          ]}
        >
          <FlatList
            ref={listRef}
            style={styles.list}
            data={items}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <EmptyState
                icon={<PackageSearch size={32} color={Colors.textTertiary} />}
                title="Sin medicamentos en este rango"
                description="No se encontraron lotes críticos para la ventana de días seleccionada."
              />
            }
            renderItem={({ item }) => (
              <ExpiringCard
                name={item.name}
                lot={item.lot}
                presentation={item.presentation}
                stock={item.stock}
                unit={item.unit}
                days={item.daysToExpire}
                onOpen={() => router.push(`/detalle/${item.id}?origin=vencer`)}
                onSell={() => {
                  showBlur();
                  router.push(`/venta/${item.id}`);
                }}
                onDiscard={() => {
                  showBlur();
                  router.push(`/descartar/${item.id}`);
                }}
              />
            )}
          />
        </Animated.View>
      ) : (
        <View style={styles.skeletonList}>
          {[0, 1, 2].map((key) => (
            <View key={key} style={styles.skeletonCard} />
          ))}
        </View>
      )}

      {hydrated ? historyLink : null}

      {undoVisible ? (
        <UndoSnackbar message={undoMessage} onAction={runUndo} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: {
    position: 'relative',
    flexDirection: 'row',
    backgroundColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.xs,
    marginBottom: Spacing.md,
    gap: Spacing.xs,
  },
  tabIndicator: {
    position: 'absolute',
    top: Spacing.xs,
    bottom: Spacing.xs,
    left: Spacing.xs,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
  },
  tab: {
    flex: 1,
    minHeight: 33,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: Typography.scale.button,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textSecondary,
  },
  tabLabelActive: {
    fontFamily: Typography.fontFamilyBold,
    color: Colors.primary,
  },
  list: {
    flex: 1,
  },
  listContent: {
    gap: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  cardPress: {
    borderRadius: Radius.lg,
  },
  cardPressed: {
    opacity: 0.9,
  },
  card: {
    minHeight: 113,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  cardInfo: {
    flex: 1,
    gap: Spacing.half,
  },
  badgeRow: {
    alignItems: 'flex-start',
  },
  name: {
    fontSize: Typography.scale.h2,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
  },
  meta: {
    fontSize: Typography.scale.body,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textMuted,
  },
  qty: {
    fontSize: Typography.scale.button,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
  },
  cardActions: {
    width: 108,
    gap: Spacing.sm,
  },
  compactButton: {
    minHeight: 44,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.xs,
  },
  skeletonList: {
    gap: Spacing.md,
  },
  skeletonCard: {
    minHeight: 113,
    borderRadius: Radius.lg,
    backgroundColor: Colors.field,
  },
  historyLink: {
    minHeight: 36,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    marginTop: Spacing.md,
  },
  historyText: {
    flexShrink: 1,
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyMedium,
    color: Colors.primaryContainerText,
  },
});
