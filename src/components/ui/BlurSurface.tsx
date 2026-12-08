import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { BlurTargetView, BlurView } from 'expo-blur';
import { useFocusEffect } from 'expo-router';

type BlurContextValue = {
  visible: boolean;
  show: () => void;
  hide: () => void;
};

const BlurContext = createContext<BlurContextValue | null>(null);

/**
 * Estado global del blur de modales.
 * Se usa un contador para soportar modales anidados.
 */
export function BlurProvider({ children }: { children: React.ReactNode }) {
  const [count, setCount] = useState(0);
  const show = useCallback(() => setCount((value) => value + 1), []);
  const hide = useCallback(() => setCount((value) => Math.max(0, value - 1)), []);
  const value = useMemo(
    () => ({ visible: count > 0, show, hide }),
    [count, hide, show],
  );

  return <BlurContext.Provider value={value}>{children}</BlurContext.Provider>;
}

export function useBlur() {
  const context = useContext(BlurContext);
  if (!context) {
    throw new Error('useBlur debe usarse dentro de BlurProvider');
  }
  return context;
}

type BlurSurfaceProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Fuerza el blur sin depender del contexto global. */
  active?: boolean;
  /** Oculta el blur cuando la pantalla vuelve a foco. */
  hideOnFocus?: boolean;
};

/**
 * Envuelve el contenido que debe desenfocarse.
 *
 * En Android, `BlurTargetView` es el contenido y `BlurView` se dibuja como
 * hermano posterior, que es el patrón que exige expo-blur. En iOS y web el
 * `blurTarget` se ignora y el blur se aplica al fondo.
 */
export function BlurSurface({
  children,
  style,
  active,
  hideOnFocus = true,
}: BlurSurfaceProps) {
  const { visible, hide } = useBlur();
  const targetRef = useRef<React.ComponentRef<typeof View> | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (hideOnFocus) hide();
      return undefined;
    }, [hide, hideOnFocus]),
  );

  const blurred = active ?? visible;

  return (
    <View style={[styles.root, style]}>
      <BlurTargetView ref={targetRef} style={styles.root}>
        {children}
      </BlurTargetView>

      {blurred ? (
        <BlurView
          blurTarget={targetRef}
          intensity={40}
          tint="dark"
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
          accessible={false}
          importantForAccessibility="no"
          {...(Platform.OS === 'android'
            ? {
                blurMethod: 'dimezisBlurViewSdk31Plus' as const,
                blurReductionFactor: 2,
              }
            : {})}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
