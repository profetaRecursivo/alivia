/**
 * Stock — pantalla principal de control de inventario FEFO.
 * Dueño: Integrante 5.
 *
 * Desviaciones documentadas:
 * - Badge compartido no acepta prop `icon`: la tarjeta no muestra el CircleAlert
 *   del Figma. Limitación conocida, no se duplica el componente.
 * - Chip compartido no acepta prop `accessibilityLabel` ni botón ×: el chip
 *   activo se quita tocando el chip completo; el label visible actúa como
 *   referencia accesible.
 * - EmptyState usa título 16 (h2), no 24: limitación conocida, no se duplica.
 * - El commit 2b47e99 (SyncBanner/logo mejorado de Int 2) no está en main al
 *   momento de crear la rama. Se trabaja con AppHeader y SyncBanner de main
 *   (80bcb11). Ambos componentes están presentes y funcionales.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { ChevronRight, RotateCcw, Search, SearchX, SlidersHorizontal, X } from 'lucide-react-native';
import { Colors, Radius, Shadows, Spacing, Typography } from '@/constants/theme';
import { AppHeader, Badge, BlurSurface, Card, Chip, EmptyState } from '@/components/ui';
import { SyncBanner } from '@/components/SyncBanner';
import { FiltroStockSheet, EMPTY_FILTERS } from '@/components/FiltroStockSheet';
import type { FiltroStock } from '@/components/FiltroStockSheet';
import { useHydrated, useLots } from '@/lib/repository';
import { toneForDays } from '@/lib/demo-data';
import { daysLabel, formatBs, formatQty, normalizeSearch } from '@/lib/format';
import type { Lot } from '@/lib/demo-data';
import { takeStockReturnRoute } from '@/lib/tab-history';

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Extrae la parte base de una etiqueta de ubicación ("Estante A (Genéricos)" → "Estante A"). */
function locationBase(label: string): string {
  const idx = label.indexOf(' (');
  return idx >= 0 ? label.slice(0, idx) : label;
}

/** Aplica todos los filtros a la lista de lotes ya ordenada FEFO. */
function applyFilters(
  lots: Lot[],
  needle: string,
  filters: FiltroStock
): Lot[] {
  return lots.filter((lot) => {
    // Texto (normalizado, case-insensitive, sin acentos)
    if (
      needle &&
      !normalizeSearch(
        `${lot.name} ${lot.lot} ${lot.laboratory} ${lot.description}`
      ).includes(needle)
    ) {
      return false;
    }
    // Vencimiento FEFO — vencidos no entran
    if (filters.expiry !== null) {
      const max = Number(filters.expiry);
      if (!(lot.daysToExpire >= 0 && lot.daysToExpire <= max)) return false;
    }
    // Ubicación (OR dentro del grupo)
    if (filters.locations.length > 0) {
      const base = locationBase(lot.shelf);
      if (
        !filters.locations.some(
          (loc) => base === loc || lot.shelf === loc
        )
      ) {
        return false;
      }
    }
    // Forma farmacéutica (OR dentro del grupo)
    if (filters.forms.length > 0) {
      if (!filters.forms.includes(lot.form)) return false;
    }
    // Estado del stock
    if (filters.stock === 'withStock' && lot.stock <= 0) return false;
    if (filters.stock === 'low' && lot.stock >= 10) return false;
    return true;
  });
}

/** Cuenta filtros activos. */
function countActiveFilters(filters: FiltroStock): number {
  let count = 0;
  if (filters.expiry !== null) count += 1;
  count += filters.locations.length;
  count += filters.forms.length;
  if (filters.stock !== 'all') count += 1;
  return count;
}

/* ------------------------------------------------------------------ */
/* Skeletons de carga                                                  */
/* ------------------------------------------------------------------ */

function SkeletonCard() {
  return (
    <View
      style={[
        styles.skeleton,
        { backgroundColor: Colors.field, borderRadius: Radius.lg, minHeight: 170 },
      ]}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Tarjeta de lote                                                     */
/* ------------------------------------------------------------------ */

type LotCardProps = { lot: Lot };

function LotCard({ lot }: LotCardProps) {
  const router = useRouter();
  const days = lot.daysToExpire;
  const tone = toneForDays(days);

  const a11yLabel = `${lot.name}, lote ${lot.lot}, ${daysLabel(days)}, ${formatQty(lot.stock, lot.unit)}`;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => router.push(`/detalle/${lot.id}?origin=stock`)}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
    >
      <Card style={styles.lotCard}>
        {/* Fila superior: badge + precio */}
        <View style={styles.cardRow}>
          <Badge label={daysLabel(days)} tone={tone} />
          <Text style={styles.price}>{formatBs(lot.price)}</Text>
        </View>

        {/* Nombre */}
        <Text style={styles.lotName} numberOfLines={2}>
          {lot.name}
        </Text>

        {/* Descripción */}
        <Text style={styles.lotDesc} numberOfLines={1}>
          {lot.presentation} · Lab. {lot.laboratory}
        </Text>

        {/* Stock · Estante · Nivel */}
        <Text style={styles.lotMeta} numberOfLines={1}>
          {formatQty(lot.stock, lot.unit)} · {lot.shelf} · {lot.level}
        </Text>

        {/* Separador */}
        <View style={styles.separator} />

        {/* Fila inferior: lote + ver detalle */}
        <View style={styles.cardFooter}>
          <Text style={styles.lotCode}>Lote: {lot.lot}</Text>
          <View style={styles.detailLink}>
            <Text style={styles.detailText}>Ver detalle</Text>
            <ChevronRight size={14} color={Colors.primary} importantForAccessibility="no" />
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );
}

/* ------------------------------------------------------------------ */
/* Pantalla principal                                                   */
/* ------------------------------------------------------------------ */

export default function StockScreen() {
  const router = useRouter();
  const hydrated = useHydrated();
  const lots = useLots(); // ya ordenado FEFO

  /* ---------------------------------------------------------------- */
  /* Estado local — NO se pierde al volver del detalle                */
  /* ---------------------------------------------------------------- */
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [focused, setFocused] = useState(false);
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [filters, setFilters] = useState<FiltroStock>(EMPTY_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);

  const inputRef = useRef<React.ElementRef<typeof TextInput> | null>(null);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Debounce de 200 ms para el autocompletado */
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 200);
    return () => clearTimeout(t);
  }, [query]);

  /* Limpiar timer al desmontar */
  useEffect(() => {
    return () => {
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    };
  }, []);

  /* ---------------------------------------------------------------- */
  /* Filtrado                                                          */
  /* ---------------------------------------------------------------- */
  const needle = useMemo(() => normalizeSearch(query), [query]);

  const filteredLots = useMemo(
    () => applyFilters(lots, needle, filters),
    [lots, needle, filters]
  );

  /* Autocompletado: usar debouncedQuery para las sugerencias */
  const autocompleteLots = useMemo(() => {
    if (debouncedQuery.length < 2) return [];
    const autoNeedle = normalizeSearch(debouncedQuery);
    return lots
      .filter((lot) =>
        normalizeSearch(
          `${lot.name} ${lot.lot} ${lot.laboratory} ${lot.description}`
        ).includes(autoNeedle)
      )
      .slice(0, 4);
  }, [lots, debouncedQuery]);

  const showAutocomplete =
    focused && query.length >= 2 && !submitted && autocompleteLots.length > 0;

  /* ---------------------------------------------------------------- */
  /* Chips de filtros activos                                          */
  /* ---------------------------------------------------------------- */
  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; remove: () => void }[] = [];

    if (filters.expiry !== null) {
      chips.push({
        key: `expiry-${filters.expiry}`,
        label: `≤ ${filters.expiry} días`,
        remove: () => setFilters((prev) => ({ ...prev, expiry: null })),
      });
    }
    for (const loc of filters.locations) {
      chips.push({
        key: `loc-${loc}`,
        label: loc,
        remove: () =>
          setFilters((prev) => ({
            ...prev,
            locations: prev.locations.filter((l) => l !== loc),
          })),
      });
    }
    for (const form of filters.forms) {
      chips.push({
        key: `form-${form}`,
        label: form,
        remove: () =>
          setFilters((prev) => ({
            ...prev,
            forms: prev.forms.filter((f) => f !== form),
          })),
      });
    }
    if (filters.stock === 'withStock') {
      chips.push({
        key: 'stock-withStock',
        label: 'Solo con stock',
        remove: () => setFilters((prev) => ({ ...prev, stock: 'all' })),
      });
    }
    if (filters.stock === 'low') {
      chips.push({
        key: 'stock-low',
        label: 'Stock bajo (< 10)',
        remove: () => setFilters((prev) => ({ ...prev, stock: 'all' })),
      });
    }
    return chips;
  }, [filters]);

  const activeFilterCount = countActiveFilters(filters);

  /* ---------------------------------------------------------------- */
  /* Handlers                                                          */
  /* ---------------------------------------------------------------- */
  const handleChangeText = useCallback((value: string) => {
    setQuery(value);
    setSubmitted(false);
  }, []);

  const handleSubmit = useCallback(() => {
    setSubmitted(true);
    setFocused(false);
  }, []);

  const handleFocus = useCallback(() => {
    setFocused(true);
  }, []);

  const handleBlur = useCallback(() => {
    // Pequeño delay para permitir tocar una sugerencia antes de ocultar
    blurTimerRef.current = setTimeout(() => setFocused(false), 150);
  }, []);

  const handleClearQuery = useCallback(() => {
    setQuery('');
    setSubmitted(false);
    setFocused(true);
    inputRef.current?.focus();
  }, []);

  const handleSelectSuggestion = useCallback((name: string) => {
    if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    setQuery(name);
    setSubmitted(true);
    setFocused(false);
  }, []);

  const handleClearAll = useCallback(() => {
    setQuery('');
    setFilters(EMPTY_FILTERS);
    setSubmitted(false);
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS);
  }, []);

  const handleApplyFilters = useCallback((next: FiltroStock) => {
    setFilters(next);
  }, []);

  /* ---------------------------------------------------------------- */
  /* Render                                                            */
  /* ---------------------------------------------------------------- */
  return (
    <BlurSurface style={styles.root}>
      <AppHeader
        back
        onBrandPress={() => {
          if (router.canDismiss()) {
            router.dismissAll();
          } else {
            router.replace('/');
          }
        }}
        onBack={() => {
          const target = takeStockReturnRoute();

          if (target === '/') {
            if (router.canDismiss()) {
              router.dismissTo('/');
            } else {
              router.navigate('/');
            }
            return;
          }

          router.dismissTo(target as Href);
        }}
      />
      <SyncBanner />

      {/* Sección superior (título + buscador + chips + subheader) */}
      <View style={styles.topSection}>
        {/* Título */}
        <Text style={styles.screenTitle}>Stock</Text>

        {/* Fila buscador + botón Filtros */}
        <View style={styles.searchRow}>
          <View style={styles.inputWrap}>
            <Search
              size={18}
              color={Colors.textSecondary}
              style={styles.inputIcon}
              importantForAccessibility="no"
            />
            <TextInput
              ref={inputRef}
              style={styles.input}
              value={query}
              onChangeText={handleChangeText}
              onSubmitEditing={handleSubmit}
              onFocus={handleFocus}
              onBlur={handleBlur}
              placeholder="Buscar por fármaco o lote..."
              placeholderTextColor={Colors.textSecondary}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
              accessibilityLabel="Buscar medicamento o lote"
            />
            {query.length > 0 ? (
              <Pressable
                onPress={handleClearQuery}
                style={styles.clearBtn}
                accessibilityRole="button"
                accessibilityLabel="Limpiar búsqueda"
                hitSlop={8}
              >
                <X size={16} color={Colors.textSecondary} />
              </Pressable>
            ) : null}
          </View>

          {/* Botón Filtros */}
          <Pressable
            style={styles.filterBtn}
            onPress={() => setFilterOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`Filtros, ${activeFilterCount} activos`}
            hitSlop={4}
          >
            <SlidersHorizontal size={18} color={Colors.white} importantForAccessibility="no" />
            {activeFilterCount > 0 ? (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        {/* Panel de autocompletado (flotante) */}
        {showAutocomplete ? (
          <View style={styles.autocomplete}>
            {autocompleteLots.map((lot, idx) => (
              <TouchableOpacity
                key={lot.id}
                style={[
                  styles.autocompleteRow,
                  idx < autocompleteLots.length - 1 && styles.autocompleteRowBorder,
                ]}
                onPress={() => handleSelectSuggestion(lot.name)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`Seleccionar ${lot.name}`}
              >
                <Search
                  size={16}
                  color={Colors.textSecondary}
                  importantForAccessibility="no"
                />
                <Text style={styles.autocompleteText} numberOfLines={1}>
                  {lot.name}
                </Text>
              </TouchableOpacity>
            ))}
            <View style={styles.autocompleteFooter}>
              <Text style={styles.autocompleteHint}>
                Presiona buscar en el teclado para ver todos
              </Text>
              <TouchableOpacity
                style={styles.autocompleteBtn}
                onPress={handleSubmit}
                accessibilityRole="button"
                accessibilityLabel={`Ver ${autocompleteLots.length} resultados para ${query}`}
                activeOpacity={0.85}
              >
                <Text style={styles.autocompleteBtnText}>
                  {`Ver ${autocompleteLots.length} resultados para "${query}"`}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* Chips de filtros activos */}
        {activeChips.length > 0 ? (
          <View style={styles.chipsRow}>
            {activeChips.map((chip) => (
              <Chip
                key={chip.key}
                label={chip.label}
                selected
                onPress={chip.remove}
                role="button"
              />
            ))}
            <TouchableOpacity
              style={styles.addFilterBtn}
              onPress={() => setFilterOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Añadir filtro"
            >
              <Text style={styles.addFilterText}>+ Añadir filtro</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.resetInlineBtn}
              onPress={handleClearFilters}
              accessibilityRole="button"
              accessibilityLabel="Restablecer filtros"
            >
              <RotateCcw size={13} color={Colors.primary} importantForAccessibility="no" />
              <Text style={styles.resetInlineText}>Restablecer filtros</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Subheader */}
        <View style={styles.subheader}>
          <Text style={styles.subheaderText}>
            {hydrated
              ? `Stock total (${filteredLots.length} lotes)`
              : 'Cargando…'}
          </Text>
          <Text style={styles.subheaderText}>Orden FEFO</Text>
        </View>
      </View>

      {/* Lista / skeletons / vacío */}
      {!hydrated ? (
        <View style={styles.listContent}>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : filteredLots.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon={<SearchX size={32} color={Colors.textSecondary} />}
            title={
              query
                ? `Sin resultados para "${query}"`
                : 'Sin resultados con estos filtros'
            }
            description="Ningún lote coincide con la búsqueda y los filtros activos. Toca × en un filtro o en el buscador para ampliar la búsqueda."
            actionLabel="Limpiar búsqueda y filtros"
            onAction={handleClearAll}
          />
        </View>
      ) : (
        <FlatList
          data={filteredLots}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <LotCard lot={item} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        />
      )}

      {/* Sheet de filtros */}
      <FiltroStockSheet
        visible={filterOpen}
        value={filters}
        resultCount={filteredLots.length}
        onApply={handleApplyFilters}
        onClose={() => setFilterOpen(false)}
        query={query}
      />
    </BlurSurface>
  );
}

/* ------------------------------------------------------------------ */
/* Estilos                                                             */
/* ------------------------------------------------------------------ */

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  /* Sección superior */
  topSection: {
    paddingHorizontal: Spacing.gutter,
    paddingTop: Spacing.lg,
  },
  screenTitle: {
    fontSize: Typography.scale.h1,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
    marginBottom: Spacing.md,
  },

  /* Buscador */
  searchRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  inputWrap: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  inputIcon: {
    flexShrink: 0,
  },
  input: {
    flex: 1,
    fontSize: Typography.scale.button,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.text,
    padding: 0,
  },
  clearBtn: {
    padding: Spacing.xs,
  },
  filterBtn: {
    width: 44,
    minHeight: 44,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 14,
    height: 14,
    borderRadius: Radius.pill,
    backgroundColor: Colors.critical.strong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeText: {
    fontSize: 9,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.white,
  },

  /* Autocompletado */
  autocomplete: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.sm,
    overflow: 'hidden',
    zIndex: 100,
    ...Shadows.modal,
  },
  autocompleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    minHeight: 51,
  },
  autocompleteRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  autocompleteText: {
    fontSize: Typography.scale.button,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
    flex: 1,
  },
  autocompleteFooter: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
  },
  autocompleteHint: {
    fontSize: Typography.scale.body,
    fontFamily: Typography.fontFamilyMedium,
    color: Colors.textSecondary,
  },
  autocompleteBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    minHeight: 47,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  autocompleteBtnText: {
    fontSize: Typography.scale.price,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.white,
  },

  /* Chips activos */
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  addFilterBtn: {
    minHeight: 44,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addFilterText: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyMedium,
    color: Colors.textMuted,
  },
  resetInlineBtn: {
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  resetInlineText: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.primary,
  },

  /* Subheader */
  subheader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  subheaderText: {
    fontSize: Typography.scale.body,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.textSecondary,
  },

  /* Lista */
  listContent: {
    paddingHorizontal: Spacing.gutter,
    paddingBottom: Spacing.xxl,
    gap: Spacing.cardGap,
    paddingTop: Spacing.xs,
  },

  /* Skeleton */
  skeleton: {
    marginBottom: Spacing.sm,
  },

  /* Empty */
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
  },

  /* Tarjeta de lote */
  lotCard: {
    gap: Spacing.sm,
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  price: {
    fontSize: Typography.scale.h2,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
  },
  lotName: {
    fontSize: Typography.scale.price,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
  },
  lotDesc: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textSecondary,
  },
  lotMeta: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textSecondary,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.xs,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lotCode: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textSecondary,
  },
  detailLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  detailText: {
    fontSize: Typography.scale.body,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.primary,
  },
});
