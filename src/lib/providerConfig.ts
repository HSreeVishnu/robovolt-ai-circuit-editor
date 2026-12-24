import type { AIProviderId } from '../types';

export interface ProviderMeta {
  id: AIProviderId;
  label: string;
  defaultModel: string;
  placeholderKey: string;
  freeTierNote: string;
  endpointSummary: string;
  requiresBaseUrl?: boolean;
}

export const PROVIDER_CATALOG: Record<AIProviderId, ProviderMeta> = {
  openai: {
    id: 'openai',
    label: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    placeholderKey: 'sk-...',
    freeTierNote: 'OpenAI API usage generally requires funded API credits or an active free grant.',
    endpointSummary: 'https://api.openai.com/v1/chat/completions',
  },
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    defaultModel: 'gemini-2.0-flash',
    placeholderKey: 'AIza...',
    freeTierNote: 'Google AI Studio offers a rate-limited free tier for eligible models (check your account quota).',
    endpointSummary: 'https://generativelanguage.googleapis.com/v1beta',
  },
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic Claude',
    defaultModel: 'claude-3-5-haiku-latest',
    placeholderKey: 'sk-ant-...',
    freeTierNote: 'Anthropic API usage requires a developer account with API credits or trial balance.',
    endpointSummary: 'https://api.anthropic.com/v1/messages',
  },
  custom: {
    id: 'custom',
    label: 'Custom OpenAI-Compatible',
    defaultModel: '',
    placeholderKey: 'Enter endpoint API key',
    freeTierNote: 'Supports public HTTPS OpenAI-compatible gateways (local/private URLs are blocked by server security rules).',
    endpointSummary: 'User-specified public HTTPS /v1 endpoint',
    requiresBaseUrl: true,
  },
};

export const PROVIDER_ORDER: AIProviderId[] = ['gemini', 'openai', 'anthropic', 'custom'];

export interface ProviderFormErrors {
  model?: string;
  apiKey?: string;
  customBaseUrl?: string;
}

export function validateProviderForm(input: {
  provider: AIProviderId;
  model: string;
  apiKey: string;
  customBaseUrl: string;
}): ProviderFormErrors {
  const errors: ProviderFormErrors = {};

  const model = input.model.trim();
  if (!model) {
    errors.model = 'Model name is required.';
  } else if (!/^[a-zA-Z0-9._:/-]+$/.test(model)) {
    errors.model = 'Model name may only contain letters, numbers, ".", "_", "-", ":", and "/".';
  }

  const key = input.apiKey.trim();
  if (!key) {
    errors.apiKey = 'API key is required to test or use live AI mode.';
  } else if (key.length < 8) {
    errors.apiKey = 'API key looks too short (minimum 8 characters).';
  } else if (/[\r\n]/.test(key)) {
    errors.apiKey = 'API key must be a single line without spaces or breaks.';
  }

  if (input.provider === 'custom') {
    const rawUrl = input.customBaseUrl.trim();
    if (!rawUrl) {
      errors.customBaseUrl = 'Custom HTTPS base URL is required.';
    } else {
      try {
        const parsed = new URL(rawUrl);
        if (parsed.protocol !== 'https:') {
          errors.customBaseUrl = 'Custom base URL must start with https://';
        } else if (parsed.username || parsed.password) {
          errors.customBaseUrl = 'Credentials embedded in the URL are not allowed.';
        } else if (
          parsed.hostname === 'localhost' ||
          parsed.hostname === '127.0.0.1' ||
          parsed.hostname.endsWith('.local') ||
          parsed.hostname.endsWith('.internal')
        ) {
          errors.customBaseUrl = 'Localhost and internal hostnames are blocked for security.';
        }
      } catch {
        errors.customBaseUrl = 'Enter a valid HTTPS URL (for example, https://api.example.com/v1).';
      }
    }
  }

  return errors;
}
