import { useState } from 'react';
import { Link } from 'react-router-dom';
import Form from 'react-bootstrap/Form';
import Button from 'react-bootstrap/Button';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';
import Alert from 'react-bootstrap/Alert';
import Spinner from 'react-bootstrap/Spinner';
import PictureInput from './PictureInput';
import { validateEmployee } from '../utils/validation';
import { getErrorMessage, getFieldErrors } from '../utils/errorMessage';

const EMPTY = { first_name: '', last_name: '', email: '', position: '', department: '', salary: '', date_of_joining: '' };

const FIELDS = [
  { name: 'first_name', label: 'First name', type: 'text', autoComplete: 'off', col: 6 },
  { name: 'last_name', label: 'Last name', type: 'text', autoComplete: 'off', col: 6 },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'off', col: 12 },
  { name: 'position', label: 'Position', type: 'text', col: 6 },
  { name: 'department', label: 'Department', type: 'text', col: 6 },
  { name: 'salary', label: 'Salary (CAD)', type: 'number', col: 6, extra: { min: 0.01, step: 0.01, inputMode: 'decimal' } },
  { name: 'date_of_joining', label: 'Date of joining', type: 'date', col: 6 },
];

// Shared by Add and Update. Controlled inputs, client validation, server error display.
export default function EmployeeForm({ initialValues, currentPicture, submitLabel, onSubmit, cancelTo }) {
  const [values, setValues] = useState({ ...EMPTY, ...initialValues });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [file, setFile] = useState(null);
  const [removeCurrent, setRemoveCurrent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((errs) => ({ ...errs, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    const clientErrors = validateEmployee(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      document.getElementById(Object.keys(clientErrors)[0])?.focus();
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(values, file, removeCurrent);
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      const message = err.response?.data?.message || '';
      // Upload rejections (wrong type / too large) are shown under the picture field.
      if (!Object.keys(fieldErrors).length && /picture/i.test(message)) fieldErrors.profile_picture = message;
      setErrors(fieldErrors);
      // 401 is handled globally (redirect to login), so no message is needed here.
      if (err.response?.status !== 401) setFormError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <Form noValidate onSubmit={handleSubmit}>
      {formError && <Alert variant="danger" role="alert">{formError}</Alert>}
      <Row className="g-3">
        {FIELDS.map((f) => (
          <Col key={f.name} xs={12} sm={f.col}>
            <Form.Group controlId={f.name}>
              <Form.Label>{f.label}</Form.Label>
              <Form.Control
                type={f.type}
                name={f.name}
                value={values[f.name]}
                onChange={handleChange}
                isInvalid={Boolean(errors[f.name])}
                aria-required="true"
                autoComplete={f.autoComplete}
                maxLength={f.type === 'text' ? 50 : undefined}
                {...f.extra}
              />
              <Form.Control.Feedback type="invalid">{errors[f.name]}</Form.Control.Feedback>
            </Form.Group>
          </Col>
        ))}
        <Col xs={12}>
          <PictureInput
            currentPath={currentPicture}
            file={file}
            onFileChange={setFile}
            removeCurrent={removeCurrent}
            onRemoveCurrentChange={currentPicture ? setRemoveCurrent : undefined}
            serverError={errors.profile_picture}
          />
        </Col>
      </Row>
      <div className="d-flex gap-2 mt-4">
        <Button type="submit" variant="primary" disabled={submitting}>
          {submitting ? <><Spinner size="sm" className="me-2" aria-hidden="true" />Saving...</> : submitLabel}
        </Button>
        <Button as={Link} to={cancelTo} variant="outline-secondary" disabled={submitting}>Cancel</Button>
      </div>
    </Form>
  );
}
