import { Navigate, Route, Routes } from 'react-router-dom';
import Container from 'react-bootstrap/Container';
import AppNavbar from './components/AppNavbar';
import ProtectedRoute from './components/ProtectedRoute';
import PublicOnlyRoute from './components/PublicOnlyRoute';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import EmployeeListPage from './pages/EmployeeListPage';
import AddEmployeePage from './pages/AddEmployeePage';
import EmployeeDetailsPage from './pages/EmployeeDetailsPage';
import EditEmployeePage from './pages/EditEmployeePage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <AppNavbar />
      <Container as="main" id="main" className="app-main">
        <Routes>
          <Route path="/" element={<Navigate to="/employees" replace />} />

          {/* Public: logged-in users are redirected to /employees */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
          </Route>

          {/* Protected: logged-out users are redirected to /login */}
          <Route element={<ProtectedRoute />}>
            <Route path="/employees" element={<EmployeeListPage />} />
            <Route path="/employees/add" element={<AddEmployeePage />} />
            <Route path="/employees/:id" element={<EmployeeDetailsPage />} />
            <Route path="/employees/:id/edit" element={<EditEmployeePage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Container>
    </>
  );
}
