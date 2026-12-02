import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {getTheme} from './styles/themes';
import {Chat, Emoji, EndCard, FRAMES_PER_CHAR, Hook, Item, Label, Title} from './overlays';
import {captionsVisible, chatTimes, fxCues} from './lib/overlayTiming';
import {layoutFor} from './lib/format';
import {Stage} from './lib/Stage';
import {SidePanel} from './lib/SidePanel';
import {assignSides, videoShift, type PanelSide} from './lib/sidePanels';
import {sceneFrames} from './lib/scenes';
import {GENERATED} from './scenes/generated';
import type {Theme} from './styles/themes';
import {CutVideo} from './lib/CutVideo';
import {cutPoints, mapTimeNext, remapWords, type Keep} from './lib/cuts';
import {buildPages} from './lib/captions';
import {buildLinePages} from './lib/subtitleLines';
import {cutFxState, keywordEvents, punchScale, zoomScale} from './lib/dynamics';
import {TikTokCaptions} from './lib/TikTokCaptions';
import {SceneLayer} from './lib/SceneLayer';
import {matteFile, type EditPlan, type FxOverlay, type ItemOverlay, type Overlay} from './lib/plan';

/** Overlay fx: componente GSAP de src/scenes/generated sin fondo, encima de la profe. */
const FxLayer: React.FC<{o: FxOverlay; theme: Theme; durationInFrames: number}> = ({o, theme, durationInFrames}) => {
  const C = GENERATED[o.component];
  // Los componentes generados estan dibujados sobre un lienzo vertical: en horizontal se montan reducidos y centrados (Stage)
  return C ? <SidePanel side={o.side ?? 'right'} zone><Stage mode="fit"><AbsoluteFill style={{transform: o.y ? `translateY(${o.y}px)` : undefined}}><C props={{...o.props, cues: fxCues(o)}} theme={theme} durationInFrames={durationInFrames} /></AbsoluteFill></Stage></SidePanel> : null;
};
import {autoBehindY, type MatteInfo} from './lib/matte';
import {MotionLayer} from './motion/MotionLayer';
import {blockFrames, insideBlocks} from './motion/timing';
import {autoSfxEvents} from './lib/sfxPlan';
import {MUSIC_DEFAULTS, musicVolume, speechSpans} from './lib/music';
import type {Transcript} from './lib/types';

/** matte: public/<video>.matte.json (solo si el plan usa `behind`); da la altura automatica del texto. */
export type EditProps = {videoSrc: string; transcript: Transcript | null; keeps: Keep[]; plan: EditPlan; matte?: MatteInfo | null};

type Span = {start: number; end: number};

/** Composicion generica: renderiza cualquier EditPlan. Los tiempos del plan son del video original. */
export const Edit: React.FC<EditProps> = ({videoSrc, transcript, keeps, plan, matte = null}) => {
  const {fps, durationInFrames, width, height} = useVideoConfig();
  const L = layoutFor(width, height);
  const landscape = L.name === 'landscape';
  const frame = useCurrentFrame();
  const theme = getTheme(plan.style);
  const fr = (s: number) => Math.round(s * fps);
  const mapAt = (t: number) => mapTimeNext(t, keeps);
  const mapSpan = <T extends Span>(x: T): T | null => {
    const start = mapAt(x.start);
    const end = mapAt(x.end);
    return end > start ? {...x, start, end} : null;
  };

  const newWords = useMemo(() => (transcript ? remapWords(transcript.words, keeps) : []), [transcript, keeps]);
  const spans = useMemo(() => speechSpans(newWords), [newWords]);
  // Subtitulos: lineas escritas en el plan (p. ej. traducidas) o, si no hay, las palabras del transcript
  const pages = useMemo(
    () => (plan.captions.lines?.length ? buildLinePages(plan.captions.lines, plan.captions.maxWords, (t) => mapTimeNext(t, keeps)) : buildPages(newWords, plan.captions.maxWords)),
    [newWords, plan.captions.maxWords, plan.captions.lines, keeps],
  );
  const punchMode = plan.zoom.mode === 'punch';
  const cuts = useMemo(() => cutPoints(keeps), [keeps]);
  // pulse: pulso en cada corte y palabra clave. punch: el corte alterna 1 / punch y se queda; las palabras clave siguen pulsando.
  const zoomEvents = useMemo(() => [...(punchMode ? [] : cuts), ...keywordEvents(newWords, plan.zoom.keywords)], [punchMode, cuts, newWords, plan.zoom.keywords]);
  const zoom = Math.max(
    zoomScale(frame / fps, zoomEvents, plan.zoom.peak, plan.zoom.duration),
    punchMode ? punchScale(frame / fps, cuts, plan.zoom.punch ?? 1.12) : 1,
  );

  const fx = cutFxState(frame / fps, cuts, plan.cutFx);
  // Horizontal: cada escena / bloque de motion abre en un panel lateral y la profe se desplaza al lado libre (su cara nunca se tapa)
  const nScenes = plan.scenes.length;
  const panelSpans = useMemo(
    () => (landscape
      ? [
          ...plan.scenes.map((s) => {
            const f = sceneFrames(s.start, s.end, keeps, fps);
            return f ? {...f, side: s.side} : null;
          }),
          ...(plan.motion?.blocks ?? []).map((b) => {
            const f = blockFrames(b, keeps, fps);
            return f ? {...f, side: b.side} : null;
          }),
        ]
      : []),
    [landscape, plan.scenes, plan.motion, keeps, fps],
  );
  const sides = useMemo(() => assignSides(panelSpans), [panelSpans]);
  const shiftX = landscape ? videoShift(frame, panelSpans.map((s, i) => ({from: s?.from ?? 0, duration: s?.duration ?? 0, side: sides[i]}))) : 0;
  const videoStyle = {transform: `translateX(${shiftX.toFixed(1)}px) translate(${fx.dx.toFixed(1)}px, ${fx.dy.toFixed(1)}px) scale(${zoom})`, filter: fx.filter};

  const subFrom = mapAt(plan.captions.from ?? 0);
  const endAt = plan.end ? mapAt(plan.end.start) : Infinity;
  const subUntil = Math.min(plan.captions.until !== undefined ? mapAt(plan.captions.until) : Infinity, endAt);
  // Dentro de bloques de motion no hay subtitulos: el texto cinetico los reemplaza
  // Ninguna pagina invade el titulo ni el cierre: se recortan a [subFrom, subUntil] y las que casi no quedan se descartan
  const visiblePages = pages
    .filter((p) => p.end > subFrom + 0.05 && p.start < subUntil - 0.05 && !insideBlocks(p.start, plan.motion, keeps))
    .map((p) => ({...p, start: Math.max(p.start, subFrom), end: Math.min(p.end, subUntil)}));

  const title = plan.title ? mapSpan(plan.title) : null;
  const mapOverlay = (o: Overlay): Overlay | null => {
    const m = mapSpan(o);
    if (m && m.kind === 'fx') return {...m, cues: m.cues?.map(mapAt)};
    return m && m.kind === 'chat' ? {...m, messages: m.messages.map((x) => (x.at === undefined ? x : {...x, at: mapAt(x.at)}))} : m;
  };
  // behind sin y: altura automatica segun la cabeza (matte.json), con los tiempos originales
  const autoY = (o: Overlay): Overlay =>
    o.kind === 'item' && o.behind && o.y === undefined ? {...o, y: autoBehindY('item', matte, o.start, o.end, L.behindScale)} : o;
  const overlays = plan.overlays.map(autoY).map(mapOverlay).filter((x): x is Overlay => x !== null);
  const titleY = plan.title
    ? plan.title.y ?? (plan.title.behind ? autoBehindY('title', matte, plan.title.start, plan.title.end, L.behindScale) ?? L.behindTitleY : undefined)
    : undefined;
  const vol = theme.sfxVolume;
  const hasEnd = plan.end !== undefined && Number.isFinite(endAt);
  const t = frame / fps;
  const isOn = (s: Span) => t >= s.start && t < s.end;

  const itemY = (o: ItemOverlay) => o.y ?? (o.behind ? L.behindItemY : L.itemY);
  // Un item arriba ocupa la franja de subtitulos: se esconden mientras esta (como hace Ela).
  const captionsBlocked = !captionsVisible(t, {
    from: subFrom,
    until: subUntil,
    items: overlays.flatMap((o) => (o.kind === 'item' ? [{start: o.start, end: o.end, top: L.itemHidesCaptions && itemY(o) < 420}] : [])),
  });
  // behind: persona recortada (matte) por encima del texto; solo se monta mientras hace falta.
  const behindTitle = Boolean(title && plan.title?.behind);
  const behindOn = (behindTitle && isOn(title!)) || overlays.some((o) => o.kind === 'item' && o.behind && isOn(o));

  const renderOverlay = (o: Overlay, i: number) => (
    <Sequence key={i} from={fr(o.start)} durationInFrames={fr(o.end - o.start)}>
      {o.kind === 'label' ? <Label text={o.text} x={o.x} y={o.y} dir={o.dir} theme={theme} />
        : o.kind === 'emoji' ? <Emoji file={o.file} x={o.x} y={o.y} size={o.size} />
        : o.kind === 'item' ? <Item n={o.n} text={o.text} y={itemY(o)} theme={theme} centered={o.behind} />
        : o.kind === 'chat' ? <Chat messages={o.messages} y={o.y} theme={theme} appearAt={chatTimes(o).map((s) => fr(s) - fr(o.start))} />
        : <FxLayer o={o} theme={theme} durationInFrames={fr(o.end - o.start)} />}
    </Sequence>
  );
  const titleEl = title && plan.title ? (
    <Sequence from={fr(title.start)} durationInFrames={fr(title.end - title.start)}>
      <Title line1={plan.title.line1} line2={plan.title.line2} theme={theme} y={titleY} centered={plan.title.behind} />
    </Sequence>
  ) : null;
  const hookEnd = plan.hook ? mapAt(plan.hook.end) : 0;
  const hookEl = plan.hook && hookEnd > 0 ? (
    <Sequence from={0} durationInFrames={fr(hookEnd)}>
      <Hook text={plan.hook.text} theme={theme} />
    </Sequence>
  ) : null;
  const isBehind = (o: Overlay) => o.kind === 'item' && Boolean(o.behind);

  // Sonidos automaticos (tiempos del video final): ver src/lib/sfxPlan.ts
  const autoEvents = autoSfxEvents({plan, overlays, cuts, hookEnd, title, words: newWords, keeps, manualAt: plan.sfx.map((s) => mapAt(s.at))});

  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <AbsoluteFill style={videoStyle}>
        <CutVideo src={videoSrc} keeps={keeps} fps={fps} />
      </AbsoluteFill>

      {fx.flash > 0 ? <AbsoluteFill style={{backgroundColor: '#fff', opacity: fx.flash}} /> : null}

      <SceneLayer scenes={plan.scenes} keeps={keeps} theme={theme} fps={fps} sides={sides.slice(0, nScenes)} />

      {/* texto detras de la persona */}
      {behindTitle ? titleEl : null}
      {overlays.map((o, i) => (isBehind(o) ? renderOverlay(o, i) : null))}
      {behindOn ? (
        <AbsoluteFill style={videoStyle}>
          <CutVideo src={matteFile(videoSrc)} keeps={keeps} fps={fps} cutSfx={null} transparent />
        </AbsoluteFill>
      ) : null}

      {behindTitle ? null : titleEl}
      {hookEl}

      {captionsBlocked ? null : (
        <TikTokCaptions pages={visiblePages} highlight={theme.highlight} fontFamily={theme.fonts.sans} fontSize={Math.round(theme.captionFontSize * L.captions.fontScale)}
          top={landscape ? undefined : theme.captionTop} bottom={L.captions.bottom} maxWidth={L.captions.maxWidth} karaoke={theme.captionKaraoke} />
      )}

      {overlays.map((o, i) => (isBehind(o) ? null : renderOverlay(o, i)))}

      {/* Motion encima de subtitulos y overlays: un bloque tapa todo menos el cierre */}
      {plan.motion ? <MotionLayer motion={plan.motion} keeps={keeps} words={transcript?.words ?? []} theme={theme} fps={fps} sides={sides.slice(nScenes)} /> : null}

      {hasEnd && plan.end ? (
        <Sequence from={fr(endAt)}>
          <EndCard line1={plan.end.line1} line2={plan.end.line2} theme={theme} />
        </Sequence>
      ) : null}

      {/* Musica de fondo (copiada a public/music por render.js) con ducking bajo la voz */}
      {plan.music ? (
        <Audio
          src={staticFile(`music/${plan.music.file}`)}
          loop
          volume={(f) => musicVolume(f / fps, spans, durationInFrames / fps, {volume: plan.music?.volume ?? MUSIC_DEFAULTS.volume, duck: plan.music?.duck ?? MUSIC_DEFAULTS.duck})}
        />
      ) : null}

      {/* Efectos de sonido (public/sfx) */}
      {autoEvents.map((s, i) => (
        <Sequence key={`auto${i}`} from={fr(s.at)}>
          <Audio src={staticFile(`sfx/${s.name}.wav`)} volume={vol * s.volume} />
        </Sequence>
      ))}
      {plan.sfx.map((s, i) => (
        <Sequence key={`sfx${i}`} from={fr(mapAt(s.at))}>
          <Audio src={staticFile(`sfx/${s.name}.wav`)} volume={vol} />
        </Sequence>
      ))}
      {hasEnd && plan.end
        ? Array.from(plan.end.line1).map((_, i) => (
            <Sequence key={`k${i}`} from={fr(endAt) + Math.round(i * FRAMES_PER_CHAR)}>
              <Audio src={staticFile('sfx/tick.wav')} volume={vol * 0.8} />
            </Sequence>
          ))
        : null}
      {hasEnd && plan.end ? (
        <Sequence from={fr(endAt) + Math.round(plan.end.line1.length * FRAMES_PER_CHAR) + 8}>
          <Audio src={staticFile('sfx/ding.wav')} volume={vol * 0.6} />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};
