import {
  faCalendarCheck,
  faHandHoldingMedical,
  faHeartPulse,
  faKitMedical,
  faRightFromBracket,
  faRightToBracket,
  faSliders,
  faUser,
  faUserShield,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Badge from "react-bootstrap/Badge";
import { useDispatch, useSelector } from "react-redux";
import { searchProduct } from "../redux/slices/productSlice";
import { logout } from "../redux/slices/authSlice";
import BrandLogo from "./BrandLogo";

function Header({ insideProduct }) {
  const allCareList = useSelector((state) => state.wishlistReducer);
  const allRequests = useSelector((state) => state.cartReducer);
  const auth = useSelector((state) => state.authReducer);
  const { search } = useSelector((state) => state.productReducer.filters);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const userCareCount =
    auth.role === "user"
      ? allCareList.filter((item) => item.userPhone === auth.phone).length
      : 0;

  const userRequestsCount =
    auth.role === "user"
      ? allRequests.filter((item) => item.userPhone === auth.phone).length
      : 0;

  const navClass = (path) =>
    `text-dark text-decoration-none fw-semibold small nav-pill-link ${
      pathname === path ? "active-nav" : ""
    }`;

  const handleLogout = () => {
    dispatch(logout());
    navigate("/login");
  };

  return (
    <Navbar expand="lg" variant="light" className="fixed-top shadow-sm dealership-nav py-2">
      <Container>
        <Navbar.Brand className="py-0">
          <Link to="/" className="text-decoration-none">
            <BrandLogo size={36} />
          </Link>
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="ms-auto align-items-lg-center gap-2 mt-2 mt-lg-0">
            {insideProduct && (
              <Nav.Item className="me-lg-2">
                <input
                  value={search}
                  onChange={(e) => dispatch(searchProduct(e.target.value))}
                  type="text"
                  className="form-control form-control-sm bg-white text-dark border-pink"
                  style={{ minWidth: "200px", borderColor: "#f9a8d4" }}
                  placeholder="Search gear, brand, hub..."
                />
              </Nav.Item>
            )}
            <Link to="/" className={navClass("/")}>
              <FontAwesomeIcon icon={faKitMedical} className="me-1" style={{ color: "#db2777" }} /> Equipment
            </Link>
            <Link to="/test-drives" className={navClass("/test-drives")}>
              <FontAwesomeIcon icon={faCalendarCheck} className="me-1" style={{ color: "#db2777" }} /> My Loans
            </Link>
            {auth.role === "admin" && (
              <Link to="/manage" className={navClass("/manage")}>
                <FontAwesomeIcon icon={faSliders} className="me-1" style={{ color: "#db2777" }} /> Coordinator
              </Link>
            )}
            {auth.role !== "admin" && (
              <>
                <Link to="/wishlist" className={navClass("/wishlist")}>
                  <FontAwesomeIcon icon={faHeartPulse} className="text-danger me-1" />
                  Care List <Badge bg="danger" pill>{userCareCount}</Badge>
                </Link>
                <Link
                  to="/cart"
                  className={`${navClass("/cart")} border`}
                  style={{ borderColor: "#f9a8d4" }}
                >
                  <FontAwesomeIcon icon={faHandHoldingMedical} className="me-1" style={{ color: "#db2777" }} />
                  Borrow List <Badge bg="info" text="dark" pill>{userRequestsCount}</Badge>
                </Link>
              </>
            )}

            {auth.role === "guest" ? (
              <Link to="/login" className="btn btn-info text-dark btn-sm fw-bold ms-lg-2">
                <FontAwesomeIcon icon={faRightToBracket} className="me-1" /> Sign In
              </Link>
            ) : (
              <div className="d-flex align-items-center gap-2 ms-lg-2">
                <span className="badge bg-info text-dark py-2 px-2">
                  <FontAwesomeIcon
                    icon={auth.role === "admin" ? faUserShield : faUser}
                    className="me-1"
                  />
                  {auth.name}
                </span>
                <button
                  onClick={handleLogout}
                  title="Sign Out"
                  className="btn btn-outline-dark btn-sm"
                >
                  <FontAwesomeIcon icon={faRightFromBracket} />
                </button>
              </div>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

export default Header;
