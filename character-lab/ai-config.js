export function apiUrl(value, { allowLocal = false } = {}) {
  if (typeof value !== 'string') throw new Error('Invalid Character Lab API URL.');
  if (!value.trim()) return '';
  if (!/^https?:\/\//i.test(value.trim())) throw new Error('Use an absolute Character Lab API URL.');
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error('Invalid Character Lab API URL.');
  }
  const local = allowLocal && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) ||
      url.username || url.password || url.hash || url.search) {
    throw new Error('Use an HTTPS API URL without credentials, a query, or a fragment.');
  }
  return url.href;
}

export async function loadAiConfig(fetchConfig = fetch) {
  // This file is written at Pages packaging time. It is independent of the PWA release.
  const response = await fetchConfig('./character-lab/ai-deployment.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('The generation configuration could not be loaded.');
  const deployment = await response.json();
  const localPage = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  return apiUrl(deployment.apiUrl, { allowLocal: localPage });
}
