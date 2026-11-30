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
  const movements = useMovements();
  const hydrated = useHydrated();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<FiltroHistorial>(() =>
    createEmptyFilters()
  );
  const [filterVisible, setFilterVisible] = useState(false);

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

