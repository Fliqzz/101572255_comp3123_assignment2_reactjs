import { Link, NavLink } from 'react-router-dom';
import Container from 'react-bootstrap/Container';
import Nav from 'react-bootstrap/Nav';
import Navbar from 'react-bootstrap/Navbar';
import Button from 'react-bootstrap/Button';
import { useAuth } from '../context/AuthContext';

// The links change depending on whether someone is logged in.
export default function AppNavbar() {
  const { isAuthenticated, user, logout } = useAuth();

  return (
    <Navbar expand="md" variant="dark" className="app-navbar" collapseOnSelect>
      <Container>
        <Navbar.Brand as={Link} to={isAuthenticated ? '/employees' : '/login'}>
          Employee Management App
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="main-nav" />
        <Navbar.Collapse id="main-nav">
          {isAuthenticated ? (
            <>
              <Nav className="me-auto">
                <Nav.Link as={NavLink} to="/employees" end eventKey="list">Employees</Nav.Link>
                <Nav.Link as={NavLink} to="/employees/add" eventKey="add">Add employee</Nav.Link>
              </Nav>
              <div className="d-flex align-items-md-center flex-column flex-md-row gap-2 py-2 py-md-0">
                <span className="navbar-text small">Signed in as <strong className="text-white">{user?.username}</strong></span>
                <Button variant="outline-light" size="sm" onClick={() => logout('You have been logged out.')}>
                  Log out
                </Button>
              </div>
            </>
          ) : (
            <Nav className="ms-auto">
              <Nav.Link as={NavLink} to="/login" eventKey="login">Log in</Nav.Link>
              <Nav.Link as={NavLink} to="/signup" eventKey="signup">Sign up</Nav.Link>
            </Nav>
          )}
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}
