import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Button from 'react-bootstrap/Button';
import Avatar from '../components/Avatar';
import LoadState from '../components/LoadState';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import { deleteEmployee } from '../api/employeeApi';
import { useToast } from '../context/ToastContext';
import useEmployee from '../hooks/useEmployee';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { getErrorMessage } from '../utils/errorMessage';
import { formatDate, formatSalary, fullName } from '../utils/format';

export default function EmployeeDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { employee, status, error, reload } = useEmployee(id);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  useDocumentTitle(employee ? fullName(employee) : 'Employee details');

  if (status !== 'ready') return <LoadState status={status} error={error} onRetry={reload} />;

  const name = fullName(employee);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteEmployee(employee._id);
      toast.success(`${name} was deleted.`);
      navigate('/employees', { replace: true });
    } catch (err) {
      setDeleting(false);
      setConfirming(false);
      if (err.response?.status !== 401) toast.error(getErrorMessage(err));
    }
  };

  const rows = [
    ['First name', employee.first_name],
    ['Last name', employee.last_name],
    ['Email', <a href={`mailto:${employee.email}`}>{employee.email}</a>],
    ['Position', employee.position],
    ['Department', employee.department],
    ['Salary', formatSalary(employee.salary)],
    ['Date of joining', formatDate(employee.date_of_joining)],
    ['Record created', formatDate(employee.created_at)],
    ['Last updated', formatDate(employee.updated_at)],
  ];

  return (
    <div className="form-page">
      <Link to="/employees" className="back-link">Back to employees</Link>
      <article className="panel details">
        <header className="details-head">
          <Avatar path={employee.profile_picture} name={name} size={120} className="avatar-lg" />
          <div className="min-w-0">
            <h1 className="page-title mb-1">{name}</h1>
            <p className="text-muted mb-0">{employee.position}, {employee.department}</p>
          </div>
        </header>
        <dl className="details-list">
          {rows.map(([label, value]) => (
            <div key={label} className="details-row">
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="d-flex flex-wrap gap-2">
          <Button as={Link} to={`/employees/${employee._id}/edit`}>Update employee</Button>
          <Button variant="outline-danger" onClick={() => setConfirming(true)}>Delete employee</Button>
        </div>
      </article>
      <ConfirmDeleteModal show={confirming} employeeName={name} deleting={deleting} onCancel={() => setConfirming(false)} onConfirm={handleDelete} />
    </div>
  );
}
