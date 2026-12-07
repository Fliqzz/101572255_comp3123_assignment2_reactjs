import Form from 'react-bootstrap/Form';
import Button from 'react-bootstrap/Button';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';

// Department / position inputs. The parent debounces and calls the backend search API.
export default function SearchBar({ department, position, onChange, onClear, error }) {
  const active = department.trim() || position.trim();
  return (
    <Form role="search" aria-label="Search employees" onSubmit={(e) => e.preventDefault()} className="search-bar">
      <Row className="g-2 align-items-end">
        <Col xs={12} sm={5}>
          <Form.Group controlId="search-department">
            <Form.Label className="small mb-1">Department</Form.Label>
            <Form.Control
              type="search"
              placeholder="e.g. Engineering"
              value={department}
              maxLength={50}
              isInvalid={Boolean(error)}
              onChange={(e) => onChange('department', e.target.value)}
            />
          </Form.Group>
        </Col>
        <Col xs={12} sm={5}>
          <Form.Group controlId="search-position">
            <Form.Label className="small mb-1">Position</Form.Label>
            <Form.Control
              type="search"
              placeholder="e.g. Developer"
              value={position}
              maxLength={50}
              isInvalid={Boolean(error)}
              onChange={(e) => onChange('position', e.target.value)}
            />
          </Form.Group>
        </Col>
        <Col xs={12} sm={2}>
          <Button variant="outline-secondary" className="w-100" onClick={onClear} disabled={!active}>
            Clear
          </Button>
        </Col>
      </Row>
      {error && <div className="invalid-feedback d-block">{error}</div>}
    </Form>
  );
}
