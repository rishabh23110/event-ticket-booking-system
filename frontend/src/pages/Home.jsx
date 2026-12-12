import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import EventCard from '../components/EventCard';

const categoryArt = {
  Music: '♫', Arts: '✳', Food: '♨', Learning: '✎', Community: '⌂', Wellness: '◌',
};

export default function Home() {
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/events')
      .then(({ data }) => setEvents(data.events))
      .catch((requestError) => setError(getErrorMessage(requestError)));
  }, []);

  const categories = useMemo(() => [...new Set(events.map((event) => event.category))].slice(0, 6), [events]);

  function submitSearch(event) {
    event.preventDefault();
    const query = new URLSearchParams();
    if (search.trim()) query.set('q', search.trim());
    navigate(`/events${query.size ? `?${query}` : ''}`);
  }

  return (
    <>
      <section className="hero">
        <div className="hero-grain" />
        <div className="hero-copy">
          <div className="eyebrow hero-eyebrow"><span className="eyebrow-line" /> YOUR CITY, YOUR PEOPLE</div>
          <h1>Good things<br />happen <em>together.</em></h1>
          <p className="hero-subtitle">Little plans, big nights, new stories. Find the events that make your city feel like yours.</p>
          <form className="hero-search" onSubmit={submitSearch}>
            <span className="search-symbol" aria-hidden="true">⌕</span>
            <label className="sr-only" htmlFor="hero-search">Search events, venues, or categories</label>
            <input id="hero-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search events, venues, anything..." />
            <button className="button button-coral" type="submit">Find events <span aria-hidden="true">↗</span></button>
          </form>
          <div className="hero-social-proof"><div className="avatar-stack"><span>J</span><span>M</span><span>A</span><span>+</span></div><span>Good company is just a ticket away</span></div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="hero-sun" />
          <div className="hero-poster hero-poster-back"><div className="poster-topline">GATHER PRESENTS</div><div className="poster-shape poster-shape-back" /><span>AFTER<br />HOURS</span><small>FRIDAY · 8PM</small></div>
          <div className="hero-poster hero-poster-front"><div className="poster-topline">GOOD PEOPLE / GOOD MUSIC</div><div className="poster-shape poster-shape-front" /><span>MAKE<br /><i>some</i><br />NOISE</span><small>LIVE SESSION Nº 08</small></div>
          <div className="hero-sticker">GO<br />OUT<br /><b>♡</b></div>
          <div className="hero-caption"><span className="caption-dot" /> THE NIGHT IS YOURS</div>
        </div>
        <div className="hero-bottomline"><span>01 / FIND YOUR THING</span><span>SCROLL TO EXPLORE <b>↓</b></span></div>
      </section>

      <section className="section category-section wrap">
        <div className="section-heading section-heading-row">
          <div><div className="eyebrow"><span className="eyebrow-line" /> A LITTLE BIT OF EVERYTHING</div><h2>Pick your <em>kind</em> of fun.</h2></div>
          <Link to="/events" className="text-link">All events <span aria-hidden="true">↗</span></Link>
        </div>
        {categories.length ? (
          <div className="category-grid">
            {categories.map((category, index) => (
              <Link className={`category-tile category-tile-${index % 4}`} key={category} to={`/events?category=${encodeURIComponent(category)}`}>
                <span className="category-symbol">{categoryArt[category] || '✦'}</span>
                <span className="category-name">{category}</span><span className="category-arrow">↗</span>
              </Link>
            ))}
          </div>
        ) : <p className="inline-note">Event categories will show up here as events are added.</p>}
      </section>

      <section className="section wrap events-section">
        <div className="section-heading section-heading-row">
          <div><div className="eyebrow"><span className="eyebrow-line" /> OUT THERE, SOON</div><h2>Worth stepping <em>out for.</em></h2></div>
          <Link to="/events" className="text-link">Explore everything <span aria-hidden="true">↗</span></Link>
        </div>
        {error ? <div className="notice notice-error">{error}</div> : null}
        {events.length ? (
          <div className="event-grid home-event-grid">{events.slice(0, 3).map((event, index) => <EventCard key={event.id} event={event} featured={index === 0} />)}</div>
        ) : !error ? (
          <div className="home-empty"><div className="home-empty-mark">✳</div><div><h3>The calendar is taking a breath.</h3><p>Check back soon for new events from your neighborhood.</p></div><Link to="/events" className="button button-dark button-small">Browse the calendar ↗</Link></div>
        ) : null}
      </section>

      <section className="manifesto wrap">
        <div className="manifesto-number">02 <span> / THE GATHER WAY</span></div>
        <p>Less scrolling alone.<br /><em>More stories together.</em></p>
        <Link to="/events" className="manifesto-cta">Find a reason to go out <span>↗</span></Link>
        <div className="manifesto-spark">✳</div>
      </section>
    </>
  );
}
