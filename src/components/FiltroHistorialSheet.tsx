import React, { useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  AlertTriangle,
  ArrowUpDown,
  Calendar,
  ChevronRight,
  CircleAlert,
  User,
} from 'lucide-react-native';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { Button, Chip, Sheet } from '@/components/ui';
import { isoDaysFromToday, normalizeSearch, toISODate } from '@/lib/format';
import type { Movement, MovementType } from '@/lib/demo-data';

export type HistoryPeriod = 'today' | 'yesterday' | '7d' | 'month' | 'custom';

export type FiltroHistorial = {
  period: HistoryPeriod | null;
  /** ISO corto `YYYY-MM-DD`, solo para el período personalizado. */
  from?: string;
  /** ISO corto `YYYY-MM-DD`, solo para el período personalizado. */
  to?: string;
  types: MovementType[];
  reasons: string[];
  users: string[];
};

type QuickPeriod = Exclude<HistoryPeriod, 'custom'>;

export const PERIOD_OPTIONS: { value: QuickPeriod; label: string }[] = [
  { value: 'today', label: 'Hoy' },
  { value: 'yesterday', label: 'Ayer' },
  { value: '7d', label: 'Últ. 7 d.' },
  { value: 'month', label: 'Este mes' },
];

export const TYPE_OPTIONS: { value: MovementType; label: string }[] = [
  { value: 'SALE', label: 'Ventas' },
  { value: 'DISCARD', label: 'Bajas / Merma' },
  { value: 'ENTRY', label: 'Ingresos' },
];

export const REASON_OPTIONS: { value: string; label: string }[] = [
  { value: 'expired', label: 'Fecha vencida (FEFO)' },
  { value: 'damaged', label: 'Empaque deteriorado / Roto' },
  { value: 'lab', label: 'Retiro por laboratorio' },
];

export const USER_OPTIONS: { value: string; label: string }[] = [
  { value: 'Doña Elena', label: 'Doña Elena' },
  { value: 'Carlos M.', label: 'Farm. Carlos M.' },
  { value: 'Laura G.', label: 'Laura G.' },
  { value: 'Roberto S.', label: 'Roberto S.' },
];

export function createEmptyFilters(): FiltroHistorial {
  return { period: null, types: [], reasons: [], users: [] };
}

export function countActiveFilters(filters: FiltroHistorial): number {
  return (
    (filters.period ? 1 : 0) +
    filters.types.length +
    filters.reasons.length +
    filters.users.length
  );
}

/** Aplica búsqueda y filtros al historial. Conserva el orden recibido. */
export function filterMovements(
  movements: Movement[],
  filters: FiltroHistorial,
  search = ''
): Movement[] {
  const needle = normalizeSearch(search);

  return movements.filter((movement) => {
    if (needle) {
      const haystack = normalizeSearch(`${movement.productName} ${movement.lotCode}`);
      if (!haystack.includes(needle)) return false;
    }

    if (!matchesPeriod(movement.date, filters)) return false;

    if (filters.types.length > 0 && !filters.types.includes(movement.type)) {
      return false;
    }

    if (filters.reasons.length > 0) {
      if (movement.type !== 'DISCARD') return false;
      const matches = filters.reasons.some((reason) =>
        matchesReason(movement.reason, reason)
      );
      if (!matches) return false;
    }

    if (filters.users.length > 0 && !filters.users.includes(movement.user)) {
      return false;
    }

    return true;
  });
}

function matchesPeriod(value: string, filters: FiltroHistorial): boolean {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;

  switch (filters.period) {
    case null:
      return true;
    case 'today':
      return toISODate(date) === toISODate(new Date());
    case 'yesterday':
      return toISODate(date) === isoDaysFromToday(-1);
    case '7d': {
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
      return date.getTime() >= start.getTime();
    }
    case 'month': {
      const now = new Date();
      return (
        date.getFullYear() === now.getFullYear() &&
        date.getMonth() === now.getMonth()
      );
    }
    case 'custom': {
      if (!filters.from || !filters.to) return false;
      const iso = toISODate(date);
      return iso >= filters.from && iso <= filters.to;
    }
    default:
      return true;
  }
}

function matchesReason(reason: string | undefined, filter: string): boolean {
  const text = normalizeSearch(reason ?? '');
  switch (filter) {
    case 'expired':
      return text.includes('vencid');
    case 'damaged':
      return (
        text.includes('deterior') ||
        text.includes('danad') ||
        text.includes('roto')
      );
    case 'lab':
      return text.includes('laboratorio');
    default:
      return false;
  }
}

const DISPLAY_DATE_PATTERN = /^(\d{2})\/(\d{2})\/(\d{4})$/;

function parseDisplayDate(value: string): string | null {
  const match = DISPLAY_DATE_PATTERN.exec(value.trim());
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return toISODate(date);
}

function isoToDisplay(value?: string): string {
  if (!value) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return '';
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function sanitizeDateInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function cloneFilters(filters: FiltroHistorial): FiltroHistorial {
  return {
    period: filters.period,
    from: filters.from,
    to: filters.to,
    types: [...filters.types],
    reasons: [...filters.reasons],
    users: [...filters.users],
  };
}

type Props = {
  visible: boolean;
  value: FiltroHistorial;
  resultCount: number;
  onApply: (next: FiltroHistorial) => void;
  onClose: () => void;
  /** Permite mostrar el contador en vivo mientras se edita el borrador. */
  countResults?: (next: FiltroHistorial) => number;
};

/**
 * Filtro del Historial. El scrim, el panel y el gesto de cierre los aporta
 * `Sheet`; el `Modal` mantiene el foco dentro del filtro.
 */
export function FiltroHistorialSheet({
  visible,
  value,
  resultCount,
  onApply,
  onClose,
  countResults,
}: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      presentationStyle="overFullScreen"
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.scrim} accessible={false} importantForAccessibility="no" />

        <View style={styles.panel}>
          {visible ? (
            <FiltroHistorialForm
              value={value}
              resultCount={resultCount}
              onApply={onApply}
              onClose={onClose}
              countResults={countResults}
            />
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

type FormProps = Omit<Props, 'visible'>;

function FiltroHistorialForm({
  value,
  resultCount,
  onApply,
  onClose,
  countResults,
}: FormProps) {
  const { height } = useWindowDimensions();
  const [draft, setDraft] = useState<FiltroHistorial>(() => cloneFilters(value));
  const [fromText, setFromText] = useState(() => isoToDisplay(value.from));
  const [toText, setToText] = useState(() => isoToDisplay(value.to));
  const [rangeError, setRangeError] = useState(false);
  const fromRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const toRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const effectiveDraft = useMemo<FiltroHistorial>(() => {
    if (draft.period !== 'custom') {
      return { ...draft, from: undefined, to: undefined };
    }

    const from = parseDisplayDate(fromText);
    const to = parseDisplayDate(toText);
    return { ...draft, from: from ?? undefined, to: to ?? undefined };
  }, [draft, fromText, toText]);

  const liveCount = countResults ? countResults(effectiveDraft) : resultCount;
  const activeCount = countActiveFilters(draft);
  const activeLabel = `${activeCount} ${activeCount === 1 ? 'activo' : 'activos'}`;

  const selectPeriod = (period: HistoryPeriod) => {
    setDraft((prev) => ({ ...prev, period }));
    setRangeError(false);
  };

  const toggleType = (type: MovementType) => {
    setDraft((prev) => ({
      ...prev,
      types: prev.types.includes(type)
        ? prev.types.filter((item) => item !== type)
        : [...prev.types, type],
    }));
  };

  const toggleReason = (reason: string) => {
    setDraft((prev) => ({
      ...prev,
      reasons: prev.reasons.includes(reason)
        ? prev.reasons.filter((item) => item !== reason)
        : [...prev.reasons, reason],
    }));
  };

  const toggleUser = (user: string) => {
    setDraft((prev) => ({
      ...prev,
      users: prev.users.includes(user)
        ? prev.users.filter((item) => item !== user)
        : [...prev.users, user],
    }));
  };

  const reset = () => {
    setDraft(createEmptyFilters());
    setFromText('');
    setToText('');
    setRangeError(false);
    AccessibilityInfo.announceForAccessibility('Filtros restablecidos');
  };

  const apply = () => {
    if (draft.period === 'custom') {
      const from = parseDisplayDate(fromText);
      const to = parseDisplayDate(toText);

      if (!from || !to || from > to) {
        setRangeError(true);
        AccessibilityInfo.announceForAccessibility(
          'Ingresa un rango válido (DD/MM/AAAA).'
        );
        if (!from) {
          fromRef.current?.focus();
        } else {
          toRef.current?.focus();
        }
        return;
      }

      AccessibilityInfo.announceForAccessibility(
        `${liveCount} ${liveCount === 1 ? 'resultado' : 'resultados'}`
      );
      onApply({ ...draft, from, to });
      return;
    }

    AccessibilityInfo.announceForAccessibility(
      `${liveCount} ${liveCount === 1 ? 'resultado' : 'resultados'}`
    );
    onApply({ ...draft, from: undefined, to: undefined });
  };

  const footer = (
    <>
      <Button
        label={`Aplicar filtros (${liveCount} ${
          liveCount === 1 ? 'movimiento' : 'movimientos'
        })`}
        onPress={apply}
        variant="primary"
      />
      <Button label="Restablecer" onPress={reset} variant="secondary" />
    </>
  );

  return (
    <Sheet
      title="Filtros"
      subtitle={activeLabel}
      onRequestClose={onClose}
      footer={footer}
    >
      <ScrollView
        style={{ maxHeight: Math.max(240, height * 0.9 - 280) }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Calendar size={14} color={Colors.textSecondary} />
            <Text style={styles.sectionTitle}>
              PERÍODO / FECHA DEL MOVIMIENTO
            </Text>
          </View>

          <View
            style={styles.periodGroup}
            accessibilityRole="radiogroup"
            accessibilityLabel="Período del movimiento"
          >
            <View style={styles.chips}>
              {PERIOD_OPTIONS.map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  role="radio"
                  selected={draft.period === option.value}
                  onPress={() => selectPeriod(option.value)}
                />
              ))}
            </View>

            <Pressable
              style={[
                styles.customRange,
                draft.period === 'custom' && styles.customRangeSelected,
                rangeError && styles.customRangeError,
              ]}
              onPress={() => selectPeriod('custom')}
              accessibilityRole="radio"
              accessibilityState={{ checked: draft.period === 'custom' }}
              accessibilityLabel="Rango personalizado"
            >
              <Calendar
                size={16}
                color={
                  draft.period === 'custom'
                    ? Colors.primary
                    : Colors.textSecondary
                }
              />
              <Text
                style={[
                  styles.customRangeLabel,
                  draft.period === 'custom' && styles.customRangeLabelSelected,
                ]}
              >
                Rango personalizado:
              </Text>
              <Text style={styles.customRangeAction}>Elegir fechas</Text>
              <ChevronRight size={16} color={Colors.textSecondary} />
            </Pressable>
          </View>

          {draft.period === 'custom' ? (
            <View style={styles.rangeBlock}>
              <View style={styles.rangeRow}>
                <View style={styles.rangeField}>
                  <Text style={styles.rangeFieldLabel}>Desde</Text>
                  <TextInput
                    ref={fromRef}
                    value={fromText}
                    onChangeText={(text) => {
                      setFromText(sanitizeDateInput(text));
                      setRangeError(false);
                    }}
                    placeholder="DD/MM/AAAA"
                    placeholderTextColor={Colors.textTertiary}
                    keyboardType="numbers-and-punctuation"
                    maxLength={10}
                    style={[
                      styles.rangeInput,
                      rangeError && styles.rangeInputError,
                    ]}
                    accessibilityLabel="Fecha desde, DD/MM/AAAA"
                    accessibilityHint="Ingresa la fecha inicial del rango"
                    returnKeyType="next"
                    onSubmitEditing={() => toRef.current?.focus()}
                  />
                </View>

                <View style={styles.rangeField}>
                  <Text style={styles.rangeFieldLabel}>Hasta</Text>
                  <TextInput
                    ref={toRef}
                    value={toText}
                    onChangeText={(text) => {
                      setToText(sanitizeDateInput(text));
                      setRangeError(false);
                    }}
                    placeholder="DD/MM/AAAA"
                    placeholderTextColor={Colors.textTertiary}
                    keyboardType="numbers-and-punctuation"
                    maxLength={10}
                    style={[
                      styles.rangeInput,
                      rangeError && styles.rangeInputError,
                    ]}
                    accessibilityLabel="Fecha hasta, DD/MM/AAAA"
                    accessibilityHint="Ingresa la fecha final del rango"
                    returnKeyType="done"
                  />
                </View>
              </View>

              {rangeError ? (
                <View
                  style={styles.errorRow}
                  accessible
                  accessibilityLiveRegion="polite"
                  accessibilityLabel="Ingresa un rango válido (DD/MM/AAAA)."
                >
                  <CircleAlert size={14} color={Colors.critical.text} />
                  <Text style={styles.errorText}>
                    Ingresa un rango válido (DD/MM/AAAA).
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <ArrowUpDown size={14} color={Colors.textSecondary} />
            <Text style={styles.sectionTitle}>TIPO DE MOVIMIENTO</Text>
            <Text style={styles.sectionHint}>Selección múltiple</Text>
          </View>

          <View style={styles.chips}>
            {TYPE_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                role="checkbox"
                selected={draft.types.includes(option.value)}
                onPress={() => toggleType(option.value)}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AlertTriangle size={14} color={Colors.textSecondary} />
            <Text style={styles.sectionTitle}>
              MOTIVO ESPECÍFICO (EN CASO DE BAJA)
            </Text>
          </View>

          <View style={styles.chips}>
            <Chip
              label="Todos los motivos"
              role="checkbox"
              selected={draft.reasons.length === 0}
              onPress={() => setDraft((prev) => ({ ...prev, reasons: [] }))}
            />
            {REASON_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                role="checkbox"
                selected={draft.reasons.includes(option.value)}
                onPress={() => toggleReason(option.value)}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <User size={14} color={Colors.textSecondary} />
            <Text style={styles.sectionTitle}>REGISTRADO POR</Text>
          </View>

          <View style={styles.chips}>
            <Chip
              label="Todos los responsables"
              role="checkbox"
              selected={draft.users.length === 0}
              onPress={() => setDraft((prev) => ({ ...prev, users: [] }))}
            />
            {USER_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                role="checkbox"
                selected={draft.users.includes(option.value)}
                onPress={() => toggleUser(option.value)}
              />
            ))}
          </View>
        </View>
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'transparent',
  },
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: Colors.scrim,
  },
  panel: {
    width: '100%',
    maxHeight: '90%',
  },
  content: {
    gap: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  section: { gap: Spacing.sm },
  periodGroup: { gap: Spacing.sm },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  sectionTitle: {
    flexShrink: 1,
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.textSecondary,
    letterSpacing: 0.4,
  },
  sectionHint: {
    marginLeft: 'auto',
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textSecondary,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  customRange: {
    minHeight: Spacing.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
  },
  customRangeSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryContainer,
  },
  customRangeError: { borderColor: Colors.critical.border },
  customRangeLabel: {
    flex: 1,
    fontSize: Typography.scale.body,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textSecondary,
  },
  customRangeLabelSelected: {
    color: Colors.primaryContainerText,
  },
  customRangeAction: {
    fontSize: Typography.scale.body,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.text,
  },
  rangeBlock: { gap: Spacing.sm },
  rangeRow: { flexDirection: 'row', gap: Spacing.sm },
  rangeField: { flex: 1, gap: Spacing.xs },
  rangeFieldLabel: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.textSecondary,
  },
  rangeInput: {
    minHeight: Spacing.touchTarget,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    fontSize: Typography.scale.body,
    fontFamily: Typography.fontFamilyMedium,
    color: Colors.text,
  },
  rangeInputError: { borderColor: Colors.critical.border },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.xs,
  },
  errorText: {
    flex: 1,
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyMedium,
    color: Colors.critical.text,
  },
});
