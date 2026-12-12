import { Link } from 'react-router-dom';

export default function NotFound() {
  return <div className="not-found wrap"><div className="eyebrow"><span className="eyebrow-line" /> WRONG TURN, GREAT CITY</div><h1>Nothing to see <em>here.</em></h1><p>That page wandered off. Let’s find you a better plan.</p><Link className="button button-coral" to="/events">Explore events ↗</Link></div>;
}
