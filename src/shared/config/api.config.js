/**
 * Backend base URL. Must be http(s); in production it must be https so tokens
 * and verification links never travel in clear text.
 */
function resolveApiBaseUrl(value) {
  const fallback = 'http://localhost:4000/api/v1';
  try {
    const url = new URL(value || fallback);
    const okProtocol = url.protocol === 'https:' || (import.meta.env.DEV && url.protocol === 'http:');
    if (!okProtocol) throw new Error('insecure');
    return url.toString().replace(/\/+$/, '');
  } catch {
    if (import.meta.env.DEV) {
      console.warn('[api.config] Invalid VITE_API_URL, falling back to', fallback);
      return fallback;
    }
    throw new Error('VITE_API_URL must be a valid https URL in production.');
  }
}

export const API_BASE_URL = resolveApiBaseUrl(
  import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL
);
