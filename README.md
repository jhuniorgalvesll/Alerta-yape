# AlertaPago 🔔

App para **iOS y Android** que anuncia **en voz alta** cada pago de **Yape, Plin** y otras billeteras
en los celulares de tus cajeros, para que ya no te engañen con capturas falsas.

> Hecha con React Native (Expo) + Firebase. Todo el código y la interfaz están en español (Perú).

- 🌐 **Sitio web:** https://jhuniorgalvesll.github.io/Alerta-yape/
- 🍎 **App web (iPhone y Android, se instala en la pantalla de inicio):** https://jhuniorgalvesll.github.io/Alerta-yape/app/
- 🤖 **APK Android:** https://github.com/jhuniorgalvesll/Alerta-yape/releases/latest/download/AlertaPago.apk

Cada cambio en `main` vuelve a compilar el APK (`.github/workflows/android-apk.yml`) y a publicar el sitio y la
app web en GitHub Pages (`.github/workflows/pages.yml`). La página de presentación está en `website/`.

## ¿Cómo funciona?

```
 Celular del DUEÑO (Android)                 Firebase                    Celulares de CAJEROS
 ┌──────────────────────────┐        ┌───────────────────┐        ┌────────────────────────┐
 │ Llega notificación Yape   │──────▶ │ Firestore: pagos  │──────▶ │ iPhone / Android        │
 │ "Juan te envió S/ 50"     │        │ (tiempo real)     │        │ 🔊 "Yape recibido,      │
 │ 🔊 lo anuncia y lo sube   │        │ Cloud Function ───┼──push─▶│     50 soles, de Juan"  │
 └──────────────────────────┘        └───────────────────┘        └────────────────────────┘
```

1. El dueño instala la app en el **Android donde llegan sus Yape/Plin** y da permiso de **acceso a notificaciones**.
2. Un servicio nativo (`modules/payment-listener`, Kotlin) lee **solo** las notificaciones de las billeteras activas,
   extrae monto, cliente y código de seguridad, lo dice en voz alta y lo sube a Firebase, **incluso con la app cerrada**.
3. Los cajeros (en **iPhone o Android**) se unen con un código de 6 letras y escuchan cada pago al instante.
   Con la app cerrada reciben una notificación push.

> ⚠️ **Limitación de iOS**: Apple no permite que una app lea notificaciones de otras apps. Por eso el celular que
> *detecta* los pagos debe ser Android. Los iPhone funcionan perfectamente como celulares de cajero o para que el
> dueño vea sus pagos.

## Funciones

| Función | Dónde |
|---|---|
| Detecta Yape, Plin (Interbank, BBVA, Scotiabank, Caja Arequipa), Lemon y cualquier otra app con montos "S/" | `modules/payment-listener`, `src/wallets.ts`, Ajustes > Apps detectadas |
| Anuncio por voz con monto, billetera y cliente | nativo (dueño) + `src/useAnnouncer.ts` (cajeros) |
| Varios cajeros, código de invitación | Ajustes |
| **Pagos esperados**: el cajero anota el cobro y se marca ✓ cuando llega el pago del mismo monto | pestaña *Por cobrar* |
| Historial con filtros (hoy, ayer, 7 y 30 días, por billetera) | pestaña *Historial* |
| Exportar a **Excel (CSV)** y **PDF** | pestaña *Historial* (dueño) |
| Estadísticas del día (total, n.º de pagos, promedio) | pestañas *Hoy* / *Historial* |
| Ocultar montos con un toque | 👁️ en *Hoy* |
| Candado con huella / Face ID / PIN | Ajustes |
| El dueño decide si los cajeros ven el total y cuántos días de historial | Ajustes |
| Alerta al dueño si un cajero entra desde otro celular | Ajustes + push |
| Funciona en segundo plano | servicio nativo + Headless JS (`src/headlessTask.ts`) |
| Varios pagos agrupados en una notificación se separan uno por uno | servicio nativo |
| Recupera pagos de los últimos 30 min si Android reinició el servicio, y se reconecta solo | servicio nativo |
| **Probar alerta**: simula un Yape que recorre todo el camino (permiso → voz → Firebase → cajeros) | Ajustes |
| **Computadoras con MultiChat Pro**: los pagos del celular llegan al instante a todas las PCs conectadas, y lo que MultiChat detecta por Enlace Móvil (iPhone) llega a los celulares | Ajustes > Computadoras |
| Avisos para quitar la restricción de batería y "Permitir ajustes restringidos" (Android 13+) | *Hoy* / Ajustes |

## Puesta en marcha

### 1. Requisitos
- Node.js 20+ y una cuenta de [Expo](https://expo.dev) (`npm i -g eas-cli`)
- Un proyecto de [Firebase](https://console.firebase.google.com) (plan Blaze solo si quieres las notificaciones push)
- Android Studio (Android) y/o Xcode en Mac (iOS), o compila en la nube con EAS

### 2. Firebase
1. Crea el proyecto, activa **Authentication > Correo/contraseña** y **Anónimo** (este último es para las
   computadoras con MultiChat Pro) y **Firestore**.
2. Registra una **app web** y copia sus datos a `.env`:
   ```bash
   cp .env.example .env
   ```
3. Publica reglas e índices (y opcionalmente las funciones de push):
   ```bash
   npm i -g firebase-tools && firebase login
   firebase use --add
   firebase deploy --only firestore
   cd functions && npm install && cd .. && firebase deploy --only functions
   ```

### 3. Instalar y ejecutar
```bash
npm install
npx expo install --fix     # alinea versiones con el SDK de Expo
eas init                   # crea el projectId y reemplaza el de app.json
```
La lectura de notificaciones usa código nativo, así que **no funciona en Expo Go**: usa una *development build*.
```bash
npx expo run:android       # Android conectado por USB
npx expo run:ios           # Mac con Xcode
```
O en la nube:
```bash
eas build --profile preview --platform android   # APK para instalar directo
eas build --profile production --platform all    # para Play Store y App Store
```

### 4. Primer uso
1. En el Android del dueño: **Soy dueño: crear mi negocio** → **Ajustes > Dar permiso** (acceso a notificaciones)
   → **Quitar restricción** de batería.
   - Si instalaste el APK fuera de Play Store y en Android 13+ el permiso sale bloqueado: *Abrir info de la app* →
     ⋮ → **Permitir ajustes restringidos**, y vuelve a dar el permiso.
   - En Xiaomi/Huawei/Oppo/Samsung activa también el **inicio automático**.
2. En Ajustes copia el **código para cajeros**.
3. En cada celular de cajero: **Soy cajero: unirme con un código**.
4. En el celular del dueño toca **Ajustes > 🔔 Probar alerta**: debe sonar ahí y en los cajeros.
5. Haz un Yape/Plin real de S/ 1 para confirmar que tu banco se detecta.

## Estructura

```
app/                      Pantallas (expo-router)
  (auth)/                 login, registro del dueño, unirse como cajero
  (app)/                  Hoy, Por cobrar, Historial, Ajustes
src/
  parser.ts               Lee montos/cliente/código del texto de la notificación (con tests)
  data.ts                 Firestore: cuentas, pagos, cobros esperados, alertas
  headlessTask.ts         Sube pagos con la app cerrada (Android)
  useAnnouncer.ts         Voz en los celulares de cajeros
modules/payment-listener/ Módulo nativo Android (NotificationListenerService + TTS)
functions/                Cloud Functions: push a cajeros y alertas de seguridad
firestore.rules           Seguridad: cada usuario solo ve su negocio; solo el dueño registra pagos
```

## Pruebas
```bash
npm test           # parser de notificaciones
npm run typecheck
```

## Notas
- Los textos de notificación de los bancos cambian con el tiempo. Si un pago no se detecta, agrega el ejemplo a
  `tests/parser.test.ts` y ajusta `src/parser.ts`.
- Los nombres de paquete de las billeteras están en `src/wallets.ts`; verifica los de tu banco o usa
  *Ajustes > Apps detectadas*.
- Para publicar en Google Play, declara el uso de `BIND_NOTIFICATION_LISTENER_SERVICE` y explica que solo se leen
  notificaciones de pago.
- Siempre verifica los pagos dudosos directamente en tu billetera.
