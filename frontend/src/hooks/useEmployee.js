import { useEffect, useState } from 'react';
import axios from 'axios';
import { getEmployee } from '../api/employeeApi';
import { getErrorMessage } from '../utils/errorMessage';

// Loads one employee by ID. 400/403/404 all mean "you can't see this one":
// the record does not exist, the ID is malformed, or it belongs to another user.
export default function useEmployee(id) {
  const [employee, setEmployee] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | missing | error
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    getEmployee(id, controller.signal)
      .then((data) => {
        setEmployee(data);
        setStatus('ready');
      })
      .catch((err) => {
        if (axios.isCancel(err) || err.response?.status === 401) return;
        const code = err.response?.status;
        if ([400, 403, 404].includes(code)) {
          setError(code === 403
            ? 'This employee belongs to another account, so you cannot view or change it.'
            : 'This employee does not exist or may have been deleted.');
          setStatus('missing');
        } else {
          setError(getErrorMessage(err));
          setStatus('error');
        }
      });
    return () => controller.abort();
  }, [id, reloadKey]);

  return { employee, status, error, reload: () => setReloadKey((k) => k + 1) };
}
