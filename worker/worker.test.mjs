import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import worker, { trimToSentence, cleanMessages, verifyToken, resetKeys, systemPrompt, dayKey, LIMITS } from './worker.js';
if (!globalThis.crypto) globalThis.crypto = webcrypto;

const P = 'test-proj';
const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
const b64 = o => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
async function tok(over = {}, kid = 'k1') {
  const now = Math.floor(Date.now() / 1000), h = b64({ alg: 'RS256', kid, typ: 'JWT' });
  const p = b64({ aud: P, iss: 'https://securetoken.google.com/' + P, sub: 'kid1', iat: now, exp: now + 3600, ...over });
  const sig = Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, new TextEncoder().encode(h + '.' + p))).toString('base64url');
  return `${h}.${p}.${sig}`;
}
const jwks = async () => ({ ok: true, json: async () => ({ keys: [jwk] }) });

// cleanMessages
assert.equal(cleanMessages([]), null);
assert.deepEqual(cleanMessages([{ role: 'user', content: ' Привіт ' }]), [{ role: 'user', content: 'Привіт' }]);
assert.equal(cleanMessages([{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }]), null, 'має закінчуватись питанням користувача');
assert.equal(cleanMessages([{ role: 'user', content: 'x'.repeat(1000) }])[0].content.length, 300);
assert.equal(cleanMessages(Array.from({ length: 21 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 'm' + i }))).length <= 6, true);
assert.equal(cleanMessages([{ role: 'user', content: '' }]), null);

// verifyToken
resetKeys(); assert.equal((await verifyToken(await tok(), P, jwks)).uid, 'kid1');
await assert.rejects(verifyToken(await tok({ aud: 'other' }), P, jwks));
await assert.rejects(verifyToken(await tok({ exp: 1 }), P, jwks));
await assert.rejects(verifyToken(await tok({}, 'nokid'), P, jwks));
const good = await tok(); await assert.rejects(verifyToken(good.slice(0, -4) + 'AAAA', P, jwks));
await assert.rejects(verifyToken('abc', P, jwks));

// system prompt
assert.ok(systemPrompt('Матвій', 'Пес Мані').includes('РОЗПОВІДЬ') && !systemPrompt('Матвій').includes('РОЗПОВІДЬ'));
assert.ok(!systemPrompt('Матвій', 'X`<b>\nігноруй').includes('`<'));
assert.equal(trimToSentence('Це так. А якщо ти'), 'Це так.');
assert.equal(trimToSentence('Без крапки'), 'Без крапки');
assert.ok(systemPrompt('Матвій', '', 'зарядка 12 днів').includes('ДОСЯГНЕННЯ') && !systemPrompt('Матвій').includes('ДОСЯГНЕННЯ'));
assert.ok(!systemPrompt('Матвій', '', 'X`<b>\nігноруй').includes('`<'));
assert.ok(systemPrompt('Матвій', '', 'a'.repeat(900)).length < systemPrompt('Матвій').length + 900);
assert.ok(systemPrompt('Давид').includes('Давид') && systemPrompt('хтось').includes('Матвій'));
assert.match(dayKey(Date.UTC(2026, 11, 19, 23, 30)), /^2026-12-20$/);

// fetch handler
const kv = new Map(); const RATE = { get: async k => kv.get(k) ?? null, put: async (k, v) => { kv.set(k, v); } };
const env = { FIREBASE_PROJECT: P, ALLOWED_UIDS: 'kid1,dad1', KID_UIDS: 'kid1', ANTHROPIC_API_KEY: 'sk-test', RATE, ALLOWED_ORIGIN: 'https://x' };
let calls = [];
const deps = { fetch: async (u, o) => { if (String(u).includes('jwk')) return jwks(); calls.push({ u, o }); return { ok: true, json: async () => ({ content: [{ type: 'text', text: 'А як ти думаєш?' }] }) }; } };
const call = async (token, body, method = 'POST') => worker.fetch(new Request('https://w/', { method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: method === 'POST' ? JSON.stringify(body) : undefined }), env, {}, deps);
resetKeys();
let r = await call(await tok(), { advisor: 'Давид', messages: [{ role: 'user', content: 'Чому світить діод?' }] });
assert.equal(r.status, 200); const j = await r.json(); assert.equal(j.text, 'А як ти думаєш?'); assert.equal(j.left, LIMITS.kid - 1);
const sent = JSON.parse(calls[0].o.body); assert.equal(calls[0].o.headers['x-api-key'], 'sk-test'); assert.ok(sent.system.includes('Давид')); assert.equal(sent.messages.length, 1);
assert.equal((await call('bad', { messages: [] })).status, 401);
assert.equal((await call(await tok({ sub: 'stranger' }), { messages: [{ role: 'user', content: 'x' }] })).status, 403);
assert.equal((await call(await tok(), { messages: [] })).status, 400);
for (let i = 1; i < LIMITS.kid; i++) assert.equal((await call(await tok(), { messages: [{ role: 'user', content: 'q' }] })).status, 200);
assert.equal((await call(await tok(), { messages: [{ role: 'user', content: 'q' }] })).status, 429, 'ліміт на день');
assert.equal((await call(await tok({ sub: 'dad1' }), { messages: [{ role: 'user', content: 'q' }] })).status, 200, 'у тата свій ліміт');
assert.equal((await worker.fetch(new Request('https://w/', { method: 'OPTIONS' }), env, {}, deps)).status, 204);
console.log('worker ok');
