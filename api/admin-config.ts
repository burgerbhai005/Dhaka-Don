// Public, read-only game configuration endpoint. Uses only Supabase's anon/publishable key;
// writes remain direct Supabase calls protected by RLS in the dashboard.
export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ ok: false, error: 'method_not_allowed' }); }
  const base = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key) return res.status(503).json({ ok: false, error: 'game_config_unavailable' });
  try {
    const endpoint = `${base.replace(/\/$/, '')}/rest/v1/game_admin_config?id=eq.main&select=config,version,updated_at`;
    const response = await fetch(endpoint, { headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json' } });
    if (!response.ok) return res.status(503).json({ ok: false, error: 'game_config_unavailable' });
    const rows = await response.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    res.setHeader('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=45');
    return res.status(200).json(row?.config ? { ok: true, config: row.config, version: row.version, updatedAt: row.updated_at } : { ok: false, error: 'config_missing' });
  } catch {
    return res.status(503).json({ ok: false, error: 'game_config_unavailable' });
  }
}
