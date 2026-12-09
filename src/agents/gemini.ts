const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';
export const DEFAULT_MODEL = 'gemini-3.5-flash';
export const FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-flash-latest'];

const KEY_STORE = 'trio.gemini.key';
const BUILD_KEY = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined) || '';

export const getKey = () => {
  try {
    return localStorage.getItem(KEY_STORE) || BUILD_KEY;
  } catch {
    return BUILD_KEY;
  }
};
export const setKey = (k: string) => {
  try {
    if (k) localStorage.setItem(KEY_STORE, k.trim());
    else localStorage.removeItem(KEY_STORE);
  } catch {
    /* private mode */
  }
};
export const hasBuildKey = () => !!BUILD_KEY;
/** True when the visitor pasted their own key (it then wins over the built-in demo key). */
export const hasOwnKey = () => {
  try {
    return !!localStorage.getItem(KEY_STORE);
  } catch {
    return false;
  }
};

export class GeminiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

/** One structured call: system prompt + user prompt → JSON validated by responseSchema. */
export async function callJSON<T>(opts: { system: string; user: string; schema: object; model?: string; temperature?: number; signal?: AbortSignal }): Promise<{ data: T; model: string }> {
  const key = getKey();
  if (!key) throw new GeminiError('No API key');
  const models = [opts.model || DEFAULT_MODEL, ...FALLBACK_MODELS.filter((m) => m !== opts.model)];
  let lastErr: unknown;
  for (const model of models) {
    try {
      // Low thinking keeps each agent turn to a few seconds; 2.x models take a token budget instead of a level.
      const thinkingConfig = model.startsWith('gemini-2') ? { thinkingBudget: 512 } : { thinkingLevel: 'low' };
      const timeout = AbortSignal.timeout(28000);
      const signal = opts.signal && 'any' in AbortSignal ? AbortSignal.any([opts.signal, timeout]) : timeout;
      const res = await fetch(`${ENDPOINT}/${model}:generateContent`, {
        method: 'POST',
        signal,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: opts.system }] },
          contents: [{ role: 'user', parts: [{ text: opts.user }] }],
          generationConfig: {
            temperature: opts.temperature ?? 0.4,
            responseMimeType: 'application/json',
            responseSchema: opts.schema,
            thinkingConfig,
            // Bounds the rare schema-mode runaway where a model keeps emitting tokens until the cap.
            maxOutputTokens: 8192,
          },
        }),
      });
      if (!res.ok) {
        const body = await res.text();
        // 404 = model not available for this key → try the next one. Auth errors are final.
        if (res.status === 401 || res.status === 403) throw new GeminiError(`Gemini rejected the key (${res.status})`, res.status);
        lastErr = new GeminiError(`Gemini ${res.status}: ${body.slice(0, 160)}`, res.status);
        continue;
      }
      const json = await res.json();
      const text: string = json?.candidates?.[0]?.content?.parts?.filter((p: { text?: string; thought?: boolean }) => p.text && !p.thought).map((p: { text: string }) => p.text).join('') ?? '';
      return { data: JSON.parse(stripFences(text)) as T, model };
    } catch (e) {
      if (e instanceof GeminiError && (e.status === 401 || e.status === 403)) throw e;
      if ((e as Error).name === 'AbortError' && opts.signal?.aborted) throw e;
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new GeminiError('Gemini call failed');
}

const stripFences = (t: string) => t.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
