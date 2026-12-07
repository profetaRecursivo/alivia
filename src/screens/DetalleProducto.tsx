import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Check,
  CircleAlert,
  History,
  PackageX,
  Tag,
  Trash2,
  X,
} from 'lucide-react-native';
import { AppHeader, Badge, Button, Card, EmptyState, Screen } from '@/components/ui';
import { SyncBanner } from '@/components/SyncBanner';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { daysLabel, formatDate, formatLongDate, formatQty } from '@/lib/format';
import {
  toneForDays,
  type Lot,
  type Movement,
  type MovementType,
} from '@/lib/demo-data';
import { isLotAvailable, isLotExpired } from '@/lib/domain';
import { useLot, useMovement } from '@/lib/repository';

type ExpiryTone = ReturnType<typeof toneForDays>;

/**
 * `expiryDate` es una fecha ISO corta (`YYYY-MM-DD`). `new Date('YYYY-MM-DD')`
 * se interpreta como UTC y en zonas UTC negativas (Bolivia, UTC-4) devuelve el
 * día anterior. Se construye la fecha en horario local para mostrar la fecha
 * real del lote sin modificar el helper compartido de formato.
 */
function localDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

const MOVEMENT_META: Record<
  MovementType,
  { label: string; tone: 'success' | 'critical' | 'info' }
> = {
  SALE: { label: 'Venta en mostrador', tone: 'success' },
  DISCARD: { label: 'Baja / Merma', tone: 'critical' },
  ENTRY: { label: 'Ingreso / Reposición', tone: 'info' },
};

const BANNER_TONES: Record<
  ExpiryTone,
  { bg: string; border: string; strong: string; label: string }
> = {
  critical: {
    bg: Colors.critical.bg,
    border: Colors.critical.strong,
    strong: Colors.critical.strong,
    label: 'ALERTA CRÍTICA',
  },
  attention: {
    bg: Colors.attention.bg,
    border: Colors.attention.text,
    strong: Colors.attention.text,
    label: 'PRÓXIMO A VENCER',
  },
  regular: {
    bg: Colors.regular.bg,
    border: Colors.regular.text,
    strong: Colors.regular.text,
    label: 'VIGENTE',
  },
};

/**
 * INTEGRANTE 3 · Detalle del producto.
 * Pantalla informativa y data-driven: recibe el id por ruta, resuelve el lote
 * con `useLot` y muestra el estado normal, vencido o sin stock.
 * No registra ventas ni descartes: esos flujos viven en sus propias rutas.
 */
export default function DetalleProductoScreen() {
  const router = useRouter();
  const {
    id,
    origin,
    readOnly: readOnlyParam,
    movementId,
  } = useLocalSearchParams<{
    id?: string;
    origin?: string;
    readOnly?: string;
    movementId?: string;
  }>();
  const readOnly = readOnlyParam === '1';
  const movement = useMovement(movementId);
  const lot = useLot(id);
  const hasReadOnlyRecord = readOnly && Boolean(movement);
  const hasContent = Boolean(lot) || hasReadOnlyRecord;
  const safeOrigin =
    origin === 'stock' ? 'stock' : origin === 'vencidos' ? 'vencidos' : 'vencer';

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.navigate('/');
  };

  return (
    <View style={styles.root}>
      <Screen
        header={
          <>
            <AppHeader back onBack={goBack} centerBrand />
            <SyncBanner />
          </>
        }
        scroll={hasContent}
        contentContainerStyle={hasContent ? styles.content : undefined}
        bottomInset={false}
      >
        {hasContent ? (
          <DetailContent
            lot={lot}
            movement={movement}
            readOnly={readOnly}
            onSell={
              lot
                ? () => router.push(`/venta/${lot.id}?origin=${safeOrigin}`)
                : undefined
            }
            onDiscard={
              lot
                ? () => router.push(`/descartar/${lot.id}?origin=${safeOrigin}`)
                : undefined
            }
          />
        ) : (
          <View style={styles.emptyWrap}>
            <EmptyState
              icon={<PackageX size={28} color={Colors.textTertiary} />}
              title="Lote no encontrado"
              description="No se encontró el lote solicitado. Volvé a la lista y elegí un medicamento disponible."
              actionLabel="Volver al listado"
              onAction={goBack}
            />
          </View>
        )}
      </Screen>
    </View>
  );
}

function DetailContent({
  lot,
  movement,
  readOnly,
  onSell,
  onDiscard,
}: {
  lot?: Lot;
  movement?: Movement;
  readOnly: boolean;
  onSell?: () => void;
  onDiscard?: () => void;
}) {
  if (readOnly) {
    return (
      <>
        <TitleRow readOnly />
        {movement ? <HistoricalMovementCard movement={movement} /> : null}
        {lot ? (
          <>
            <ExpiryBanner lot={lot} />
            <MedicationCard
              lot={lot}
              expired={lot.daysToExpire < 0}
              noStock={lot.stock === 0}
              readOnly
            />
          </>
        ) : (
          <Card style={styles.historyOnlyCard}>
            <Text style={styles.historyOnlyTitle}>Lote ya no disponible</Text>
            <Text style={styles.historyOnlyText}>
              El lote asociado a este movimiento ya no está en el inventario. El
              registro histórico se conserva arriba y no puede modificarse.
            </Text>
          </Card>
        )}
      </>
    );
  }

  if (!lot) return null;

  const expired = isLotExpired(lot);
  const noStock = !isLotAvailable(lot);

  if (noStock) {
    return (
      <>
        <NoStockBanner />
        <TitleRow showPriority={false} />
        {expired ? <CaducadoCard lot={lot} /> : <NeutralExpiryCard lot={lot} />}
        <MedicationCard lot={lot} expired={expired} noStock />
        <SaleStatusRow expired={expired} noStock />
      </>
    );
  }

  if (expired) {
    return (
      <>
        <ExpiredBanner />
        <TitleRow showPriority={false} />
        <CaducadoCard lot={lot} />
        <MedicationCard lot={lot} expired noStock={false} />
        <SaleStatusRow expired noStock={false} />
        {onDiscard ? <PressableDiscardButton onPress={onDiscard} /> : null}
      </>
    );
  }

  return (
    <>
      <TitleRow showPriority={lot.daysToExpire <= 15} />
      <ExpiryBanner lot={lot} />
      <MedicationCard lot={lot} expired={false} noStock={false} />
      <SaleStatusRow expired={false} noStock={false} />
      <View style={styles.actionsRow}>
        <Button
          label="Vender"
          onPress={onSell}
          variant="primary"
          icon={<Check size={16} color={Colors.white} />}
          style={styles.actionFlex}
        />
        <Button
          label="Descartar"
          onPress={onDiscard}
          variant="secondary"
          icon={<X size={16} color={Colors.textSecondary} />}
          style={styles.actionFlex}
        />
      </View>
    </>
  );
}

function PressableDiscardButton({ onPress }: { onPress: () => void }) {
  return (
    <Button
      label="Retirar y descartar"
      onPress={onPress}
      variant="primary"
      icon={<Trash2 size={16} color={Colors.white} />}
      style={styles.expiredDiscardBtn}
    />
  );
}

function ExpiryBanner({ lot }: { lot: Lot }) {
  const tone = toneForDays(lot.daysToExpire);
  const palette = BANNER_TONES[tone];
  const days = daysLabel(lot.daysToExpire);
  const date = formatLongDate(localDate(lot.expiryDate));

  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${palette.label}. ${days}. Vence el ${date}.`}
    >
      <View style={[styles.bannerIcon, { backgroundColor: palette.strong }]}>
        <CircleAlert size={28} color={Colors.white} />
      </View>
      <View style={styles.bannerBody}>
        <Text style={[styles.bannerLabel, { color: palette.strong }]}>
          {palette.label}
        </Text>
        <Text style={styles.bannerTitle}>{days}</Text>
        <Text style={styles.bannerDate}>Vence el {date}</Text>
      </View>
    </View>
  );
}

function ExpiredBanner() {
  return (
    <View
      style={styles.expiredBanner}
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel="LOTE VENCIDO: Venta bloqueada por seguridad. Debe ser retirado y descartado del estante."
    >
      <Text style={styles.expiredBannerTitle}>
        LOTE VENCIDO: Venta bloqueada por seguridad.
      </Text>
      <Text style={styles.expiredBannerBody}>
        Debe ser retirado y descartado del estante.
      </Text>
    </View>
  );
}

function NoStockBanner() {
  return (
    <View
      style={styles.noStockBanner}
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel="STOCK AGOTADO: 0 unidades en estante."
    >
      <View style={styles.noStockIcon}>
        <CircleAlert size={12} color={Colors.white} />
      </View>
      <Text style={styles.noStockText}>
        STOCK AGOTADO: 0 unidades en estante.
      </Text>
    </View>
  );
}

function NeutralExpiryCard({ lot }: { lot: Lot }) {
  const date = formatLongDate(localDate(lot.expiryDate));
  return (
    <Card style={styles.neutralExpiryCard}>
      <Text style={styles.sectionLabel}>VENCIMIENTO REGISTRADO</Text>
      <Text style={styles.bannerDate}>Fecha de vencimiento del lote: {date}</Text>
    </Card>
  );
}

function TitleRow({
  showPriority = false,
  readOnly = false,
}: {
  showPriority?: boolean;
  readOnly?: boolean;
}) {
  return (
    <View style={styles.titleRow}>
      <View style={styles.titleBlock}>
        <Text style={styles.title} accessibilityRole="header">
          {readOnly ? 'Detalle del registro' : 'Detalle del producto'}
        </Text>
        <Text style={styles.subtitle}>
          {readOnly ? 'Consulta de solo lectura' : 'Ficha de decisión rápida'}
        </Text>
      </View>
      {readOnly ? (
        <Badge label="Historial" tone="neutral" />
      ) : showPriority ? (
        <Badge label="Prioridad 1" tone="info" />
      ) : null}
    </View>
  );
}

function HistoricalMovementCard({ movement }: { movement: Movement }) {
  const meta = MOVEMENT_META[movement.type];
  const sign = movement.type === 'ENTRY' ? '+' : '-';

  return (
    <Card style={styles.historyCard}>
      <View style={styles.historyHeader}>
        <View style={styles.historyLabelRow}>
          <History size={16} color={Colors.primary} />
          <Text style={styles.sectionLabel}>REGISTRO HISTÓRICO</Text>
        </View>
        <Badge label="Solo lectura" tone="neutral" />
      </View>

      <View style={styles.historyTypeRow}>
        <Badge label={meta.label} tone={meta.tone} />
        <Text style={styles.historyQty}>
          {sign}
          {formatQty(movement.quantity, movement.unit)}
        </Text>
      </View>

      <HistoryRow label="Producto" value={movement.productName} />
      <HistoryRow label="Lote" value={`#${movement.lotCode}`} />
      <HistoryRow label="Fecha" value={formatDate(movement.date)} />
      <HistoryRow label="Responsable" value={movement.user} />
      {movement.reason ? (
        <HistoryRow label="Motivo" value={movement.reason} />
      ) : null}

      <Text style={styles.historyNote}>
        Consulta de solo lectura. Las ventas y los descartes se gestionan desde
        Vencimientos o Stock.
      </Text>
    </Card>
  );
}

function HistoryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.historyRow}>
      <Text style={styles.historyKey}>{label}</Text>
      <Text style={styles.historyValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

function CaducadoCard({ lot }: { lot: Lot }) {
  return (
    <Card style={styles.caducadoCard}>
      <View style={styles.caducadoIcon}>
        <View style={styles.caducadoIconCircle}>
          <X size={16} color={Colors.text} />
        </View>
      </View>
      <View style={styles.caducadoBody}>
        <Text style={styles.caducadoLabel}>CADUCADO</Text>
        <Text style={styles.caducadoTitle}>Producto vencido</Text>
        <Text style={styles.caducadoDate}>
          Fecha límite: {formatLongDate(localDate(lot.expiryDate))}
        </Text>
      </View>
    </Card>
  );
}

function MedicationCard({
  lot,
  expired,
  noStock,
  readOnly = false,
}: {
  lot: Lot;
  expired: boolean;
  noStock: boolean;
  readOnly?: boolean;
}) {
  return (
    <Card style={styles.medicationCard}>
      <Text style={styles.sectionLabel}>MEDICAMENTO</Text>
      <Text style={styles.medicationName}>{lot.name}</Text>
      <Text style={styles.medicationDescription}>{lot.description}</Text>

      <View style={styles.statsRow}>
        <StatBox
          label="Cantidad en estante"
          value={formatQty(lot.stock, lot.unit)}
          valueColor={
            !expired && noStock ? Colors.attention.text : undefined
          }
        />
        <StatBox label="Número de lote" value={`#${lot.lot}`} />
      </View>

      {readOnly ? null : (
        <ActionBlock expired={expired} noStock={noStock} />
      )}
    </Card>
  );
}

function StatBox({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View
      style={styles.statBox}
      accessible
      accessibilityLabel={`${label}: ${value}`}
    >
      <Text style={styles.statLabel}>{label}</Text>
      <Text
        style={[styles.statValue, valueColor ? { color: valueColor } : null]}
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  );
}

function ActionBlock({
  expired,
  noStock,
}: {
  expired: boolean;
  noStock: boolean;
}) {
  return (
    <View style={styles.actionBlock}>
      <Text style={styles.actionLabel}>
        {noStock ? 'ESTADO DEL LOTE' : 'ACCIÓN SUGERIDA'}
      </Text>

      {noStock ? (
        <Text style={styles.actionBodyMuted}>
          Sin unidades disponibles. Este lote ya fue vendido o retirado del estante.
        </Text>
      ) : expired ? (
        <>
          <View style={styles.actionExpiredRow}>
            <X size={14} color={Colors.critical.strong} />
            <Text style={styles.actionExpiredText}>
              Venta bloqueada (Vencido)
            </Text>
          </View>
          <Text style={styles.actionBodyBold}>
            Retirar del estante y descartar el lote.
          </Text>
        </>
      ) : (
        <Text style={styles.actionBodyBold}>
          Vender primero este lote (FEFO) o retirar del estante antes del
          vencimiento.
        </Text>
      )}
    </View>
  );
}

function SaleStatusRow({
  expired,
  noStock,
}: {
  expired: boolean;
  noStock: boolean;
}) {
  const status = noStock
    ? { label: 'Sin existencias', tone: 'neutral' as const }
    : expired
      ? { label: 'Bloqueado para venta', tone: 'critical' as const }
      : { label: 'Pendiente de salida', tone: 'attention' as const };

  return (
    <View
      style={styles.saleStatusRow}
      accessible
      accessibilityLabel={`Estado de venta: ${status.label}.`}
    >
      <View style={styles.saleStatusLeft}>
        <Tag size={17} color={Colors.textMuted} />
        <Text style={styles.saleStatusLabel}>Estado de venta:</Text>
      </View>
      <View style={styles.saleStatusBadge}>
        <Badge label={status.label} tone={status.tone} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  content: {
    gap: Spacing.md,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
  },

  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderWidth: 1,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.lg,
  },
  bannerIcon: {
    width: 52,
    height: 52,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerBody: {
    flex: 1,
    gap: Spacing.half,
  },
  bannerLabel: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyBold,
    letterSpacing: 0.4,
  },
  bannerTitle: {
    fontSize: Typography.scale.h2,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
    lineHeight: 20,
  },
  bannerDate: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textMuted,
    lineHeight: 15,
  },

  expiredBanner: {
    backgroundColor: Colors.critical.bg,
    borderWidth: 1,
    borderColor: Colors.critical.strong,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    gap: Spacing.half,
  },
  expiredBannerTitle: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.critical.strong,
    lineHeight: 15,
  },
  expiredBannerBody: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.critical.strong,
    lineHeight: 15,
  },

  noStockBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.attention.softBg,
    borderWidth: 1,
    borderColor: Colors.attention.text,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  noStockIcon: {
    width: 18,
    height: 18,
    borderRadius: Radius.pill,
    backgroundColor: Colors.attention.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noStockText: {
    flex: 1,
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.attention.text,
    lineHeight: 15,
  },

  neutralExpiryCard: {
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.half,
    backgroundColor: Colors.surfaceMuted,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    fontSize: Typography.scale.h1,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
    lineHeight: 28,
  },
  subtitle: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textMuted,
    lineHeight: 15,
    marginTop: 2,
  },

  caducadoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.canvas,
    borderColor: Colors.textMuted,
    borderRadius: Radius.xl,
    shadowOpacity: 0,
    elevation: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
  },
  caducadoIcon: {
    width: 52,
    height: 52,
    borderRadius: Radius.lg,
    backgroundColor: Colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caducadoIconCircle: {
    width: 28,
    height: 28,
    borderRadius: Radius.pill,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caducadoBody: {
    flex: 1,
    gap: Spacing.half,
  },
  caducadoLabel: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.critical.strong,
    letterSpacing: 0.4,
  },
  caducadoTitle: {
    fontSize: Typography.scale.h2,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
    lineHeight: 20,
  },
  caducadoDate: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textMuted,
    lineHeight: 15,
  },

  medicationCard: {
    borderRadius: Radius.xl,
    shadowOpacity: 0,
    elevation: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
  },
  sectionLabel: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.textMuted,
    letterSpacing: 0.4,
  },
  medicationName: {
    fontSize: Typography.scale.h1,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
    marginTop: Spacing.half,
    lineHeight: 28,
  },
  medicationDescription: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textMuted,
    marginTop: Spacing.half,
    marginBottom: Spacing.md,
    lineHeight: 15,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  statBox: {
    flex: 1,
    minHeight: 58,
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.half,
  },
  statLabel: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textMuted,
  },
  statValue: {
    fontSize: Typography.scale.h2,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
    lineHeight: 20,
  },

  actionBlock: {
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.regular.text,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    gap: Spacing.one,
  },
  actionLabel: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.primary,
    letterSpacing: 0.4,
  },
  actionBodyBold: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
    lineHeight: 18,
  },
  actionBodyMuted: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textMuted,
    lineHeight: 18,
  },
  actionExpiredRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  actionExpiredText: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.critical.strong,
    lineHeight: 18,
  },

  saleStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    minHeight: 48,
  },
  saleStatusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexShrink: 1,
  },
  saleStatusBadge: {
    alignSelf: 'center',
  },
  saleStatusLabel: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textMuted,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  actionFlex: {
    flex: 1,
  },
  expiredDiscardBtn: {
    backgroundColor: Colors.critical.strong,
    marginTop: Spacing.xs,
  },
  historyCard: {
    gap: Spacing.sm,
    borderRadius: Radius.xl,
    shadowOpacity: 0,
    elevation: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  historyLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  historyTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
  historyQty: {
    fontSize: Typography.scale.h2,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingVertical: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  historyKey: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textMuted,
  },
  historyValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.text,
  },
  historyNote: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textMuted,
    lineHeight: 16,
    paddingTop: Spacing.xs,
  },
  historyOnlyCard: {
    gap: Spacing.xs,
    borderRadius: Radius.xl,
  },
  historyOnlyTitle: {
    fontSize: Typography.scale.h2,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
  },
  historyOnlyText: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textMuted,
    lineHeight: 18,
  },
});
