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

let stockReturnRoute = '/';

export function setStockReturnRoute(route: string): void {
  stockReturnRoute = route || '/';
}

export function takeStockReturnRoute(): string {
  const route = stockReturnRoute;
  stockReturnRoute = '/';
  return route;
}

export function resetStockReturnRoute(): void {
  stockReturnRoute = '/';
}
