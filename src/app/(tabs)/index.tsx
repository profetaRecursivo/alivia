import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowRight, CheckCircle2, History } from "lucide-react-native";
import { Colors, Radius, Spacing, Typography } from "@/constants/theme";
import { AppHeader } from "@/components/ui/AppHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Screen } from "@/components/ui/Screen";
import { SyncBanner } from "@/components/SyncBanner";
import { useHydrated, useMetrics } from "@/lib/repository";

export default function DashboardScreen() {
  const router = useRouter();
  const metrics = useMetrics();
  const hydrated = useHydrated();
  const empty = metrics.expired === 0 && metrics.near === 0;

  const cards = [
    {
      label: "Vencidos",
      tag: "ATENCIÓN INMEDIATA",
      value: metrics.expired,
      description: "Retirar del estante hoy",
      color: Colors.critical.strong,
      background: Colors.critical.cardBg,
      route: "/por-vencer?tab=15",
    },
    {
      label: "Próximos a vencer",
      tag: "REVISAR VENCIMIENTOS",
      value: metrics.near,
      description: "Ofrecer primero al cliente (FEFO)",
      color: Colors.attention.text,
      background: Colors.attention.cardBg,
      route: "/por-vencer?tab=30",
    },
    {
      label: "Medicamentos registrados",
      tag: "STOCK VIGILADO",
      value: metrics.total,
      description: "En control continuo",
      color: Colors.textMuted,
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
      contentContainerStyle={styles.content}
    >
      {!hydrated ? (
        <View
          style={styles.content}
          accessible
          accessibilityLabel="Cargando métricas"
          accessibilityState={{ busy: true }}
        >
          {cards.map((card) => (
            <Card key={card.label} style={styles.kpi}>
              <View style={styles.skeleton} />
            </Card>
          ))}
        </View>
      ) : empty ? (
        <View style={styles.empty}>
          <EmptyState
            icon={
              <CheckCircle2 size={Spacing.lg * 2} color={Colors.success.text} />
            }
            title="¡Stock al día!"
            description="No hay medicamentos vencidos ni próximos a vencer en los estantes."
          />

          <Button
            label="Consultar stock general"
            icon={
              <ArrowRight size={Typography.scale.brand} color={Colors.white} />
            }
            onPress={() => router.push("/stock")}
          />

          <Text style={styles.note}>
            Ver los {metrics.total} medicamentos en control regular
          </Text>
        </View>
      ) : (
        <>
          <Card style={styles.banner}>
            <Text style={styles.tag}>MOSTRADOR ACTIVO</Text>

            <Text style={styles.title} accessibilityRole="header">
              Hola, esto necesita tu atención hoy
            </Text>

            <Text style={styles.description}>
              Revisa los medicamentos antes de atender al siguiente cliente.
            </Text>
          </Card>

          {cards.map((card) => (
            <Pressable
              key={card.label}
              accessibilityRole="button"
              accessibilityLabel={`${card.label}: ${card.value}. ${card.description}`}
              onPress={() => router.push(card.route)}
              style={({ pressed }) => ({
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Card
                style={{
                  ...styles.kpi,
                  backgroundColor: card.background,
                }}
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

                  <Text style={styles.description}>{card.description}</Text>
                </View>

                <View style={styles.numberBox}>
                  <Text style={[styles.number, { color: card.color }]}>
                    {card.value}
                  </Text>
                </View>
              </Card>
            </Pressable>
          ))}

          <Button
            label="Ver alertas"
            iconPosition="right"
            fullWidth
            style={styles.alertButton}
            icon={
              <ArrowRight
                size={Typography.scale.brand}
                color={Colors.white}
                style={{ transform: [{ translateY: 2 }] }}
              />
            }
            onPress={() => router.push("/por-vencer")}
          />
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

        <Text style={styles.historyText}>
          Ver historial completo de productos retirados
        </Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: Spacing.md,
  },
  banner: {
    minHeight: 143,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  tag: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  title: {
    fontSize: Typography.scale.h1,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
  },
  description: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textMuted,
  },
  kpi: {
    minHeight: 102,
    padding: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,

    // Elimina la sombra solo de las tarjetas de métricas.
    shadowColor: "transparent",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  tagRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  kpiTag: {
    flexShrink: 1,
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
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
  numberBox: {
    minWidth: 45,
    minHeight: 45,
    paddingHorizontal: Spacing.xs,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  number: {
    fontSize: Typography.scale.display,
    fontFamily: Typography.fontFamilyBold,
  },
  alertButton: {
    minHeight: 61,
  },
  history: {
    minHeight: Spacing.touchTarget,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primaryContainer,
  },
  historyText: {
    flexShrink: 1,
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyMedium,
    color: Colors.primaryContainerText,
    textAlign: "center",
  },
  empty: {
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
