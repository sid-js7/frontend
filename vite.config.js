import { fileURLToPath, URL } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// Headers applied by the dev and preview servers. Mirror them on the real
// host (Nginx / Vercel / Netlify) — see public/_headers.
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin'
};

/**
 * Adds a strict Content-Security-Policy to the production HTML only.
 * (In dev, Vite's React Refresh needs an inline script, which a strict
 * CSP would block.)
 */
function cspPlugin(apiOrigin, imageOrigin) {
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    // Match banners and standings screenshots are served from S3 / a CDN.
    `img-src 'self' data: blob:${imageOrigin ? ` ${imageOrigin}` : ''}`,
    `connect-src 'self'${apiOrigin ? ` ${apiOrigin}` : ''}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-src 'none'",
    'upgrade-insecure-requests'
  ].join('; ');

  return {
    name: 'graxarena-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<meta charset="UTF-8" />',
        `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`
      );
    }
  };
}

function originOf(url) {
  try {
    return new URL(url).origin;
  } catch {
    return '';
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');

  return {
    plugins: [react(), tailwindcss(), cspPlugin(originOf(env.VITE_API_URL || env.VITE_API_BASE_URL), originOf(env.VITE_IMAGE_BASE_URL))],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    server: { port: 5173, headers: securityHeaders },
    preview: { port: 4173, headers: securityHeaders },
    build: {
      sourcemap: false
    }
  };
});
