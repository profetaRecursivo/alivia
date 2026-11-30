import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SuccessDialog } from '@/components/ui';
import { formatBs, formatQty } from '@/lib/format';
import { undoLast } from '@/lib/repository';

const UNDO_WINDOW_MS = 5000;

/**
 * POPUP · Descarte exitoso.
 * El contenedor, el scrim y el diálogo son compartidos (`SuccessDialog`).
 * Los params llegan desde `descartar/[id]` con el contrato del bloque 4.
 */
export default function DescarteExitosoScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    name?: string;
    lot?: string;
    qty?: string;
    unit?: string;
    total?: string;
    remaining?: string;
    reason?: string;
    origin?: string;
  }>();

  const [canUndo, setCanUndo] = useState(true);
  const announced = useRef(false);

  const name = params.name?.trim() || 'Medicamento';
  const lot = params.lot?.trim() || 'sin lote';
  const unit = params.unit?.trim() || 'unidades';
  const reason = params.reason?.trim() || 'No especificado';
  const qty = toSafeNumber(params.qty);
  const total = toSafeNumber(params.total);
  const remaining = toSafeNumber(params.remaining);
  const origin = params.origin === 'stock' ? 'stock' : 'vencer';

  useEffect(() => {
    if (announced.current) return;
    announced.current = true;
    AccessibilityInfo.announceForAccessibility(
      `Descarte registrado. ${name}, lote ${lot}.`
    );
  }, [lot, name]);

  useEffect(() => {
    const timer = setTimeout(() => setCanUndo(false), UNDO_WINDOW_MS);
    return () => clearTimeout(timer);
  }, []);

  const summary = useMemo(
    () => [
      { label: 'CANTIDAD DESCARTADA', value: formatQty(qty, unit) },
      { label: 'TOTAL PÉRDIDA', value: formatBs(total) },
    ],
    [qty, total, unit]
  );

  const note = `Motivo: ${reason} · Stock restante: ${formatQty(remaining, unit)}`;

  const goToOrigin = () => {
    router.dismissAll();
    router.push(origin === 'stock' ? '/stock' : '/por-vencer');
  };

  const handleUndo = () => {
    if (!canUndo) return;
    const undone = undoLast();
    if (undone) {
      AccessibilityInfo.announceForAccessibility('Descarte deshecho');
    }
    goToOrigin();
  };

  return (
    <View style={styles.root} accessibilityViewIsModal>
      <SuccessDialog
        title="¡Descarte registrado!"
        message="La salida ha sido descontada del inventario del mostrador."
        detail={`${name} · Lote ${lot}`}
        summary={summary}
        note={note}
        primaryLabel="Continuar atendiendo"
        onPrimary={goToOrigin}
        secondaryLabel={canUndo ? 'Deshacer (5 s)' : undefined}
        onSecondary={canUndo ? handleUndo : undefined}
        onClose={goToOrigin}
      />
    </View>
  );
}

function toSafeNumber(value: string | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
