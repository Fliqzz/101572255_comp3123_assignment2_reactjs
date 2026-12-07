import { Link } from 'react-router-dom';
import Table from 'react-bootstrap/Table';
import Button from 'react-bootstrap/Button';
import Avatar from './Avatar';
import { formatSalary, fullName } from '../utils/format';

// Used for both the full list and search results.
export default function EmployeeTable({ employees, onDelete }) {
  return (
    <Table hover responsive className="employee-table align-middle mb-0">
      <caption className="visually-hidden">Your employees</caption>
      <thead>
        <tr>
          <th scope="col">Employee</th>
          <th scope="col" className="d-none d-sm-table-cell">Position</th>
          <th scope="col" className="d-none d-md-table-cell">Department</th>
          <th scope="col" className="d-none d-lg-table-cell text-end">Salary</th>
          <th scope="col" className="text-end">Actions</th>
        </tr>
      </thead>
      <tbody>
        {employees.map((emp) => {
          const name = fullName(emp);
          return (
            <tr key={emp._id}>
              <td>
                <div className="d-flex align-items-center gap-3">
                  <Avatar path={emp.profile_picture} name={name} />
                  <div className="min-w-0">
                    <Link to={`/employees/${emp._id}`} className="employee-name">{name}</Link>
                    <div className="text-muted small text-truncate">{emp.email}</div>
                    <div className="small d-sm-none">{emp.position}, {emp.department}</div>
                  </div>
                </div>
              </td>
              <td className="d-none d-sm-table-cell">{emp.position}<div className="text-muted small d-md-none">{emp.department}</div></td>
              <td className="d-none d-md-table-cell">{emp.department}</td>
              <td className="d-none d-lg-table-cell text-end tabular">{formatSalary(emp.salary)}</td>
              <td className="text-end">
                <div className="table-actions">
                  <Button as={Link} to={`/employees/${emp._id}`} size="sm" variant="outline-primary" aria-label={`View ${name}`}>View</Button>
                  <Button as={Link} to={`/employees/${emp._id}/edit`} size="sm" variant="primary" aria-label={`Update ${name}`}>Update</Button>
                  <Button size="sm" variant="outline-danger" onClick={() => onDelete(emp)} aria-label={`Delete ${name}`}>Delete</Button>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}
