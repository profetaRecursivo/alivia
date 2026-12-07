import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  History,
  MapPin,
  Trash2,
} from 'lucide-react-native';
import {
  AppHeader,
  Badge,
  Card,
  EmptyState,
  Screen,
  ScreenHeader,
  useBlur,
} from '@/components/ui';
import { SyncBanner } from '@/components/SyncBanner';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { type Lot } from '@/lib/demo-data';
import { daysLabel, formatLongDate, formatQty } from '@/lib/format';
import { useExpiredLots, useHydrated } from '@/lib/repository';

function localDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function ExpiredLotCard({
  lot,
  onOpen,
  onDiscard,
}: {
  lot: Lot;
  onOpen: () => void;
  onDiscard: () => void;
}) {
  const expiryText = formatLongDate(localDate(lot.expiryDate));

  return (
    <Card style={styles.card}>
      <View style={styles.accentBar} />

      <View style={styles.cardBody}>
        <Pressable
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={`${lot.name}, lote ${lot.lot}, ${daysLabel(lot.daysToExpire)}, ${formatQty(lot.stock, lot.unit)}`}
          style={({ pressed }) => [pressed && styles.pressed]}
        >
          <View style={styles.topRow}>
            <Badge label={daysLabel(lot.daysToExpire)} tone="critical" />
            <Text style={styles.expiryDate}>Venció {expiryText}</Text>
          </View>

          <Text style={styles.name} numberOfLines={2}>
            {lot.name}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {lot.presentation} · {lot.laboratory}
          </Text>

          <View style={styles.metaGrid}>
            <View style={styles.metaChip}>
              <Text style={styles.metaLabel}>Lote</Text>
              <Text style={styles.metaValue}>#{lot.lot}</Text>
            </View>
            <View style={styles.metaChip}>
              <Text style={styles.metaLabel}>Por retirar</Text>
              <Text style={[styles.metaValue, styles.metaValueCritical]}>
                {formatQty(lot.stock, lot.unit)}
              </Text>
            </View>
          </View>

          <View style={styles.locationRow}>
            <MapPin size={13} color={Colors.textSecondary} />
            <Text style={styles.locationText} numberOfLines={1}>
              {lot.shelf} · {lot.level}
            </Text>
          </View>
        </Pressable>

        <View style={styles.divider} />

        <View style={styles.footerRow}>
          <Pressable
            onPress={onOpen}
            accessibilityRole="button"
            accessibilityLabel={`Ver detalle de ${lot.name}`}
            hitSlop={8}
            style={({ pressed }) => [styles.detailBtn, pressed && styles.pressed]}
          >
            <Text style={styles.detailText}>Ver detalle</Text>
            <ChevronRight size={15} color={Colors.primary} />
          </Pressable>

          <Pressable
            onPress={onDiscard}
            accessibilityRole="button"
            accessibilityLabel={`Descartar lote ${lot.lot} de ${lot.name}`}
            style={({ pressed }) => [styles.discardBtn, pressed && styles.pressed]}
          >
            <Trash2 size={15} color={Colors.white} />
            <Text style={styles.discardText}>Retirar y descartar</Text>
          </Pressable>
        </View>
      </View>
    </Card>
  );
}

/**
 * Pantalla dedicada exclusivamente a lotes vencidos con unidades disponibles.
 * Regla de negocio: nunca permite ventas; solo consulta de lote y descarte.
 */
export default function VencidosScreen() {
  const router = useRouter();
  const { show: showBlur } = useBlur();
  const expiredLots = useExpiredLots();
  const hydrated = useHydrated();

  const count = expiredLots.length;
  const badgeLabel = `${count} vencido${count === 1 ? '' : 's'}`;

  return (
    <Screen
      header={
        <>
          <AppHeader back />
          <SyncBanner />
        </>
      }
      scroll={false}
    >
      <ScreenHeader
        title="Vencidos"
        subtitle="Lotes caducados con unidades por retirar del estante"
        right={
          hydrated ? (
            <Badge
              label={badgeLabel}
              tone={count === 0 ? 'success' : 'critical'}
            />
          ) : null
        }
      />

      {hydrated && count > 0 ? (
        <View style={styles.noticeBanner}>
          <CircleAlert size={16} color={Colors.critical.text} />
          <Text style={styles.noticeText}>
            Venta bloqueada por seguridad. Retira estas unidades del estante y registra su baja.
          </Text>
        </View>
      ) : null}

      {hydrated ? (
        <FlatList
          style={styles.list}
          data={expiredLots}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <EmptyState
              icon={<CheckCircle2 size={32} color={Colors.success.text} />}
              title="Sin lotes vencidos en estante"
              description="No quedan unidades vencidas pendientes de retiro."
            />
          }
          renderItem={({ item }) => (
            <ExpiredLotCard
              lot={item}
              onOpen={() => router.push(`/detalle/${item.id}?origin=vencidos`)}
              onDiscard={() => {
                showBlur();
                router.push(`/descartar/${item.id}?origin=vencidos`);
              }}
            />
          )}
        />
      ) : (
        <View style={styles.skeletonList}>
          {[0, 1, 2].map((key) => (
            <View key={key} style={styles.skeletonCard} />
          ))}
        </View>
      )}

      {hydrated ? (
        <Pressable
          onPress={() => router.push('/historial')}
          accessibilityRole="link"
          style={styles.historyLink}
        >
          <History size={16} color={Colors.primaryContainerText} />
          <Text style={styles.historyText} numberOfLines={1}>
            Ver historial de movimientos
          </Text>
        </Pressable>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.critical.bg,
    borderWidth: 1,
    borderColor: Colors.critical.border,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
  },
  noticeText: {
    flex: 1,
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyMedium,
    color: Colors.critical.text,
    lineHeight: 16,
  },
  list: {
    flex: 1,
  },
  listContent: {
    gap: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  pressed: {
    opacity: 0.85,
  },
  card: {
    padding: 0,
    flexDirection: 'row',
    overflow: 'hidden',
    backgroundColor: Colors.surface,
  },
  accentBar: {
    width: 4,
    backgroundColor: Colors.critical.strong,
  },
  cardBody: {
    flex: 1,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  expiryDate: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyMedium,
    color: Colors.textSecondary,
  },
  name: {
    fontSize: Typography.scale.h2,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
  },
  subtitle: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  metaGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  metaChip: {
    flex: 1,
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  metaLabel: {
    fontSize: Typography.scale.micro,
    fontFamily: Typography.fontFamilyMedium,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  metaValue: {
    fontSize: Typography.scale.body,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
    marginTop: 1,
  },
  metaValueCritical: {
    color: Colors.critical.text,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  locationText: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  detailBtn: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingRight: Spacing.sm,
  },
  detailText: {
    fontSize: Typography.scale.body,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.primary,
  },
  discardBtn: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.critical.strong,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
  },
  discardText: {
    fontSize: Typography.scale.body,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.white,
  },
  skeletonList: {
    gap: Spacing.md,
  },
  skeletonCard: {
    minHeight: 150,
    borderRadius: Radius.lg,
    backgroundColor: Colors.field,
  },
  historyLink: {
    minHeight: 36,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    marginTop: Spacing.md,
  },
  historyText: {
    flexShrink: 1,
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyMedium,
    color: Colors.primaryContainerText,
  },
});
