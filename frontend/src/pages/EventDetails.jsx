import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatEventDate } from '../components/EventCard';

export default function EventDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState('');

  useEffect(() => {
    api.get(`/events/${id}`)
      .then(({ data }) => setEvent(data.event))
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, [id]);

  async function submitBooking(eventForm) {
    eventForm.preventDefault();
    setError('');
    setConfirmation('');
    if (!user) return navigate('/login', { state: { from: `/events/${id}` } });
    try {
      const { data } = await api.post(`/events/${id}/book`, { tickets: Number(tickets) });
      setConfirmation(`You’re all set! Booking #${data.booking.id} is confirmed.`);
      const refreshed = await api.get(`/events/${id}`);
      setEvent(refreshed.data.event);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  if (loading) return <div className="page-shell wrap loading-state"><span className="loading-spinner" /> Loading event…</div>;
  if (!event) return <div className="page-shell wrap"><div className="notice notice-error">{error || 'Event not found.'}</div><Link className="text-link" to="/events">← Back to events</Link></div>;

  const eventStarted = new Date(event.event_date) <= new Date();

  return (
    <div className="page-shell wrap detail-page">
      <div className="page-topline"><span><Link to="/">Home</Link> <b>/</b> <Link to="/events">Discover</Link> <b>/</b> {event.name}</span><span className="eyebrow">{event.event_code}</span></div>
      <div className={`detail-cover category-${event.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}><div className="detail-cover-shape" /><span className="detail-cover-label">{event.category} / GATHER EVENTS</span><span className="detail-cover-title">{event.name}</span><span className="detail-cover-date">{new Date(event.event_date).toLocaleDateString('en', { month: 'short', day: '2-digit' })}</span></div>
      <div className="detail-layout">
        <section className="detail-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> {event.category.toUpperCase()}</div>
          <h1>{event.name}</h1>
          <p className="detail-description">{event.description || 'A lovely event brought to you by your local community.'}</p>
          <div className="detail-facts">
            <div className="detail-fact"><span className="fact-icon">◷</span><div><small>WHEN</small><strong>{formatEventDate(event.event_date)}</strong></div></div>
            <div className="detail-fact"><span className="fact-icon">⌖</span><div><small>WHERE</small><strong>{event.venue}</strong></div></div>
            <div className="detail-fact"><span className="fact-icon">♧</span><div><small>AVAILABILITY</small><strong>{event.available_seats} spots left</strong></div></div>
          </div>
        </section>
        <aside className="booking-panel">
          <div className="booking-panel-top"><span>YOUR TICKETS</span><span className="booking-spark">✳</span></div>
          <p className="booking-price">${Number(event.ticket_price).toFixed(2)} <small>/ person</small></p>
          <form onSubmit={submitBooking}>
            <label className="field-label" htmlFor="ticket-count">How many are coming?</label>
            <div className="quantity-control"><button type="button" aria-label="Remove one ticket" onClick={() => setTickets((count) => Math.max(1, Number(count) - 1))}>−</button><input id="ticket-count" type="number" min="1" max={event.available_seats} step="1" value={tickets} onChange={(inputEvent) => setTickets(inputEvent.target.value)} /><button type="button" aria-label="Add one ticket" onClick={() => setTickets((count) => Math.min(event.available_seats, Number(count) + 1))}>+</button></div>
            <div className="booking-total"><span>Total</span><strong>${(Number(event.ticket_price) * Number(tickets || 0)).toFixed(2)}</strong></div>
            {confirmation && <div className="notice notice-success">{confirmation} <Link to="/bookings">View booking</Link></div>}
            {error && <div className="notice notice-error">{error}</div>}
            <button className="button button-coral booking-submit" type="submit" disabled={eventStarted || event.available_seats < 1}>{eventStarted ? 'Event has started' : event.available_seats < 1 ? 'Sold out' : 'Book your spot'} <span>↗</span></button>
            <p className="booking-note">Secure your place. Pay at the door.</p>
          </form>
        </aside>
      </div>
    </div>
  );
}
