import Modal from 'react-bootstrap/Modal';
import Button from 'react-bootstrap/Button';
import Spinner from 'react-bootstrap/Spinner';

// Confirmation step before any delete request is sent.
export default function ConfirmDeleteModal({ employeeName, show, deleting, onCancel, onConfirm }) {
  return (
    <Modal show={show} onHide={deleting ? undefined : onCancel} centered aria-labelledby="delete-title">
      <Modal.Header closeButton={!deleting}>
        <Modal.Title id="delete-title" as="h2" className="h5">Delete employee?</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <strong>{employeeName}</strong> and their profile picture will be removed permanently.
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onCancel} disabled={deleting}>Cancel</Button>
        <Button variant="danger" onClick={onConfirm} disabled={deleting} autoFocus>
          {deleting ? <><Spinner size="sm" className="me-2" aria-hidden="true" />Deleting...</> : 'Delete employee'}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
