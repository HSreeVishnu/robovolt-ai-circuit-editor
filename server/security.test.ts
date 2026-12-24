import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isBlockedIPv4,
  isBlockedIPv6,
  redactSecret,
  sanitizeApiKey,
  sanitizeModelName,
  validateCustomBaseUrlSyntax,
  validateCustomBaseUrlWithDns,
} from './security.ts';

test('blocks private, loopback, link-local, and metadata IPv4 addresses', () => {
  assert.equal(isBlockedIPv4('127.0.0.1'), true);
  assert.equal(isBlockedIPv4('10.0.0.15'), true);
  assert.equal(isBlockedIPv4('172.16.5.4'), true);
  assert.equal(isBlockedIPv4('192.168.1.10'), true);
  assert.equal(isBlockedIPv4('169.254.169.254'), true);
  assert.equal(isBlockedIPv4('0.0.0.0'), true);
  assert.equal(isBlockedIPv4('8.8.8.8'), false);
  assert.equal(isBlockedIPv4('1.1.1.1'), false);
});

test('blocks loopback, link-local, and unique-local IPv6 addresses', () => {
  assert.equal(isBlockedIPv6('::1'), true);
  assert.equal(isBlockedIPv6('::ffff:127.0.0.1'), true);
  assert.equal(isBlockedIPv6('fe80::1'), true);
  assert.equal(isBlockedIPv6('fc00::1234'), true);
  assert.equal(isBlockedIPv6('2606:4700:4700::1111'), false);
});

test('custom base URL validation enforces HTTPS and blocks local/metadata hosts', () => {
  assert.equal(validateCustomBaseUrlSyntax('http://api.example.com/v1').ok, false);
  assert.equal(validateCustomBaseUrlSyntax('https://localhost:8080/v1').ok, false);
  assert.equal(validateCustomBaseUrlSyntax('https://127.0.0.1/v1').ok, false);
  assert.equal(validateCustomBaseUrlSyntax('https://169.254.169.254/latest/meta-data').ok, false);
  assert.equal(validateCustomBaseUrlSyntax('https://user:pass@api.example.com/v1').ok, false);
  assert.equal(validateCustomBaseUrlSyntax('https://api.example.com/v1?foo=bar').ok, false);
  const ok = validateCustomBaseUrlSyntax('https://api.groq.com/openai/v1/');
  assert.equal(ok.ok, true);
  assert.equal(ok.normalizedUrl, 'https://api.groq.com/openai/v1');
});

test('DNS SSRF guard rejects hostnames resolving to private IPs', async () => {
  const blocked = await validateCustomBaseUrlWithDns('https://evil.example.com/v1', async () => [
    { address: '10.0.0.8', family: 4 },
  ]);
  assert.equal(blocked.ok, false);

  const allowed = await validateCustomBaseUrlWithDns('https://api.example.com/v1', async () => [
    { address: '104.18.2.1', family: 4 },
  ]);
  assert.equal(allowed.ok, true);
});

test('redactSecret removes API keys and bearer tokens', () => {
  const fakeKey = 'test-token-value-12345';
  const redacted = redactSecret(`Failed auth for ${fakeKey} using Bearer abcdefgh123456`, fakeKey);
  assert.equal(redacted.includes(fakeKey), false);
  assert.equal(redacted.includes('abcdefgh123456'), false);
});

test('model and key sanitizers reject invalid inputs', () => {
  assert.equal(sanitizeModelName('gpt-4o-mini'), 'gpt-4o-mini');
  assert.equal(sanitizeModelName('bad model!'), null);
  assert.equal(sanitizeApiKey('short'), null);
  assert.equal(sanitizeApiKey('valid-length-key\nline2'), null);
  assert.equal(sanitizeApiKey('valid-length-key'), 'valid-length-key');
});
