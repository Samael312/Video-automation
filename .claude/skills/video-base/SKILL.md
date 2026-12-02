---
name: video-base
description: Tratado base para editar TikToks de la profe de inglés en este repo (flujo, esquema edit.json, reglas comunes, marca). La cargan las skills edit-captions, edit-motion, edit-mixed, edit-voice y edit-router; no se usa sola porque no elige estrategia.
---

# video-base: flujo y reglas comunes de edición

**Formato de salida = formato de la entrada.** Video vertical (9:16, 720x1280) → TikTok/Reels. Video **horizontal (16:9, 1280x720)** → se edita horizontal, sin recortarlo a vertical. `npm run inspect` imprime una línea `# FORMATO:` con el tamaño y las posiciones guía; léela antes de planificar y, si dice 16:9, aplica la sección **"Video horizontal 16:9"** de abajo. Una nota de voz o un guion (`voice`) no tienen imagen: siempre salen verticales.

Las skills de estrategia (`edit-captions`, `edit-motion`, `edit-mixed`, `edit-voice`) te mandaron aquí. Sigue este flujo; la estrategia solo cambia **qué** pones en el paso 3.

Antes de empezar lee también:
- `brand.md` (en esta carpeta): tono, ganchos y cierres de la profe.
- `templates.md` (en esta carpeta): qué muestra cada plantilla de escena y su `data` exacto.
- `caption.md` (en esta carpeta): caption y hashtags de TikTok que entregas con cada render (paso 7).

## Flujo (no te saltes pasos)

> **Modo web:** si el prompt dice que corre dentro de la aplicación web, nadie lee la terminal: no hagas preguntas, salta el paso 1 si el prompt dice que ya está hecho, detente tras el preview del paso 5 (sin renderizar; el render y el caption los dispara la app) y termina con una línea `RESUMEN:` seguida del resumen, o con `NECESITA_ACCION: <texto para la profe>` si falta algo. En terminal, todo sigue igual.

`<video>` es el archivo que te dio el usuario (normalmente `media/input/NOMBRE.mp4`; también vale `.mov` de iPhone, incluso HDR); `NOMBRE` es su nombre sin extensión. Todo lo demás usa `NOMBRE` y la salida siempre es mp4.

1. **Preparar** — `npm run edit -- media/input/NOMBRE.mp4 --plan-only`
   Normaliza, **limpia la voz** (DeepFilterNet + -14 LUFS; el original queda en `public/NOMBRE.raw.wav`), transcribe el audio limpio (WhisperX `medium`, tarda minutos la primera vez) y corta silencios. Si falla por falta de DeepFilterNet, dile al usuario que corra `npm run setup-audio` (pide confirmación para descargar ~30 MB) o usa `--no-clean`. Si la transcripción avisa de baja confianza, revisa `public/NOMBRE.transcript.json`.
   Si el usuario dice que ya está transcrito y existen `public/NOMBRE.transcript.json` y `public/NOMBRE.cuts.json`, sáltalo.
2. **Leer** — `npm run inspect -- NOMBRE`
   Muestra cada palabra con su tiempo **original** agrupada por TRAMO conservado, y las zonas `--- CORTE ---`. Todos los tiempos de `edit.json` salen de aquí.
3. **Planificar** — escribe `public/NOMBRE.edit.json` según la estrategia (ver "Escribir el plan").
   Si usas `"behind": true` (texto detrás de la profe): `npm run matte -- NOMBRE` después de escribir el plan (recorta solo esos tramos, ~10 s por segundo marcado; ver `templates.md`).
4. **Validar** — `npm run validate -- NOMBRE`. Corrige cada error con su mensaje y repite hasta `OK`. No sigas con errores.
5. **Preview y pausa** — `npm run preview -- NOMBRE` genera `media/output/NOMBRE_preview.png`. Míralo (Read) y revisa que cada captura muestre lo que planeaste. Luego muestra al usuario el resumen (formato abajo) y la ruta de la hoja. **Para y espera su aprobación. No renderices sin un "sí" explícito.**
6. **Render** — con aprobación: `npm run render:plan -- NOMBRE` → `media/output/edited/NOMBRE/NOMBRE_edited.mp4`. Confirma con `ffprobe -v error -show_entries stream=codec_type,duration -of csv=p=0 media/output/edited/NOMBRE/NOMBRE_edited.mp4` que hay video y audio con la misma duración (±0.04 s). Al terminar borra solo sus temporales y la hoja de preview. El render corrige solo el volumen final (imprime `volumen final: X LUFS`). Si el usuario va a publicar con un sonido de TikTok: `npm run render:plan -- NOMBRE --no-music`.
   **Si el usuario pide cambios (también en un video ya renderizado): NO rehagas el plan.** Edición incremental:
   1. `npm run plan-diff -- NOMBRE --snapshot` guarda el plan actual como `public/NOMBRE.edit.prev.json`.
   2. Cambia **solo** lo que pidió, con `Edit` sobre `public/NOMBRE.edit.json` (nunca reescribas el archivo entero, no cambies estrategia, escenas, overlays ni título que no mencionó). Consulta `inspect` solo para lo que necesites (tiempos, palabras).
   3. `npm run validate -- NOMBRE` hasta OK.
   4. `npm run plan-diff -- NOMBRE`: debe listar únicamente lo pedido; si hay algo más, devuélvelo.
   5. `npm run preview -- NOMBRE --changes`: la hoja trae solo los momentos que cambiaron (si el cambio afecta a todo el video —música, zoom, estilo, subtítulos— trae la hoja completa). Muestra al usuario la lista de cambios y la hoja, y espera su "sí" antes de renderizar. El render siempre es completo (un mp4 no se parchea), pero el plan y la revisión sí son solo de lo cambiado.
7. **Caption y hashtags (siempre, sin que te lo pidan)** — apenas termina el render, escribe `media/output/edited/NOMBRE/NOMBRE_caption.txt` (misma carpeta que el video) siguiendo `caption.md` (3 opciones, una recomendada, 4–6 hashtags) a partir de lo que dice la profe y del plan (título, palabras en inglés, CTA). En el mensaje final da la ruta del video, la del caption, y pega el caption recomendado con sus hashtags listo para copiar.

## Escribir el plan

Esquema completo y reglas: `src/lib/plan.ts`. Ejemplo real (estrategia mixed): `public/ACTUALLY.edit.json`.

```json
{
  "version": 1, "video": "NOMBRE.mp4", "style": "referencia", "strategy": "captions|motion|mixed|voice",
  "title":   {"line1": "...", "line2": "...", "start": 0, "end": 2.8},
  "end":     {"start": 17.7, "line1": "...", "line2": "..."},
  "captions": {"maxWords": 5, "from": 2.8},
  "zoom":    {"peak": 1.08, "duration": 0.35, "keywords": ["palabras", "en", "ingles"]},
  "overlays": [], "scenes": [], "sfx": [],
  "music":   {"file": "curious__pluck.mp3", "volume": 0.12}
}
```

Reglas comunes (todas las estrategias):

- **Tiempos**: segundos del video original, tal como los imprime `inspect`. El motor los reubica tras los cortes.
- **Escenas** (`scenes`): 1–8 s, sin solaparse, **dentro de un solo TRAMO**. Empieza ~0.1 s antes de la primera palabra de la idea que ilustra y termina antes de que empiece la siguiente idea. Nunca la estires sobre un `--- CORTE ---`.
- **Gancho en los primeros 2 s**: `title` desde 0 (dura 2–3 s, termina cuando la profe ya arrancó la idea). `captions.from` = `title.end` para no tapar el título. El título entra con un pop y un golpe de sonido automático.
- **Hook (opcional, recomendado para videos con cámara)**: `"hook": {"text": "No digas esto", "end": 1.6}`. Frase grande (≤ 40 caracteres, ≤ 2.5 s) sobre el video oscurecido desde el segundo 0; la última palabra va en crema. Si lo usas, `title.start` debe ser ≥ `hook.end` y `captions.from` ≥ `title.end`. Úsalo cuando la primera frase de la profe no engancha sola: pregunta, error o promesa corta. Si la profe ya arranca con un gancho fuerte, basta el `title`.
- **Open loop y cierre**: si el guion promete algo ("al final te digo…"), el `end` cierra con la respuesta o con una pregunta que conecte con el gancho (el cierre "vuelve" al inicio), para que la gente vea el video completo y lo repita.
- **Subtítulos**: estilo Ela, frase entera en blanco (sin palabra activa resaltada). Se esconden solos antes de `captions.from`, desde el cierre y mientras hay un `item` arriba.
- **Algo nuevo cada ~3 s**: label, emoji, ítem, chat, zoom por palabra clave, texto `behind`, escena o un recurso nuevo. Recorre `inspect` en bloques de 3 s; si un bloque no tiene nada, agrega algo que **no** hayas usado ya en el video.
- **Creatividad, no repetición (regla del usuario, gana a cualquier "usa un label por…" de las estrategias)**: el público ve todos los videos seguidos; si cada uno trae las mismas flechas, ítems y emojis en la esquina, se nota la plantilla.
  - Antes de planear, mira los 2–3 últimos planes (`ls -t public/*.edit.json`) y anota qué recursos usaron. No los repitas como recurso principal.
  - **Label con flecha**: máximo **1 por video**, y solo si ningún otro recurso lo dice mejor. Nunca uno por cada palabra.
  - Ningún recurso más de 2 veces en el mismo video (la lista de ítems "1-2-3" cuenta como un solo recurso).
  - Alternativas antes de un label: texto `behind` (detrás de la profe), `chat`, zoom en la palabra, un emoji que entra con su propio gesto, una escena generada corta, o un **overlay o escena GSAP nuevo** en `src/scenes/generated/` pensado para *esta* idea (un sello, una tachadura, una palabra que cae, un contador…).
  - En el resumen del paso 5, di qué recurso es nuevo en este video.
- **Zoom**: `keywords` = las palabras en inglés que se enseñan (tal como aparecen en el transcript). El zoom en cada corte es automático. `zoom.mode`: `"pulse"` (por defecto, pulso en cada corte) o `"punch"` (estilo jump-cut: el video alterna entre 1× y `zoom.punch` —1.12 por defecto, máx. 1.3— en cada corte y se queda; da ritmo cuando hay varios cortes. Las palabras clave siguen pulsando). Usa `punch` en videos con ≥ 3 cortes y la profe en cámara; `pulse` si hay pocos cortes o muchas escenas.
- **Efecto en cortes** (`cutFx`, opcional, a nivel de plan): `"flash"` (destello blanco), `"shake"` (temblor, suena un golpe suave) o `"glitch"` (temblor + color, suena el sfx glitch). Defecto: ninguno. Úsalo solo en videos con ≥ 3 cortes, y no combines `glitch` con tono calmado; sirve para errores, giros y humor.
- **Subtítulos**: tamaño 32 px (antes 25, muy chico en móvil).
- **Overlays sobre escenas**: se dibujan **encima** de las escenas. No pongas un label/emoji durante una escena salvo que sea parte de la idea.
- **Posiciones en vertical** (frame 720x1280; los subtítulos ocupan la franja y≈260–330; en 16:9 usa la sección de abajo): labels en `y: 400`, con `x: 170, dir: "right"` (izquierda) o `x: 540, dir: "left"` (derecha); emojis en `y: 560`, `x: 130` o `570`, `size: 110`. Alterna lados.
- **Inglés correcto**: escribe las palabras en inglés como las dice la profe. Si WhisperX las deformó, corrige el texto en el plan; nunca inventes contenido que ella no dice.
- **Emojis**: solo los de `public/emoji/` (el validador lista los disponibles). Para otros: `npm run emoji -- 😀` (Noto, gratis) y usa el código que imprime.
- **Música** (`music`, opcional): lista `media/music/` (`ls media/music`). Elige por ánimo según el tono del video: curiosidad / "¿sabías que?" → `curious__*`; listas o tips rápidos → `upbeat__*`; pronunciación o explicación pausada → `calm__*`; errores, giros, "plot twist" → `dramatic__*`. `volume` 0.02–0.4 (por defecto 0.12; súbelo solo si la pista es muy suave), `duck` (por defecto 0.04) es el volumen mientras habla la profe. Si la carpeta está vacía, no pongas `music` y díselo al usuario.
- **sfx**: ya son **automáticos** (`autoSfx`, activo por defecto): pop al aparecer label/emoji, tick en items, message en cada burbuja de chat, hit al abrir el título y un golpe suave en cada palabra clave con zoom. Escenas, cortes y bloques de motion traen su swoosh. **No pongas esos a mano.** Usa `plan.sfx` solo para momentos especiales, con estos nombres: `riser` (1.2 s, tensión justo antes de una revelación o del quiz), `hit` (golpe grave), `glitch` (error/corte raro), `success` (respuesta correcta), `whoosh2`, `pop2`, `message`, `pop`, `swoosh`, `tick`, `ding`. Para apagar los automáticos: `"autoSfx": false`.
- **Cierre**: `end.start` = inicio de la frase de CTA de la profe (p. ej. "sígueme"); textos según `brand.md`. Si ella no dice CTA, ponlo en los últimos 2 s.
- **Escena que ninguna plantilla cubre**: crea `src/scenes/generated/<nombre>.tsx` (copia la forma de `demo.tsx`), regístralo en `src/scenes/generated/index.ts`, úsalo con `{"type": "generated", "data": {"component": "<nombre>", "props": {...}}}` y compruébalo en el preview. Corre `npm test` y `npx tsc --noEmit` después de crearla.

## Idioma de los subtítulos (hablado o traducido)

Por defecto los subtítulos son las palabras del transcript, en el idioma en que habla la profe. Si el usuario pide **otro idioma** ("subtítulos en inglés", "en español", o el prompt de la web trae `Subtítulos: ...`), traduce tú las frases y escríbelas en el plan; el motor las parte en páginas y las reubica tras los cortes:

```json
"captions": {"maxWords": 4, "from": 2.8, "language": "en", "lines": [
  {"start": 2.9, "end": 5.1, "text": "Actually does not mean actualmente"},
  {"start": 5.3, "end": 7.9, "text": "It means en realidad"}
]}
```
- `language`: `"es"` o `"en"` (el idioma de las líneas). Sin `lines`, no se traduce nada.
- **Una línea por frase** de `inspect`: `start` = primera palabra de la frase, `end` = última palabra + ~0.2 s, ambos dentro de un TRAMO. Sin solapes, ≤ 120 caracteres (si no cabe, parte la frase en dos líneas). Cubre **toda** la voz desde `captions.from`: una frase sin línea queda sin subtítulo.
- Traduce el **sentido**, natural y corto (se lee mientras ella habla); no palabra por palabra. Respeta el tono de la profe.
- **Las palabras o frases en inglés que la profe enseña** (la de `zoom.keywords`, la de una escena o un `item`) se dejan **tal cual en inglés** aunque el subtítulo sea en español, y si el subtítulo es en inglés pero ella explica en español, no traduzcas su explicación a inglés dejando la palabra enseñada sin contexto: el subtítulo debe seguir teniendo sentido junto a lo que se ve en pantalla.
- Si la profe ya habla en el idioma pedido, no pongas `lines` (usa el transcript).
- Corrige a mano cualquier error de transcripción antes de traducir. Menciona en el resumen: `Subtítulos: <español|inglés> (traducidos)` o `(como se dicen)`.
- `maxWords` en traducción: 4–5 (las frases traducidas suelen salir más largas).

## Video horizontal 16:9 (frame 1280x720)

No hay referencias de la profe en horizontal: la edición se decide **por lo que dice la transcripción** y por las reglas de abajo (estilo YouTube educativo: más limpio y con más profe a la vista que un TikTok). La estrategia elegida (`captions`, `motion`, `mixed`) manda igual que en vertical; solo cambia **cómo se coloca**.

**Regla de oro: la cara de la profe NUNCA se tapa.** Suele estar en el centro del frame (zona de la cara: x 400–880). Todo lo que se anima usa los **espacios laterales** (izquierda x < 400, derecha x > 880); el motor ya lo hace solo:
- **Título, gancho y cierre**: columna **izquierda** (el gancho con un degradado suave a la izquierda, sin oscurecer el centro). Con `behind` el título/item va centrado, detrás de la cabeza.
- **`item`** (lista numerada) y **`chat`**: columna **derecha**.
- **Subtítulos**: tercio inferior, una línea, más grandes (no tapan la cara). Un `item` no los esconde.
- **Escenas (`scenes`) y bloques de `motion`**: ya **no** ocupan toda la pantalla. Se abren en un **panel lateral** (560 px) y la profe **se desplaza suavemente al lado libre**, así se la sigue viendo mientras la escena explica. Sin hacer nada, alternan derecha / izquierda. `side: "left" | "right"` en la escena o el bloque fuerza el lado (úsalo si la profe no está centrada o para que un lado coincida con lo que señala); `side: "full"` la deja a pantalla completa y **tapa a la profe**: solo para un momento de impacto (un quiz de cierre, un número gigante), nunca por defecto.
- **Overlays `fx`** (GSAP sin fondo): zona lateral de 400 px; `side: "left" | "right"` (por defecto derecha).

Reglas para lo que tú escribes en el plan:
- **Coordenadas**: x 0–1280, y 0–720. El validador rechaza label/emoji fuera del frame **y los que caen sobre la cara** (x entre ~270 y ~1010 según su ancho).
  - Label: `y: 250`, `x: 250, dir: "right"` (izquierda) o `x: 1030, dir: "left"` (derecha). Emoji: `y: 360`, `x: 150` o `1130`, `size: 100`. Alterna lados; nunca dos a la vez.
  - `behind`: funciona igual (`matte` + `y` automático). Mira el preview.
- **Subtítulos**: `maxWords` 4–6 (una línea; la pantalla es ancha). En bloques de motion no hay subtítulos (el texto del panel los reemplaza).
- **Zoom**: `peak` 1.05–1.08 y `punch` ≤ 1.1 (el plano es más abierto y un zoom fuerte pixela y corta la cabeza). `punch` solo con ≥ 3 cortes.
- **Ritmo**: un recurso nuevo cada **~4–5 s** (no 3 s): el espectador de 16:9 tolera más calma. Menos overlays a la vez (máx. 1 label/emoji, 1 `item`).
- **Gancho**: `title` o `hook` igual en los primeros 2–3 s. Si el primer segundo es la profe presentándose, deja que el `hook` ponga la promesa ("Ojo con esto") y arranca `title.start` ≥ `hook.end`.
- **Por estrategia (decide con la transcripción):**
  - `captions`: la profe en cámara todo el rato. Marca con `item`, `chat` o `behind` la palabra enseñada cuando la dice; un label solo si ningún otro recurso lo dice mejor. Ideal para tips rápidos y "frases para sonar nativo".
  - `mixed`: 1–3 escenas en panel lateral, con la profe visible todo el tiempo. Un `quiz` de cierre sigue siendo buena idea. Dura cada escena 2–5 s. Si dos escenas van seguidas, dejan lados distintos: la profe "salta" de un lado a otro; si molesta, fuerza el mismo `side`.
  - `motion`: bloques de motion en panel lateral (la profe se ve al lado, hablando), así que puedes subir el peso del motion; aun así apunta a **50–70 %** y bloques de 3–6 s. `card` con `frame: "phone"` se ve bien; `list`, `word`, `swap`, `strike` y `big` se leen mejor con poco texto por beat (el panel es angosto: ~560 px).
  - `generated` (escenas/overlays GSAP): se dibujan sobre un lienzo vertical y en horizontal salen **reducidos**, dentro del panel. Si una idea necesita la anchura, crea el componente con el tamaño real (`useFrame()` de `src/lib/frame.tsx`) en vez de píxeles fijos 720x1280.
- **Caption**: sigue `caption.md` (título/descripción/hashtags; en 16:9 el destino principal es YouTube/Shorts-horizontal/Facebook/LinkedIn: dilo en el resumen si el usuario no indicó plataforma).
- **Preview**: en cada captura de 16:9 comprueba que no hay texto ni icono sobre la cara; si lo hay, mueve el overlay a un lateral o cambia el `side`.

## Resumen para el usuario (paso 5)

```
Estrategia: <captions|motion|mixed|voice> — <por qué en una frase>
Formato: <9:16 vertical | 16:9 horizontal> (el de la entrada)
Subtítulos: <idioma> (<como se dicen | traducidos>)
Gancho (0–Xs): "<title.line1> / <title.line2>"
Escenas:
  1. <tipo> X.X–Y.Y s: <qué muestra>   ← mientras dice "<frase>"
Overlays: <n> labels, <n> emojis
Música: <archivo> (o ninguna)
Cierre: "<end.line1> / <end.line2>" desde X.X s
Duración final: X s (de Y s, <n> cortes)
Preview: media/output/NOMBRE_preview.png
¿Renderizo así o cambio algo?
```

## Checklist antes del preview

- [ ] `npm run validate -- NOMBRE` → OK
- [ ] Título en 0–3 s, `line1` ≤ 14 y `line2` ≤ 18 caracteres, y `captions.from` = `title.end`
- [ ] Ningún bloque de 3 s sin algo nuevo
- [ ] Ningún overlay que duplique una escena
- [ ] Máximo 1 label con flecha; ningún recurso más de 2 veces; nada copiado como recurso principal de los últimos 2–3 planes
- [ ] Palabras en inglés escritas correctamente
- [ ] Cierre con CTA según `brand.md`
- [ ] Si es 16:9: **cara libre** (labels/emojis en x ≤ 270 o ≥ 1010, escenas y motion en panel lateral), y recursos cada ~4–5 s
- [ ] Reglas de la estrategia cumplidas (ver su SKILL.md)
