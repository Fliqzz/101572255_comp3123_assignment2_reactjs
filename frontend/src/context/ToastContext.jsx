import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import Toast from 'react-bootstrap/Toast';
import ToastContainer from 'react-bootstrap/ToastContainer';

const ToastContext = createContext(null);
let nextId = 1;

// Small toast system for success/failure feedback after actions.
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const show = useCallback((message, variant = 'success') => {
    setToasts((list) => [...list, { id: nextId++, message, variant }]);
  }, []);

  const value = useMemo(
    () => ({ success: (m) => show(m, 'success'), error: (m) => show(m, 'danger') }),
    [show]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer position="bottom-end" className="p-3 app-toasts" aria-live="polite">
        {toasts.map((t) => (
          <Toast key={t.id} onClose={() => remove(t.id)} delay={t.variant === 'danger' ? 6000 : 3500} autohide bg={t.variant}>
            <Toast.Body className="d-flex align-items-start gap-2 text-white">
              <span className="flex-grow-1">{t.message}</span>
              <button type="button" className="btn-close btn-close-white" aria-label="Dismiss" onClick={() => remove(t.id)} />
            </Toast.Body>
          </Toast>
        ))}
      </ToastContainer>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
