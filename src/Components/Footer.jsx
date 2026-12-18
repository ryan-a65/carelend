import { useState } from "react";
import { FaFacebook, FaInstagram, FaTwitter, FaWhatsapp } from "react-icons/fa";
import { MdEmail } from "react-icons/md";
import { IoCall } from "react-icons/io5";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import BrandLogo from "./BrandLogo";

function Footer() {
  const [email, setEmail] = useState("");

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    Swal.fire({
      title: "Registered!",
      text: `We'll notify ${email} when donated medical equipment or volunteer drives open.`,
      icon: "success",
      timer: 2200,
      showConfirmButton: false,
    });
    setEmail("");
  };

  return (
    <footer
      className="container-fluid text-dark p-5 mt-auto border-top"
      style={{
        background: "linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(253, 242, 248, 0.98) 100%)",
        borderColor: "#fbcfe8",
        backdropFilter: "blur(10px)",
      }}
    >
      <div className="container">
        <div className="row gy-4">
          <div className="col-lg-4">
            <div className="mb-3">
              <BrandLogo size={38} />
            </div>
            <p className="text-secondary small lh-lg mb-0">
              Community-powered medical equipment &amp; mobility aid bank. Borrow sanitized
              wheelchairs, oxygen concentrators, and recovery beds with refundable deposits.
            </p>
          </div>

          <div className="col-lg-2 col-6">
            <h6 className="mb-3 fw-bold text-uppercase" style={{ letterSpacing: "0.08em", color: "#be185d" }}>
              Aid Bank
            </h6>
            <p className="mb-2">
              <Link to="/" className="text-dark text-decoration-none footer-link">
                Equipment Catalog
              </Link>
            </p>
            <p className="mb-2">
              <Link to="/wishlist" className="text-dark text-decoration-none footer-link">
                Patient Care List
              </Link>
            </p>
            <p className="mb-2">
              <Link to="/cart" className="text-dark text-decoration-none footer-link">
                Loan Requests
              </Link>
            </p>
            <p className="mb-0">
              <Link to="/test-drives" className="text-dark text-decoration-none footer-link">
                Setup &amp; Pickup Slots
              </Link>
            </p>
          </div>

          <div className="col-lg-3 col-6">
            <h6 className="mb-3 fw-bold text-uppercase" style={{ letterSpacing: "0.08em", color: "#be185d" }}>
              Hub Desk Hours
            </h6>
            <p className="mb-2 text-secondary small">Mon - Sat: 8:00 AM - 8:00 PM</p>
            <p className="mb-2 text-secondary small">Sunday: Emergency Dispatch</p>
            <p className="mb-0 text-secondary small">24/7 Helpline: +91 1800-CARE-AID</p>
          </div>

          <div className="col-lg-3">
            <h6 className="mb-3 fw-bold text-uppercase" style={{ letterSpacing: "0.08em", color: "#be185d" }}>
              Community Alerts
            </h6>
            <form onSubmit={handleSubscribe} className="d-flex mb-3 gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email for stock & donor drives"
                className="form-control form-control-sm bg-white text-dark"
                style={{ borderColor: "#f9a8d4" }}
              />
              <button type="submit" className="btn btn-info text-dark btn-sm fw-bold px-3">
                Join
              </button>
            </form>
            <div className="d-flex gap-3 fs-5 text-secondary">
              <FaFacebook className="footer-icon" />
              <FaTwitter className="footer-icon" />
              <FaWhatsapp className="footer-icon" />
              <FaInstagram className="footer-icon" />
              <MdEmail className="footer-icon" />
              <IoCall className="footer-icon" />
            </div>
          </div>
        </div>
        <hr className="my-4" style={{ borderColor: "#fbcfe8" }} />
        <p className="text-center text-secondary small mb-0">
          CareLend Community Medical Aid Bank &copy; {new Date().getFullYear()} — Sanitized, Verified &amp; Accessible Care.
        </p>
      </div>
    </footer>
  );
}

export default Footer;
