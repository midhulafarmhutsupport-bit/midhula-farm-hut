// Shown while a page (product, offers, blog…) is being fetched, so visitors see the layout instead of a blank screen.
export default function Loading() {
  return (
    <div className="sk-page" role="status" aria-busy="true" aria-label="Loading">
      <div className="sk sk-bar" />
      <div className="sk sk-title" />
      <div className="sk-grid">
        {Array.from({ length: 6 }, (_, i) => (
          <div className="sk-card" key={i}><div className="sk sk-img" /><div className="sk sk-line" /><div className="sk sk-line short" /></div>
        ))}
      </div>
    </div>
  );
}
