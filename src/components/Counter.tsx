type CounterProps = {
  value: number;
  label: string;
  prefix?: string;
  suffix?: string;
  run: boolean;
  delay?: number;
};

const DIGITS = Array.from({ length: 20 }, (_, index) => index % 10);

/** Odometer: each digit is a column of 0-9 twice that rolls into place. */
export default function Counter({
  value,
  label,
  prefix = '',
  suffix = '',
  run,
  delay = 0,
}: CounterProps) {
  const digits = String(value).split('').map(Number);

  return (
    <div className="stat">
      <strong className="odometer">
        <span className="sr-only">
          {prefix}
          {value}
          {suffix}
        </span>
        <span className="odometer-digits" aria-hidden="true">
          {prefix}
          {digits.map((digit, index) => (
            <span className="odometer-window" key={index}>
              <span
                className="odometer-column"
                style={{
                  transform: `translateY(${run ? -((10 + digit) / 20) * 100 : 0}%)`,
                  transitionDelay: `${delay + index * 0.08}s`,
                }}
              >
                {DIGITS.map((d, i) => (
                  <span key={i}>{d}</span>
                ))}
              </span>
            </span>
          ))}
          {suffix && <span className="odometer-suffix">{suffix}</span>}
        </span>
      </strong>
      <span className="stat-label">{label}</span>
    </div>
  );
}
