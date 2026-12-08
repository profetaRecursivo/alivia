# ALIVIA

Aplicación móvil de apoyo al **personal farmacéutico de mostrador** para controlar vencimientos, revisar stock y registrar ventas o descartes sin abandonar la atención al cliente.

El prototipo resuelve un problema cotidiano: mientras se atiende el mostrador, la revisión del inventario queda para después. ALIVIA hace visible qué lotes están vencidos o próximos a vencer, los ordena por fecha (FEFO) y permite registrar una acción con confirmación y deshacer. Funciona primero de forma local y sincroniza en segundo plano cuando hay conexión.

**Stack:** React Native + Expo SDK 58, Expo Router, SQLite local, Supabase como backend y Plus Jakarta Sans como tipografía. Proyecto de la materia Interacción Humano-Computador (UMSS), equipo StackOverflow.

---

## Antes de empezar

Necesitás cuatro cosas:

| Requisito | Detalle |
|---|---|
| **Teléfono Android** | Con la app **Expo Go** instalada (ver Paso 1). Android 8 o superior. |
| **Node.js 22.13 o superior** | Expo SDK 58 **no funciona con Node 20**. Ver Paso 2. |
| **Git** | Para clonar el repositorio. Ver Paso 3. |
| **Misma red Wi-Fi** | La computadora y el teléfono deben estar en la misma red. |

> No hace falta Android Studio, Xcode, emulador ni instalar un backend.

---

## Paso 1 — Instalar Expo Go en el teléfono

1. Abrí Play Store en el teléfono Android.
2. Buscá **Expo Go** o entrá directo a:

   **https://play.google.com/store/apps/details?id=host.exp.exponent**

3. Tocá **Instalar** y abrí la app una vez para confirmar que inicia.

> Este proyecto usa **Expo SDK 58**. Expo Go solo admite una versión de SDK a la vez, así que si la app ya estaba instalada, actualizala desde Play Store antes de probar.

---

## Paso 2 — Instalar Node.js 22

Verificá qué versión tenés:

```bash
node -v
```

Tiene que mostrar `v22.13.0` o superior (`v24`, `v26` también sirven). Si muestra `v20` o menos, actualizá.

### Linux o macOS (con nvm)

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
source ~/.bashrc
nvm install 22
nvm alias default 22
node -v
```

Si `source ~/.bashrc` no funciona en tu shell, cerrá y volvé a abrir la terminal.

### Windows

Instalá la versión **LTS 22** desde:

**https://nodejs.org/en/download**

Después cerrá y abrí una terminal nueva y comprobá:

```powershell
node -v
npm -v
```

---

## Paso 3 — Clonar el repositorio

Instalá Git si no lo tenés (`https://git-scm.com/downloads`) y verificá:

```bash
git --version
```

Cloná el proyecto y entrá a la carpeta:

```bash
git clone https://github.com/profetaRecursivo/alivia.git
cd alivia
```

> No descargues el ZIP: el proyecto necesita el historial de Git y el archivo `package-lock.json`.

---

## Paso 4 — Instalar las dependencias

Dentro de la carpeta `alivia`:

```bash
npm ci
```

Qué hace y qué esperar:

- Instala exactamente las versiones del `package-lock.json`.
- Tarda entre uno y tres minutos.
- Es normal que aparezcan advertencias de `npm` (`deprecated`, `funding`, `audit`); no son errores.
- Se ejecuta **una sola vez** después de clonar.

> Usá `npm ci`, no `npm install`. `npm install` puede modificar el lock y romper la reproducibilidad.

Si falla con `EBADENGINE` o un mensaje de versión de Node, volvé al Paso 2: estás usando Node 20 o menor.

---

## Paso 5 — Configurar las variables de entorno

El archivo `.env` no está en el repositorio por seguridad. Se crea a partir de la plantilla incluida:

### Linux o macOS

```bash
cp .env.example .env
```

### Windows (PowerShell)

```powershell
Copy-Item .env.example .env
```

### Windows (CMD)

```cmd
copy .env.example .env
```

La plantilla ya trae la URL y la clave pública de Supabase, así que no hay que editar nada.

> Sin `.env` la app igual abre y funciona con los datos de demostración locales, pero no sincroniza con el servidor. Con `.env` se prueba también el aviso de sincronización.

---

## Paso 6 — Arrancar el servidor de desarrollo

Dentro de la carpeta `alivia`:

```bash
npx expo start -c
```

Esperá a que la terminal muestre un **código QR** y el mensaje `Waiting on http://localhost:8081`. Dejá esa terminal abierta durante toda la prueba.

### Variantes útiles

| Situación | Comando |
|---|---|
| La caché quedó vieja o algo no compila | `npx expo start -c` |
| El puerto 8081 está ocupado | `npx expo start --port 8082` |

> La primera vez que uses `--tunnel`, Expo pregunta si instalar `@expo/ngrok`. Respondé que sí (`Y`) y esperá.

---

## Paso 7 — Abrir la app en el teléfono

1. Confirmá que el teléfono y la computadora están en la **misma red Wi-Fi**.
2. Abrí **Expo Go** en el teléfono.
3. Tocá **Scan QR code** (Escanear código QR).
4. Apuntá al QR que muestra la terminal.
5. Esperá la primera compilación: puede tardar entre uno y tres minutos. La pantalla muestra el progreso del bundle.
6. Cuando termine, se abre ALIVIA en el teléfono.

> En Android, escaneá siempre **desde dentro de Expo Go**, no desde la cámara del sistema.
> Si el QR no conecta, detené el servidor con `Ctrl + C` y volvé a arrancar con `npx expo start --tunnel`.

---

## Paso 8 — Recorrido de prueba

Seguí este orden. Al lado de cada paso está lo que deberías ver.

### 8.1 Dashboard

1. Al abrir, aparece el **Dashboard** con tres tarjetas: **Vencidos**, **Próximos a vencer** y **Medicamentos registrados**.
2. Cada tarjeta muestra un contador y una etiqueta (`ATENCIÓN INMEDIATA`, `CRÍTICOS ≤ 15 DÍAS`, `STOCK VIGILADO`).
3. Tocá cada tarjeta: te lleva a la pantalla correspondiente.

> Los números son datos de demostración. Si la base remota cambió, pueden no coincidir con los de esta guía.

### 8.2 Vencidos

1. Desde el Dashboard, tocá **Vencidos**.
2. Se listan los lotes caducados con la leyenda **“Lotes caducados con unidades por retirar del estante”**.
3. En una tarjeta, la venta está bloqueada y solo aparece **Retirar y descartar**.

### 8.3 Por Vencer

1. Volvé al Dashboard y tocá **Próximos a vencer** (o la pestaña **Vencimientos**).
2. Arriba están las bandas **15 / 30 / 60 días**. Cambiá entre ellas.
3. Cada tarjeta muestra el medicamento, el lote, el stock y los botones **Vender** y **Descartar**.
4. Tocá **Vender** en un lote vigente con stock, por ejemplo **Ibuprofeno 400 mg, lote IB-449**.

### 8.4 Validaciones de la venta

1. Con el botón **−**, bajá la cantidad a **0**.
   - El botón **Confirmar venta** queda gris y deshabilitado.
   - Aparece **“Cantidad no válida”** con el rango permitido y la acción **“Usar 1 unidad”**.
2. Subí la cantidad por encima del stock disponible.
   - Aparece el mismo aviso y la acción **“Ajustar al máximo disponible”**.
3. Tocá esa acción: la cantidad vuelve al máximo válido.
4. Dejá una cantidad válida y tocá **Confirmar venta**.
5. Aparece el diálogo **“¿Confirmar venta?”**. Confirmá.
6. Se muestra **“¡Venta registrada!”** con el stock restante y el botón **“Deshacer (5 s)”** con cuenta regresiva.
7. Tocá **Deshacer** antes de que termine: la venta se revierte y el stock vuelve al valor anterior.

### 8.5 Descarte

1. En **Por Vencer**, tocá **Descartar** en un lote vigente.
2. Sin elegir motivo, el botón **Confirmar descarte** está deshabilitado.
3. Elegí un motivo: **Vencido**, **Dañado / Deteriorado** o **Devolución a droguería**.
4. Ajustá la cantidad y confirmá.
5. Se muestra **“¡Descarte registrado!”** con la opción de deshacer.

> Si el lote está vencido, el motivo queda fijado en **Vencido** y no se puede cambiar.

### 8.6 Historial

1. Abrí **Historial** (desde el Dashboard o desde el enlace al final de Por Vencer).
2. Cambiá los filtros: **Todos**, **Ventas**, **Bajas / Merma**, rango de fechas y responsable.
3. La venta y el descarte que registraste aparecen como tarjetas con fecha, lote, cantidad y motivo.
4. Tocá **Ver detalle** en una tarjeta: abre la ficha del lote en modo solo lectura.

### 8.7 Stock y búsqueda

1. Abrí la pestaña **Stock**.
2. Escribí **“Amo”** en el buscador: aparecen sugerencias mientras escribís.
3. Tocá el botón de **Filtros**, elegí un filtro y aplicá.
4. Los filtros activos se muestran como chips con una **×** para quitarlos.
5. Escribí algo que no exista: aparece el estado vacío **“Sin resultados”** con la acción **“Limpiar búsqueda y filtros”**.

### 8.8 Configuración

1. Desde el Dashboard, tocá el engranaje.
2. Se ven tres switches: **Notificar 60 días antes**, **30 días antes** y **15 días antes**.
3. Cambiá uno y volvé a dejarlo como estaba.

### 8.9 Modo sin conexión

1. Con la app ya cargada, activá **modo avión** en el teléfono.
2. Registrá una venta o un descarte.
3. Arriba aparece el aviso **“Sin conexión”** con la cantidad de cambios guardados.
4. Desactivá el modo avión.
5. El aviso pasa por **“Sincronizando cambios…”** y termina en **“Todo sincronizado”**.

> Si no configuraste el `.env`, este último paso puede quedar en estado local y no llegar al servidor. Es esperado.

### 8.10 Accesibilidad

1. Activá **TalkBack** en el teléfono (Ajustes → Accesibilidad).
2. Enfocá una tarjeta de lote.
3. El lector debe anunciar medicamento, vencimiento, lote y acciones disponibles.
4. Desactivá TalkBack al terminar.

---

## Paso 9 — Detener el servidor

En la terminal donde corre Expo, presioná:

```
Ctrl + C
```

Para volver a probar más tarde, repetí solo el Paso 6 y el Paso 7. No hace falta volver a ejecutar `npm ci`.

---

## Problemas frecuentes

| Mensaje o síntoma | Causa | Solución |
|---|---|---|
| `Node.js (v20.x) is outdated and unsupported` | Node viejo | Instalá Node 22.13+ (Paso 2) |
| `Project is incompatible with this version of Expo Go` | Expo Go desactualizada | Actualizala desde Play Store |
| El QR no abre nada o da `Network response timed out` | Redes distintas o firewall | `npx expo start --tunnel` |
| `Unable to resolve module ...` | Dependencias incompletas o caché | `npm ci` y después `npx expo start -c` |
| `Port 8081 is running another process` | Otro servidor en ese puerto | `npx expo start --port 8082` |
| La app abre pero no sincroniza | Falta `.env` | `cp .env.example .env` y reiniciar con `npx expo start -c` |
| Pantalla en blanco tras el splash | Bundle a medio cargar | Esperá; si persiste, `npx expo start -c` |
| `EBADENGINE` al instalar | Versión de Node incorrecta | Cambiar a Node 22 y repetir `npm ci` |
| Las fuentes se ven distintas | Fuente aún cargando | Esperá unos segundos o recargá con `r` en la terminal |

---

## Comandos de referencia

Secuencia completa desde cero:

```bash
# 1. Clonar
git clone https://github.com/profetaRecursivo/alivia.git
cd alivia

# 2. Instalar dependencias
npm ci

# 3. Crear el archivo de entorno (Linux/macOS)
cp .env.example .env

# 4. Arrancar
npx expo start
```

Actualizar el proyecto cuando haya cambios:

```bash
git pull
npm ci
npx expo start -c
```

---

## Notas

- **No hace falta** ejecutar `npx expo run:android` ni compilar un APK para esta prueba. Eso requiere Android Studio y no es necesario con Expo Go.
- La carpeta `android/` no se usa en este recorrido; Expo Go carga el proyecto directamente.
- **SQLite y el modo sin conexión solo funcionan en el teléfono.** En el navegador (`npx expo start --web`) la app se puede navegar, pero los datos viven en memoria.
- Las notificaciones programadas funcionan en Expo Go. Las notificaciones push remotas no son parte de esta prueba.
- El archivo `.env` es local y no se sube al repositorio. La clave incluida en `.env.example` es pública y está protegida por las reglas de Supabase.

