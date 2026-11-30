import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Boxes,
  CalendarX,
  CircleAlert,
  PackageX,
  Tag,
  X,
} from 'lucide-react-native';
import { AppHeader, Badge, Card, EmptyState, Screen } from '@/components/ui';
import { SyncBanner } from '@/components/SyncBanner';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { daysLabel, formatLongDate, formatQty } from '@/lib/format';
import { toneForDays, type Lot } from '@/lib/demo-data';
import { useLot } from '@/lib/repository';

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
  const { id } = useLocalSearchParams<{ id?: string }>();
  const lot = useLot(id);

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
            <AppHeader
              back
              onBack={goBack}
              centerBrand
              onBrandPress={() => router.navigate('/')}
            />
            <SyncBanner />
          </>
        }
        scroll={Boolean(lot)}
        contentContainerStyle={lot ? styles.content : undefined}
      >
        {lot ? (
          <DetailContent lot={lot} />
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

      <LocalTabBar />
    </View>
  );
}

function DetailContent({ lot }: { lot: Lot }) {
  const expired = lot.daysToExpire < 0;
  const noStock = lot.stock === 0;

  if (expired) {
    return (
      <>
        <ExpiredBanner />
        <TitleRow />
        <CaducadoCard lot={lot} />
        <MedicationCard lot={lot} expired noStock={noStock} />
        <SaleStatusRow />
      </>
    );
  }

  if (noStock) {
    return (
      <>
        <NoStockBanner />
        <TitleRow />
        <ExpiryBanner lot={lot} />
        <MedicationCard lot={lot} expired={false} noStock />
        <SaleStatusRow />
      </>
    );
  }

  return (
    <>
      <TitleRow />
      <ExpiryBanner lot={lot} />
      <MedicationCard lot={lot} expired={false} noStock={false} />
      <SaleStatusRow />
    </>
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

function TitleRow() {
  return (
    <View style={styles.titleRow}>
      <View style={styles.titleBlock}>
        <Text style={styles.title} accessibilityRole="header">
          Detalle del producto
        </Text>
        <Text style={styles.subtitle}>Ficha de decisión rápida</Text>
      </View>
      <Badge label="Prioridad 1" tone="info" />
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
}: {
  lot: Lot;
  expired: boolean;
  noStock: boolean;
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

      <ActionBlock expired={expired} noStock={noStock} />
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
      <Text style={styles.actionLabel}>ACCIÓN SUGERIDA</Text>

      {expired ? (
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
      ) : noStock ? (
        <>
          <Text style={styles.actionBodyMuted}>
            Vender primero este lote (FEFO) o
          </Text>
          <Text style={styles.actionBodyBold}>
            retirar del estante antes del vencimiento.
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

function SaleStatusRow() {
  return (
    <View
      style={styles.saleStatusRow}
      accessible
      accessibilityLabel="Estado de venta: Pendiente de salida."
    >
      <View style={styles.saleStatusLeft}>
        <Tag size={17} color={Colors.textMuted} />
        <Text style={styles.saleStatusLabel}>Estado de venta:</Text>
      </View>
      <View style={styles.saleStatusBadge}>
        <Badge label="Pendiente de salida" tone="attention" />
      </View>
    </View>
  );
}

function LocalTabBar() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.tabBar,
        { height: 60 + insets.bottom, paddingBottom: insets.bottom },
      ]}
    >
      <Pressable
        style={styles.tabItem}
        onPress={() => router.navigate('/')}
        accessibilityRole="tab"
        accessibilityState={{ selected: true }}
        accessibilityLabel="Vencimientos"
      >
        <View style={styles.tabIndicator} />
        <CalendarX size={24} color={Colors.primary} />
        <Text style={[styles.tabLabel, { color: Colors.primary }]}>
          Vencimientos
        </Text>
      </Pressable>

      <Pressable
        style={styles.tabItem}
        onPress={() => router.navigate('/stock')}
        accessibilityRole="tab"
        accessibilityState={{ selected: false }}
        accessibilityLabel="Stock"
      >
        <Boxes size={24} color={Colors.textTertiary} />
        <Text style={[styles.tabLabel, { color: Colors.textTertiary }]}>
          Stock
        </Text>
      </Pressable>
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

  tabBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    zIndex: 1,
  },
  tabItem: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: Spacing.two,
    paddingBottom: Spacing.one,
    gap: Spacing.one,
  },
  tabIndicator: {
    position: 'absolute',
    top: 0,
    left: '50%',
    marginLeft: -24,
    width: 48,
    height: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
  },
  tabLabel: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyBold,
    lineHeight: 15,
  },
});
