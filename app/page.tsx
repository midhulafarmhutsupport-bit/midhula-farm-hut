const fish = [
  { name: "Guppy", detail: "Colourful, hardy community fish", accent: "#f0a81c" },
  { name: "Platy", detail: "Friendly and easy to keep", accent: "#c2188b" },
  { name: "Swordtail", detail: "Active fish for planted aquariums", accent: "#8a35e0" },
  { name: "Tetra", detail: "Peaceful schooling aquarium fish", accent: "#25d366" },
  { name: "Cichlid", detail: "Bold, characterful freshwater fish", accent: "#e8531f" },
  { name: "Shrimp", detail: "Useful and colourful tank cleaners", accent: "#ef476f" },
];

function FishMark({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 180 100" role="img" aria-label="Decorative fish illustration">
      <ellipse cx="72" cy="50" rx="43" rx="43" fill={accent} />
      <circle cx="54" cy="43" r="4" fill="#07070b" />
      <path d="M112 50L155 28V72Z" fill={accent} />
      <path d="M65 30Q78 10 96 31ZM65 70Q78 90 96 69Z" fill="#f4f1ee" opacity=".7" />
    </svg>
  );
}

export default function Home() {
  const whatsapp =
    "https://wa.me/918129120437?text=Hello%20Midhula%20Farm%20Hut%2C%20I%27m%20interested%20in%20your%20fish.";

  return (
    <main>
      <nav className="nav wrap" aria-label="Main navigation">
        <a className="brand" href="#top" aria-label="Midhula Farm Hut home">
          <span className="brand-mark">MFH</span>
          <span>
            <strong>Midhula Farm Hut</strong>
            <small>Thrissur, Kerala</small>
          </span>
        </a>
        <a className="button button-small" href={whatsapp} target="_blank" rel="noreferrer">
          WhatsApp us
        </a>
      </nav>

      <section className="hero wrap" id="top">
        <div>
          <p className="eyebrow">Ornamental fish • Plants • Supplies</p>
          <h1>Healthy fish for your <span>perfect aquarium.</span></h1>
          <p className="lead">
            Carefully raised ornamental fish and aquarium essentials from Nooluvally,
            Thrissur.
          </p>
          <div className="actions">
            <a className="button" href="#fish">Browse fish</a>
            <a className="button button-outline" href={whatsapp} target="_blank" rel="noreferrer">
              Ask for availability
            </a>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="bubble bubble-one" />
          <div className="bubble bubble-two" />
          <FishMark accent="#f0a81c" />
        </div>
      </section>

      <section className="catalogue wrap" id="fish">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Our selection</p>
            <h2>Fish & aquarium favourites</h2>
          </div>
          <p>Availability changes regularly. Send us a WhatsApp message for the latest stock.</p>
        </div>

        <div className="grid">
          {fish.map((item) => (
            <article className="card" key={item.name}>
              <div className="card-art">
                <FishMark accent={item.accent} />
              </div>
              <h3>{item.name}</h3>
              <p>{item.detail}</p>
              <a href={whatsapp} target="_blank" rel="noreferrer">
                Price on enquiry →
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className="visit wrap">
        <div>
          <p className="eyebrow">Visit us</p>
          <h2>Midhula Farm Hut</h2>
          <p>Nooluvally, Thrissur, Kerala</p>
        </div>
        <div className="visit-actions">
          <a className="button" href="tel:+918129120437">Call 81291 20437</a>
          <a className="button button-outline" href="https://www.instagram.com/midhula_farm_hut" target="_blank" rel="noreferrer">
            Instagram
          </a>
        </div>
      </section>

      <footer>
        <div className="wrap footer-inner">
          <p>© {new Date().getFullYear()} Midhula Farm Hut</p>
          <a href="mailto:midhulafarmhut@gmail.com">midhulafarmhut@gmail.com</a>
        </div>
      </footer>
    </main>
  );
}
