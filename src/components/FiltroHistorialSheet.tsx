import type { MovementType } from '@/lib/demo-data';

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

