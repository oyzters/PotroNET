# PotroNET: reglas para trabajar en el front

## Sin emojis
Ningún emoji en código ni en textos. Los íconos son de `lucide-react`. La única excepción es `emoji-picker-react` en mensajes, porque ahí los escribe la persona.

## Stack
React 19, Vite 7, TypeScript, Tailwind CSS v4 (tokens en `src/index.css`), `radix-ui`, `lucide-react`.

## Datos
- Todo pasa por la API con `api()` de `src/lib/api.ts`. El navegador usa Supabase solo para la sesión, el canal en vivo de mensajes y avisos, y las fotos de perfil.
- Las listas usan `usePagedList` y `PagedList`: carga, error con «Reintentar», vacío y «Ver más» ya están resueltos.
- Ningún `catch` vacío: si algo que la persona pidió falla, se le dice con `useToast` y la pantalla vuelve a como estaba.

## Marca
- Tres colores fijos: `cobalt` (Azul Potro), `ink` (azul noche) y `electric` (celeste). `primary` es cobalto en claro y eléctrico en oscuro.
- `font-display` (Saira itálica) en títulos y cifras, nunca en párrafos.
- `corner-cut` y `corner-cut-lg`: la esquina cortada del logotipo, en botones y paneles de marca.
- `Traces`: el trazo de circuito, solo sobre paneles cobalto o tinta. Detrás de texto va atenuado (`text-cobalt-line/50`).
- El potro va siempre sobre azul o tinta y en grande, nunca como ícono pequeño.

## Superficies
- Fondos opacos, borde de 1 px. La única sombra es `shadow-overlay`, para lo que flota: menús, hojas y avisos.
- Nada de vidrio, desenfoques, relieves, degradados, fondos animados ni 3D.
- Las listas van de borde a borde separadas por una línea; no se envuelve cada elemento en una tarjeta.
- Los colores de estado salen de los tokens (`success`, `warning`, `destructive`, `info`, `like`, `rating`). No se usan colores sueltos de Tailwind; la excepción son los que cada quien elige para su horario (`scheduleTypes.ts`).
- Movimiento: solo transiciones cortas de color, y de entrada en hojas y menús.

## Piezas
`PageHeader`, `Tabs`, `SearchField`, `NativeSelect`, `Sheet`, `ConfirmDialog`, `EmptyState`, `Avatar` y `Button` viven en `src/components/ui`. Antes de crear una nueva se revisa si una de estas sirve.

## Navegación
- Barra del teléfono, solo íconos y en este orden: Inicio, Reels, Mensajes, Explorar, Perfil. «Crear» y notificaciones van arriba, en `MobileHeader`; las secciones de la escuela, en su menú.
- Crear pasa siempre por `useComposer()`: `openComposer` muestra el menú y `openStory` abre la galería directo.
- Una publicación o un Reel que se abre desde una lista va encima de ella: `<Link state={useOverlayState()}>`. Así al volver la lista sigue en su lugar.
- Las cuadrículas son `PostGrid`; los videos, `Clip` (uno a la vez, sin sonido hasta que se active). Doble toque da me gusta.

## Accesibilidad y teléfono
- Se diseña primero para 390 px. Texto mínimo de 12 px; los campos miden 16 px en el teléfono para que iOS no haga zoom.
- Todo control tiene nombre accesible y foco visible, y se puede usar con teclado y con toque. Nada depende de arrastrar o de pasar el cursor.
- Se revisa en claro y en oscuro.

## Textos
Español de México, de tú, frases cortas. El botón dice lo que hace. Los errores dicen qué pasó y qué hacer.
