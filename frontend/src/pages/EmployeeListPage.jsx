import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from 'react-bootstrap/Button';
import Alert from 'react-bootstrap/Alert';
import Spinner from 'react-bootstrap/Spinner';
import axios from 'axios';
import EmployeeTable from '../components/EmployeeTable';
import SearchBar from '../components/SearchBar';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import { deleteEmployee, getEmployees, searchEmployees } from '../api/employeeApi';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/errorMessage';
import { fullName } from '../utils/format';
import useDebounce from '../hooks/useDebounce';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function EmployeeListPage() {
  useDocumentTitle('Employees');
  const toast = useToast();
  const [employees, setEmployees] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState(null);
  const [search, setSearch] = useState({ department: '', position: '' });
  const [reloadKey, setReloadKey] = useState(0);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debounced = useDebounce(search, 400);
  const isSearching = Boolean(debounced.department.trim() || debounced.position.trim());

  // Loads the full list, or calls the backend search API when a search term is present.
  // AbortController cancels an older request if the user keeps typing.
  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    setError(null);
    const request = isSearching ? searchEmployees(debounced, controller.signal) : getEmployees(controller.signal);
    request
      .then((data) => {
        setEmployees(data);
        setStatus('ready');
      })
      .catch((err) => {
        if (axios.isCancel(err) || err.response?.status === 401) return;
        setError(getErrorMessage(err));
        setStatus('error');
      });
    return () => controller.abort();
  }, [debounced, isSearching, reloadKey]);

  const handleSearchChange = (field, value) => setSearch((s) => ({ ...s, [field]: value }));
  const clearSearch = () => setSearch({ department: '', position: '' });
  const retry = useCallback(() => setReloadKey((k) => k + 1), []);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteEmployee(toDelete._id);
      setEmployees((list) => list.filter((e) => e._id !== toDelete._id));
      toast.success(`${fullName(toDelete)} was deleted.`);
      setToDelete(null);
    } catch (err) {
      if (err.response?.status !== 401) toast.error(getErrorMessage(err));
      if (err.response?.status === 404 || err.response?.status === 403) {
        setToDelete(null);
        retry();
      }
    } finally {
      setDeleting(false);
    }
  };

  const searchSummary = [
    debounced.department.trim() && `department contains “${debounced.department.trim()}”`,
    debounced.position.trim() && `position contains “${debounced.position.trim()}”`,
  ].filter(Boolean).join(' and ');

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Employees</h1>
          <p className="text-muted mb-0">Only employees you added are listed here.</p>
        </div>
        <Button as={Link} to="/employees/add" variant="primary">Add employee</Button>
      </div>

      <div className="panel mb-3">
        <SearchBar department={search.department} position={search.position} onChange={handleSearchChange} onClear={clearSearch} />
      </div>

      <section className="panel p-0" aria-live="polite" aria-busy={status === 'loading'}>
        {isSearching && status !== 'error' && (
          <div className="results-bar">
            <span>
              {status === 'loading' ? 'Searching...' : `${employees.length} result${employees.length === 1 ? '' : 's'} where ${searchSummary}`}
            </span>
            <Button variant="link" size="sm" className="p-0" onClick={clearSearch}>Show all employees</Button>
          </div>
        )}

        {status === 'loading' && (
          <div className="state-box">
            <Spinner role="status" aria-label="Loading employees" />
          </div>
        )}

        {status === 'error' && (
          <div className="state-box">
            <Alert variant="danger" className="mb-3">{error}</Alert>
            <Button variant="outline-primary" onClick={retry}>Try again</Button>
          </div>
        )}

        {status === 'ready' && employees.length === 0 && !isSearching && (
          <div className="state-box">
            <h2 className="h5">No employees yet</h2>
            <p className="text-muted">Add your first employee to start building your list.</p>
            <Button as={Link} to="/employees/add">Add employee</Button>
          </div>
        )}

        {status === 'ready' && employees.length === 0 && isSearching && (
          <div className="state-box">
            <h2 className="h5">No matches</h2>
            <p className="text-muted">None of your employees match this search. Try a shorter word or clear the search.</p>
            <Button variant="outline-secondary" onClick={clearSearch}>Clear search</Button>
          </div>
        )}

        {status === 'ready' && employees.length > 0 && <EmployeeTable employees={employees} onDelete={setToDelete} />}
      </section>

      <ConfirmDeleteModal
        show={Boolean(toDelete)}
        employeeName={fullName(toDelete)}
        deleting={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
