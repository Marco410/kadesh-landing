/**
 * Coordinates out of what someone pastes in the location search: a Google Maps link or a plain
 * "19.69, -101.10". No network here: a short link (maps.app.goo.gl) carries no coordinates, so it
 * comes back as `short_link` for `/api/maps-link` to follow its redirect.
 */

export type MapsLinkPoint = { lat: number; lng: number };

export type MapsLinkResult =
  | { kind: 'point'; point: MapsLinkPoint }
  /** maps.app.goo.gl/… or goo.gl/maps/…: the place is behind a redirect. `url` is normalised. */
  | { kind: 'short_link'; url: string }
  /** A Google Maps link without coordinates in it (a place by name only). */
  | { kind: 'no_coordinates' }
  | { kind: 'none' };

const NUMBER = '(-?\\d{1,3}(?:\\.\\d+)?)';
const PAIR = new RegExp(`^\\s*${NUMBER}\\s*,\\s*${NUMBER}\\s*$`);
/** The place itself (`!3d<lat>!4d<lng>`), better than where the map was looking. */
const PLACE_PIN = new RegExp(`!3d${NUMBER}!4d${NUMBER}`);
/** Where the map was centred (`/@<lat>,<lng>,17z`). */
const VIEWPORT = new RegExp(`@${NUMBER},${NUMBER}`);
/** `/maps/search/<lat>,<lng>` and `/maps/place/<lat>,<lng>`. */
const PATH_PAIR = new RegExp(`/maps/(?:search|place|dir)/${NUMBER},\\s*${NUMBER}`);
const QUERY_KEYS = ['q', 'query', 'll', 'center', 'destination', 'daddr', 'sll'];
const GOOGLE_HOST = /(^|\.)google\.[a-z.]+$/i;

/** The short-link form `/api/maps-link` accepts and follows; anything else is never fetched. */
export function shortMapsLink(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  const path = url.pathname;
  const ok =
    (host === 'maps.app.goo.gl' && /^\/[A-Za-z0-9_-]{4,64}\/?$/.test(path)) ||
    (host === 'goo.gl' && /^\/maps\/[A-Za-z0-9_-]{4,64}\/?$/.test(path));
  return ok ? `https://${host}${path.replace(/\/$/, '')}` : null;
}

function valid(lat: number, lng: number): MapsLinkPoint | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  // 0,0 is never a real report; it is what a broken link gives.
  if (lat === 0 && lng === 0) return null;
  return { lat, lng };
}

function pairOf(text: string, pattern: RegExp): MapsLinkPoint | null {
  const match = text.match(pattern);
  return match ? valid(Number(match[1]), Number(match[2])) : null;
}

function safeDecode(text: string): string {
  try {
    return decodeURIComponent(text.replace(/\+/g, ' '));
  } catch {
    return text;
  }
}

export function parseMapsLink(raw: string): MapsLinkResult {
  const text = raw.trim();
  if (!text) return { kind: 'none' };

  const plain = pairOf(text, PAIR);
  if (plain) return { kind: 'point', point: plain };

  const short = /^(https?:\/\/)?(maps\.app\.goo\.gl|goo\.gl)\//i.test(text) ? shortMapsLink(text) : null;
  if (short) return { kind: 'short_link', url: short };

  const candidate = /^https?:\/\//i.test(text) ? text : /^(www\.|maps\.|google\.)/i.test(text) ? `https://${text}` : null;
  if (!candidate) return { kind: 'none' };
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return { kind: 'none' };
  }
  const host = url.hostname.toLowerCase();
  if (host.endsWith('goo.gl')) return { kind: 'no_coordinates' };
  const isMaps = GOOGLE_HOST.test(host) && (url.pathname.startsWith('/maps') || host.startsWith('maps.'));
  if (!isMaps) return { kind: 'none' };

  const path = safeDecode(url.pathname);
  const point =
    pairOf(path, PLACE_PIN) ??
    pairOf(safeDecode(url.href), PLACE_PIN) ??
    pairOf(path, PATH_PAIR) ??
    QUERY_KEYS.map((key) => url.searchParams.get(key)).reduce<MapsLinkPoint | null>(
      (found, value) => found ?? (value ? pairOf(value, PAIR) : null),
      null,
    ) ??
    pairOf(path, VIEWPORT);
  return point ? { kind: 'point', point } : { kind: 'no_coordinates' };
}
