let lastVencimientosRoute = '/';

export function setLastVencimientosRoute(route: string): void {
  lastVencimientosRoute = route || '/';
}

export function getLastVencimientosRoute(): string {
  return lastVencimientosRoute;
}

export function resetVencimientosRoute(): void {
  lastVencimientosRoute = '/';
}
