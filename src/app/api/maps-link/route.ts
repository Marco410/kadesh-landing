import { parseMapsLink, shortMapsLink } from 'kadesh/components/animals/nuevo/mapsLink';

/**
 * Where a Google Maps short link (maps.app.goo.gl/…, goo.gl/maps/…) points. The coordinates are
 * behind a redirect the browser cannot read (CORS), so the worker follows it: only those hosts and
 * then google.* redirects, at most MAX_HOPS, never reading a page body. Answers the point, or the
 * place name when the long link has no coordinates (the picker searches it). A short link never
 * changes, so the browser keeps the answer a day.
 */
export const dynamic = 'force-dynamic';

const MAX_HOPS = 4;
const TIMEOUT_MS = 5000;
const FOLLOWABLE_HOST = /^(maps\.app\.goo\.gl|goo\.gl|(www\.|maps\.)?google\.[a-z.]+)$/i;

type Answer = { lat: number | null; lng: number | null; query: string | null };

function reply(body: Answer, status = 200, cache = 'private, max-age=86400') {
  return Response.json(body, { status, headers: { 'cache-control': cache } });
}

/** The place name of a long link without coordinates (`?q=Salón…` or `/maps/place/Salón…`). */
function placeQuery(url: URL): string | null {
  const fromQuery = url.searchParams.get('q') ?? url.searchParams.get('query');
  const fromPath = url.pathname.match(/\/maps\/place\/([^/]+)/)?.[1];
  const raw = fromQuery ?? (fromPath ? decodeURIComponent(fromPath.replace(/\+/g, ' ')) : null);
  const text = raw?.replace(/\s+/g, ' ').trim().slice(0, 120);
  return text || null;
}

export async function GET(request: Request) {
  const input = new URL(request.url).searchParams.get('url') ?? '';
  const start = input.length <= 300 ? shortMapsLink(input) : null;
  if (!start) return reply({ lat: null, lng: null, query: null }, 400, 'no-store');

  let current = start;
  try {
    for (let hop = 0; hop < MAX_HOPS; hop += 1) {
      const res = await fetch(current, {
        redirect: 'manual',
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; KadeshPet/1.0)' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      void res.body?.cancel();
      const location = res.headers.get('location');
      if (res.status < 300 || res.status >= 400 || !location) break;

      const next = new URL(location, current);
      const parsed = parseMapsLink(next.href);
      if (parsed.kind === 'point') return reply({ ...parsed.point, query: null });
      if (next.protocol !== 'https:' || !FOLLOWABLE_HOST.test(next.hostname)) break;
      // A long Google Maps link without coordinates: say the place instead of loading the page.
      if (!next.hostname.endsWith('goo.gl')) return reply({ lat: null, lng: null, query: placeQuery(next) });
      current = next.href;
    }
  } catch {
    return reply({ lat: null, lng: null, query: null }, 502, 'no-store');
  }
  return reply({ lat: null, lng: null, query: null });
}
