import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  AndroidImportance,
  SchedulableTriggerInputTypes,
} from 'expo-notifications';
import type { Lot } from './demo-data';
import { filterAvailableExpiringLots, type ExpiryBand, type NotificationPreferences } from './domain';
import { getPreference } from './preferences';

const CHANNEL_ID = 'alivia-vencimientos';

const BAND_THRESHOLD_DAYS: Record<ExpiryBand, number> = {
  '15': 15,
  '30': 30,
  '60': 60,
};

const BAND_LABEL: Record<ExpiryBand, string> = {
  '15': 'Crítico (≤ 15 días)',
  '30': 'Atención (≤ 30 días)',
  '60': 'Regular (≤ 60 días)',
};

let handlerConfigured = false;
let sessionNotified = false;

export function configureNotificationHandler(): void {
  if (handlerConfigured || Platform.OS === 'web') return;
  handlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function ensureNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  configureNotificationHandler();

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Alertas de vencimiento',
        importance: AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#1B5E7B',
      });
    }

    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;

    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

export async function loadNotificationPreferences(): Promise<NotificationPreferences> {
  const [notify15, notify30, notify60] = await Promise.all([
    getPreference('notify15', true),
    getPreference('notify30', true),
    getPreference('notify60', true),
  ]);
  return { notify15, notify30, notify60 };
}

function parseLocalIsoDate(isoDate: string): Date | null {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  const [year, month, day] = parts;
  return new Date(year, month - 1, day, 9, 0, 0, 0);
}

/**
 * Calcula la fecha/hora exacta (09:00 AM local) en que un lote alcanza
 * el umbral de `thresholdDays` días antes de su vencimiento.
 */
function triggerDateForThreshold(expiryDate: string, thresholdDays: number): Date | null {
  const expiry = parseLocalIsoDate(expiryDate);
  if (!expiry) return null;
  const trigger = new Date(expiry);
  trigger.setDate(trigger.getDate() - thresholdDays);
  return trigger;
}

function isBandEnabled(band: ExpiryBand, prefs: NotificationPreferences): boolean {
  if (band === '15') return prefs.notify15;
  if (band === '30') return prefs.notify30;
  return prefs.notify60;
}

async function sendImmediateBandSummary(band: ExpiryBand, matchingLots: Lot[]): Promise<void> {
  if (matchingLots.length === 0) return;
  const first = matchingLots[0];
  const extra =
    matchingLots.length > 1
      ? ` y ${matchingLots.length - 1} lote${matchingLots.length - 1 === 1 ? '' : 's'} más`
      : '';

  await Notifications.scheduleNotificationAsync({
    content: {
      title: `Alivia · ${BAND_LABEL[band]}`,
      body: `${first.name} (Lote ${first.lot})${extra} requiere atención en mostrador.`,
      data: { route: `/por-vencer?tab=${band}` },
    },
    trigger: null,
  });
}

export type SyncNotificationsOptions = {
  /** Envía un aviso inmediato para la banda recién activada si tiene lotes activos. */
  notifyBandNow?: ExpiryBand;
  /** Si es true, envía resumen al iniciar sesión si aún no se notificó en esta sesión. */
  notifyOnStartup?: boolean;
};

/**
 * Sincroniza las notificaciones locales programadas con los lotes disponibles (stock > 0)
 * y los switches de configuración (15, 30, 60 días).
 */
export async function syncExpirationNotifications(
  lots: Lot[],
  options: SyncNotificationsOptions = {}
): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  const granted = await ensureNotificationPermissions();
  if (!granted) return false;

  const prefs = await loadNotificationPreferences();

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();

    const now = Date.now();
    const bands: ExpiryBand[] = ['15', '30', '60'];

    for (const band of bands) {
      if (!isBandEnabled(band, prefs)) continue;

      const thresholdDays = BAND_THRESHOLD_DAYS[band];

      // 1. Programar notificaciones futuras para cada lote con stock > 0 cuando alcance el umbral
      for (const lot of lots) {
        if (lot.stock <= 0 || lot.daysToExpire < 0) continue;
        const triggerDate = triggerDateForThreshold(lot.expiryDate, thresholdDays);
        if (!triggerDate || triggerDate.getTime() <= now) continue;

        await Notifications.scheduleNotificationAsync({
          content: {
            title: `Alivia · Vence en ${thresholdDays} días`,
            body: `${lot.name} (Lote ${lot.lot}) · ${lot.stock} ${lot.unit} disponibles.`,
            data: { route: `/detalle/${lot.id}` },
          },
          trigger: {
            type: SchedulableTriggerInputTypes.DATE,
            date: triggerDate,
            channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
          },
        });
      }

      // 2. Si el usuario acaba de activar este switch, avisar de los lotes ya en esa banda
      if (options.notifyBandNow === band) {
        const currentInBand = filterAvailableExpiringLots(lots, band);
        await sendImmediateBandSummary(band, currentInBand);
      }
    }

    // 3. Al iniciar la app por primera vez en la sesión, notificar si hay críticos (15d) activos
    if (options.notifyOnStartup && !sessionNotified) {
      sessionNotified = true;
      if (prefs.notify15) {
        const criticalLots = filterAvailableExpiringLots(lots, '15');
        await sendImmediateBandSummary('15', criticalLots);
      }
    }

    return true;
  } catch {
    return false;
  }
}
