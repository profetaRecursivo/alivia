import { useEffect, useState } from 'react';

/**
 * Cuenta regresiva visible para el botón "Deshacer (5 s)".
 * Empieza en `seconds` y baja uno por segundo hasta 0.
 */
export function useUndoCountdown(seconds = 5): number {
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    if (remaining <= 0) return;
    const timer = setTimeout(() => {
      setRemaining((value) => Math.max(0, value - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [remaining]);

  return remaining;
}
