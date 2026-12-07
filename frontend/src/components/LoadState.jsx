import { Link } from 'react-router-dom';
import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Spinner from 'react-bootstrap/Spinner';

// Loading / not-found / error states shared by the details and edit screens.
export default function LoadState({ status, error, onRetry }) {
  if (status === 'loading') {
    return (
      <div className="panel state-box">
        <Spinner role="status" aria-label="Loading employee" />
      </div>
    );
  }
  return (
    <div className="panel state-box">
      <h1 className="h4">{status === 'missing' ? 'Employee not available' : 'Could not load employee'}</h1>
      <Alert variant={status === 'missing' ? 'warning' : 'danger'} className="my-3">{error}</Alert>
      <div className="d-flex gap-2 justify-content-center">
        {status === 'error' && <Button variant="outline-primary" onClick={onRetry}>Try again</Button>}
        <Button as={Link} to="/employees">Back to employees</Button>
      </div>
    </div>
  );
}
