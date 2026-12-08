import { portfolio } from '../../data/portfolio';
import { ArrowCircle, RollText } from '../Button';
import Container from '../Container';

export default function CtaBand() {
  return (
    <section className="cta-band" aria-labelledby="cta-title">
      <Container className="cta-inner">
        <h2 id="cta-title" data-split>
          {portfolio.cta.title}
        </h2>
        <a
          className="btn-pair btn-pair-invert"
          href="#contact"
          data-magnetic="0.2"
        >
          <span className="btn btn-invert">
            <RollText>{portfolio.cta.action}</RollText>
          </span>
          <ArrowCircle className="arrow-circle-invert" />
        </a>
      </Container>
    </section>
  );
}
