import type { Clip, Project } from '../types';
import { paramValue } from './utils';

export function layerRect(c: Clip, p: Project, lt: number) {
  const m = c.mediaId ? p.media.find((x) => x.id === c.mediaId) : undefined;
  const sw = m?.width || p.width;
  const sh = m?.height || p.height;
  let w0 = p.width;
  let h0 = p.height;
  if (c.fit !== 'stretch' && c.kind === 'media') {
    const s = c.fit === 'cover' ? Math.max(p.width / sw, p.height / sh) : Math.min(p.width / sw, p.height / sh);
    w0 = sw * s;
    h0 = sh * s;
  }
  const sc = paramValue(c, 'scale', lt) / 100;
  return { cx: p.width / 2 + paramValue(c, 'x', lt), cy: p.height / 2 + paramValue(c, 'y', lt), w: w0 * sc, h: h0 * sc, w0, h0 };
}
