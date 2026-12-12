import { Link } from 'react-router-dom';

export function formatEventDate(value, options = {}) {
  return new Intl.DateTimeFormat('en', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit', ...options,
  }).format(new Date(value));
}

function getInitial(name = '') {
  return name.trim().charAt(0).toUpperCase() || 'E';
}

export default function EventCard({ event, featured = false }) {
  return (
    <article className={`event-card${featured ? ' event-card-featured' : ''}`}>
      <Link to={`/events/${event.id}`} className={`event-art category-${(event.category || 'other').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} aria-label={`View ${event.name}`}>
        <span className="art-orbit art-orbit-one" />
        <span className="art-orbit art-orbit-two" />
        <span className="art-letter">{getInitial(event.name)}</span>
        <span className="art-tag">{event.category}</span>
        <span className="art-date">{new Date(event.event_date).toLocaleDateString('en', { month: 'short', day: 'numeric' })}</span>
      </Link>
      <div className="event-card-body">
        <div className="event-card-meta"><span>{event.category}</span><span className="meta-dot" /> <span>{formatEventDate(event.event_date, { weekday: undefined, year: undefined, hour: undefined, minute: undefined })}</span></div>
        <Link to={`/events/${event.id}`} className="event-title-link"><h3>{event.name}</h3></Link>
        <p className="event-venue"><span aria-hidden="true">⌖</span> {event.venue}</p>
        <div className="event-card-footer">
          <span className="event-price">${Number(event.ticket_price).toFixed(2)} <small>/ ticket</small></span>
          <Link className="card-arrow" to={`/events/${event.id}`} aria-label={`Book ${event.name}`}>↗</Link>
        </div>
      </div>
    </article>
  );
}
