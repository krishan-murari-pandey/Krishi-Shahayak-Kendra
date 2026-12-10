import { defineConfig, loadEnv } from 'vite';

function createApiProxy(target) {
  return {
    '/api': {
      target,
      changeOrigin: true,
      secure: false,
      ws: true,
      timeout: 30000,
      proxyTimeout: 30000,
      configure(proxy) {
        proxy.on('error', (err) => {
          const reason = err?.code || err?.message || 'Unknown proxy error';
          console.error(`[vite-proxy] HTTP Proxy Error: ${reason}`);
          console.error(`[vite-proxy] Backend target: ${target}`);
          console.error(`[vite-proxy] Ensure the backend is running: npm run dev:server`);
        });
        
        proxy.on('proxyReq', (proxyReq, req, res) => {
          console.log(`[vite-proxy] ${req.method} ${req.url} -> ${target}${req.url}`);
        });
      }
    },
    '/socket.io': {
      target,
      changeOrigin: true,
      secure: false,
      ws: true
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backendPort = Number(env.VITE_BACKEND_PORT || env.PORT) || 8787;
  const apiTarget = env.VITE_API_TARGET || `http://127.0.0.1:${backendPort}`;

  console.log(`[vite] API proxy target: ${apiTarget}`);

  return {
    server: {
      proxy: createApiProxy(apiTarget),
      middlewareMode: false
    },
    preview: {
      proxy: createApiProxy(apiTarget),
      middlewareMode: false
    }
  };
});
