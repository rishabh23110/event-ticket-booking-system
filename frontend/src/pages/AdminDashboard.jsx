import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { formatEventDate } from '../components/EventCard';

const emptyEvent = {
  event_code: '', name: '', description: '', venue: '', category: '',
  event_date: '', ticket_price: '', total_seats: '',
};

function asLocalInput(value) {
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

export default function AdminDashboard() {
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [form, setForm] = useState(emptyEvent);
  const [editingId, setEditingId] = useState(null);
  const [seatEventId, setSeatEventId] = useState(null);
  const [seatCount, setSeatCount] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadDashboard() {
    try {
      const [eventResponse, bookingResponse] = await Promise.all([
        api.get('/events', { params: { includePast: true } }),
        api.get('/bookings'),
      ]);
      setEvents(eventResponse.data.events);
      setBookings(bookingResponse.data.bookings);
      setError('');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadDashboard(); }, []);

  function updateForm(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function startEditing(event) {
    setEditingId(event.id);
    setSeatEventId(null);
    setForm({
      event_code: event.event_code,
      name: event.name,
      description: event.description || '',
      venue: event.venue,
      category: event.category,
      event_date: asLocalInput(event.event_date),
      ticket_price: event.ticket_price,
      total_seats: event.total_seats,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetForm() {
    setForm(emptyEvent);
    setEditingId(null);
  }

  async function saveEvent(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const payload = { ...form, event_date: new Date(form.event_date).toISOString(), ticket_price: Number(form.ticket_price), total_seats: Number(form.total_seats) };
      if (editingId) await api.put(`/events/${editingId}`, payload);
      else await api.post('/events', payload);
      setNotice(editingId ? 'Event updated.' : 'Event added to the calendar.');
      resetForm();
      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function deleteEvent(eventId) {
    setError('');
    setNotice('');
    try {
      await api.delete(`/events/${eventId}`);
      setNotice('Event deleted.');
      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function addSeats(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      await api.post(`/events/${seatEventId}/add-seats`, { seats: Number(seatCount) });
      setNotice('Seats added.');
      setSeatEventId(null);
      setSeatCount('');
      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  const confirmedCount = bookings.filter((booking) => booking.status === 'confirmed').length;
  const totalRevenue = bookings.filter((booking) => booking.status === 'confirmed').reduce((sum, booking) => sum + Number(booking.total_price), 0);

  return (
    <div className="page-shell wrap admin-page">
      <div className="page-topline"><span><Link to="/">Home</Link> <b>/</b> Admin</span><span className="eyebrow">GATHER CONTROL ROOM</span></div>
      <section className="listing-intro admin-intro"><div><div className="eyebrow"><span className="eyebrow-line" /> MAKE SOMETHING HAPPEN</div><h1>Your <em>dashboard.</em></h1><p>Add an event, update the details, or give a good night a few more seats.</p></div></section>
      {error && <div className="notice notice-error">{error}</div>}{notice && <div className="notice notice-success">{notice}</div>}
      <div className="admin-stats"><div className="admin-stat"><span>EVENTS ON THE CALENDAR</span><strong>{events.length}</strong><small>Upcoming and past</small></div><div className="admin-stat"><span>CONFIRMED BOOKINGS</span><strong>{confirmedCount}</strong><small>Across all events</small></div><div className="admin-stat"><span>BOOKING VALUE</span><strong>${totalRevenue.toFixed(2)}</strong><small>Confirmed tickets</small></div></div>

      <div className="admin-layout">
        <section className="admin-main-column">
          <div className="admin-section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> THE LINEUP</div><h2>Events <span>{events.length}</span></h2></div></div>
          {loading ? <div className="loading-state"><span className="loading-spinner" /> Loading your dashboard…</div> : events.length ? <div className="admin-event-list">
            {events.map((event) => <article className="admin-event-row" key={event.id}>
              <div className={`admin-event-icon category-${event.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>{event.category.charAt(0)}</div>
              <div className="admin-event-copy"><Link to={`/events/${event.id}`}><h3>{event.name}</h3></Link><p>{formatEventDate(event.event_date)} <span>·</span> {event.venue}</p><div className="admin-event-seats">{event.available_seats} of {event.total_seats} seats available <span className="seat-meter"><i style={{ width: `${event.total_seats ? ((event.total_seats - event.available_seats) / event.total_seats) * 100 : 0}%` }} /></span></div></div>
              <div className="admin-event-actions"><button className="icon-button" aria-label={`Edit ${event.name}`} onClick={() => startEditing(event)}>Edit</button><button className="icon-button" onClick={() => { setSeatEventId(seatEventId === event.id ? null : event.id); setEditingId(null); }}>+ Seats</button><button className="icon-button icon-danger" aria-label={`Delete ${event.name}`} onClick={() => deleteEvent(event.id)}>Delete</button></div>
              {seatEventId === event.id && <form className="seat-form" onSubmit={addSeats}><label className="sr-only" htmlFor={`seats-${event.id}`}>Number of seats to add</label><input id={`seats-${event.id}`} type="number" min="1" step="1" required value={seatCount} onChange={(inputEvent) => setSeatCount(inputEvent.target.value)} placeholder="Seats to add" /><button className="button button-dark button-small">Add seats</button></form>}
            </article>)}
          </div> : <div className="admin-empty">No events yet. Add one using the form.</div>}
        </section>

        <aside className="admin-form-panel">
          <div className="eyebrow"><span className="eyebrow-line" /> {editingId ? 'MAKE A CHANGE' : 'PUT IT ON THE CALENDAR'}</div>
          <h2>{editingId ? 'Edit the details.' : 'Add an event.'}</h2>
          <form className="admin-event-form" onSubmit={saveEvent}>
            <label className="field-label" htmlFor="event_code">Event code</label><input className="text-input" id="event_code" name="event_code" required value={form.event_code} onChange={updateForm} placeholder="EVT-001" />
            <label className="field-label" htmlFor="name">Event name</label><input className="text-input" id="name" name="name" required value={form.name} onChange={updateForm} placeholder="What’s happening?" />
            <label className="field-label" htmlFor="description">Description</label><textarea className="text-input text-area" id="description" name="description" value={form.description} onChange={updateForm} placeholder="A few words about the event" />
            <div className="form-two-col"><div><label className="field-label" htmlFor="venue">Venue</label><input className="text-input" id="venue" name="venue" required value={form.venue} onChange={updateForm} placeholder="Venue" /></div><div><label className="field-label" htmlFor="category">Category</label><input className="text-input" id="category" name="category" required value={form.category} onChange={updateForm} placeholder="Music" /></div></div>
            <label className="field-label" htmlFor="event_date">Date and time</label><input className="text-input" id="event_date" name="event_date" type="datetime-local" required value={form.event_date} onChange={updateForm} />
            <div className="form-two-col"><div><label className="field-label" htmlFor="ticket_price">Ticket price ($)</label><input className="text-input" id="ticket_price" name="ticket_price" type="number" min="0" step="0.01" required value={form.ticket_price} onChange={updateForm} placeholder="25.00" /></div><div><label className="field-label" htmlFor="total_seats">Total seats</label><input className="text-input" id="total_seats" name="total_seats" type="number" min="0" step="1" required value={form.total_seats} onChange={updateForm} placeholder="100" /></div></div>
            <div className="form-actions"><button className="button button-coral" disabled={busy}>{busy ? 'Saving…' : editingId ? 'Save changes' : 'Add event'} <span>↗</span></button>{editingId && <button className="button button-quiet" type="button" onClick={resetForm}>Cancel edit</button>}</div>
          </form>
        </aside>
      </div>

      <section className="admin-bookings-section"><div className="admin-section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> WHO’S COMING</div><h2>Recent bookings <span>{bookings.length}</span></h2></div></div>
        {bookings.length ? <div className="table-wrap"><table className="booking-table"><thead><tr><th>Guest</th><th>Event</th><th>Tickets</th><th>Total</th><th>Status</th></tr></thead><tbody>{bookings.slice(0, 10).map((booking) => <tr key={booking.id}><td><strong>{booking.customer_name}</strong><small>{booking.customer_email}</small></td><td>{booking.event_name}</td><td>{booking.tickets}</td><td>${Number(booking.total_price).toFixed(2)}</td><td><span className={`status-pill status-${booking.status}`}>{booking.status}</span></td></tr>)}</tbody></table></div> : <p className="inline-note">Bookings will show up here when customers reserve tickets.</p>}
      </section>
    </div>
  );
}
