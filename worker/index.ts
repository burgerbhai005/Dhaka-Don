export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}

const json = (body: unknown, status: number, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });

async function adminConfig(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET') {
    return json({ ok: false, error: 'method_not_allowed' }, 405, { Allow: 'GET' });
  }

  const base = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const key = env.SUPABASE_ANON_KEY
    || env.SUPABASE_PUBLISHABLE_KEY
    || env.VITE_SUPABASE_ANON_KEY
    || env.VITE_SUPABASE_PUBLISHABLE_KEY;

  if (!base || !key) {
    return json({ ok: false, error: 'game_config_unavailable' }, 503);
  }

  try {
    const endpoint = `${base.replace(/\/$/, '')}/rest/v1/game_admin_config?id=eq.main&select=config,version,updated_at`;
    const response = await fetch(endpoint, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
      },
    });
    if (!response.ok) return json({ ok: false, error: 'game_config_unavailable' }, 503);

    const rows = await response.json() as Array<{
      config?: unknown;
      version?: number;
      updated_at?: string;
    }>;
    const row = Array.isArray(rows) ? rows[0] : undefined;
    if (!row?.config) return json({ ok: false, error: 'config_missing' }, 200, {
      'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=45',
    });

    return json({
      ok: true,
      config: row.config,
      version: row.version,
      updatedAt: row.updated_at,
    }, 200, { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=45' });
  } catch {
    return json({ ok: false, error: 'game_config_unavailable' }, 503);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/admin-config') return adminConfig(request, env);
    if (url.pathname.startsWith('/api/')) {
      return json({ ok: false, error: 'not_found' }, 404);
    }
    if (url.pathname === '/') {
      const indexUrl = new URL(request.url);
      indexUrl.pathname = '/index.html';
      return env.ASSETS.fetch(new Request(indexUrl, request));
    }
    return env.ASSETS.fetch(request);
  },
};
