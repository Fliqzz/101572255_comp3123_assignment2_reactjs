import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Form from 'react-bootstrap/Form';
import Button from 'react-bootstrap/Button';
import Alert from 'react-bootstrap/Alert';
import Spinner from 'react-bootstrap/Spinner';
import AuthCard from '../components/AuthCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { validateLogin } from '../utils/validation';
import { getErrorMessage } from '../utils/errorMessage';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function LoginPage() {
  useDocumentTitle('Log in');
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({ identifier: location.state?.identifier || '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const notice = location.state?.message;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((errs) => ({ ...errs, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    const clientErrors = validateLogin(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;

    setSubmitting(true);
    try {
      const user = await login(values);
      toast.success(`Welcome back, ${user.username}.`);
      const target = location.state?.from && location.state.from !== '/login' ? location.state.from : '/employees';
      navigate(target, { replace: true });
    } catch (err) {
      setFormError(getErrorMessage(err, { login: true }));
      setValues((v) => ({ ...v, password: '' }));
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      title="Log in"
      intro="Manage the employees you have added."
      footer={<>New here? <Link to="/signup">Create an account</Link></>}
    >
      {notice && !formError && <Alert variant="info">{notice}</Alert>}
      {formError && <Alert variant="danger" role="alert">{formError}</Alert>}
      <Form noValidate onSubmit={handleSubmit}>
        <Form.Group className="mb-3" controlId="identifier">
          <Form.Label>Username or email</Form.Label>
          <Form.Control
            name="identifier"
            value={values.identifier}
            onChange={handleChange}
            isInvalid={Boolean(errors.identifier)}
            autoComplete="username"
            autoFocus
          />
          <Form.Control.Feedback type="invalid">{errors.identifier}</Form.Control.Feedback>
        </Form.Group>
        <Form.Group className="mb-4" controlId="password">
          <Form.Label>Password</Form.Label>
          <Form.Control
            type="password"
            name="password"
            value={values.password}
            onChange={handleChange}
            isInvalid={Boolean(errors.password)}
            autoComplete="current-password"
          />
          <Form.Control.Feedback type="invalid">{errors.password}</Form.Control.Feedback>
        </Form.Group>
        <Button type="submit" className="w-100" disabled={submitting}>
          {submitting ? <><Spinner size="sm" className="me-2" aria-hidden="true" />Logging in...</> : 'Log in'}
        </Button>
      </Form>
    </AuthCard>
  );
}
