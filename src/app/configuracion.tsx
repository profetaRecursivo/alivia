import React, { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CheckCircle2 } from "lucide-react-native";
import {
  Colors,
  Radius,
  Shadows,
  Spacing,
  Typography,
} from "@/constants/theme";
import { AppHeader } from "@/components/ui/AppHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { useBlur } from "@/components/ui/BlurSurface";
import { SyncBanner } from "@/components/SyncBanner";
import { APP } from "@/lib/demo-data";
import type { ExpiryBand } from "@/lib/domain";
import { syncExpirationNotifications } from "@/lib/notifications";
import { getPreference, setPreference } from "@/lib/preferences";
import { useLots } from "@/lib/repository";
import { useRouter } from "expo-router";

const rules = [
  {
    key: "notify60",
    title: "Notificar 60 días antes (Regular)",
    description:
      "Aviso temprano para coordinar cambios o devoluciones con el distribuidor.",
    color: Colors.success.text,
  },
  {
    key: "notify30",
    title: "Notificar 30 días antes (Atención)",
    description:
      "Prioriza este producto al frente del mostrador para venta oportuna.",
    color: Colors.attention.text,
  },
  {
    key: "notify15",
    title: "Notificar 15 días antes (Crítico)",
    description:
      "Alerta prioritaria para retirar del estante los productos próximos a vencer.",
    color: Colors.critical.text,
  },
] as const;

type PreferenceKey = (typeof rules)[number]["key"];
type Preferences = Record<PreferenceKey, boolean>;

const savedMessage = "Preferencias de avisos actualizadas automáticamente";

export default function ConfiguracionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const lots = useLots();
  const [preferences, setPreferences] = useState<Preferences>({
    notify60: true,
    notify30: true,
    notify15: true,
  });
  const [loaded, setLoaded] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [termsVisible, setTermsVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { show: showBlur, hide: hideBlur } = useBlur();

  useEffect(() => {
    if (!termsVisible) return;
    showBlur();
    return () => hideBlur();
  }, [termsVisible, showBlur, hideBlur]);

  useEffect(() => {
    let mounted = true;

    async function loadPreferences() {
      const [notify60, notify30, notify15] = await Promise.all([
        getPreference("notify60", true),
        getPreference("notify30", true),
        getPreference("notify15", true),
      ]);

      if (mounted) {
        setPreferences({ notify60, notify30, notify15 });
        setLoaded(true);
      }
    }

    void loadPreferences();

    return () => {
      mounted = false;
      if (timer.current !== null) {
        clearTimeout(timer.current);
      }
    };
  }, []);

  async function togglePreference(key: PreferenceKey) {
    const value = !preferences[key];

    setPreferences((previous) => ({ ...previous, [key]: value }));
    await setPreference(key, value);

    const bandMap: Record<PreferenceKey, ExpiryBand> = {
      notify15: "15",
      notify30: "30",
      notify60: "60",
    };
    void syncExpirationNotifications(lots, {
      notifyBandNow: value ? bandMap[key] : undefined,
    });

    if (timer.current !== null) {
      clearTimeout(timer.current);
    }

    setToastVisible(true);
    AccessibilityInfo.announceForAccessibility(savedMessage);

    timer.current = setTimeout(() => {
      setToastVisible(false);
      timer.current = null;
    }, 3000);
  }

  return (
    <View style={styles.root}>
      <View
        style={styles.root}
        accessibilityElementsHidden={termsVisible}
        importantForAccessibility={
          termsVisible ? "no-hide-descendants" : "auto"
        }
      >
        <Screen
          header={
            <>
              <AppHeader
                back
                right={<></>}
                onBack={() => {
                  if (router.canGoBack()) {
                    router.back();
                  } else {
                    router.replace("/");
                  }
                }}
              />
              <SyncBanner />
            </>
          }
          bottomInset={true}
          contentContainerStyle={styles.content}
        >
          <View style={styles.heading}>
            <Text style={styles.title} accessibilityRole="header">
              Configuración
            </Text>
            <Text style={styles.section}>Avisos automáticos</Text>
          </View>

          <Card style={styles.controlCard}>
            <Text style={styles.controlTitle}>Control de avisos</Text>
            <Text style={styles.description}>
              Elige con cuánto tiempo de anticipación quieres que Alivia te
              avise al celular para que no pierdas ningún producto.
            </Text>
          </Card>

          {rules.map((rule) => (
            <Pressable
              key={rule.key}
              disabled={!loaded}
              accessibilityRole="switch"
              accessibilityLabel={`${rule.title}. ${rule.description}`}
              accessibilityState={{
                checked: preferences[rule.key],
                disabled: !loaded,
              }}
              onPress={() => togglePreference(rule.key)}
              style={({ pressed }) => ({
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Card style={styles.ruleCard}>
                <View style={styles.ruleInfo}>
                  <Text style={[styles.ruleTitle, { color: rule.color }]}>
                    {rule.title}
                  </Text>
                  <Text style={styles.description}>{rule.description}</Text>
                </View>

                <View
                  pointerEvents="none"
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <Switch
                    accessible={false}
                    value={preferences[rule.key]}
                    trackColor={{
                      false: Colors.border,
                      true: Colors.primary,
                    }}
                    thumbColor={Colors.white}
                    ios_backgroundColor={Colors.border}
                  />
                </View>
              </Card>
            </Pressable>
          ))}

          <View style={styles.footer}>
            <Text style={styles.version}>
              {APP.version} · {APP.city}.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setTermsVisible(true)}
              style={({ pressed }) => [
                styles.termsButton,
                { opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Text style={styles.termsLink}>Términos y condiciones</Text>
            </Pressable>
          </View>

          {toastVisible ? (
            <View
              style={styles.toast}
              pointerEvents="none"
              accessible={false}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <CheckCircle2
                size={Typography.scale.brand}
                color={Colors.success.text}
              />
              <Text style={styles.toastText}>{savedMessage}</Text>
            </View>
          ) : null}
        </Screen>
      </View>

      <Modal
        visible={termsVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setTermsVisible(false)}
        onShow={() =>
          AccessibilityInfo.announceForAccessibility("Términos y condiciones")
        }
      >
        <View
          style={[
            styles.modalBackdrop,
            {
              paddingTop: insets.top + Spacing.lg,
              paddingBottom: insets.bottom + Spacing.lg,
            },
          ]}
          accessibilityViewIsModal
          onAccessibilityEscape={() => setTermsVisible(false)}
        >
          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalContent}
            keyboardShouldPersistTaps="handled"
          >
            <Card style={styles.modalCard}>
              <Text style={styles.modalTitle} accessibilityRole="header">
                Términos y condiciones
              </Text>
              <Text style={styles.modalBody}>
                Alivia es una herramienta de apoyo para el control de
                vencimientos. No reemplaza el criterio profesional del personal
                de farmacia.
              </Text>
              <Text style={styles.modalBody}>
                Los avisos son orientativos y se basan en las fechas
                registradas. Verificá siempre el envase antes de vender o
                descartar un producto.
              </Text>
              <Button
                label="Entendido"
                onPress={() => setTermsVisible(false)}
              />
            </Card>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  content: {
    flexGrow: 1,
    gap: Spacing.lg,
  },
  heading: {
    gap: Spacing.xs,
  },
  title: {
    fontSize: Typography.scale.h1,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
  },
  section: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyMedium,
    color: Colors.textMuted,
  },
  controlCard: {
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  controlTitle: {
    fontSize: Typography.scale.h2,
    fontFamily: Typography.fontFamilySemiBold,
    color: Colors.text,
  },
  description: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.textMuted,
  },
  ruleCard: {
    minHeight: 75,
    borderRadius: Radius.xl,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.md,
  },
  ruleInfo: {
    flex: 1,
    gap: Spacing.xs,
  },
  ruleTitle: {
    fontSize: Typography.scale.button,
    fontFamily: Typography.fontFamilySemiBold,
  },
  footer: {
    marginTop: 0,
    alignItems: "center",
  },
  version: {
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyMedium,
    color: Colors.text,
    textAlign: "center",
  },
  termsButton: {
    minHeight: Spacing.touchTarget,
    justifyContent: "center",
    paddingHorizontal: Spacing.sm,
  },
  termsLink: {
    fontSize: Typography.scale.label,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.textMuted,
    textAlign: "center",
  },
  toast: {
    marginTop: -Spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.success.bg,
  },
  toastText: {
    flex: 1,
    fontSize: Typography.scale.metadata,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.success.text,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: Colors.scrim,
    paddingHorizontal: Spacing.gutter,
    justifyContent: "center",
  },
  modalScroll: {
    flexGrow: 0,
  },
  modalContent: {
    paddingVertical: Spacing.sm,
  },
  modalCard: {
    borderRadius: Radius.xl,
    padding: Spacing.xxl,
    gap: Spacing.lg,
    ...Shadows.modal,
  },
  modalTitle: {
    fontSize: Typography.scale.modalTitle,
    fontFamily: Typography.fontFamilyBold,
    color: Colors.text,
  },
  modalBody: {
    fontSize: Typography.scale.body,
    fontFamily: Typography.fontFamilyRegular,
    color: Colors.text,
  },
});
