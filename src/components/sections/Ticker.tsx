import { portfolio } from '../../data/portfolio';
import Container from '../Container';

export default function Ticker() {
  return (
    <section className="ticker" aria-label="Services">
      <ul className="sr-only">
        {portfolio.tickerServices.map((service) => (
          <li key={service}>{service}</li>
        ))}
      </ul>
      <Container>
        <div className="ticker-window" aria-hidden="true">
          <div className="ticker-track">
            {[0, 1].map((copy) => (
              <div className="ticker-group" key={copy}>
                {portfolio.tickerServices.map((service) => (
                  <span className="ticker-item" key={service}>
                    {service}
                    <i>✦</i>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
