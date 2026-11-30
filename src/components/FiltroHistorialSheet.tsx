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

