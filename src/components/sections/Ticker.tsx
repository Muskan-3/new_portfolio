import { portfolio } from '../../data/portfolio';

/**
 * Full-width red marquee. Two identical sliders sit side by side and each
 * slides one full width to the left, so the loop never shows a seam.
 */
export default function Ticker() {
  return (
    <section className="ticker" aria-label="Services">
      <ul className="sr-only">
        {portfolio.tickerServices.map((service) => (
          <li key={service}>{service}</li>
        ))}
      </ul>
      <div className="ticker-inner" aria-hidden="true">
        {[0, 1].map((copy) => (
          <div className="ticker-slider" key={copy}>
            {portfolio.tickerServices.map((service, index) => (
              <span
                className={`ticker-item${index % 2 ? ' is-outline' : ''}`}
                key={service}
              >
                {service}
                <i className="ticker-dash" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
