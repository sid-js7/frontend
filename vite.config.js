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
function cspPlugin(apiOrigin, imageOrigins) {
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    // Match banners and standings screenshots: Cloudflare R2 (and S3 for
    // images uploaded before the move).
    `img-src 'self' data: blob:${imageOrigins ? ` ${imageOrigins}` : ''}`,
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

/** VITE_IMAGE_BASE_URL may list several addresses, comma-separated. */
function imageOriginsOf(value) {
  return [...new Set(String(value ?? '').split(/[\s,]+/).map(originOf).filter(Boolean))].join(' ');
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
    plugins: [react(), tailwindcss(), cspPlugin(originOf(env.VITE_API_URL || env.VITE_API_BASE_URL), imageOriginsOf(env.VITE_IMAGE_BASE_URL))],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    server: { port: 5173, headers: securityHeaders },
    preview: { port: 4173, headers: securityHeaders },
    build: {
      sourcemap: false
    },
    // Only for the prerender build: gsap/ScrollTrigger has no file extension, which Node cannot import.
    ssr: { noExternal: ['gsap', '@gsap/react'] }
  };
});
