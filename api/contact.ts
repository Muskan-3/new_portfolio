import type { VercelRequest, VercelResponse } from '@vercel/node';

/**
 * POST /api/contact: validates an enquiry and emails it with Resend.
 * Keys come from process.env only and never reach the client.
 *
 * Everything lives in this one file (and `resend` is imported lazily) so the
 * pure helpers can be unit-tested without a bundler.
 */

export const SERVICES = [
  'Web Development',
  'Full Stack',
  'Shopify',
  'Cloud',
  'Digital Marketing',
  'UI Design',
  'Other',
] as const;

export const LIMITS = {
  name: [2, 80],
  message: [10, 2000],
  email: 254,
} as const;

const MIN_FILL_MS = 3000;
const RATE_MAX = 3;
const RATE_WINDOW_MS = 10 * 60 * 1000;

const ALLOWED_ORIGINS = new Set([
  'https://muskanshrivastava.me',
  'https://www.muskanshrivastava.me',
  'https://muskan-3d-portfolio.vercel.app',
]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/* eslint-disable no-control-regex */
const CONTROL_ALL = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g;
const CONTROL_KEEP_NEWLINE =
  /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029]/g;
/* eslint-enable no-control-regex */

export type Enquiry = {
  name: string;
  email: string;
  service: string;
  message: string;
};
export type Fields = Partial<Record<keyof Enquiry, string>>;
export type Validation =
  | { ok: true; value: Enquiry }
  | { ok: false; fields: Fields };

const text = (value: unknown) => (typeof value === 'string' ? value : '');

/** Strips control characters; the message keeps its line breaks. */
export function clean(value: unknown, multiline = false) {
  const input = text(value).normalize('NFC').replace(/\r\n?/g, '\n');
  return input
    .replace(multiline ? CONTROL_KEEP_NEWLINE : CONTROL_ALL, '')
    .trim();
}

export function validate(input: unknown): Validation {
  const body = (input && typeof input === 'object' ? input : {}) as Record<
    string,
    unknown
  >;
  const value: Enquiry = {
    name: clean(body.name),
    email: clean(body.email),
    service: clean(body.service),
    message: clean(body.message, true),
  };
  const fields: Fields = {};
  const [nMin, nMax] = LIMITS.name;
  const [mMin, mMax] = LIMITS.message;
  if (value.name.length < nMin || value.name.length > nMax)
    fields.name = `Name must be ${nMin}-${nMax} characters.`;
  if (value.email.length > LIMITS.email || !EMAIL_RE.test(value.email))
    fields.email = 'Please enter a valid email address.';
  if (!(SERVICES as readonly string[]).includes(value.service))
    fields.service = 'Please choose what you need help with.';
  if (value.message.length < mMin || value.message.length > mMax)
    fields.message = `Message must be ${mMin}-${mMax} characters.`;
  return Object.keys(fields).length
    ? { ok: false, fields }
    : { ok: true, value };
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildEmail(enquiry: Enquiry, now = new Date()) {
  const time = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(now);
  const { name, email, service, message } = enquiry;
  const row = (label: string, html: string) =>
    `<tr><td style="padding:4px 16px 4px 0;color:#666;vertical-align:top">${label}</td><td style="padding:4px 0">${html}</td></tr>`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#111">
<h2 style="margin:0 0 12px;font-size:18px">New portfolio enquiry</h2>
<table style="border-collapse:collapse">
${row('Name', escapeHtml(name))}
${row('Email', `<a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>`)}
${row('Service', escapeHtml(service))}
</table>
<p style="margin:16px 0 4px;color:#666">Message</p>
<div style="padding:12px 14px;border-left:3px solid #e8484e;background:#f6f6f6">${escapeHtml(message).replace(/\n/g, '<br>')}</div>
<p style="margin:20px 0 0;font-size:12px;color:#888">Sent ${escapeHtml(time)} (Asia/Kolkata) from your portfolio contact form.</p>
</div>`;
  const plain = `New portfolio enquiry

Name: ${name}
Email: ${email}
Service: ${service}

${message}

Sent ${time} (Asia/Kolkata) from your portfolio contact form.`;
  return {
    subject: `New portfolio enquiry: ${service} from ${name}`,
    html,
    text: plain,
  };
}

/** Allowed: the live site, or any localhost port in development. */
export function originAllowed(origin: unknown) {
  if (typeof origin !== 'string' || !origin) return false;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  try {
    const { protocol, hostname } = new URL(origin);
    return (
      protocol === 'http:' &&
      (hostname === 'localhost' || hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

/** In-memory, per server instance: 3 sends per IP per 10 minutes. */
export function createRateLimiter(
  max = RATE_MAX,
  windowMs = RATE_WINDOW_MS,
  now: () => number = Date.now,
) {
  const hits = new Map<string, number[]>();
  const recent = (key: string) => {
    const t = now() - windowMs;
    const list = (hits.get(key) ?? []).filter((time) => time > t);
    if (list.length) hits.set(key, list);
    else hits.delete(key);
    return list;
  };
  return {
    limited: (key: string) => recent(key).length >= max,
    record: (key: string) => hits.set(key, [...recent(key), now()]),
  };
}

export type Send = (message: {
  from: string;
  to: string;
  replyTo: string;
  subject: string;
  html: string;
  text: string;
}) => Promise<{ error: unknown }>;

export type Reply = {
  status: number;
  body: { ok: boolean; error?: string; fields?: Fields };
};

type Request = {
  method?: string;
  origin?: unknown;
  ip: string;
  body: unknown;
};

const fail = (status: number, error: string, fields?: Fields): Reply => ({
  status,
  body: { ok: false, error, ...(fields ? { fields } : {}) },
});

/** The whole decision, free of HTTP objects so it can be tested directly. */
export async function handleContact(
  req: Request,
  deps: {
    env: Record<string, string | undefined>;
    limiter: ReturnType<typeof createRateLimiter>;
    send: Send;
    now?: () => Date;
  },
): Promise<Reply> {
  if (req.method !== 'POST') return fail(405, 'Method not allowed.');
  if (!originAllowed(req.origin)) return fail(403, 'Request not allowed.');

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return fail(400, 'Invalid request.');
    }
  }
  const raw = (body && typeof body === 'object' ? body : {}) as Record<
    string,
    unknown
  >;

  // Honeypot: bots fill it. Pretend it worked.
  if (text(raw.website).trim()) return { status: 200, body: { ok: true } };

  const elapsed = Number(raw.elapsed);
  if (!Number.isFinite(elapsed) || elapsed < MIN_FILL_MS)
    return fail(400, 'That was too fast. Please try again.');

  const checked = validate(raw);
  if (!checked.ok)
    return fail(400, 'Please check the highlighted fields.', checked.fields);

  if (deps.limiter.limited(req.ip))
    return fail(429, 'Too many messages. Please try again in a few minutes.');

  const { RESEND_API_KEY: key, CONTACT_TO_EMAIL: to } = deps.env;
  if (!key || !to) {
    console.error('contact: RESEND_API_KEY or CONTACT_TO_EMAIL is not set');
    return fail(500, 'Could not send your message. Please try again later.');
  }

  deps.limiter.record(req.ip);
  const mail = buildEmail(checked.value, deps.now?.());
  try {
    const { error } = await deps.send({
      from: 'Portfolio <onboarding@resend.dev>',
      to,
      replyTo: checked.value.email,
      ...mail,
    });
    if (error) throw error;
  } catch (error) {
    // Log the kind of failure only: never the key, the payload or the details.
    const kind =
      error && typeof error === 'object' && 'name' in error
        ? String(error.name)
        : 'unknown';
    console.error(`contact: send failed (${kind})`);
    return fail(500, 'Could not send your message. Please try again later.');
  }
  return { status: 200, body: { ok: true } };
}

const limiter = createRateLimiter();

const send: Send = async (message) => {
  const { Resend } = await import('resend');
  return new Resend(process.env.RESEND_API_KEY).emails.send(message);
};

function clientIp(req: VercelRequest) {
  const forwarded = req.headers['x-forwarded-for'];
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(
    ',',
  )[0];
  return (first || req.socket?.remoteAddress || 'unknown').trim();
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') res.setHeader('Allow', 'POST');
  try {
    const reply = await handleContact(
      {
        method: req.method,
        origin: req.headers.origin,
        ip: clientIp(req),
        body: req.body,
      },
      { env: process.env, limiter, send },
    );
    res.status(reply.status).json(reply.body);
  } catch {
    res
      .status(500)
      .json({
        ok: false,
        error: 'Could not send your message. Please try again later.',
      });
  }
}
