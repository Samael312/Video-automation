// Normalizacion de la entrada (mp4, mov, m4v...) al formato que usa todo el pipeline:
// public/<nombre>.mp4, H.264 yuv420p SDR bt709, 30 fps constantes, AAC 48 kHz.
// Formato: vertical (9:16) -> 720x1280; horizontal (16:9, ya con la rotacion del movil aplicada) -> 1280x720.
const {execFileSync} = require('child_process');
const path = require('path');

const PORTRAIT = {w: 720, h: 1280};
const LANDSCAPE = {w: 1280, h: 720};
const W = PORTRAIT.w; // compat: tamano vertical
const H = PORTRAIT.h;
const FPS = 30;
const HDR_TRANSFERS = ['arib-std-b67', 'smpte2084']; // HLG (iPhone) y PQ

/** Cualquier entrada -> public/<nombre>.mp4 (la salida siempre es mp4). */
const publicMp4 = (input, root) => path.join(root, 'public', `${path.parse(input.replace(/\\/g, '/')).name}.mp4`);

const isHdr = (stream) => HDR_TRANSFERS.includes(stream.color_transfer);

/** Tamano con el que se ve el video: ffprobe da el codificado y el movil lo gira con `rotate` / side data. */
const displaySize = (stream) => {
  const rot = Number(stream.tags?.rotate ?? (stream.side_data_list || []).find((d) => d.rotation !== undefined)?.rotation ?? 0);
  return Math.abs(rot) % 180 === 90 ? {w: stream.height, h: stream.width} : {w: stream.width, h: stream.height};
};

/** Horizontal solo si se ve claramente mas ancho que alto; cuadrado, vertical o sin datos -> vertical. */
const targetSize = (stream) => {
  const d = displaySize(stream);
  return d.w > d.h ? LANDSCAPE : PORTRAIT;
};

/** Cadena -vf. ffmpeg ya aplica la rotacion del movil (autorotate) antes de estos filtros. */
const normalizeFilter = (stream) => {
  const {w, h} = targetSize(stream);
  return [
  ...(isHdr(stream)
    ? ['zscale=t=linear:npl=100', 'format=gbrpf32le', 'zscale=p=bt709', 'tonemap=hable:desat=0', 'zscale=t=bt709:m=bt709:r=tv']
    : []),
  `fps=${FPS}`,
  `scale=${w}:${h}:force_original_aspect_ratio=increase`,
  `crop=${w}:${h}`,
  'setsar=1',
  'format=yuv420p',
  ].join(',');
};

const probeVideo = (input) =>
  JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,codec_name,color_transfer:stream_tags=rotate:stream_side_data=rotation', '-of', 'json', input]).toString()).streams[0] || {};

const normalize = (input, dest) => {
  const stream = probeVideo(input);
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', input, '-map', '0:v:0', '-map', '0:a:0?',
    '-vf', normalizeFilter(stream), '-c:v', 'libx264', '-crf', '18', '-preset', 'medium',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
    '-c:a', 'aac', '-ar', '48000', '-b:a', '192k', '-movflags', '+faststart', '-metadata:s:v', 'rotate=0', dest], {stdio: 'inherit'});
  const size = targetSize(stream);
  return {hdr: isHdr(stream), from: `${stream.width}x${stream.height} ${stream.codec_name}`, width: size.w, height: size.h, orientation: size === LANDSCAPE ? 'landscape' : 'portrait'};
};

module.exports = {publicMp4, isHdr, displaySize, targetSize, normalizeFilter, normalize, W, H, PORTRAIT, LANDSCAPE, FPS};
