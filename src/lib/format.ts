/** Formatos de salida: vertical 9:16 (TikTok/Reels) u horizontal 16:9 (YouTube). Lo decide el video de entrada. */
export type FormatName = 'portrait' | 'landscape';

export const PORTRAIT_SIZE = {width: 720, height: 1280} as const;
export const LANDSCAPE_SIZE = {width: 1280, height: 720} as const;

/** Horizontal solo si es claramente mas ancho que alto; cualquier otra cosa (o sin datos) es vertical. */
export const formatOf = (width: number, height: number): FormatName => (width > height ? 'landscape' : 'portrait');
export const sizeOf = (name: FormatName) => (name === 'landscape' ? LANDSCAPE_SIZE : PORTRAIT_SIZE);

/**
 * Video horizontal: la profe suele estar al centro. Su CARA no se tapa nunca: todo lo que se anima va en los
 * laterales (columnas de texto, paneles de escena/motion) y la profe se desplaza al lado libre cuando hay panel.
 */
export const LATERAL = {
  /** Zona del frame donde esta la cara de la profe (x, px): ningun label/emoji ni texto debe caer aqui. */
  face: {min: 400, max: 880},
  /** Panel de escena / bloque de motion: ocupa este ancho a un lado y la profe se ve en el resto. */
  panelWidth: 560,
  /** Overlay fx (componentes GSAP sin fondo): zona lateral de este ancho. */
  zoneWidth: 400,
  /** Columnas de texto (titulo, gancho, cierre, items, chat). */
  margin: 44,
  colWidth: 340,
} as const;

/** Cuanto se desplaza el video cuando un panel abre en un lado: lleva el centro (donde esta la cara) al centro del espacio libre. */
export const PANEL_SHIFT = LATERAL.panelWidth / 2;

/** Posiciones y tamanos de los elementos que van sobre la profe, en px del frame de cada formato. */
export type FormatLayout = {
  name: FormatName;
  width: number;
  height: number;
  titleY: number; // distancia desde arriba
  titleSize: [number, number]; // linea 1 / linea 2
  hookSize: number;
  hookMaxWidth: string;
  itemY: number;
  itemBox: number; // cuadrito con numero
  itemNumSize: number;
  itemTextSize: number;
  behindTitleY: number;
  behindItemY: number;
  /** Factor del texto `behind` respecto al vertical: escala el ajuste automatico segun la cabeza (matte). */
  behindScale: number;
  endY: number;
  endSize: [number, number];
  labelSize: number;
  chat: {y: number; left: number; right: number; fontSize: number; maxWidth: string};
  /** Subtitulos: `top` (vertical, bajo el titulo) o `bottom` (horizontal, tercio inferior como en YouTube). */
  captions: {top?: number; bottom?: number; fontScale: number; maxWidth: string};
  /** Un item arriba esconde los subtitulos solo si comparten franja (vertical). */
  itemHidesCaptions: boolean;
  /** Posiciones sugeridas para label/emoji (el plan manda; esto es la guia de las skills y de los tests). */
  guide: {labelY: number; labelXs: [number, number]; emojiY: number; emojiXs: [number, number]; emojiSize: number};
};

const PORTRAIT: FormatLayout = {
  name: 'portrait', ...PORTRAIT_SIZE,
  titleY: 150, titleSize: [92, 84], hookSize: 96, hookMaxWidth: '86%',
  itemY: 190, itemBox: 72, itemNumSize: 46, itemTextSize: 58,
  behindTitleY: 330, behindItemY: 340, behindScale: 1,
  endY: 270, endSize: [52, 38], labelSize: 46,
  chat: {y: 720, left: 50, right: 50, fontSize: 34, maxWidth: '80%'},
  captions: {fontScale: 1, maxWidth: '84%'},
  itemHidesCaptions: true,
  guide: {labelY: 400, labelXs: [170, 540], emojiY: 560, emojiXs: [130, 570], emojiSize: 110},
};

const LANDSCAPE: FormatLayout = {
  name: 'landscape', ...LANDSCAPE_SIZE,
  titleY: 56, titleSize: [60, 54], hookSize: 62, hookMaxWidth: '100%',
  itemY: 44, itemBox: 56, itemNumSize: 36, itemTextSize: 44,
  behindTitleY: 120, behindItemY: 130, behindScale: 0.78,
  endY: 56, endSize: [44, 32], labelSize: 38,
  chat: {y: 270, left: 900, right: 40, fontSize: 26, maxWidth: '100%'},
  captions: {bottom: 58, fontScale: 1.4, maxWidth: '74%'},
  itemHidesCaptions: false,
  guide: {labelY: 250, labelXs: [250, 1030], emojiY: 360, emojiXs: [150, 1130], emojiSize: 100},
};

export const layoutFor = (width: number, height: number): FormatLayout => (formatOf(width, height) === 'landscape' ? LANDSCAPE : PORTRAIT);
