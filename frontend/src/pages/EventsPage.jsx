import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import EventCard from '../components/EventCard';
import EmptyState from '../components/EmptyState';

export default function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const query = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';

  useEffect(() => {
    setSearch(query);
  }, [query]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([api.get('/events/search', { params: { q: query, category } }), api.get('/events')])
      .then(([searchResponse, eventResponse]) => {
        if (!active) return;
        setEvents(searchResponse.data.events);
        setCategories([...new Set(eventResponse.data.events.map((event) => event.category))]);
        setError('');
      })
      .catch((requestError) => active && setError(getErrorMessage(requestError)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [query, category]);

  function submitSearch(event) {
    event.preventDefault();
    const params = new URLSearchParams(searchParams);
    if (search.trim()) params.set('q', search.trim());
    else params.delete('q');
    setSearchParams(params);
  }

  return (
    <div className="page-shell wrap">
      <div className="page-topline"><span><Link to="/">Home</Link> <b>/</b> Discover</span><span className="eyebrow">YOUR NEXT GOOD STORY</span></div>
      <section className="listing-intro">
        <div><div className="eyebrow"><span className="eyebrow-line" /> THE CITY IS YOURS</div><h1>Find your <em>people.</em></h1><p>From a spontaneous Tuesday to the night you talk about all year.</p></div>
        <form className="listing-search" onSubmit={submitSearch}>
          <label className="sr-only" htmlFor="event-search">Search events</label><span aria-hidden="true">⌕</span>
          <input id="event-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Try ‘live music’ or ‘downtown’" />
          <button className="button button-dark button-small">Search</button>
        </form>
      </section>
      <div className="filter-row">
        <div className="filter-chips">
          <button className={`filter-chip${!category ? ' active' : ''}`} onClick={() => { const params = new URLSearchParams(searchParams); params.delete('category'); setSearchParams(params); }}>All events</button>
          {categories.map((item) => <button className={`filter-chip${category === item ? ' active' : ''}`} key={item} onClick={() => { const params = new URLSearchParams(searchParams); params.set('category', item); setSearchParams(params); }}>{item}</button>)}
        </div>
        <span className="result-count">{loading ? 'Finding your next plan…' : `${events.length} ${events.length === 1 ? 'event' : 'events'}`}</span>
      </div>
      {error ? <div className="notice notice-error">{error}</div> : null}
      {loading ? <div className="loading-state"><span className="loading-spinner" /> Finding your next plan…</div> : events.length ? (
        <div className="event-grid">{events.map((event) => <EventCard event={event} key={event.id} />)}</div>
      ) : !error ? (
        <EmptyState title="No plans on the calendar yet." message="Try another search or category, or come back when a new event lands." action={<Link to="/events" className="button button-dark button-small" onClick={(event) => { if (!searchParams.size) return; event.preventDefault(); setSearchParams({}); }}>Clear filters ↗</Link>} />
      ) : null}
    </div>
  );
}
