import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const publicKey = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY;
  return {
    plugins: [react(), {
      name: 'dhaka-public-config-dev-proxy',
      configureServer(server) {
        server.middlewares.use('/api/admin-config', async (req, res) => {
          if (req.method !== 'GET') { res.statusCode = 405; res.setHeader('Allow', 'GET'); res.end(JSON.stringify({ ok: false })); return; }
          if (!supabaseUrl || !publicKey) { res.statusCode = 503; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ ok: false, error: 'game_config_unavailable' })); return; }
          try {
            const remote = await fetch(`${supabaseUrl.replace(/\/$/, '')}/rest/v1/game_admin_config?id=eq.main&select=config,version,updated_at`, { headers: { apikey: publicKey, Authorization: `Bearer ${publicKey}` } });
            if (!remote.ok) throw new Error('config unavailable');
            const rows = await remote.json() as Array<{config?:unknown;version?:number;updated_at?:string}>;
            const row=rows[0];res.statusCode=200;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(row?.config?{ok:true,config:row.config,version:row.version,updatedAt:row.updated_at}:{ok:false,error:'config_missing'}));
          } catch { res.statusCode=503;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:false,error:'game_config_unavailable'})); }
        });
      },
    }],
    server: { host: '0.0.0.0', allowedHosts: true },
    build: {
      rollupOptions: {
        input: {
          main: resolve(process.cwd(), 'index.html'),
          zombie: resolve(process.cwd(), 'zombie-bangla.html'),
          gameAdmin: resolve(process.cwd(), 'game-admin.html'),
          missionAudioAdmin: resolve(process.cwd(), 'mission-audio-admin.html'),
          adminDashboard: resolve(process.cwd(), 'admin-dashboard.html'),
        },
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/three/')) return 'three';
            if (id.includes('node_modules/@react-three/')) return 'r3f';
            if (id.includes('node_modules/react')) return 'react';
          },
        },
      },
    },
  };
});
