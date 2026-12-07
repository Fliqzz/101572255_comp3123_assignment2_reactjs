import { useNavigate, useParams } from 'react-router-dom';
import EmployeeForm from '../components/EmployeeForm';
import LoadState from '../components/LoadState';
import { updateEmployee } from '../api/employeeApi';
import { useToast } from '../context/ToastContext';
import useEmployee from '../hooks/useEmployee';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { fullName, toDateInput } from '../utils/format';

export default function EditEmployeePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { employee, status, error, reload } = useEmployee(id);
  useDocumentTitle(employee ? `Update ${fullName(employee)}` : 'Update employee');

  if (status !== 'ready') return <LoadState status={status} error={error} onRetry={reload} />;

  const initialValues = {
    first_name: employee.first_name,
    last_name: employee.last_name,
    email: employee.email,
    position: employee.position,
    department: employee.department,
    salary: String(employee.salary),
    date_of_joining: toDateInput(employee.date_of_joining),
  };

  const handleSubmit = async (values, file, removePicture) => {
    const updated = await updateEmployee(id, values, file, removePicture);
    toast.success(`Changes to ${fullName(updated)} were saved.`);
    navigate(`/employees/${id}`);
  };

  return (
    <div className="form-page">
      <h1 className="page-title">Update {fullName(employee)}</h1>
      <p className="text-muted">Change any details, or choose a new picture to replace the current one.</p>
      <div className="panel">
        <EmployeeForm
          key={employee._id}
          initialValues={initialValues}
          currentPicture={employee.profile_picture}
          submitLabel="Save changes"
          onSubmit={handleSubmit}
          cancelTo={`/employees/${id}`}
        />
      </div>
    </div>
  );
}
