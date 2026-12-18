import { useState } from "react";
import {
  faBolt,
  faCodeCompare,
  faHandHoldingMedical,
  faHeartPulse,
  faLock,
  faSprayCanSparkles,
  faTrashCan,
  faWeightHanging,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Card from "react-bootstrap/Card";
import Modal from "react-bootstrap/Modal";
import Header from "../Components/Header";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { removeWishlistItem } from "../redux/slices/wishlistSlice";
import Swal from "sweetalert2";
import { addCart } from "../redux/slices/cartSlice";
import { formatINR } from "../utils/formatINR";

function Wishlist() {
  const dispatch = useDispatch();
  const allCareList = useSelector((state) => state.wishlistReducer);
  const { orders } = useSelector((state) => state.testDriveReducer);
  const auth = useSelector((state) => state.authReducer);

  const [compareIds, setCompareIds] = useState([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  const userCareList =
    auth.role === "user" ? allCareList.filter((item) => item.userPhone === auth.phone) : [];

  const getApprovedLoan = (itemId) => {
    const idStr = String(itemId);
    return orders?.find(
      (order) =>
        order.status === "Approved" &&
        order.items?.some((item) => String(item.carId || item.id) === idStr)
    );
  };

  const toggleCompare = (id) => {
    if (compareIds.includes(id)) {
      setCompareIds(compareIds.filter((c) => c !== id));
    } else {
      if (compareIds.length >= 3) {
        Swal.fire("Limit Reached", "You can compare up to 3 items at a time.", "info");
        return;
      }
      setCompareIds([...compareIds, id]);
    }
  };

  const compareItems = userCareList.filter((item) => compareIds.includes(item.id));

  const handleMoveToRequest = async (item) => {
    const targetItemId = item.carId || item.id;
    if (getApprovedLoan(targetItemId)) {
      Swal.fire("Currently On Loan", "This equipment is currently allocated to another family.", "warning");
      return;
    }
    const res = await dispatch(addCart({ ...item, id: targetItemId }));
    if (addCart.fulfilled.match(res)) {
      await dispatch(removeWishlistItem(item.id));
      setCompareIds((prev) => prev.filter((c) => c !== item.id));
      Swal.fire({
        title: "Moved to Loan Request",
        text: `${item.title} moved from Care List to Loan Request.`,
        icon: "success",
        confirmButtonText: "OK",
      });
    } else {
      Swal.fire("Notice", res.payload || "Unable to request equipment.", "warning");
    }
  };

  if (auth.role !== "user") {
    return (
      <>
        <Header />
        <div className="container my-5 pt-5">
          <div className="d-flex justify-content-center align-items-center flex-column pt-5 my-5 text-center">
            <div className="empty-state-icon mb-3">
              <FontAwesomeIcon icon={faHeartPulse} />
            </div>
            <h2 className="luxury-heading fw-bold text-white mt-2">Caregiver Sign-In Required</h2>
            <p className="text-light opacity-75" style={{ maxWidth: "420px" }}>
              Sign in with your mobile number and password to view your Patient Care List.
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
        {userCareList?.length > 0 ? (
          <>
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 pt-4 mb-4 border-bottom border-secondary border-opacity-50 pb-3">
              <div>
                <h1 className="luxury-heading fw-bold text-white mb-1">
                  <FontAwesomeIcon icon={faHeartPulse} className="me-2 text-info" />
                  Patient Care List
                </h1>
                <p className="text-light opacity-75 mb-0">
                  Compare up to 3 shortlisted items side-by-side or submit a loan request.
                </p>
              </div>
              <div className="d-flex gap-2">
                {compareItems.length >= 2 && (
                  <button
                    onClick={() => setShowCompareModal(true)}
                    className="btn btn-info text-dark btn-sm fw-bold px-3"
                  >
                    <FontAwesomeIcon icon={faCodeCompare} className="me-1" />
                    Compare ({compareItems.length})
                  </button>
                )}
                <Link to="/" className="btn btn-outline-info btn-sm px-3">
                  Browse Equipment
                </Link>
              </div>
            </div>
            <div className="row g-4 pt-1">
              {userCareList.map((item) => {
                const itemId = item.carId || item.id;
                const approvedLoan = getApprovedLoan(itemId);
                const onLoan = Boolean(approvedLoan);
                const loanedToYou = approvedLoan && approvedLoan.userPhone === auth.phone;
                const isSelected = compareIds.includes(item.id);
                return (
                  <div key={item.id} className="col-12 col-md-6 col-lg-4">
                    <Card className="h-100 shadow-sm car-card">
                      <div className="car-card-media">
                        <Card.Img
                          className="car-card-img"
                          variant="top"
                          src={item.thumbnail}
                          alt={item.title}
                        />
                        <div className="car-card-overlay" />
                        <div className="position-absolute top-0 start-0 m-3 d-flex flex-wrap gap-2">
                          <span className="badge bg-dark bg-opacity-75 border border-secondary px-2 py-1">
                            {item.condition || "Certified"}
                          </span>
                          <span className="badge bg-info text-dark fw-semibold px-2 py-1">
                            {item.category}
                          </span>
                          {onLoan && (
                            <span
                              className={`badge px-2 py-1 fw-bold ${
                                loanedToYou ? "bg-success" : "bg-danger"
                              }`}
                            >
                              <FontAwesomeIcon icon={faLock} className="me-1" />
                              {loanedToYou ? "ALLOCATED TO YOU" : "ON LOAN"}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCompare(item.id)}
                          className={`btn btn-sm position-absolute top-0 end-0 m-3 ${
                            isSelected ? "btn-info text-dark fw-bold" : "btn-dark bg-opacity-75 text-white border-secondary"
                          }`}
                          title="Select to compare"
                        >
                          <FontAwesomeIcon icon={faCodeCompare} className="me-1" />
                          {isSelected ? "Selected" : "Compare"}
                        </button>
                        <div className="position-absolute bottom-0 start-0 m-3 text-white">
                          <small
                            className="text-info fw-semibold text-uppercase"
                            style={{ letterSpacing: "0.08em" }}
                          >
                            {item.brand}
                          </small>
                        </div>
                      </div>
                      <Card.Body className="d-flex flex-column justify-content-between p-4">
                        <div>
                          <Card.Title className="fs-5 fw-bold text-white mb-2">{item.title}</Card.Title>
                          <div className="row g-2 mb-3">
                            <div className="col-4">
                              <div className="spec-chip">
                                <FontAwesomeIcon icon={faBolt} className="text-warning me-1" />
                                {item.powerType}
                              </div>
                            </div>
                            <div className="col-4">
                              <div className="spec-chip">
                                <FontAwesomeIcon icon={faWeightHanging} className="text-info me-1" />
                                {item.weightCapacity}
                              </div>
                            </div>
                            <div className="col-4">
                              <div className="spec-chip">
                                <FontAwesomeIcon icon={faSprayCanSparkles} className="text-success me-1" />
                                Sanitized
                              </div>
                            </div>
                          </div>
                          <p className="fw-bold text-info fs-5 mb-3">
                            {formatINR(item.price)}{" "}
                            <small className="fs-6 text-light opacity-75 fw-normal">deposit</small>
                          </p>
                        </div>
                        <div className="d-flex justify-content-between align-items-center border-top border-secondary border-opacity-50 pt-3 gap-2">
                          <button
                            className="btn btn-outline-danger btn-sm"
                            title="Remove from Care List"
                            onClick={() => {
                              dispatch(removeWishlistItem(item.id));
                              setCompareIds((prev) => prev.filter((c) => c !== item.id));
                            }}
                          >
                            <FontAwesomeIcon icon={faTrashCan} />
                          </button>
                          <Link
                            to={`/products/${itemId}`}
                            className="btn btn-outline-light btn-sm flex-grow-1 fw-semibold"
                          >
                            Details
                          </Link>
                          <button
                            disabled={onLoan}
                            className={`btn btn-sm fw-bold px-3 ${
                              onLoan ? "btn-secondary" : "btn-info text-dark"
                            }`}
                            title={onLoan ? "Currently On Loan" : "Request Equipment"}
                            onClick={() => handleMoveToRequest(item)}
                          >
                            <FontAwesomeIcon icon={onLoan ? faLock : faHandHoldingMedical} className="me-1" />
                            {onLoan ? "On Loan" : "Request"}
                          </button>
                        </div>
                      </Card.Body>
                    </Card>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="d-flex justify-content-center align-items-center flex-column pt-5 my-5 text-center">
            <div className="empty-state-icon mb-3">
              <FontAwesomeIcon icon={faHeartPulse} />
            </div>
            <h2 className="luxury-heading fw-bold text-white mt-2">Your Care List is Empty</h2>
            <p className="text-light opacity-75" style={{ maxWidth: "420px" }}>
              Save equipment from the CareLend catalog to compare specs and refundable deposits here.
            </p>
            <Link to="/" className="btn btn-info text-dark px-4 fw-bold">
              Browse Equipment
            </Link>
          </div>
        )}
      </div>

      {/* Side-by-Side Comparison Modal */}
      <Modal
        show={showCompareModal}
        onHide={() => setShowCompareModal(false)}
        size="lg"
        centered
        contentClassName="bg-dark text-white border border-info border-opacity-50"
      >
        <Modal.Header closeButton closeVariant="white" className="border-secondary">
          <Modal.Title className="luxury-heading fw-bold text-info">
            <FontAwesomeIcon icon={faCodeCompare} className="me-2" />
            Side-by-Side Equipment Comparison
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="table-responsive">
            <table
              className="table table-dark table-bordered border-secondary align-middle mb-0"
              style={{ "--bs-table-bg": "transparent" }}
            >
              <thead>
                <tr>
                  <th className="text-info small text-uppercase">Specification</th>
                  {compareItems.map((item) => (
                    <th key={item.id} className="text-center">
                      <img
                        src={item.thumbnail}
                        alt={item.title}
                        style={{ width: "140px", height: "84px", objectFit: "cover", borderRadius: "6px" }}
                        className="mb-2 d-block mx-auto"
                      />
                      <span className="fw-bold small">{item.title}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="small">
                <tr>
                  <td className="text-light opacity-75 fw-semibold">Refundable Deposit</td>
                  {compareItems.map((item) => (
                    <td key={item.id} className="text-center fw-bold text-info">
                      {formatINR(item.price)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="text-light opacity-75 fw-semibold">Daily Care Fee</td>
                  {compareItems.map((item) => (
                    <td key={item.id} className="text-center">
                      {formatINR(item.dailyRate || 0)} / day
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="text-light opacity-75 fw-semibold">Brand &amp; Category</td>
                  {compareItems.map((item) => (
                    <td key={item.id} className="text-center">
                      {item.brand} &bull; {item.category}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="text-light opacity-75 fw-semibold">Power Source</td>
                  {compareItems.map((item) => (
                    <td key={item.id} className="text-center">{item.powerType}</td>
                  ))}
                </tr>
                <tr>
                  <td className="text-light opacity-75 fw-semibold">Capacity / Spec</td>
                  {compareItems.map((item) => (
                    <td key={item.id} className="text-center">{item.weightCapacity}</td>
                  ))}
                </tr>
                <tr>
                  <td className="text-light opacity-75 fw-semibold">Sanitization</td>
                  {compareItems.map((item) => (
                    <td key={item.id} className="text-center">{item.sanitization}</td>
                  ))}
                </tr>
                <tr>
                  <td className="text-light opacity-75 fw-semibold">Hub Location</td>
                  {compareItems.map((item) => (
                    <td key={item.id} className="text-center">{item.hubLocation}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </Modal.Body>
      </Modal>
    </>
  );
}

export default Wishlist;
