const encoder = new TextEncoder();

export async function requestGeneration({ url, prompt, token, context, limits, signal, fetcher = fetch }) {
  const instruction = prompt.trim();
  if (!url) throw new Error('The generation API is not configured.');
  if (!instruction || encoder.encode(instruction).length > limits.promptBytes) {
    throw new Error(`Enter a prompt up to ${limits.promptBytes} bytes.`);
  }
  if (!token.trim()) throw new Error('Enter your access token.');
  const body = JSON.stringify({ version: 1, prompt: instruction, context });
  if (encoder.encode(body).length > limits.requestBytes) throw new Error('The generation request is too large.');
  const timeout = AbortSignal.timeout(limits.clientTimeoutSeconds * 1000);
  const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
  let response;
  let payload;
  try {
    response = await fetcher(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token.trim()}` },
      cache: 'no-store',
      credentials: 'omit',
      // A redirect must never receive the private access token.
      redirect: 'error',
      body,
      signal: requestSignal,
    });
    payload = await response.json();
  } catch (error) {
    if (signal?.aborted) throw error;
    if (timeout.aborted) throw new Error('Generation timed out.');
    if (response?.ok) throw new Error('The generation service returned invalid JSON.');
    throw new Error('The generation service could not be reached.');
  }
  if (!response.ok) {
    const message = payload?.error?.message;
    throw new Error(typeof message === 'string' && message.length <= 200 ? message :
      `Generation failed (HTTP ${response.status}).`);
  }
  return payload;
}

export function createGenerationController({ request, registry, report, yieldForStatus = () => new Promise(resolve => setTimeout(resolve, 0)) }) {
  let pending = null;

  return {
    async generate(prompt, token) {
      if (pending) return false;
      const run = new AbortController();
      pending = run;
      report('Generating...');
      try {
        const result = await request({ prompt, token, context: registry.context(), signal: run.signal });
        if (pending !== run) return false;
        report('Validating...');
        await yieldForStatus();
        if (pending !== run) return false;
        let warnings;
        try {
          warnings = registry.apply(result);
        } catch (error) {
          throw new Error(`Generated assets were rejected. ${error.message}`);
        }
        const notes = Array.isArray(warnings) ? warnings : [];
        report('Completed', notes.length ? 'Warning: ' + notes.slice(0, 4).join(' ') +
          (notes.length > 4 ? ' (+' + (notes.length - 4) + ' more adjustments.)' : '') + ' ' + result.message : result.message);
        return true;
      } catch (error) {
        if (pending === run) report('Failed', error.message);
        return false;
      } finally {
        if (pending === run) pending = null;
      }
    },
    reset() {
      const previous = pending;
      pending = null;
      previous?.abort();
      registry.reset();
      report('');
    },
  };
}
