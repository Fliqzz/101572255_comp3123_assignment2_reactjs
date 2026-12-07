import { Link } from 'react-router-dom';
import Button from 'react-bootstrap/Button';
import { useAuth } from '../context/AuthContext';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  const { isAuthenticated } = useAuth();
  return (
    <div className="panel state-box not-found">
      <p className="not-found-code" aria-hidden="true">404</p>
      <h1 className="h3">This page does not exist</h1>
      <p className="text-muted">Check the address, or go back to a page you know.</p>
      <Button as={Link} to={isAuthenticated ? '/employees' : '/login'}>
        {isAuthenticated ? 'Go to employees' : 'Go to log in'}
      </Button>
    </div>
  );
}
