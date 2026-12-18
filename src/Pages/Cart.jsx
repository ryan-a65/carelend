import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Modal from "react-bootstrap/Modal";
import Header from "../Components/Header";
import { useDispatch, useSelector } from "react-redux";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCheckCircle,
  faCreditCard,
  faHandHoldingMedical,
  faLock,
  faShieldHalved,
  faTrashCan,
} from "@fortawesome/free-solid-svg-icons";
import { emptyCart, placeOrder, removeCartItem } from "../redux/slices/cartSlice";
import Swal from "sweetalert2";
import { formatINR } from "../utils/formatINR";

function Cart() {
  const allRequests = useSelector((state) => state.cartReducer);
  const auth = useSelector((state) => state.authReducer);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const todayStr = new Date().toISOString().split("T")[0];
  const userRequests =
    auth.role === "user" ? allRequests.filter((item) => item.userPhone === auth.phone) : [];

  const firstItem = userRequests[0];
  const [caregiverEmail, setCaregiverEmail] = useState("");
  const [pickupDate, setPickupDate] = useState(firstItem?.preferredDate || todayStr);
  const [returnDate, setReturnDate] = useState(() => {
    if (firstItem?.returnDate) return firstItem.returnDate;
    const d = new Date(todayStr);
    d.setDate(d.getDate() + 14);
    return d.toISOString().split("T")[0];
  });
  const [pickupMode, setPickupMode] = useState(firstItem?.pickupMode || "hub");

  const [showPayModal, setShowPayModal] = useState(false);
  const [payMethod, setPayMethod] = useState("upi");
  const [payInput, setPayInput] = useState("meera@okaxis");
  const [paying, setPaying] = useState(false);

  const totalDays =
    pickupDate && returnDate
      ? Math.max(1, Math.ceil((new Date(returnDate) - new Date(pickupDate)) / 86400000))
      : 14;
  const totalUnits = userRequests.length;
  const totalDeposit = userRequests.reduce((sum, item) => sum + Number(item.totalPrice), 0);
  const totalCareFee = userRequests.reduce(
    (sum, item) => sum + Number(item.dailyRate || 0) * totalDays,
    0
  );
  const deliveryFee = pickupMode === "home" ? 250 : 0;
  const grandTotalDue = totalDeposit + totalCareFee + deliveryFee;

  const handleOpenPaywall = (e) => {
    e.preventDefault();
    if (!pickupDate || !returnDate) {
      Swal.fire("Dates Required", "Please choose both pickup and return dates.", "info");
      return;
    }
    if (new Date(returnDate) <= new Date(pickupDate)) {
      Swal.fire("Invalid Return Date", "Return date must be after the pickup date.", "warning");
      return;
    }
    setShowPayModal(true);
  };

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    setPaying(true);
    const res = await dispatch(
      placeOrder({
        buyerName: auth.name,
        userPhone: auth.phone,
        buyerEmail: caregiverEmail,
        preferredDate: pickupDate,
        returnDate,
        loanDays: totalDays,
        pickupMode,
        careFee: totalCareFee,
        deliveryFee,
        totalPaid: grandTotalDue,
        paymentMethod: payMethod.toUpperCase(),
        items: userRequests.map((item) => ({
          id: item.carId || item.id,
          carId: item.carId || item.id,
          title: item.title,
          quantity: 1,
          totalPrice: item.totalPrice,
          dailyRate: item.dailyRate || 0,
        })),
        totalAmount: totalDeposit,
        bookedAt: new Date().toISOString(),
      })
    );

    setPaying(false);
    setShowPayModal(false);

    const paymentRef = res.payload?.paymentRef || "CONFIRMED";
    Swal.fire({
      title: "Payment Successful & Loan Approved!",
      html: `Ref: <strong>${paymentRef}</strong><br/>Pickup: <strong>${pickupDate}</strong> &rarr; Return: <strong>${returnDate}</strong> (${totalDays} days).`,
      icon: "success",
      confirmButtonText: "View My Loans",
    });
    navigate("/test-drives");
  };

  const handleClearRequests = async () => {
    const res = await Swal.fire({
      title: "Clear Borrow List?",
      text: "Are you sure you want to remove all equipment from your borrow list?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc3545",
      confirmButtonText: "Yes, Clear All",
    });
    if (res.isConfirmed) {
      dispatch(emptyCart());
    }
  };

  if (auth.role !== "user") {
    return (
      <>
        <Header />
        <div className="container my-5 pt-5">
          <div className="d-flex justify-content-center align-items-center flex-column pt-5 my-5 text-center">
            <div className="empty-state-icon mb-3">
              <FontAwesomeIcon icon={faHandHoldingMedical} />
            </div>
            <h2 className="fw-bold text-dark mt-2">Caregiver Sign-In Required</h2>
            <p className="text-secondary" style={{ maxWidth: "420px" }}>
              Sign in with your name and mobile number to borrow medical equipment and complete payment.
            </p>
            <Link to="/login" className="btn btn-info text-dark px-4 fw-bold">
              Sign In
            </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="container my-5 pt-4">
        {userRequests?.length > 0 ? (
          <>
            <div className="pt-4 mb-3 border-bottom pb-3" style={{ borderColor: "#fbcfe8" }}>
              <h1 className="fw-bold text-dark mb-1">
                <FontAwesomeIcon icon={faHandHoldingMedical} className="me-2" style={{ color: "#be185d" }} />
                Borrow &amp; Checkout
              </h1>
              <p className="text-secondary mb-0">
                Set your pickup date, recovery duration, and complete deposit payment for instant approval.
              </p>
            </div>
            <div className="row g-4">
              <div className="col-lg-8">
                <div className="filter-bar-card p-3 p-md-4">
                  <div className="table-responsive">
                    <table className="table table-borderless align-middle mb-2">
                      <thead className="border-bottom" style={{ borderColor: "#fbcfe8" }}>
                        <tr className="small text-uppercase" style={{ color: "#be185d" }}>
                          <th>#</th>
                          <th>Equipment</th>
                          <th>Preview</th>
                          <th>Daily Fee</th>
                          <th>Refundable Deposit</th>
                          <th className="text-end">Remove</th>
                        </tr>
                      </thead>
                      <tbody>
                        {userRequests.map((item, index) => (
                          <tr
                            key={item.id}
                            className="border-bottom"
                            style={{ borderColor: "#fdf2f8" }}
                          >
                            <td className="text-secondary fw-semibold">{index + 1}</td>
                            <td>
                              <Link
                                to={`/products/${item.carId || item.id}`}
                                className="fw-bold text-decoration-none text-dark"
                              >
                                {item.title}
                              </Link>
                              <div className="small text-secondary">
                                {item.brand} &bull; {item.hubLocation}
                              </div>
                            </td>
                            <td>
                              <img
                                width="78"
                                height="50"
                                style={{ objectFit: "cover", borderRadius: "6px" }}
                                src={item.thumbnail}
                                alt={item.title}
                              />
                            </td>
                            <td>
                              <span className="badge bg-info text-dark px-2 py-1">
                                {formatINR(item.dailyRate || 0)}/day
                              </span>
                            </td>
                            <td className="fw-bold text-dark">{formatINR(item.totalPrice)}</td>
                            <td className="text-end">
                              <button
                                onClick={() => dispatch(removeCartItem(item.id))}
                                className="btn btn-outline-danger btn-sm"
                                title="Remove item"
                              >
                                <FontAwesomeIcon icon={faTrashCan} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="d-flex justify-content-end gap-2 pt-3 border-top" style={{ borderColor: "#fbcfe8" }}>
                    <button
                      onClick={handleClearRequests}
                      className="btn btn-outline-danger btn-sm"
                    >
                      CLEAR LIST
                    </button>
                    <Link to="/" className="btn btn-info text-dark fw-bold btn-sm">
                      ADD MORE GEAR
                    </Link>
                  </div>
                </div>
              </div>

              <div className="col-lg-4">
                <div className="filter-bar-card p-4">
                  <h4 className="fw-bold mb-3" style={{ color: "#be185d" }}>
                    Schedule &amp; Payment
                  </h4>
                  <form onSubmit={handleOpenPaywall}>
                    <div className="row g-2 mb-2">
                      <div className="col-6">
                        <label className="form-label small fw-semibold text-secondary mb-1">
                          Pickup Date
                        </label>
                        <input
                          type="date"
                          required
                          min={todayStr}
                          className="form-control form-control-sm bg-white text-dark"
                          style={{ borderColor: "#f9a8d4" }}
                          value={pickupDate}
                          onChange={(e) => {
                            const nextPickup = e.target.value;
                            setPickupDate(nextPickup);
                            if (returnDate && new Date(returnDate) <= new Date(nextPickup)) {
                              const nextRet = new Date(new Date(nextPickup).getTime() + 86400000)
                                .toISOString()
                                .split("T")[0];
                              setReturnDate(nextRet);
                            }
                          }}
                        />
                      </div>
                      <div className="col-6">
                        <label className="form-label small fw-semibold text-secondary mb-1">
                          Return Date
                        </label>
                        <input
                          type="date"
                          required
                          min={
                            pickupDate
                              ? new Date(new Date(pickupDate).getTime() + 86400000)
                                  .toISOString()
                                  .split("T")[0]
                              : todayStr
                          }
                          className="form-control form-control-sm bg-white text-dark"
                          style={{ borderColor: "#f9a8d4" }}
                          value={returnDate}
                          onChange={(e) => setReturnDate(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold text-secondary mb-1">
                        Handover Mode ({totalDays} {totalDays === 1 ? "day" : "days"})
                      </label>
                      <select
                        className="form-select form-select-sm bg-white text-dark"
                        style={{ borderColor: "#f9a8d4" }}
                        value={pickupMode}
                        onChange={(e) => setPickupMode(e.target.value)}
                      >
                        <option value="hub">Hub Pickup (₹0)</option>
                        <option value="home">Home Setup (+₹250)</option>
                      </select>
                    </div>

                    <div className="d-flex justify-content-between mb-1 small">
                      <span className="text-secondary">Items ({totalUnits})</span>
                      <strong className="text-dark">{formatINR(totalDeposit)} deposit</strong>
                    </div>
                    <div className="d-flex justify-content-between mb-1 small">
                      <span className="text-secondary">Care Fee ({totalDays} days)</span>
                      <strong className="text-dark">{formatINR(totalCareFee)}</strong>
                    </div>
                    {deliveryFee > 0 && (
                      <div className="d-flex justify-content-between mb-1 small">
                        <span className="text-secondary">Home Delivery &amp; Setup</span>
                        <strong className="text-dark">{formatINR(deliveryFee)}</strong>
                      </div>
                    )}
                    <div className="d-flex justify-content-between align-items-center my-3 pt-2 border-top" style={{ borderColor: "#fbcfe8" }}>
                      <span className="text-dark fw-semibold">Total Payable</span>
                      <h4 className="text-success fw-bold mb-0">{formatINR(grandTotalDue)}</h4>
                    </div>

                    <div className="mb-2">
                      <input
                        type="text"
                        readOnly
                        className="form-control form-control-sm bg-light text-dark"
                        value={`${auth.name} (${auth.phone})`}
                      />
                    </div>
                    <div className="mb-3">
                      <input
                        type="email"
                        required
                        className="form-control form-control-sm bg-white text-dark"
                        style={{ borderColor: "#f9a8d4" }}
                        placeholder="Caregiver Email for Receipt"
                        value={caregiverEmail}
                        onChange={(e) => setCaregiverEmail(e.target.value)}
                      />
                    </div>
                    <button type="submit" className="btn btn-dark text-white w-100 fw-bold py-2">
                      <FontAwesomeIcon icon={faCreditCard} className="me-2" />
                      PROCEED TO PAY {formatINR(grandTotalDue)}
                    </button>
                  </form>
                  <p className="small text-secondary mt-3 mb-0 text-center">
                    <FontAwesomeIcon icon={faShieldHalved} className="me-1" style={{ color: "#be185d" }} />
                    Instant approval on payment &bull; {formatINR(totalDeposit)} refunded on return
                  </p>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="d-flex justify-content-center align-items-center flex-column pt-5 my-5 text-center">
            <div className="empty-state-icon mb-3">
              <FontAwesomeIcon icon={faHandHoldingMedical} />
            </div>
            <h2 className="fw-bold text-dark mt-2">Your Borrow List is Empty</h2>
            <p className="text-secondary" style={{ maxWidth: "420px" }}>
              Select sanitized medical equipment from the catalog or your Care List to schedule pickup and pay.
            </p>
            <Link to="/" className="btn btn-info text-dark px-4 fw-bold">
              Browse Equipment
            </Link>
          </div>
        )}
      </div>

      {/* Dummy Payment Gateway Modal */}
      <Modal
        show={showPayModal}
        onHide={() => !paying && setShowPayModal(false)}
        centered
        contentClassName="bg-white text-dark border"
      >
        <Modal.Header closeButton className="border-bottom" style={{ borderColor: "#fbcfe8" }}>
          <Modal.Title className="fw-bold text-dark fs-5">
            <FontAwesomeIcon icon={faLock} className="me-2 text-success" />
            CareLend Secure Checkout (Demo)
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="p-3 rounded-3 mb-3" style={{ backgroundColor: "#fdf2f8", border: "1px solid #fbcfe8" }}>
            <div className="d-flex justify-content-between small mb-1">
              <span>Pickup Date</span>
              <strong>{pickupDate}</strong>
            </div>
            <div className="d-flex justify-content-between small mb-1">
              <span>Return Date</span>
              <strong>{returnDate} ({totalDays} days)</strong>
            </div>
            <div className="d-flex justify-content-between small mb-1">
              <span>Refundable Deposit (100% Back)</span>
              <strong>{formatINR(totalDeposit)}</strong>
            </div>
            <div className="d-flex justify-content-between small mb-2">
              <span>Care &amp; Setup Fee</span>
              <strong>{formatINR(totalCareFee + deliveryFee)}</strong>
            </div>
            <div className="d-flex justify-content-between border-top pt-2 fw-bold" style={{ borderColor: "#f9a8d4" }}>
              <span>Amount to Pay</span>
              <span className="text-success fs-5">{formatINR(grandTotalDue)}</span>
            </div>
          </div>

          <form onSubmit={handleConfirmPayment}>
            <label className="form-label small fw-bold text-secondary">Select Payment Method</label>
            <div className="d-flex gap-2 mb-3">
              {[
                { id: "upi", label: "UPI" },
                { id: "card", label: "Card" },
                { id: "netbanking", label: "NetBanking" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setPayMethod(m.id);
                    setPayInput(
                      m.id === "upi" ? "meera@okaxis" : m.id === "card" ? "4242 •••• •••• 4242" : "HDFC Bank"
                    );
                  }}
                  className={`btn btn-sm flex-grow-1 fw-bold ${
                    payMethod === m.id ? "btn-info text-dark" : "btn-outline-secondary"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="mb-3">
              <label className="form-label small fw-semibold text-secondary">
                {payMethod === "upi"
                  ? "UPI ID"
                  : payMethod === "card"
                  ? "Mock Card Number"
                  : "Bank Name"}
              </label>
              <input
                type="text"
                required
                className="form-control form-control-sm"
                value={payInput}
                onChange={(e) => setPayInput(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={paying}
              className="btn btn-dark text-white w-100 fw-bold py-2"
            >
              <FontAwesomeIcon icon={faCheckCircle} className="me-2 text-success" />
              {paying ? "Processing..." : `Pay ${formatINR(grandTotalDue)} & Confirm Loan`}
            </button>
          </form>
        </Modal.Body>
      </Modal>
    </>
  );
}

export default Cart;
