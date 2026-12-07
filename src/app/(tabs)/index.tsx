import React, { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useRouter, type Href } from "expo-router";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  History,
} from "lucide-react-native";
import { Colors, Radius, Spacing, Typography } from "@/constants/theme";
import { AppHeader } from "@/components/ui/AppHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Screen } from "@/components/ui/Screen";
import { SyncBanner } from "@/components/SyncBanner";
import { useHydrated, useMetrics } from "@/lib/repository";
import { setStockReturnRoute } from "@/lib/tab-history";

export default function DashboardScreen() {
  const router = useRouter();
  const { height, fontScale } = useWindowDimensions();
  const compact = height < 760 || fontScale > 1.1;
  const openCard = (route: Href) => {
    if (route === "/stock") setStockReturnRoute("/");
    router.push(route);
  };
  const metrics = useMetrics();
  const hydrated = useHydrated();
  const empty = metrics.expired === 0 && metrics.near === 0;
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  const [focusedCard, setFocusedCard] = useState<string | null>(null);

  const cards = [
    {
      label: "Vencidos",
      tag: "ATENCIÓN INMEDIATA",
      value: metrics.expired,
      description: "Retirar del estante hoy",
      color: Colors.critical.strong,
      background: Colors.critical.cardBg,
      route: "/vencidos",
    },
    {
      label: "Próximos a vencer",
      tag: "CRÍTICOS ≤ 15 DÍAS",
      value: metrics.critical,
      description: "Ofrecer primero al cliente (FEFO)",
      color: Colors.attention.text,
      background: Colors.attention.cardBg,
      route: "/por-vencer?tab=15",
    },
    {
      label: "Medicamentos registrados",
      tag: "STOCK VIGILADO",
      value: metrics.total,
      description: "Lotes con existencias en control",
      color: Colors.primary,
      background: Colors.field,
      route: "/stock",
    },
  ] as const;

  return (
    <Screen
      header={
        <>
          <AppHeader centerBrand />
          <SyncBanner />
        </>
      }
      scroll={compact}
      bottomInset={compact}
      contentContainerStyle={compact ? styles.scrollContent : undefined}
    >
      <View style={[styles.container, compact && styles.containerCompact]}>
        {!hydrated ? (
          <View
            style={[styles.cardsGroup, compact && styles.cardsGroupCompact]}
            accessible
            accessibilityLabel="Cargando métricas"
            accessibilityState={{ busy: true }}
          >
            {cards.map((card) => (
              <Card
                key={card.label}
                style={[styles.kpi, compact && styles.kpiCompact]}
              >
                <View style={styles.skeleton} />
              </Card>
            ))}
          </View>
        ) : empty ? (
          <View style={styles.emptyWrap}>
            <EmptyState
              icon={
                <CheckCircle2
                  size={Spacing.lg * 2}
                  color={Colors.success.text}
                />
              }
              title="¡Stock al día!"
              description="No hay medicamentos vencidos ni próximos a vencer en los estantes."
            />

            <Button
              label="Consultar stock general"
              icon={
                <ArrowRight
                  size={Typography.scale.brand}
                  color={Colors.white}
                />
              }
              onPress={() => openCard("/stock")}
            />

            <Text style={styles.note}>
              Ver los {metrics.total} lotes en control regular
            </Text>
          </View>
        ) : (
          <>
            <Card style={styles.banner}>
              <Text style={styles.tag}>MOSTRADOR ACTIVO</Text>

              <Text style={styles.title} accessibilityRole="header">
                Hola, esto necesita tu atención hoy
              </Text>

              <Text style={styles.subtitle}>
                Revisa los medicamentos antes de atender al siguiente cliente.
              </Text>
            </Card>

            <View
              style={[styles.cardsGroup, compact && styles.cardsGroupCompact]}
            >
              {cards.map((card) => (
                <Pressable
                  key={card.label}
                  accessibilityRole="button"
                  accessibilityLabel={`${card.label}: ${card.value}. ${card.description}`}
                  onPress={() => openCard(card.route)}
                  onHoverIn={() => setHoveredCard(card.label)}
                  onHoverOut={() => setHoveredCard(null)}
                  onFocus={() => setFocusedCard(card.label)}
                  onBlur={() => setFocusedCard(null)}
                  style={({ pressed }) => [
                    styles.cardPress,
                    compact && styles.cardPressCompact,
                    {
                      opacity: pressed
                        ? 0.75
                        : hoveredCard === card.label
                          ? 0.75
                          : 1,
                    },
                    focusedCard === card.label && styles.cardFocused,
                  ]}
                >
                  <Card
                    style={[
                      styles.kpi,
                      compact && styles.kpiCompact,
                      { backgroundColor: card.background },
                    ]}
                    accent={card.color}
                  >
                    <View style={styles.kpiInfo}>
                      <View style={styles.tagRow}>
                        <View
                          accessibilityElementsHidden
                          importantForAccessibility="no-hide-descendants"
                        >
                          <View
                            style={[
                              styles.alertIcon,
                              { backgroundColor: card.color },
                            ]}
                          >
                            <Text style={styles.alertIconText}>!</Text>
                          </View>
                        </View>

                        <Text style={[styles.kpiTag, { color: card.color }]}>
                          {card.tag}
                        </Text>
                      </View>

                      <Text style={styles.label}>{card.label}</Text>

                      <Text style={styles.description} numberOfLines={2}>
                        {card.description}
                      </Text>
                    </View>

                    <View style={styles.numberBox}>
                      <Text style={[styles.number, { color: card.color }]}>
                        {card.value}
                      </Text>
                    </View>
                  </Card>
                </Pressable>
              ))}
            </View>
          </>
        )}

        <Pressable
          accessibilityRole="link"
          onPress={() => router.push("/historial")}
          style={({ pressed }) => [
            styles.history,
            { opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <History
            size={Typography.scale.h2}
            color={Colors.primaryContainerText}
          />

          <Text style={styles.historyText}>Ver historial de movimientos</Text>

          <ChevronRight
            size={Typography.scale.h2}
            color={Colors.primaryContainerText}
          />
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },
  container: {
    flex: 1,
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  containerCompact: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: "auto",
    justifyContent: "flex-start",
  },
  banner: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.xs,
  },
  tag: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.primary,
    letterSpacing: 0.6,
  },
  title: {
    fontSize: Typography.scale.display,
    lineHeight: 34,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
  },
  subtitle: {
    fontSize: Typography.scale.body,
    lineHeight: 18,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textMuted,
  },
  cardsGroup: {
    flex: 1,
    gap: Spacing.md,
    justifyContent: "space-between",
  },
  cardsGroupCompact: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: "auto",
    justifyContent: "flex-start",
  },
  cardPress: {
    flex: 1,
    borderRadius: Radius.lg,
    borderWidth: 2,
    borderColor: "transparent",
  },
  cardPressCompact: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: "auto",
  },
  cardFocused: {
    borderColor: Colors.primary,
  },
  kpi: {
    flex: 1,
    minHeight: 92,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    shadowColor: "transparent",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  kpiCompact: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: "auto",
  },
  tagRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  kpiTag: {
    flexShrink: 1,
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyBold,
    letterSpacing: 0.3,
  },
  kpiInfo: {
    flex: 1,
    gap: Spacing.xs,
  },
  label: {
    fontSize: Typography.scale.brand,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
  },
  description: {
    fontSize: Typography.scale.body,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textMuted,
  },
  numberBox: {
    minWidth: 64,
    minHeight: 60,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  number: {
    fontSize: 32,
    lineHeight: 36,
    fontFamily: Typography.fontFamilyBold,
  },
  history: {
    minHeight: Spacing.touchTarget,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primaryContainer,
  },
  historyText: {
    flex: 1,
    fontSize: Typography.scale.button,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.primaryContainerText,
    textAlign: "center",
  },
  emptyWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: Spacing.lg,
  },
  note: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textMuted,
    textAlign: "center",
  },
  skeleton: {
    flex: 1,
    height: Spacing.touchTarget,
    borderRadius: Radius.lg,
    backgroundColor: Colors.field,
  },
  alertIcon: {
    width: Typography.scale.brand,
    height: Typography.scale.brand,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  alertIconText: {
    color: Colors.white,
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyBold,
    lineHeight: Typography.scale.brand,
    textAlign: "center",
    includeFontPadding: false,
  },
});
