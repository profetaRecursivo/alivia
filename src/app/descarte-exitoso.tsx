import React, { useEffect } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SuccessDialog } from '@/components/ui';
import { useUndoCountdown } from '@/hooks/use-undo-countdown';
import { formatBs, formatQty } from '@/lib/format';
import { undoLast } from '@/lib/repository';

function positiveInt(value: string | undefined): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.trunc(parsed));
}

function positiveNumber(value: string | undefined): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, parsed);
}

/**
 * Confirmación de descarte con deshacer de 5 s.
 * Recibe el contrato nuevo de `descartar/[id]` y tolera los params viejos.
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
    // Compatibilidad con el contrato viejo.
    nombre?: string;
    cantidad?: string;
    motivo?: string;
  }>();

  const secondsLeft = useUndoCountdown(5);

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility('Descarte registrado');
  }, []);

  const name = params.name ?? params.nombre ?? 'Medicamento';
  const lot = params.lot ?? '';
  const unit = params.unit ?? 'unidades';
  const qty = positiveInt(params.qty ?? params.cantidad);
  const total = positiveNumber(params.total);
  const remaining = positiveInt(params.remaining);
  const target =
    params.origin === 'stock'
      ? '/stock'
      : params.origin === 'vencidos'
        ? '/vencidos'
        : '/por-vencer';

  const finish = () => {
    router.dismissTo(target);
  };

  const handleUndo = () => {
    const restored = undoLast();
    if (!restored) {
      AccessibilityInfo.announceForAccessibility('El plazo para deshacer terminó');
    }
    finish();
  };

  return (
    <View style={{ flex: 1 }}>
      <SuccessDialog
        title="¡Descarte registrado!"
        message="El lote se retiró del estante y quedó registrado en el historial de bajas."
        detail={lot ? `${name} · Lote ${lot}` : name}
        summary={[
          { label: 'CANTIDAD DESCARTADA', value: formatQty(qty, unit) },
          { label: 'TOTAL PERDIDO', value: formatBs(total) },
        ]}
        note={`Stock restante en estante: ${formatQty(remaining, unit)}`}
        primaryLabel="Continuar atendiendo"
        onPrimary={finish}
        secondaryLabel={secondsLeft > 0 ? `Deshacer (${secondsLeft} s)` : undefined}
        onSecondary={secondsLeft > 0 ? handleUndo : undefined}
        onClose={finish}
      />
    </View>
  );
}
