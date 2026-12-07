import { useEffect, useRef, useState } from 'react';
import Form from 'react-bootstrap/Form';
import Button from 'react-bootstrap/Button';
import { pictureUrl } from '../api/axiosClient';
import { validateImage } from '../utils/validation';

// File picker with live preview and client-side type/size checks.
export default function PictureInput({ currentPath, file, onFileChange, removeCurrent, onRemoveCurrentChange, serverError }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [localError, setLocalError] = useState(null);

  // Create (and later revoke) an object URL for the chosen file's preview.
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleChange = (e) => {
    const chosen = e.target.files?.[0] || null;
    const problem = validateImage(chosen);
    if (problem) {
      setLocalError(problem);
      onFileChange(null);
      e.target.value = '';
      return;
    }
    setLocalError(null);
    onFileChange(chosen);
  };

  const clearChosen = () => {
    onFileChange(null);
    setLocalError(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const shown = preview || (!removeCurrent && currentPath ? pictureUrl(currentPath) : '/placeholder-avatar.svg');
  const error = localError || serverError;

  return (
    <Form.Group controlId="profile_picture" className="picture-input">
      <Form.Label>Profile picture <span className="text-muted fw-normal">(optional)</span></Form.Label>
      <div className="d-flex gap-3 align-items-start">
        <img src={shown} alt={preview ? 'Preview of the selected picture' : 'Current profile picture'} className="picture-preview" width="96" height="96" />
        <div className="flex-grow-1 min-w-0">
          <Form.Control
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleChange}
            isInvalid={Boolean(error)}
            aria-describedby="picture-help"
          />
          <Form.Text id="picture-help" muted>JPEG, PNG or WebP, up to 2 MB.</Form.Text>
          {error && <div className="invalid-feedback d-block">{error}</div>}
          <div className="d-flex flex-wrap gap-3 mt-2">
            {file && <Button variant="link" size="sm" className="p-0" onClick={clearChosen}>Undo picture change</Button>}
            {currentPath && !file && onRemoveCurrentChange && (
              <Form.Check
                type="checkbox"
                id="remove_picture"
                label="Remove current picture"
                checked={removeCurrent}
                onChange={(e) => onRemoveCurrentChange(e.target.checked)}
              />
            )}
          </div>
        </div>
      </div>
    </Form.Group>
  );
}
