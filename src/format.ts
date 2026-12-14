import { type Filament, catalogHex } from '../shared/types';

export const fmtDuration = (min: number) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
};

export const fmtTime = (ts: number, now = Date.now()) => {
  const d = new Date(ts);
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const sameDay = d.toDateString() === new Date(now).toDateString();
  return sameDay ? time : `${d.toLocaleDateString([], { weekday: 'short' })} ${time}`;
};

/** Free-text colour ("light blue", "#FF0000") → something CSS can paint, else grey. */
export const cssColor = (color: string) => {
  const c = color.trim().toLowerCase().replace(/\s+/g, '');
  return c && CSS.supports('color', c) ? c : '#adb5bd';
};

/** CSS background for a filament dot: catalogue colour (gradient for multi-colour spools), else best effort. */
export const swatchBg = (f: Filament) => hexBg(catalogHex(f)) ?? cssColor(f.color);

export const hexBg = (hex: string[] | null) =>
  !hex?.length ? null : hex.length === 1 ? hex[0] : `linear-gradient(135deg, ${hex.join(', ')})`;
