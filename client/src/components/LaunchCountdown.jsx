// Viernes 4 de diciembre de 2026, 20:00, hora de Argentina (UTC-3).
export const LAUNCH_AT = new Date("2026-12-04T20:00:00-03:00").getTime();

function counter(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return [days, hours, minutes, secs].map((n) => String(n).padStart(2, "0"));
}

export default function LaunchCountdown({ remainingMs }) {
  const [days, hours, minutes, seconds] = counter(remainingMs);
  return (
    <main className="ad-launch-page" aria-label="Próximo lanzamiento de Adeline">
      <div className="ad-launch-backdrop" aria-hidden="true" />
      <section className="ad-launch-panel">
        <img
          className="ad-launch-logo"
          src="/brand/adeline-logo-transparent.png"
          alt="Adeline"
        />
        <div className="ad-launch-line" aria-hidden="true" />
        <p className="ad-launch-kicker">NUEVA COLECCIÓN · FIESTAS 2026</p>
        <h1>¡Estamos preparando algo especial! <span aria-hidden="true">✦</span></h1>
        <p className="ad-launch-description">
          Este viernes llega la nueva colección de <strong>Adeline</strong>.
          <br />
          Looks para las fiestas, nuevos ingresos y mucho más.
        </p>
        <p className="ad-launch-date">Nos encontramos el viernes 4 de diciembre a las 20 hs.</p>
        <div className="ad-launch-countdown" role="timer" aria-label={`Faltan ${days} días, ${hours} horas, ${minutes} minutos y ${seconds} segundos`}>
          {[
            [days, "DÍAS"],
            [hours, "HORAS"],
            [minutes, "MIN"],
            [seconds, "SEG"],
          ].map(([number, label]) => (
            <div className="ad-launch-count-unit" key={label}>
              <span className="ad-launch-count-number" aria-hidden="true">{number}</span>
              <span className="ad-launch-count-label" aria-hidden="true">{label}</span>
            </div>
          ))}
        </div>
        <div className="ad-launch-line ad-launch-line-bottom" aria-hidden="true" />
        <p className="ad-launch-note">La tienda se habilitará automáticamente cuando termine la cuenta regresiva.</p>
      </section>
    </main>
  );
}
