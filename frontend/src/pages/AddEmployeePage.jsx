import { useNavigate } from 'react-router-dom';
import EmployeeForm from '../components/EmployeeForm';
import { createEmployee } from '../api/employeeApi';
import { useToast } from '../context/ToastContext';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function AddEmployeePage() {
  useDocumentTitle('Add employee');
  const navigate = useNavigate();
  const toast = useToast();

  const handleSubmit = async (values, file) => {
    const created = await createEmployee(values, file);
    toast.success(`${created.first_name} ${created.last_name} was added.`);
    navigate('/employees');
  };

  return (
    <div className="form-page">
      <h1 className="page-title">Add employee</h1>
      <p className="text-muted">All fields except the picture are required.</p>
      <div className="panel">
        <EmployeeForm submitLabel="Add employee" onSubmit={handleSubmit} cancelTo="/employees" />
      </div>
    </div>
  );
}
