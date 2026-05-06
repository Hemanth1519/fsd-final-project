import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import NotificationCenter from "./NotificationCenter";

function AppNavbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-dark event-nav shadow-sm">
      <div className="container">
        <Link className="navbar-brand fw-bold" to="/">
          Tech Event Ticket Booking
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#mainNavbar"
          aria-controls="mainNavbar"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div className="collapse navbar-collapse" id="mainNavbar">
          <ul className="navbar-nav ms-auto align-items-lg-center">
            <li className="nav-item">
              <NavLink className="nav-link" to="/">
                Events
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/calendar">
                Calendar
              </NavLink>
            </li>

            {isAuthenticated && (
              <li className="nav-item">
                <NavLink className="nav-link" to="/dashboard">
                  Dashboard
                </NavLink>
              </li>
            )}

            {user?.role === "admin" && (
              <li className="nav-item">
                <NavLink className="nav-link" to="/admin/events">
                  Admin Panel
                </NavLink>
              </li>
            )}

            {isAuthenticated && (
              <li className="nav-item">
                <NotificationCenter />
              </li>
            )}

            {!isAuthenticated ? (
              <>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/login">
                    Login
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="btn btn-sm btn-warning ms-lg-2" to="/signup">
                    Sign Up
                  </NavLink>
                </li>
              </>
            ) : (
              <>
                <li className="nav-item px-lg-2 text-light small">
                  Signed in as <strong>{user.name}</strong>
                </li>
                <li className="nav-item">
                  <button type="button" className="btn btn-sm btn-light" onClick={handleLogout}>
                    Logout
                  </button>
                </li>
              </>
            )}
            <li className="nav-item ms-lg-2">
              <button type="button" className="btn btn-sm btn-outline-light" onClick={toggleTheme}>
                {theme === "dark" ? "Light" : "Dark"}
              </button>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default AppNavbar;
