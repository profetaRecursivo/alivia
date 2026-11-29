import React, { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SuccessDialog } from '@/components/ui';
import { formatBs, formatQty } from '@/lib/format';
import { undoLast } from '@/lib/repository';

const UNDO_WINDOW_MS = 5000;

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

export default function VentaExitosaScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    name?: string;
    lot?: string;
    qty?: string;
    unit?: string;
    total?: string;
    remaining?: string;
    origin?: string;
    // Compatibilidad con el contrato viejo.
    nombre?: string;
    cantidad?: string;
  }>();

  const [canUndo, setCanUndo] = useState(true);

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility('Venta registrada');
    const timer = setTimeout(() => setCanUndo(false), UNDO_WINDOW_MS);
    return () => clearTimeout(timer);
  }, []);

  const name = params.name ?? params.nombre ?? 'Medicamento';
  const lot = params.lot ?? '';
  const unit = params.unit ?? 'unidades';
  const qty = positiveInt(params.qty ?? params.cantidad);
  const total = positiveNumber(params.total);
  const remaining = positiveInt(params.remaining);
  const origin = params.origin === 'stock' ? 'stock' : 'vencer';
  const target = origin === 'stock' ? '/stock' : '/por-vencer';

  const finish = () => {
    // Vuelve a la pantalla que abrió el sheet, sin borrar el stack.
    // `dismissAll()` dejaba Por Vencer como raíz y el gesto "atrás" salía de la app.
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
    <SuccessDialog
      title="¡Venta registrada!"
      message="La salida ha sido descontada del inventario del mostrador."
      detail={lot ? `${name} · Lote ${lot}` : name}
      summary={[
        { label: 'CANTIDAD VENDIDA', value: formatQty(qty, unit) },
        { label: 'TOTAL COBRADO', value: formatBs(total) },
      ]}
      note={`Stock restante en estante: ${formatQty(remaining, unit)}`}
      primaryLabel="Continuar atendiendo"
      onPrimary={finish}
      secondaryLabel={canUndo ? 'Deshacer (5 s)' : undefined}
      onSecondary={canUndo ? handleUndo : undefined}
      onClose={finish}
    />
  );
}
