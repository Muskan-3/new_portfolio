import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

const source = readFileSync(
  new URL('../api/contact.ts', import.meta.url),
  'utf8',
);
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
// Written inside the project so the handler can resolve `resend`.
const tmp = new URL('../node_modules/.tmp/', import.meta.url);
mkdirSync(tmp, { recursive: true });
writeFileSync(new URL('contact.mjs', tmp), compiled);
const api = await import(new URL('contact.mjs', tmp).href);
const {
  validate,
  buildEmail,
  handleContact,
  createRateLimiter,
  originAllowed,
} = api;

const good = {
  name: 'Jane Doe',
  email: 'jane@example.com',
  service: 'Web Development',
  message: 'Hello, I would like a website.',
  elapsed: 8000,
  website: '',
};
const env = { RESEND_API_KEY: 're_fake', CONTACT_TO_EMAIL: 'me@example.com' };
const origin = 'https://muskanshrivastava.me';
const make = (over = {}, send, limiter = createRateLimiter()) => {
  const sent = [];
  const deps = {
    env,
    limiter,
    send: send ?? (async (m) => (sent.push(m), { error: null })),
  };
  return {
    sent,
    run: (body = good, req = {}) =>
      handleContact(
        {
          method: 'POST',
          origin,
          ip: '1.1.1.1',
          body: { ...body, ...over },
          ...req,
        },
        deps,
      ),
  };
};

test('validate accepts a good enquiry and strips control characters', () => {
  const r = validate({
    ...good,
    name: ' Jane\u0000\nDoe ',
    message: 'line1\r\nline2\u0007 ok ok',
  });
  assert.equal(r.ok, true);
  assert.equal(r.value.name, 'JaneDoe');
  assert.equal(r.value.message, 'line1\nline2 ok ok');
});

test('validate rejects every bad field', () => {
  const r = validate({
    name: 'J',
    email: 'nope',
    service: 'Hacking',
    message: 'short',
  });
  assert.deepEqual(Object.keys(r.fields).sort(), [
    'email',
    'message',
    'name',
    'service',
  ]);
  assert.equal(validate({ ...good, name: 'x'.repeat(81) }).ok, false);
  assert.equal(validate({ ...good, message: 'x'.repeat(2001) }).ok, false);
  assert.equal(
    validate({ ...good, email: `${'a'.repeat(250)}@b.co` }).ok,
    false,
  );
  assert.equal(validate(null).ok, false);
  assert.equal(validate({ ...good, name: 42 }).ok, false);
});

test('email escapes user input and keeps line breaks', () => {
  const m = buildEmail(
    { ...good, name: '<b>Eve</b>', message: '<script>x</script>\nline2' },
    new Date('2026-01-01T00:00:00Z'),
  );
  assert.ok(!m.html.includes('<script>') && !m.html.includes('<b>Eve'));
  assert.ok(m.html.includes('&lt;script&gt;') && m.html.includes('<br>'));
  assert.ok(m.html.includes('5:30') && m.html.includes('Asia/Kolkata'));
  assert.equal(
    m.subject,
    'New portfolio enquiry: Web Development from <b>Eve</b>',
  );
});

test('sends with the right envelope (mocked)', async () => {
  const t = make();
  const r = await t.run();
  assert.deepEqual(r, { status: 200, body: { ok: true } });
  assert.equal(t.sent.length, 1);
  assert.equal(t.sent[0].from, 'Portfolio <onboarding@resend.dev>');
  assert.equal(t.sent[0].to, 'me@example.com');
  assert.equal(t.sent[0].replyTo, 'jane@example.com');
});

test('405, origin, validation and too-fast submissions are rejected', async () => {
  const t = make();
  assert.equal((await t.run(good, { method: 'GET' })).status, 405);
  assert.equal(
    (await t.run(good, { origin: 'https://evil.example' })).status,
    403,
  );
  assert.equal((await t.run(good, { origin: undefined })).status, 403);
  assert.equal((await t.run({ ...good, elapsed: 1000 })).status, 400);
  assert.equal((await t.run({ ...good, elapsed: undefined })).status, 400);
  assert.equal((await t.run({ ...good, email: 'x' })).status, 400);
  assert.equal((await t.run('{bad json')).status, 400);
  assert.equal(t.sent.length, 0);
  assert.equal(originAllowed('http://localhost:3000'), true);
  assert.equal(originAllowed('https://localhost.evil.com'), false);
});

test('honeypot returns ok without sending', async () => {
  const t = make();
  const r = await t.run({ ...good, website: 'http://spam' });
  assert.deepEqual(r, { status: 200, body: { ok: true } });
  assert.equal(t.sent.length, 0);
});

test('rate limit: 4th message from one IP in 10 minutes is a 429', async () => {
  let clock = 0;
  const t = make(
    {},
    undefined,
    createRateLimiter(3, 600000, () => clock),
  );
  for (let i = 0; i < 3; i++) assert.equal((await t.run()).status, 200);
  assert.equal((await t.run()).status, 429);
  assert.equal((await t.run(good, { ip: '2.2.2.2' })).status, 200);
  clock = 600001;
  assert.equal((await t.run()).status, 200);
});

test('send failures return a generic 500 and leak nothing', async () => {
  const logs = [];
  const orig = console.error;
  console.error = (...a) => logs.push(a.join(' '));
  try {
    const secret = 'API key re_SECRET invalid at https://api.resend.com';
    for (const send of [
      async () => ({ error: { name: 'invalid_api_key', message: secret } }),
      async () => {
        throw new Error(secret);
      },
    ]) {
      const r = await make({}, send).run();
      assert.equal(r.status, 500);
      assert.ok(
        !JSON.stringify(r).includes('SECRET') &&
          !JSON.stringify(r).includes('resend'),
      );
    }
    const noEnv = await handleContact(
      { method: 'POST', origin, ip: 'x', body: good },
      {
        env: {},
        limiter: createRateLimiter(),
        send: async () => ({ error: null }),
      },
    );
    assert.equal(noEnv.status, 500);
    assert.ok(logs.every((l) => !l.includes('SECRET') && !l.includes('re_')));
  } finally {
    console.error = orig;
  }
});

test('real handler with a fake key and a stubbed network is safe', async () => {
  const realFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    return new Response(
      JSON.stringify({
        name: 'validation_error',
        message: 'API key is invalid',
        statusCode: 401,
      }),
      { status: 401, headers: { 'content-type': 'application/json' } },
    );
  };
  process.env.RESEND_API_KEY = 're_fake_key';
  process.env.CONTACT_TO_EMAIL = 'me@example.com';
  const orig = console.error;
  console.error = () => {};
  try {
    const res = {
      headers: {},
      setHeader(k, v) {
        this.headers[k] = v;
      },
      status(c) {
        this.code = c;
        return this;
      },
      json(b) {
        this.body = b;
        return this;
      },
    };
    await api.default(
      {
        method: 'POST',
        headers: { origin, 'x-forwarded-for': '9.9.9.9' },
        socket: {},
        body: good,
      },
      res,
    );
    assert.equal(res.code, 500);
    assert.deepEqual(Object.keys(res.body), ['ok', 'error']);
    assert.ok(!JSON.stringify(res.body).includes('invalid'));
    assert.equal(calls.length, 1);
    assert.ok(calls[0].startsWith('https://api.resend.com'));
  } finally {
    globalThis.fetch = realFetch;
    console.error = orig;
  }
});
