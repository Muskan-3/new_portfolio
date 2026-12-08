import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  FiAlertCircle,
  FiArrowUpRight,
  FiCheck,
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

type Field = 'name' | 'email' | 'service' | 'message';
type Form = Record<Field, string>;
type Errors = Partial<Record<Field, string>>;

const initialForm: Form = { name: '', email: '', service: '', message: '' };

function validate(form: Form): Errors {
  const errors: Errors = {};
  if (form.name.trim().length < 2) errors.name = 'Please enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim()))
    errors.email = 'Please enter a valid email address.';
  if (!form.service) errors.service = 'Please choose what you need help with.';
  if (form.message.trim().length < 10)
    errors.message = 'Please write at least 10 characters.';
  return errors;
}

export default function Contact() {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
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

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    setTouched({ name: true, email: true, service: true, message: true });
    const first = Object.keys(found)[0];
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setStatus('sending');
    // TODO: send with Formspree (fetch('https://formspree.io/f/<FORM_ID>', ...))
    // or EmailJS (emailjs.send('<SERVICE_ID>', '<TEMPLATE_ID>', form, '<PUBLIC_KEY>')).
    await new Promise((resolve) => window.setTimeout(resolve, 600));
    setStatus('sent');
    setForm(initialForm);
    setTouched({});
    window.setTimeout(() => successRef.current?.focus(), 0);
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
      <p className="field-error" id={`contact-${name}-error`}>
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
                  <FiCheck />
                </span>
                <h3>Thanks, your message is ready!</h3>
                <p className="muted">
                  This form isn&apos;t connected to an email service yet, so
                  nothing was sent. Please email{' '}
                  <a href={`mailto:${portfolio.contact.email}`}>
                    {portfolio.contact.email}
                  </a>{' '}
                  directly in the meantime.
                </p>
                <Button
                  variant="outline"
                  label="Write another message"
                  onClick={() => setStatus('idle')}
                />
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
                <Button
                  type="submit"
                  className="card-action"
                  label={status === 'sending' ? 'Sending...' : 'Send message'}
                  disabled={status === 'sending'}
                  icon={<FiArrowUpRight aria-hidden="true" />}
                />
              </form>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
