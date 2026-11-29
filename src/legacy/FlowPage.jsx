import { useParams, Link, useNavigate } from 'react-router-dom';
import { FlowEngine } from '../engine/FlowEngine';
import flightConfig from '../configs/flight-booking.json';
import hotelConfig  from '../configs/hotel-booking.json';
import movieConfig  from '../configs/movie-booking.json';
import '../styles/FlowPage.css';

/**
 * CONFIG_MAP
 *
 * Maps the URL parameter (:flowId) to the corresponding imported JSON config.
 *
 * Why import JSON statically instead of fetch()?
 *   For a prototype this keeps things simple — no async loading state to manage.
 *   In a real application you'd fetch the config from an API so that new flows
 *   can be added without redeploying the frontend.
 */
const CONFIG_MAP = {
  'flight-booking': flightConfig,
  'hotel-booking':  hotelConfig,
  'movie-booking':  movieConfig,
};

/**
 * FlowPage.jsx
 *
 * A thin wrapper page that:
 *   1. Reads the :flowId from the URL
 *   2. Looks up the matching JSON config
 *   3. Mounts the FlowEngine with that config
 *
 * The FlowEngine itself has no idea which flow it's running — it just reads
 * whatever config object it receives.
 */
export function FlowPage() {
  const { flowId } = useParams();
  const config = CONFIG_MAP[flowId];

  if (!config) {
    return (
      <div className="flow-page-error">
        <h2>Flow not found</h2>
        <p>No booking flow with ID <code>{flowId}</code> exists.</p>
        <Link to="/" className="btn btn--primary">← Back to Home</Link>
      </div>
    );
  }

  return (
    <div className="flow-page">
      <header className="flow-page-header">
        <Link to="/" className="flow-page-back-link" id="link-home">
          &larr; All flows
        </Link>
        <div className="flow-page-header-sep" aria-hidden="true" />
        <h1 className="flow-page-heading">{config.flowTitle}</h1>
      </header>
      <div className="flow-page-body">
        <FlowEngine key={flowId} config={config} />
      </div>
    </div>
  );
}
