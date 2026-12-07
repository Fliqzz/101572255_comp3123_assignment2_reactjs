import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Form from 'react-bootstrap/Form';
import Button from 'react-bootstrap/Button';
import Alert from 'react-bootstrap/Alert';
import Spinner from 'react-bootstrap/Spinner';
import AuthCard from '../components/AuthCard';
import { signup } from '../api/authApi';
import { useToast } from '../context/ToastContext';
import { validateSignup } from '../utils/validation';
import { getErrorMessage, getFieldErrors } from '../utils/errorMessage';
import useDocumentTitle from '../hooks/useDocumentTitle';

const FIELDS = [
  { name: 'username', label: 'Username', autoComplete: 'username', help: '3-30 letters, numbers or underscores.' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', help: '8-64 characters with at least one letter and one number.' },
  { name: 'confirmPassword', label: 'Confirm password', type: 'password', autoComplete: 'new-password' },
];

export default function SignupPage() {
  useDocumentTitle('Sign up');
  const navigate = useNavigate();
  const toast = useToast();
  const [values, setValues] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((errs) => ({ ...errs, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    const clientErrors = validateSignup(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;

    setSubmitting(true);
    try {
      await signup({ username: values.username.trim(), email: values.email.trim(), password: values.password });
      toast.success('Account created. You can log in now.');
      navigate('/login', { replace: true, state: { identifier: values.username.trim(), message: 'Account created. Log in to continue.' } });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      title="Create an account"
      intro="Each account sees only the employees it adds."
      footer={<>Already registered? <Link to="/login">Log in</Link></>}
    >
      {formError && <Alert variant="danger" role="alert">{formError}</Alert>}
      <Form noValidate onSubmit={handleSubmit}>
        {FIELDS.map((f, i) => (
          <Form.Group className="mb-3" controlId={f.name} key={f.name}>
            <Form.Label>{f.label}</Form.Label>
            <Form.Control
              type={f.type || 'text'}
              name={f.name}
              value={values[f.name]}
              onChange={handleChange}
              isInvalid={Boolean(errors[f.name])}
              autoComplete={f.autoComplete}
              autoFocus={i === 0}
              aria-describedby={f.help ? `${f.name}-help` : undefined}
            />
            {f.help && !errors[f.name] && <Form.Text id={`${f.name}-help`} muted>{f.help}</Form.Text>}
            <Form.Control.Feedback type="invalid">{errors[f.name]}</Form.Control.Feedback>
          </Form.Group>
        ))}
        <Button type="submit" className="w-100 mt-2" disabled={submitting}>
          {submitting ? <><Spinner size="sm" className="me-2" aria-hidden="true" />Creating account...</> : 'Create account'}
        </Button>
      </Form>
    </AuthCard>
  );
}
