import {
  type AIProviderId,
  isValidProvider,
  readBoundedBody,
  redactSecret,
  sanitizeApiKey,
  sanitizeModelName,
  validateCustomBaseUrlWithDns,
} from './security.ts';

const TEST_TIMEOUT_MS = 12_000;
const CHAT_TIMEOUT_MS = 28_000;
const MAX_TEST_RESPONSE_BYTES = 64 * 1024;
const MAX_CHAT_RESPONSE_BYTES = 256 * 1024;
const MAX_MESSAGES = 16;
const MAX_MESSAGE_CHARS = 8_000;
const MAX_CONTEXT_CHARS = 24_000;

export interface ProviderCredentialsInput {
  provider: AIProviderId;
  model: string;
  apiKey: string;
  customBaseUrl?: string;
}

export interface NormalizedChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface WorkspaceContextPayload {
  boardName?: string;
  boardId?: string;
  activeFileName?: string;
  code?: string;
  circuitSummary?: string;
}

interface ParsedValidation<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export function validateCredentialsBody(body: Record<string, unknown>): ParsedValidation<ProviderCredentialsInput> {
  if (!isValidProvider(body.provider)) {
    return { ok: false, error: 'Unsupported provider. Choose OpenAI, Google Gemini, Anthropic Claude, or Custom.' };
  }
  const model = sanitizeModelName(body.model);
  if (!model) {
    return { ok: false, error: 'Enter a valid model identifier (letters, numbers, ".", "_", "-", ":", "/").' };
  }
  const apiKey = sanitizeApiKey(body.apiKey);
  if (!apiKey) {
    return { ok: false, error: 'Enter a valid API key (minimum 8 characters, single line).' };
  }

  let customBaseUrl: string | undefined;
  if (body.provider === 'custom') {
    if (typeof body.customBaseUrl !== 'string' || !body.customBaseUrl.trim()) {
      return { ok: false, error: 'Provide an HTTPS custom base URL (for example, https://api.example.com/v1).' };
    }
    customBaseUrl = body.customBaseUrl.trim();
  }

  return {
    ok: true,
    data: {
      provider: body.provider,
      model,
      apiKey,
      customBaseUrl,
    },
  };
}

export function validateMessages(rawMessages: unknown): ParsedValidation<NormalizedChatMessage[]> {
  if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
    return { ok: false, error: 'At least one user message is required.' };
  }
  const trimmed = rawMessages.slice(-MAX_MESSAGES);
  const result: NormalizedChatMessage[] = [];
  for (const item of trimmed) {
    if (!item || typeof item !== 'object') {
      return { ok: false, error: 'Invalid message format.' };
    }
    const candidate = item as Record<string, unknown>;
    if (candidate.role !== 'user' && candidate.role !== 'assistant') {
      continue;
    }
    if (typeof candidate.content !== 'string' || !candidate.content.trim()) {
      continue;
    }
    result.push({
      role: candidate.role,
      content: candidate.content.slice(0, MAX_MESSAGE_CHARS),
    });
  }
  if (result.length === 0 || result[result.length - 1].role !== 'user') {
    return { ok: false, error: 'The latest message must be from the user.' };
  }
  return { ok: true, data: result };
}

function buildSystemPrompt(context?: WorkspaceContextPayload): string {
  const parts = [
    'You are the embedded electronics coding assistant inside RoboVolt.',
    'Help users understand, write, review, comment, and debug beginner-friendly embedded C/C++ code.',
    'Always clearly distinguish AI suggestions and static code analysis from verified compilation, simulation, or hardware test results.',
    'Never claim you compiled, flashed, or electrically simulated the circuit.',
    'Flag board-specific voltage levels (5V for Arduino Uno vs 3.3V logic for ESP32 and Raspberry Pi Pico) and pin mapping assumptions when relevant.',
  ];

  if (context) {
    const boardLabel = typeof context.boardName === 'string' ? context.boardName.slice(0, 80) : 'Not selected';
    const fileLabel = typeof context.activeFileName === 'string' ? context.activeFileName.slice(0, 120) : 'None';
    const codeSnippet = typeof context.code === 'string' ? context.code.slice(0, 14_000) : '';
    const circuit = typeof context.circuitSummary === 'string' ? context.circuitSummary.slice(0, 6_000) : '';

    const contextBlock = [
      `Selected board: ${boardLabel}`,
      `Active file: ${fileLabel}`,
      circuit ? `Visual circuit summary:\n${circuit}` : 'Visual circuit summary: Empty canvas',
      codeSnippet ? `Current code:\n\`\`\`cpp\n${codeSnippet}\n\`\`\`` : 'Current code: (empty)',
    ]
      .join('\n')
      .slice(0, MAX_CONTEXT_CHARS);

    parts.push(`\nWorkspace context:\n${contextBlock}`);
  }

  return parts.join('\n');
}

function mapProviderHttpError(status: number, bodyText: string, apiKey: string, provider: AIProviderId): string {
  const safeSnippet = extractErrorMessage(bodyText, apiKey);
  if (status === 401 || status === 403) {
    return `Authentication rejected by ${providerLabel(provider)} (HTTP ${status}). Verify your API key and account permissions.`;
  }
  if (status === 404) {
    return `Endpoint or model not found on ${providerLabel(provider)} (HTTP 404). Check the model name and base URL.`;
  }
  if (status === 429) {
    const quotaHint = /quota|billing|credit|exceeded/i.test(safeSnippet)
      ? ' Free quota may be exhausted or billing may be required by your provider.'
      : ' Rate limit reached — wait a moment and try again.';
    return `${providerLabel(provider)} returned HTTP 429.${quotaHint} RoboVolt never switches to a paid service automatically.`;
  }
  if (status >= 500) {
    return `${providerLabel(provider)} is temporarily unavailable (HTTP ${status}).`;
  }
  return safeSnippet
    ? `${providerLabel(provider)} error (HTTP ${status}): ${safeSnippet}`
    : `${providerLabel(provider)} request failed (HTTP ${status}).`;
}

function providerLabel(provider: AIProviderId): string {
  switch (provider) {
    case 'openai':
      return 'OpenAI';
    case 'gemini':
      return 'Google Gemini';
    case 'anthropic':
      return 'Anthropic Claude';
    case 'custom':
      return 'Custom endpoint';
  }
}

function extractErrorMessage(bodyText: string, apiKey: string): string {
  try {
    const parsed = JSON.parse(bodyText) as Record<string, unknown>;
    const err = parsed.error;
    if (typeof err === 'string') return redactSecret(err, apiKey).slice(0, 260);
    if (err && typeof err === 'object') {
      const msg = (err as Record<string, unknown>).message;
      if (typeof msg === 'string') return redactSecret(msg, apiKey).slice(0, 260);
    }
    if (typeof parsed.message === 'string') return redactSecret(parsed.message, apiKey).slice(0, 260);
  } catch {
    // Non-JSON error body; return safe truncated snippet
  }
  return redactSecret(bodyText.replace(/\s+/g, ' ').trim(), apiKey).slice(0, 200);
}

async function resolveEndpointUrl(creds: ProviderCredentialsInput): Promise<{ ok: boolean; url?: string; error?: string }> {
  if (creds.provider === 'openai') {
    return { ok: true, url: 'https://api.openai.com/v1/chat/completions' };
  }
  if (creds.provider === 'gemini') {
    return {
      ok: true,
      url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(creds.model)}:generateContent`,
    };
  }
  if (creds.provider === 'anthropic') {
    return { ok: true, url: 'https://api.anthropic.com/v1/messages' };
  }

  const check = await validateCustomBaseUrlWithDns(creds.customBaseUrl ?? '');
  if (!check.ok || !check.normalizedUrl) {
    return { ok: false, error: check.error ?? 'Invalid custom base URL.' };
  }
  const base = check.normalizedUrl;
  const chatUrl = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
  return { ok: true, url: chatUrl };
}

function buildProviderRequest(
  creds: ProviderCredentialsInput,
  systemPrompt: string,
  messages: NormalizedChatMessage[],
  maxTokens: number
): { headers: Record<string, string>; body: string } {
  if (creds.provider === 'gemini') {
    return {
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': creds.apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: messages.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        generationConfig: {
          maxOutputTokens: maxTokens,
          temperature: 0.3,
        },
      }),
    };
  }

  if (creds.provider === 'anthropic') {
    return {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': creds.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: creds.model,
        max_tokens: maxTokens,
        system: systemPrompt,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
      }),
    };
  }

  return {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${creds.apiKey}`,
    },
    body: JSON.stringify({
      model: creds.model,
      max_tokens: maxTokens,
      temperature: 0.3,
      messages: [{ role: 'system', content: systemPrompt }, ...messages],
    }),
  };
}

function extractReplyText(provider: AIProviderId, payload: Record<string, unknown>): string {
  if (provider === 'gemini') {
    const candidates = payload.candidates as Array<{ content?: { parts?: Array<{ text?: string }> } }> | undefined;
    const text = candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim();
    if (text) return text;
    throw new Error('Gemini returned no text output for this request.');
  }

  if (provider === 'anthropic') {
    const content = payload.content as Array<{ type?: string; text?: string }> | undefined;
    const text = content
      ?.filter((block) => block.type === 'text')
      .map((block) => block.text ?? '')
      .join('\n')
      .trim();
    if (text) return text;
    throw new Error('Anthropic returned no text output for this request.');
  }

  const choices = payload.choices as Array<{ message?: { content?: string } }> | undefined;
  const text = choices?.[0]?.message?.content?.trim();
  if (text) return text;
  throw new Error('The provider returned an empty completion.');
}

function formatFetchException(err: unknown, apiKey: string, provider: AIProviderId): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
    return `Connection to ${providerLabel(provider)} timed out. Check your network and endpoint URL.`;
  }
  return redactSecret(`Unable to reach ${providerLabel(provider)}: ${msg}`, apiKey);
}

export async function runConnectionTest(creds: ProviderCredentialsInput): Promise<{
  ok: boolean;
  provider: AIProviderId;
  model: string;
  latencyMs?: number;
  message: string;
  status: number;
}> {
  const endpoint = await resolveEndpointUrl(creds);
  if (!endpoint.ok || !endpoint.url) {
    return {
      ok: false,
      provider: creds.provider,
      model: creds.model,
      message: endpoint.error ?? 'Endpoint validation failed.',
      status: 400,
    };
  }

  const req = buildProviderRequest(
    creds,
    'Respond with exactly OK.',
    [{ role: 'user', content: 'Connection check. Reply with OK.' }],
    16
  );

  const startedAt = Date.now();
  try {
    const response = await fetch(endpoint.url, {
      method: 'POST',
      headers: req.headers,
      body: req.body,
      redirect: 'error',
      signal: AbortSignal.timeout(TEST_TIMEOUT_MS),
    });

    const rawBody = await readBoundedBody(response, MAX_TEST_RESPONSE_BYTES);
    const latencyMs = Date.now() - startedAt;

    if (!response.ok) {
      return {
        ok: false,
        provider: creds.provider,
        model: creds.model,
        latencyMs,
        message: mapProviderHttpError(response.status, rawBody, creds.apiKey, creds.provider),
        status: response.status >= 400 && response.status < 600 ? 502 : 400,
      };
    }

    const parsed = JSON.parse(rawBody) as Record<string, unknown>;
    extractReplyText(creds.provider, parsed);

    return {
      ok: true,
      provider: creds.provider,
      model: creds.model,
      latencyMs,
      message: `Connected to ${providerLabel(creds.provider)} (${creds.model}) in ${latencyMs} ms. Key was used transiently and not saved.`,
      status: 200,
    };
  } catch (err) {
    return {
      ok: false,
      provider: creds.provider,
      model: creds.model,
      message: formatFetchException(err, creds.apiKey, creds.provider),
      status: 502,
    };
  }
}

export async function runProviderChat(
  creds: ProviderCredentialsInput,
  messages: NormalizedChatMessage[],
  context?: WorkspaceContextPayload
): Promise<{
  ok: boolean;
  provider: AIProviderId;
  model: string;
  reply?: string;
  error?: string;
  status: number;
}> {
  const endpoint = await resolveEndpointUrl(creds);
  if (!endpoint.ok || !endpoint.url) {
    return {
      ok: false,
      provider: creds.provider,
      model: creds.model,
      error: endpoint.error ?? 'Endpoint validation failed.',
      status: 400,
    };
  }

  const systemPrompt = buildSystemPrompt(context);
  const req = buildProviderRequest(creds, systemPrompt, messages, 1200);

  try {
    const response = await fetch(endpoint.url, {
      method: 'POST',
      headers: req.headers,
      body: req.body,
      redirect: 'error',
      signal: AbortSignal.timeout(CHAT_TIMEOUT_MS),
    });

    const rawBody = await readBoundedBody(response, MAX_CHAT_RESPONSE_BYTES);
    if (!response.ok) {
      return {
        ok: false,
        provider: creds.provider,
        model: creds.model,
        error: mapProviderHttpError(response.status, rawBody, creds.apiKey, creds.provider),
        status: response.status >= 400 && response.status < 600 ? 502 : 400,
      };
    }

    const parsed = JSON.parse(rawBody) as Record<string, unknown>;
    const reply = redactSecret(extractReplyText(creds.provider, parsed), creds.apiKey);

    return {
      ok: true,
      provider: creds.provider,
      model: creds.model,
      reply,
      status: 200,
    };
  } catch (err) {
    return {
      ok: false,
      provider: creds.provider,
      model: creds.model,
      error: formatFetchException(err, creds.apiKey, creds.provider),
      status: 502,
    };
  }
}
