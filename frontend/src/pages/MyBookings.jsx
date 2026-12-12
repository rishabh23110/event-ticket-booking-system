import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { formatEventDate } from '../components/EventCard';
import EmptyState from '../components/EmptyState';

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(null);

  async function loadBookings() {
    try {
      const { data } = await api.get('/bookings/me');
      setBookings(data.bookings);
      setError('');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadBookings(); }, []);

  async function cancelBooking(id) {
    setCancelling(id);
    setError('');
    try {
      await api.post(`/bookings/${id}/cancel`);
      await loadBookings();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setCancelling(null);
    }
  }

  return (
    <div className="page-shell wrap">
      <div className="page-topline"><span><Link to="/">Home</Link> <b>/</b> My bookings</span><span className="eyebrow">YOUR PLANS, ALL IN ONE PLACE</span></div>
      <section className="listing-intro bookings-intro"><div><div className="eyebrow"><span className="eyebrow-line" /> LOOK AT YOU, GOING PLACES</div><h1>Your <em>good times.</em></h1><p>Here’s what you’ve got coming up.</p></div><Link to="/events" className="button button-dark button-small">Find another plan ↗</Link></section>
      {error && <div className="notice notice-error">{error}</div>}
      {loading ? <div className="loading-state"><span className="loading-spinner" /> Loading your plans…</div> : bookings.length ? (
        <div className="booking-list">
          {bookings.map((booking) => {
            const canCancel = booking.status === 'confirmed' && new Date(booking.event_date) > new Date();
            return (
              <article className="booking-card" key={booking.id}>
                <div className={`booking-date-tile category-${booking.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}><span>{new Date(booking.event_date).toLocaleDateString('en', { month: 'short' })}</span><strong>{new Date(booking.event_date).getDate()}</strong></div>
                <div className="booking-card-main"><div className="booking-card-kicker">{booking.event_code} <span className={`status-pill status-${booking.status}`}>{booking.status}</span></div><Link to={`/events/${booking.event_id}`}><h2>{booking.event_name}</h2></Link><p>{formatEventDate(booking.event_date)} <span>·</span> {booking.venue}</p></div>
                <div className="booking-card-info"><span>{booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}</span><strong>${Number(booking.total_price).toFixed(2)}</strong></div>
                {canCancel ? <button className="button button-outline button-small cancel-button" disabled={cancelling === booking.id} onClick={() => cancelBooking(booking.id)}>{cancelling === booking.id ? 'Cancelling…' : 'Cancel booking'}</button> : <span className="booking-card-end">{booking.status === 'cancelled' ? 'Cancelled' : 'Event passed'}</span>}
              </article>
            );
          })}
        </div>
      ) : !error ? <EmptyState title="Your calendar has room." message="The best plans are the ones you make. Find an event and we’ll save your spot here." action={<Link to="/events" className="button button-coral button-small">Explore events ↗</Link>} /> : null}
    </div>
  );
}
