import { useState, type FormEvent } from 'react';
import {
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
import Container from '../Container';
import SectionHeader from '../SectionHeader';

type ContactForm = {
  name: string;
  email: string;
  service: string;
  message: string;
};

const initialForm: ContactForm = {
  name: '',
  email: '',
  service: '',
  message: '',
};

export default function Contact() {
  const [form, setForm] = useState(initialForm);
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;

    // TODO: Connect Formspree or EmailJS before accepting messages in production.
    setSubmitted(true);
    setForm(initialForm);
  }

  function updateField(
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) {
    const { name, value } = event.currentTarget;
    setSubmitted(false);
    setForm((current) => ({ ...current, [name]: value }));
  }

  return (
    <section className="section glow-teal" id="contact">
      <Container>
        <SectionHeader
          eyebrow="Get in touch"
          title="Have a good one in"
          accent="mind"
          after="?"
        />
        <div className="contact-layout">
          <div className="card contact-info" data-reveal>
            <p className="contact-lead">{portfolio.contact.availability}</p>
            <a
              className="contact-detail"
              href={`mailto:${portfolio.contact.email}`}
            >
              <FiMail aria-hidden="true" />
              <span>{portfolio.contact.email}</span>
              <FiArrowUpRight aria-hidden="true" />
            </a>
            <a
              className="contact-detail"
              href={`tel:${portfolio.contact.phone.replace(/\s/g, '')}`}
            >
              <FiPhone aria-hidden="true" />
              <span>{portfolio.contact.phone}</span>
              <FiArrowUpRight aria-hidden="true" />
            </a>
            <div className="button-row">
              {portfolio.contact.socials.map((social) => (
                <a
                  className="btn btn-outline"
                  href={social.href}
                  key={social.label}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {social.label === 'GitHub' ? (
                    <FiGithub aria-hidden="true" />
                  ) : (
                    <FiLinkedin aria-hidden="true" />
                  )}
                  {social.label}
                </a>
              ))}
            </div>
            <a
              className="btn btn-outline card-action"
              href={publicAssetPath(
                portfolio.contact.resumeFile,
                import.meta.env.BASE_URL,
              )}
              download={portfolio.contact.resumeFile}
            >
              Download resume <FiDownload aria-hidden="true" />
            </a>
          </div>
          <form
            className="card contact-form"
            onSubmit={handleSubmit}
            data-reveal
          >
            <label htmlFor="contact-name">Your name</label>
            <input
              id="contact-name"
              name="name"
              autoComplete="name"
              value={form.name}
              onChange={updateField}
              required
              minLength={2}
              placeholder="Name"
            />
            <label htmlFor="contact-email">Email address</label>
            <input
              id="contact-email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={updateField}
              required
              placeholder="you@example.com"
            />
            <label htmlFor="contact-service">What can I help with?</label>
            <select
              id="contact-service"
              name="service"
              value={form.service}
              onChange={updateField}
              required
            >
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
            <label htmlFor="contact-message">A little about it</label>
            <textarea
              id="contact-message"
              name="message"
              rows={4}
              value={form.message}
              onChange={updateField}
              required
              minLength={10}
              placeholder="Tell me about your project..."
            />
            <button className="btn btn-primary card-action" type="submit">
              {submitted ? (
                <>
                  Message noted <FiCheck aria-hidden="true" />
                </>
              ) : (
                <>
                  Send a message <FiArrowUpRight aria-hidden="true" />
                </>
              )}
            </button>
            {submitted && (
              <p className="form-success" role="status">
                Thanks for reaching out. This form is a demo and hasn&apos;t
                sent a message; please email me directly.
              </p>
            )}
          </form>
        </div>
      </Container>
    </section>
  );
}
