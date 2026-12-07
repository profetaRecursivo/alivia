import React, { useMemo, useState } from 'react';
import {
  AccessibilityInfo,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  ChevronRight,
  History,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react-native';
import { AppHeader, EmptyState, Screen } from '@/components/ui';
import { SyncBanner } from '@/components/SyncBanner';
import { Colors, Radius, Shadows, Spacing, Typography } from '@/constants/theme';
import type { Movement, MovementType, Unit } from '@/lib/demo-data';
import { formatDate, formatQty } from '@/lib/format';
import { useHydrated, useLot, useMovements } from '@/lib/repository';
import {
  FiltroHistorialSheet,
  PERIOD_OPTIONS,
  REASON_OPTIONS,
  TYPE_OPTIONS,
  USER_OPTIONS,
  countActiveFilters,
  createEmptyFilters,
  filterMovements,
  type FiltroHistorial,
} from '@/components/FiltroHistorialSheet';

const TYPE_META: Record<MovementType, { label: string }> = {
  SALE: { label: 'Venta en mostrador' },
  DISCARD: { label: 'Baja / Merma' },
  ENTRY: { label: 'Ingreso / Reposición' },
};

const TYPE_TONES: Record<
  MovementType,
  { bg: string; border: string; text: string }
> = {
  SALE: {
    bg: Colors.success.bg,
    border: Colors.success.border,
    text: Colors.success.text,
  },
  DISCARD: {
    bg: Colors.critical.bg,
    border: Colors.critical.border,
    text: Colors.critical.text,
  },
  ENTRY: {
    bg: Colors.info.bg,
    border: Colors.info.border,
    text: Colors.info.text,
  },
};

const UNIT_ABBR: Record<Unit, string> = {
  comprimidos: 'comp.',
  frascos: 'frascos',
  cajas: 'cajas',
  unidades: 'u.',
  viales: 'viales',
  ampollas: 'ampollas',
};

const UNIT_SINGULAR_ABBR: Record<Unit, string> = {
  comprimidos: 'comp.',
  frascos: 'frasco',
  cajas: 'caja',
  unidades: 'u.',
  viales: 'vial',
  ampollas: 'ampolla',
};

type ActiveChip = {
  key: string;
  label: string;
  onRemove: () => void;
};

export default function HistorialScreen() {
  const router = useRouter();
  const movements = useMovements();
  const hydrated = useHydrated();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<FiltroHistorial>(() =>
    createEmptyFilters()
  );
  const [filterVisible, setFilterVisible] = useState(false);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const filteredMovements = useMemo(
    () => filterMovements(movements, filters, search),
    [filters, movements, search]
  );

  const activeCount = countActiveFilters(filters);

  const activeChips: ActiveChip[] = [];

  if (filters.period) {
    const label =
      filters.period === 'custom'
        ? 'Rango personalizado'
        : PERIOD_OPTIONS.find((option) => option.value === filters.period)?.label;

    if (label) {
      activeChips.push({
        key: 'period',
        label,
        onRemove: () =>
          setFilters((prev) => ({
            ...prev,
            period: null,
            from: undefined,
            to: undefined,
          })),
      });
    }
  }

  filters.types.forEach((type) => {
    const label =
      TYPE_OPTIONS.find((option) => option.value === type)?.label ?? type;
    activeChips.push({
      key: `type-${type}`,
      label,
      onRemove: () =>
        setFilters((prev) => ({
          ...prev,
          types: prev.types.filter((item) => item !== type),
        })),
    });
  });

  filters.reasons.forEach((reason) => {
    const label =
      REASON_OPTIONS.find((option) => option.value === reason)?.label ?? reason;
    activeChips.push({
      key: `reason-${reason}`,
      label,
      onRemove: () =>
        setFilters((prev) => ({
          ...prev,
          reasons: prev.reasons.filter((item) => item !== reason),
        })),
    });
  });

  filters.users.forEach((user) => {
    const label =
      USER_OPTIONS.find((option) => option.value === user)?.label ?? user;
    activeChips.push({
      key: `user-${user}`,
      label,
      onRemove: () =>
        setFilters((prev) => ({
          ...prev,
          users: prev.users.filter((item) => item !== user),
        })),
    });
  });

  const clearAll = () => {
    setSearch('');
    setFilters(createEmptyFilters());
    AccessibilityInfo.announceForAccessibility('Filtros limpiados');
  };

  const header = (
    <View style={styles.headerBlock}>
      <Text style={styles.title} accessibilityRole="header">
        Historial
      </Text>

      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Search size={20} color={Colors.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar medicamento"
            placeholderTextColor={Colors.textTertiary}
            style={styles.searchInput}
            accessibilityLabel="Buscar movimientos por producto o lote"
            accessibilityHint="Filtra el historial por nombre de producto o número de lote"
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
          />
          {search.length > 0 ? (
            <Pressable
              style={styles.clearSearch}
              onPress={() => setSearch('')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Limpiar búsqueda"
            >
              <X size={16} color={Colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          style={[styles.filterButton, activeCount > 0 && styles.filterButtonActive]}
          onPress={() => setFilterVisible(true)}
          accessibilityRole="button"
          accessibilityLabel={`Filtros, ${activeCount} ${
            activeCount === 1 ? 'activo' : 'activos'
          }`}
          accessibilityState={{ expanded: filterVisible }}
        >
          <SlidersHorizontal
            size={18}
            color={activeCount > 0 ? Colors.primary : Colors.text}
          />
          <Text
            style={[
              styles.filterText,
              activeCount > 0 && styles.filterTextActive,
            ]}
          >
            Filtros
          </Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chipsContent}
      >
        {activeChips.map((chip) => (
          <Pressable
            key={chip.key}
            style={styles.activeChip}
            onPress={chip.onRemove}
            accessibilityRole="button"
            accessibilityLabel={`Quitar filtro ${chip.label}`}
          >
            <Text style={styles.activeChipText}>{chip.label}</Text>
            <X size={12} color={Colors.textSecondary} />
          </Pressable>
        ))}

        <Pressable
          style={styles.addChip}
          onPress={() => setFilterVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Añadir filtro"
        >
          <Text style={styles.addChipText}>+ Añadir filtro</Text>
        </Pressable>
      </ScrollView>

      {hydrated && filteredMovements.length > 0 ? (
        <View style={styles.subheader}>
          <Text style={styles.subheaderText}>Movimientos recientes</Text>
          <Text style={styles.subheaderText}>Orden cronológico</Text>
        </View>
      ) : null}
    </View>
  );

  const empty = hydrated ? (
    <View style={styles.emptyCard}>
      <EmptyState
        icon={<History size={32} color={Colors.textSecondary} />}
        title="No hay movimientos registrados"
        description="No se encontraron ventas ni descartes de estante en el período seleccionado."
        actionLabel="Limpiar filtros"
        onAction={clearAll}
      />
    </View>
  ) : (
    <LoadingSkeletons />
  );

  return (
    <Screen
      header={
        <>
          <AppHeader back onBack={handleBack} />
          <SyncBanner />
        </>
      }
      scroll={false}
      bottomInset={false}
    >
      <FlatList
        style={styles.list}
        data={hydrated ? filteredMovements : []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <MovementCard movement={item} />}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      />

      <FiltroHistorialSheet
        visible={filterVisible}
        value={filters}
        resultCount={filteredMovements.length}
        countResults={(next) => filterMovements(movements, next, search).length}
        onApply={(next) => {
          setFilters(next);
          setFilterVisible(false);
        }}
        onClose={() => setFilterVisible(false)}
      />
    </Screen>
  );
}

function MovementCard({ movement }: { movement: Movement }) {
  const router = useRouter();
  const lot = useLot(movement.batchId);
  const tone = TYPE_TONES[movement.type];
  const typeLabel = TYPE_META[movement.type].label;
  const canOpen = Boolean(lot);
  const sign = movement.type === 'ENTRY' ? '+' : '-';
  const unitLabel =
    movement.quantity === 1
      ? UNIT_SINGULAR_ABBR[movement.unit]
      : UNIT_ABBR[movement.unit];
  const qtyText = `${sign}${movement.quantity} ${unitLabel}`;
  const qtyColor = movement.type === 'SALE' ? Colors.text : tone.text;

  const labelParts = [
    typeLabel,
    movement.productName,
    `${movement.type === 'ENTRY' ? 'más' : 'menos'} ${formatQty(
      movement.quantity,
      movement.unit
    )}`,
    `lote ${movement.lotCode}`,
    formatDate(movement.date),
    `responsable ${movement.user}`,
  ];
  if (movement.reason) labelParts.push(`motivo ${movement.reason}`);
  const accessibilityLabel = labelParts.join(', ');

  const openDetail = () => {
    if (!canOpen) return;
    router.push({
      pathname: '/detalle/[id]',
      params: {
        id: movement.batchId,
        // El detalle hereda el contexto de Historial: solo consulta.
        readOnly: '1',
        movementId: movement.id,
      },
    });
  };

  return (
    <View
      style={styles.card}
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={
        canOpen
          ? 'Doble toque para consultar el detalle del registro en modo solo lectura'
          : 'El lote ya no está disponible'
      }
      accessibilityState={{ disabled: !canOpen }}
      accessibilityActions={
        canOpen ? [{ name: 'activate', label: 'Ver detalle' }] : undefined
      }
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'activate') openDetail();
      }}
    >
      <View style={styles.cardTop}>
        <View
          style={[
            styles.typePill,
            { backgroundColor: tone.bg, borderColor: tone.border },
          ]}
        >
          <TypeIcon type={movement.type} color={tone.text} />
          <Text style={[styles.typeLabel, { color: tone.text }]}>{typeLabel}</Text>
        </View>

        <Text style={[styles.qty, { color: qtyColor }]}>{qtyText}</Text>
      </View>

      <View style={styles.productBlock}>
        <Text style={styles.product} numberOfLines={2}>
          {movement.productName}
        </Text>
        {lot ? (
          <Text style={styles.presentation} numberOfLines={1}>
            {lot.presentation} · {lot.laboratory}
          </Text>
        ) : null}
      </View>

      <View style={styles.lotRow}>
        <Text style={styles.lot}>Lote: {movement.lotCode}</Text>
        {movement.type === 'DISCARD' && movement.reason ? (
          <View style={styles.reasonPill}>
            <AlertTriangle size={12} color={Colors.critical.text} />
            <Text style={styles.reasonText} numberOfLines={1}>
              Motivo: {movement.reason}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.divider} />

      <View style={styles.footerRow}>
        <Text style={styles.meta} numberOfLines={2}>
          {formatDate(movement.date)} · Responsable: {movement.user}
        </Text>

        {canOpen ? (
          <Pressable
            style={styles.detailLink}
            onPress={openDetail}
            hitSlop={8}
            accessibilityElementsHidden
            importantForAccessibility="no"
          >
            <Text style={styles.detailText}>Ver detalle</Text>
            <ChevronRight size={14} color={Colors.primary} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function TypeIcon({ type, color }: { type: MovementType; color: string }) {
  if (type === 'SALE') return <ArrowDownRight size={14} color={color} />;
  if (type === 'DISCARD') return <AlertTriangle size={14} color={color} />;
  return <ArrowUpRight size={14} color={color} />;
}

function LoadingSkeletons() {
  return (
    <View
      style={styles.skeletonList}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Cargando movimientos"
    >
      {['skeleton-1', 'skeleton-2', 'skeleton-3', 'skeleton-4'].map((key) => (
        <View key={key} style={[styles.card, styles.skeletonCard]}>
          <View style={[styles.skeletonLine, { width: '42%' }]} />
          <View style={[styles.skeletonLine, { width: '72%', height: 18 }]} />
          <View style={[styles.skeletonLine, { width: '58%' }]} />
          <View style={styles.skeletonDivider} />
          <View style={[styles.skeletonLine, { width: '66%' }]} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  listContent: { paddingBottom: Spacing.lg },
  headerBlock: { gap: Spacing.md, paddingBottom: Spacing.sm },
  title: {
    fontSize: Typography.scale.h1,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
  },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  searchBox: {
    flex: 1,
    minHeight: Spacing.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    paddingHorizontal: Spacing.md,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
    fontSize: Typography.scale.body,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.text,
  },
  clearSearch: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButton: {
    minHeight: Spacing.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    paddingHorizontal: Spacing.md,
  },
  filterButtonActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryContainer,
  },
  filterText: {
    fontSize: Typography.scale.body,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.text,
  },
  filterTextActive: { color: Colors.primaryContainerText },
  chipsScroll: { flexGrow: 0 },
  chipsContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingRight: Spacing.sm,
  },
  activeChip: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
  },
  activeChipText: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyMedium,
    color: Colors.textAlt,
  },
  addChip: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.borderStrong,
    paddingHorizontal: Spacing.md,
  },
  addChipText: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyMedium,
    color: Colors.textMuted,
  },
  subheader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  subheaderText: {
    fontSize: Typography.scale.body,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.textSecondary,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.sm,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  typePill: {
    minHeight: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
  },
  typeLabel: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyMedium,
  },
  qty: {
    fontSize: Typography.scale.h2,
    fontFamily: Typography.fontFamilyBold,
  },
  productBlock: { gap: 2 },
  product: {
    fontSize: Typography.scale.price,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.text,
  },
  presentation: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textSecondary,
  },
  lotRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  lot: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textSecondary,
  },
  reasonPill: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.critical.border,
    backgroundColor: Colors.critical.bg,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  reasonText: {
    flexShrink: 1,
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyMedium,
    color: Colors.critical.text,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginTop: Spacing.xs,
  },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  meta: {
    flex: 1,
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.text,
  },
  detailLink: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingLeft: Spacing.sm,
  },
  detailText: {
    fontSize: Typography.scale.body,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.primary,
  },
  emptyCard: {
    marginTop: Spacing.xs,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  skeletonList: { gap: Spacing.md },
  skeletonCard: { minHeight: 150 },
  skeletonLine: {
    height: 12,
    borderRadius: Radius.pill,
    backgroundColor: Colors.field,
  },
  skeletonDivider: {
    height: 1,
    backgroundColor: Colors.field,
    marginVertical: Spacing.xs,
  },
});
