import { defineConfig, mergeConfig } from 'vite';
import base from '../vite.config.js';
import { fileURLToPath } from 'node:url';
const real = fileURLToPath(new URL('../src/lib/supabase.js', import.meta.url));
const mock = fileURLToPath(new URL('./mock-supabase.js', import.meta.url));
export default mergeConfig(base, defineConfig({
  root: fileURLToPath(new URL('..', import.meta.url)),
  plugins: [{
    name: 'qa-mock', enforce: 'pre',
    async resolveId(src, importer) {
      if (src === '@/lib/supabase.js' || src.endsWith('/lib/supabase.js')) return mock;
    },
    transformIndexHtml(html) {
      return html.replace('<head>', `<head><script>(function(){var p=new URLSearchParams(location.search);var t=p.get('theme');if(t)localStorage.setItem('frp-theme',t);})();</script>`);
    }
  }],
  server: { port: 5199, host: '127.0.0.1' }
}));
