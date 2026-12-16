import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  FiAlertCircle,
  FiArrowUpRight,
  FiDownload,
  FiGithub,
  FiLinkedin,
  FiMail,
  FiPhone,
} from 'react-icons/fi';
import { portfolio } from '../../data/portfolio';
import { publicAssetPath } from '../../lib/assets';
import { Button, ButtonLink } from '../Button';
import Container from '../Container';
import SectionHeader from '../SectionHeader';
import Glow from '../Glow';
import '../../styles/contact-form.css';

type Field = 'name' | 'email' | 'service' | 'message';
type Form = Record<Field, string>;
type Errors = Partial<Record<Field, string>>;

const initialForm: Form = { name: '', email: '', service: '', message: '' };

// Same rules as api/contact.ts, which re-checks everything on the server.
const SERVICES = [...portfolio.services, 'Other'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(form: Form): Errors {
  const errors: Errors = {};
  const name = form.name.trim().length;
  const message = form.message.trim().length;
  if (name < 2 || name > 80) errors.name = 'Name must be 2-80 characters.';
  if (form.email.trim().length > 254 || !EMAIL_RE.test(form.email.trim()))
    errors.email = 'Please enter a valid email address.';
  if (!SERVICES.includes(form.service))
    errors.service = 'Please choose what you need help with.';
  if (message < 10 || message > 2000)
    errors.message = 'Message must be 10-2000 characters.';
  return errors;
}

export default function Contact() {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [formError, setFormError] = useState('');
  const loadedAt = useRef(Date.now());
  const honeypot = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  function update(
    event: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) {
    const { name, value } = event.currentTarget;
    const next = { ...form, [name]: value };
    setForm(next);
    if (touched[name as Field]) setErrors(validate(next));
  }

  function blur(
    event: React.FocusEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) {
    const name = event.currentTarget.name as Field;
    setTouched((current) => ({ ...current, [name]: true }));
    setErrors(validate(form));
  }

  // The fill-time clock restarts whenever the form is shown.
  useEffect(() => {
    if (status === 'idle') loadedAt.current = Date.now();
  }, [status]);

  const focusField = (name: string) =>
    formRef.current?.querySelector<HTMLElement>(`[name="${name}"]`)?.focus();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'sending') return;
    setFormError('');
    const found = validate(form);
    setErrors(found);
    setTouched({ name: true, email: true, service: true, message: true });
    const first = Object.keys(found)[0];
    if (first) {
      focusField(first);
      return;
    }
    setStatus('sending');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          website: honeypot.current?.value ?? '',
          elapsed: Date.now() - loadedAt.current,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        fields?: Errors;
      } | null;
      if (response.ok && data?.ok) {
        setStatus('sent');
        setForm(initialForm);
        setErrors({});
        setTouched({});
        window.setTimeout(() => successRef.current?.focus(), 0);
        return;
      }
      setStatus('idle');
      if (data?.fields) {
        setErrors(data.fields);
        setTouched({ name: true, email: true, service: true, message: true });
        const field = Object.keys(data.fields)[0];
        if (field) window.setTimeout(() => focusField(field), 0);
      }
      setFormError(
        data?.error ?? 'Something went wrong. Please try again in a moment.',
      );
    } catch {
      setStatus('idle');
      setFormError(
        'Could not reach the server. Check your connection and try again.',
      );
    }
  }

  const fieldProps = (name: Field) => ({
    id: `contact-${name}`,
    name,
    value: form[name],
    onChange: update,
    onBlur: blur,
    'aria-invalid': Boolean(touched[name] && errors[name]),
    'aria-describedby':
      touched[name] && errors[name] ? `contact-${name}-error` : undefined,
  });

  const error = (name: Field) =>
    touched[name] && errors[name] ? (
      <p className="field-error" id={`contact-${name}-error`} role="alert">
        <FiAlertCircle aria-hidden="true" /> {errors[name]}
      </p>
    ) : null;

  return (
    <section className="section" id="contact" aria-labelledby="contact-title">
      <Glow tone="teal" at="top-left" />
      <Glow tone="red" at="bottom-right" />
      <Container>
        <SectionHeader
          id="contact-title"
          number="05"
          eyebrow="Contact"
          title="Let's talk about your"
          accent="project"
          intro={portfolio.contact.availability}
        />
        <div className="grid-12 contact-layout">
          <aside className="card contact-info" data-anim="left">
            <h3>Contact details</h3>
            <dl className="contact-list">
              <div className="contact-row">
                <dt>
                  <span className="icon-badge icon-badge-sm">
                    <FiMail aria-hidden="true" />
                  </span>
                  Email
                </dt>
                <dd>
                  <a href={`mailto:${portfolio.contact.email}`}>
                    {portfolio.contact.email}
                  </a>
                </dd>
              </div>
              <div className="contact-row">
                <dt>
                  <span className="icon-badge icon-badge-sm">
                    <FiPhone aria-hidden="true" />
                  </span>
                  Phone
                </dt>
                <dd>
                  <a href={`tel:${portfolio.contact.phone.replace(/\s/g, '')}`}>
                    {portfolio.contact.phone}
                  </a>
                </dd>
              </div>
            </dl>
            <div className="button-row card-action">
              {portfolio.contact.socials.map((social) => (
                <a
                  className="btn-circle"
                  href={social.href}
                  key={social.label}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${social.label} (opens in a new tab)`}
                >
                  {social.label === 'GitHub' ? (
                    <FiGithub aria-hidden="true" />
                  ) : (
                    <FiLinkedin aria-hidden="true" />
                  )}
                </a>
              ))}
              <ButtonLink
                href={publicAssetPath(
                  portfolio.contact.resumeFile,
                  import.meta.env.BASE_URL,
                )}
                download={portfolio.contact.resumeFile}
                variant="outline"
                label="Download resume"
                icon={<FiDownload aria-hidden="true" />}
              />
            </div>
          </aside>

          <div className="card contact-form-card" data-anim="right">
            {status === 'sent' ? (
              <div
                className="form-success"
                role="status"
                tabIndex={-1}
                ref={successRef}
              >
                <span className="success-icon" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    width="1em"
                    height="1em"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <h3>Thanks, I&apos;ll reply within 24 hours</h3>
                <p className="muted">
                  Your message is on its way to my inbox.{' '}
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => setStatus('idle')}
                  >
                    Send another message
                  </button>
                </p>
              </div>
            ) : (
              <form
                className="contact-form"
                ref={formRef}
                onSubmit={submit}
                noValidate
              >
                <div className="field-row">
                  <div className="field">
                    <label htmlFor="contact-name">Your name</label>
                    <input
                      {...fieldProps('name')}
                      autoComplete="name"
                      placeholder="Jane Doe"
                    />
                    {error('name')}
                  </div>
                  <div className="field">
                    <label htmlFor="contact-email">Email address</label>
                    <input
                      {...fieldProps('email')}
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                    />
                    {error('email')}
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="contact-service">What can I help with?</label>
                  <select {...fieldProps('service')}>
                    <option value="" disabled>
                      Select a service
                    </option>
                    {portfolio.services.map((service) => (
                      <option value={service} key={service}>
                        {service}
                      </option>
                    ))}
                    <option value="Other">Other / collaboration</option>
                  </select>
                  {error('service')}
                </div>
                <div className="field field-grow">
                  <label htmlFor="contact-message">Your message</label>
                  <textarea
                    {...fieldProps('message')}
                    rows={5}
                    placeholder="Tell me about your project..."
                  />
                  {error('message')}
                </div>
                <div className="hp-field" aria-hidden="true">
                  <label htmlFor="contact-website">
                    Leave this field empty
                  </label>
                  <input
                    ref={honeypot}
                    id="contact-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    defaultValue=""
                  />
                </div>
                <div className="form-status" aria-live="polite">
                  {formError && (
                    <p className="form-error">
                      <FiAlertCircle aria-hidden="true" /> {formError}
                    </p>
                  )}
                </div>
                <Button
                  type="submit"
                  className="card-action"
                  label={status === 'sending' ? 'Sending...' : 'Send message'}
                  disabled={status === 'sending'}
                  icon={
                    status === 'sending' ? (
                      <span className="spinner" aria-hidden="true" />
                    ) : (
                      <FiArrowUpRight aria-hidden="true" />
                    )
                  }
                />
              </form>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
