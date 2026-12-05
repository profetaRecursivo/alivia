import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { DEMO_LOTS } = require('/tmp/alivia-tests/demo-data.js');
const {
  canDiscardLot,
  canSellLot,
  computeMetrics,
  countAvailableByBand,
  filterAvailableExpiredLots,
  filterAvailableExpiringLots,
  resolveDiscardReason,
} = require('/tmp/alivia-tests/domain.js');

function makeLot(overrides) {
  return {
    name: 'Amoxicilina 500 mg',
    description: 'Antibiótico',
    form: 'Comprimidos',
    presentation: 'Caja',
    laboratory: 'Lab. IFA',
    unit: 'comprimidos',
    price: 10,
    expiryDate: '2026-12-31',
    shelf: 'Estante A',
    level: 'N1',
    ...overrides,
  };
}

test('opera por lote y no confunde medicamento con lote', () => {
  const lots = [
    makeLot({ id: 'lote-a', lot: 'LOTE-A', daysToExpire: -2, stock: 10 }),
    makeLot({ id: 'lote-b', lot: 'LOTE-B', daysToExpire: 10, stock: 5 }),
    makeLot({ id: 'lote-c', lot: 'LOTE-C', daysToExpire: 90, stock: 0 }),
  ];

  const metrics = computeMetrics(lots);
  assert.equal(metrics.expired, 1);
  assert.equal(metrics.critical, 1);
  assert.equal(metrics.near, 1);
  assert.equal(metrics.total, 2);

  assert.deepEqual(
    filterAvailableExpiredLots(lots).map((l) => l.id),
    ['lote-a']
  );
  assert.deepEqual(
    filterAvailableExpiringLots(lots, '15').map((l) => l.id),
    ['lote-b']
  );
});

test('lotes sin stock (vendidos o descartados completamente) no aparecen en Por Vencer ni Vencidos', () => {
  const lots = [
    makeLot({ id: 'sold-out', lot: 'S-1', daysToExpire: 5, stock: 0 }),
    makeLot({ id: 'discarded-out', lot: 'D-1', daysToExpire: -5, stock: 0 }),
    makeLot({ id: 'partial', lot: 'P-1', daysToExpire: 12, stock: 3 }),
  ];

  const counts = countAvailableByBand(lots);
  assert.equal(counts['15'], 1);
  assert.equal(counts['30'], 0);
  assert.equal(counts['60'], 0);

  assert.deepEqual(
    filterAvailableExpiringLots(lots, '15').map((l) => l.id),
    ['partial']
  );
  assert.deepEqual(filterAvailableExpiredLots(lots), []);
});

test('lote vencido con unidades bloquea venta y permite descarte', () => {
  const expiredWithStock = makeLot({ id: 'exp', lot: 'E-1', daysToExpire: -1, stock: 4 });
  const expiredNoStock = makeLot({ id: 'exp-empty', lot: 'E-2', daysToExpire: -1, stock: 0 });
  const validWithStock = makeLot({ id: 'ok', lot: 'O-1', daysToExpire: 15, stock: 4 });

  assert.equal(canSellLot(expiredWithStock), false);
  assert.equal(canDiscardLot(expiredWithStock), true);

  assert.equal(canSellLot(expiredNoStock), false);
  assert.equal(canDiscardLot(expiredNoStock), false);

  assert.equal(canSellLot(validWithStock), true);
  assert.equal(canDiscardLot(validWithStock), true);
});

test('DEMO_LOTS excluye test-000 (stock 0) de las métricas críticas y de Por Vencer 15d', () => {
  const metrics = computeMetrics(DEMO_LOTS);
  const band15 = filterAvailableExpiringLots(DEMO_LOTS, '15');
  const expired = filterAvailableExpiredLots(DEMO_LOTS);

  assert.equal(band15.some((l) => l.id === 'test-000'), false);
  assert.equal(metrics.critical, band15.length);
  assert.equal(metrics.expired, expired.length);
  assert.equal(expired.every((l) => l.daysToExpire < 0 && l.stock > 0), true);
});

test('lote vencido fuerza motivo EXPIRED y lote vigente respeta motivo elegido', () => {
  const expiredLot = makeLot({ id: 'exp', lot: 'E-1', daysToExpire: -3, stock: 5 });
  const validLot = makeLot({ id: 'ok', lot: 'O-1', daysToExpire: 10, stock: 5 });

  assert.equal(resolveDiscardReason(expiredLot, 'RETURN_TO_SUPPLIER'), 'EXPIRED');
  assert.equal(resolveDiscardReason(expiredLot, 'DAMAGED_DETERIORATED'), 'EXPIRED');
  assert.equal(resolveDiscardReason(validLot, 'RETURN_TO_SUPPLIER'), 'RETURN_TO_SUPPLIER');
  assert.equal(resolveDiscardReason(validLot, 'DAMAGED_DETERIORATED'), 'DAMAGED_DETERIORATED');
});
