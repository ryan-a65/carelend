import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import Header from "../Components/Header";
import { continueAsGuest, loginAdmin, loginUser } from "../redux/slices/authSlice";
import { api } from "../services/api";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faLock,
  faPhone,
  faUser,
  faUserPlus,
  faUserShield,
  faUserTag,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";

function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const auth = useSelector((state) => state.authReducer);

  const [mode, setMode] = useState("login"); // "login" | "register" | "admin"
  const [loginPhone, setLoginPhone] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");

  const [adminPhone, setAdminPhone] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  const handleExistingLogin = async (e) => {
    e.preventDefault();
    const trimmedPhone = loginPhone.trim();

    if (trimmedPhone === "9999999999") {
      Swal.fire({
        title: "Coordinator Number",
        text: "9999999999 is reserved for Hub Coordinator login. Please use the Coordinator tab.",
        icon: "info",
      });
      setMode("admin");
      setAdminPhone("9999999999");
      return;
    }

    if (!/^\d{10}$/.test(trimmedPhone)) {
      Swal.fire("Invalid Phone", "Please enter a valid 10-digit mobile number.", "error");
      return;
    }

    try {
      const res = await api.get(`/borrowers?phone=${trimmedPhone}`);
      const account = res.data?.[0];

      if (!account) {
        Swal.fire(
          "Account Not Found",
          "No caregiver account exists with this mobile number. Please create a new account.",
          "warning"
        );
        return;
      }

      if (account.password !== loginPassword) {
        Swal.fire("Incorrect Password", "The password you entered is incorrect.", "error");
        return;
      }

      dispatch(loginUser({ name: account.name, phone: trimmedPhone }));
      Swal.fire({
        title: `Welcome back, ${account.name}!`,
        text: "You are now signed in to CareLend.",
        icon: "success",
        timer: 1600,
        showConfirmButton: false,
      });
      navigate("/");
    } catch {
      Swal.fire("Server Error", "Unable to connect to the CareLend server. Please try again.", "error");
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    const trimmedName = regName.trim();
    const trimmedPhone = regPhone.trim();

    if (trimmedPhone === "9999999999") {
      Swal.fire("Reserved Number", "9999999999 is reserved for Hub Coordinator.", "error");
      return;
    }

    if (!trimmedName) {
      Swal.fire("Name Required", "Please enter your full name.", "error");
      return;
    }

    if (!/^\d{10}$/.test(trimmedPhone)) {
      Swal.fire("Invalid Phone", "Please enter a valid 10-digit mobile number.", "error");
      return;
    }

    if (regPassword.length < 4) {
      Swal.fire("Weak Password", "Password must be at least 4 characters.", "error");
      return;
    }

    try {
      const existingRes = await api.get(`/borrowers?phone=${trimmedPhone}`);
      if (existingRes.data?.length > 0) {
        Swal.fire(
          "Mobile Already Registered",
          "An account with this mobile number already exists. Please sign in under Caregiver.",
          "error"
        );
        return;
      }

      await api.post("/borrowers", {
        id: trimmedPhone,
        name: trimmedName,
        phone: trimmedPhone,
        password: regPassword,
        createdAt: new Date().toISOString(),
      });

      dispatch(loginUser({ name: trimmedName, phone: trimmedPhone }));
      Swal.fire({
        title: `Account Created, ${trimmedName}!`,
        text: "You can now save items to your Care List, request equipment loans, and book setup slots.",
        icon: "success",
        timer: 1800,
        showConfirmButton: false,
      });
      navigate("/");
    } catch {
      Swal.fire("Server Error", "Unable to connect to the CareLend server. Please try again.", "error");
    }
  };

  const handleAdminLogin = (e) => {
    e.preventDefault();
    if (adminPhone.trim() === "9999999999" && adminPassword === "1234") {
      dispatch(loginAdmin());
      Swal.fire({
        title: "Coordinator Access Granted",
        text: "Welcome to the CareLend Aid Bank Management Console.",
        icon: "success",
        timer: 1600,
        showConfirmButton: false,
      });
      navigate("/manage");
    } else {
      Swal.fire("Access Denied", "Invalid coordinator number or password.", "error");
    }
  };

  const handleGuest = () => {
    dispatch(continueAsGuest());
    navigate("/");
  };

  return (
    <>
      <Header />
      <div className="container my-5 pt-5">
        <div className="row justify-content-center pt-4">
          <div className="col-md-8 col-lg-5">
            <div className="filter-bar-card p-4 p-md-5">
              <div className="text-center mb-4">
                <h2 className="luxury-heading fw-bold text-white mb-1">CareLend Access</h2>
                <p className="text-light opacity-75 small mb-0">
                  {auth.role !== "guest"
                    ? `Currently signed in as ${auth.name} (${auth.role.toUpperCase()})`
                    : "Sign in as a Caregiver, register, or browse as Guest"}
                </p>
              </div>

              <div className="d-flex gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className={`btn btn-sm flex-grow-1 fw-semibold ${
                    mode === "login" ? "btn-info text-dark" : "btn-outline-light"
                  }`}
                >
                  <FontAwesomeIcon icon={faUser} className="me-1" /> Caregiver
                </button>
                <button
                  type="button"
                  onClick={() => setMode("register")}
                  className={`btn btn-sm flex-grow-1 fw-semibold ${
                    mode === "register" ? "btn-info text-dark" : "btn-outline-light"
                  }`}
                >
                  <FontAwesomeIcon icon={faUserPlus} className="me-1" /> New User
                </button>
                <button
                  type="button"
                  onClick={() => setMode("admin")}
                  className={`btn btn-sm flex-grow-1 fw-semibold ${
                    mode === "admin" ? "btn-info text-dark" : "btn-outline-light"
                  }`}
                >
                  <FontAwesomeIcon icon={faUserShield} className="me-1" /> Coordinator
                </button>
              </div>

              {mode === "login" && (
                <form onSubmit={handleExistingLogin}>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-light opacity-75">
                      <FontAwesomeIcon icon={faPhone} className="me-1 text-info" /> Registered
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      className="form-control bg-dark text-white border-secondary"
                      placeholder="Enter 10-digit mobile number"
                      value={loginPhone}
                      onChange={(e) => setLoginPhone(e.target.value.replace(/\D/g, ""))}
                    />
                  </div>
                  <div className="mb-4">
                    <label className="form-label small fw-semibold text-light opacity-75">
                      <FontAwesomeIcon icon={faLock} className="me-1 text-info" /> Password
                    </label>
                    <input
                      type="password"
                      required
                      className="form-control bg-dark text-white border-secondary"
                      placeholder="Enter your password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-info text-dark w-100 fw-bold py-2">
                    Sign In
                  </button>
                </form>
              )}

              {mode === "register" && (
                <form onSubmit={handleRegister}>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-light opacity-75">
                      <FontAwesomeIcon icon={faUser} className="me-1 text-info" /> Full Name
                    </label>
                    <input
                      type="text"
                      required
                      className="form-control bg-dark text-white border-secondary"
                      placeholder="e.g. Meera Nair"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-light opacity-75">
                      <FontAwesomeIcon icon={faPhone} className="me-1 text-info" /> 10-Digit
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      className="form-control bg-dark text-white border-secondary"
                      placeholder="e.g. 9876543210"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value.replace(/\D/g, ""))}
                    />
                  </div>
                  <div className="mb-4">
                    <label className="form-label small fw-semibold text-light opacity-75">
                      <FontAwesomeIcon icon={faLock} className="me-1 text-info" /> Create Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={4}
                      className="form-control bg-dark text-white border-secondary"
                      placeholder="Minimum 4 characters"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-info text-dark w-100 fw-bold py-2">
                    Create Caregiver Account
                  </button>
                </form>
              )}

              {mode === "admin" && (
                <form onSubmit={handleAdminLogin}>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-light opacity-75">
                      <FontAwesomeIcon icon={faPhone} className="me-1 text-info" /> Coordinator Number
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      className="form-control bg-dark text-white border-secondary"
                      placeholder="Enter coordinator number (9999999999)"
                      value={adminPhone}
                      onChange={(e) => setAdminPhone(e.target.value.replace(/\D/g, ""))}
                    />
                  </div>
                  <div className="mb-4">
                    <label className="form-label small fw-semibold text-light opacity-75">
                      <FontAwesomeIcon icon={faLock} className="me-1 text-info" /> Password
                    </label>
                    <input
                      type="password"
                      required
                      className="form-control bg-dark text-white border-secondary"
                      placeholder="Enter password (1234)"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-info text-dark w-100 fw-bold py-2">
                    Sign In as Coordinator
                  </button>
                </form>
              )}

              <div className="text-center mt-4 pt-3 border-top border-secondary border-opacity-50">
                <button
                  type="button"
                  onClick={handleGuest}
                  className="btn btn-outline-light btn-sm w-100"
                >
                  <FontAwesomeIcon icon={faUserTag} className="me-1 text-info" /> Continue as Guest
                  (Browse Only)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Login;
