import { Colors } from '@/constants/theme';
import type { MovementType, Unit } from '@/lib/demo-data';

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

