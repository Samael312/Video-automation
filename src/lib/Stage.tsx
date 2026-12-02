import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {PORTRAIT_SIZE} from './format';
import {useFrame} from './frame';

/** Escala de la franja central en horizontal: deja ver ~820 de los 1280 px de alto del lienzo vertical. */
export const BAND_SCALE = 0.88;

/**
 * Las plantillas, bloques de motion y escenas generadas se disenaron sobre un lienzo vertical 720x1280.
 * En un video horizontal se montan en ese lienzo centrado en el frame:
 *  - `band` (defecto): se ve la franja central (donde vive el contenido) casi a tamano real; el fondo lo pone quien envuelve.
 *  - `fit`: el lienzo entero, reducido para que quepa a lo alto (escenas generadas que usan todo el alto).
 * En vertical no hace nada.
 */
export const Stage: React.FC<{mode?: 'band' | 'fit'; children: React.ReactNode}> = ({mode = 'band', children}) => {
  const cfg = useVideoConfig();
  const {width, height} = useFrame(); // el del panel lateral si esta dentro de uno
  if (cfg.width <= cfg.height) return <>{children}</>;
  // band: casi a tamano real, pero sin pasar del ancho disponible (un panel angosto reduce el lienzo para que quepa)
  const k = mode === 'fit' ? Math.min(height / PORTRAIT_SIZE.height, width / PORTRAIT_SIZE.width) : Math.min(BAND_SCALE, width / PORTRAIT_SIZE.width);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: (width - PORTRAIT_SIZE.width) / 2, top: (height - PORTRAIT_SIZE.height) / 2, width: PORTRAIT_SIZE.width, height: PORTRAIT_SIZE.height,
        transform: `scale(${k})`, transformOrigin: '50% 50%'}}>
        {children}
      </div>
    </AbsoluteFill>
  );
};
