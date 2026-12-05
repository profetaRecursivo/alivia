import { bandForDays, type DiscardReason, type Lot } from './demo-data';

export type ExpiryBand = '15' | '30' | '60';

export type NotificationPreferences = {
  notify15: boolean;
  notify30: boolean;
  notify60: boolean;
};

export type DashboardMetrics = {
  /** Lotes vencidos (daysToExpire < 0) que aún tienen unidades disponibles (stock > 0). */
  expired: number;
  /** Lotes próximos a vencer (0..60 días) con unidades disponibles (stock > 0). */
  near: number;
  /** Lotes críticos (0..15 días) con unidades disponibles (stock > 0). */
  critical: number;
  /** Lotes en atención (16..30 días) con unidades disponibles (stock > 0). */
  attention: number;
  /** Lotes en control regular (31..60 días) con unidades disponibles (stock > 0). */
  regular: number;
  /** Total de lotes con unidades disponibles en inventario (stock > 0). */
  total: number;
  /** Total de registros de lotes en el catálogo. */
  lots: number;
};

/** Un lote es accionable si tiene al menos 1 unidad en estante. */
export function isLotAvailable(lot: Pick<Lot, 'stock'>): boolean {
  return lot.stock > 0;
}

/** Un lote está vencido cuando su fecha de vencimiento ya pasó. */
export function isLotExpired(lot: Pick<Lot, 'daysToExpire'>): boolean {
  return lot.daysToExpire < 0;
}

/** Regla de negocio: solo se puede vender si no está vencido y tiene stock > 0. */
export function canSellLot(lot: Pick<Lot, 'stock' | 'daysToExpire'> | undefined): boolean {
  if (!lot) return false;
  return lot.stock > 0 && lot.daysToExpire >= 0;
}

/** Regla de negocio: solo se puede descartar si tiene stock > 0. */
export function canDiscardLot(lot: Pick<Lot, 'stock'> | undefined): boolean {
  if (!lot) return false;
  return lot.stock > 0;
}

/** Regla de negocio: si el lote está vencido, el motivo de descarte es obligatoriamente EXPIRED. */
export function resolveDiscardReason(
  lot: Pick<Lot, 'daysToExpire'>,
  requestedReason: DiscardReason
): DiscardReason {
  return isLotExpired(lot) ? 'EXPIRED' : requestedReason;
}

/** Lotes vencidos con existencias disponibles, ordenados por antigüedad/FEFO. */
export function filterAvailableExpiredLots(lots: Lot[]): Lot[] {
  return lots.filter((lot) => isLotExpired(lot) && isLotAvailable(lot));
}

/** Lotes próximos a vencer (0..60 días) con existencias disponibles, ordenados FEFO. */
export function filterAvailableExpiringLots(lots: Lot[], band?: ExpiryBand): Lot[] {
  return lots.filter((lot) => {
    if (!isLotAvailable(lot)) return false;
    const lotBand = bandForDays(lot.daysToExpire);
    if (!lotBand || lotBand === 'expired') return false;
    return band ? lotBand === band : true;
  });
}

/** Contadores por banda (15, 30, 60) considerando exclusivamente lotes con stock > 0. */
export function countAvailableByBand(lots: Lot[]): Record<ExpiryBand, number> {
  const result: Record<ExpiryBand, number> = { '15': 0, '30': 0, '60': 0 };
  for (const lot of lots) {
    if (!isLotAvailable(lot)) continue;
    const band = bandForDays(lot.daysToExpire);
    if (band && band !== 'expired') {
      result[band] += 1;
    }
  }
  return result;
}

/** Métricas reales del Dashboard calculadas a partir de lotes y sus existencias. */
export function computeMetrics(lots: Lot[]): DashboardMetrics {
  let expired = 0;
  let critical = 0;
  let attention = 0;
  let regular = 0;
  let total = 0;

  for (const lot of lots) {
    if (!isLotAvailable(lot)) continue;
    total += 1;
    if (lot.daysToExpire < 0) {
      expired += 1;
    } else if (lot.daysToExpire <= 15) {
      critical += 1;
    } else if (lot.daysToExpire <= 30) {
      attention += 1;
    } else if (lot.daysToExpire <= 60) {
      regular += 1;
    }
  }

  return {
    expired,
    near: critical + attention + regular,
    critical,
    attention,
    regular,
    total,
    lots: lots.length,
  };
}
