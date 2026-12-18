import {
  faCalculator,
  faCalendarCheck,
  faHandHoldingMedical,
  faHeartPulse,
  faLock,
  faStar,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useState } from "react";
import Header from "../Components/Header";
import LoadingSpinner from "../Components/LoadingSpinner";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Swal from "sweetalert2";
import { addToWishlist } from "../redux/slices/wishlistSlice";
import { addCart } from "../redux/slices/cartSlice";
import { addEquipmentReview, getAllProducts } from "../redux/slices/productSlice";
import { formatINR } from "../utils/formatINR";

function View() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { allProducts, loading } = useSelector((state) => state.productReducer);
  const product = allProducts?.find((item) => String(item.id) === String(id));
  const allCareList = useSelector((state) => state.wishlistReducer);
  const allRequests = useSelector((state) => state.cartReducer);
  const { orders } = useSelector((state) => state.testDriveReducer);
  const auth = useSelector((state) => state.authReducer);

  const todayStr = new Date().toISOString().split("T")[0];
  const defaultReturnDate = new Date(todayStr);
  defaultReturnDate.setDate(defaultReturnDate.getDate() + 14);
  const defaultReturnStr = defaultReturnDate.toISOString().split("T")[0];
  const [pickupDate, setPickupDate] = useState(todayStr);
  const [returnDate, setReturnDate] = useState(defaultReturnStr);
  const [pickupMode, setPickupMode] = useState("hub");
  const [reviewForm, setReviewForm] = useState({ reviewerName: "", rating: 5, comment: "" });

  const totalDays =
    pickupDate && returnDate
      ? Math.max(1, Math.ceil((new Date(returnDate) - new Date(pickupDate)) / 86400000))
      : 14;
  const refundableDeposit = Number(product?.price || 0);
  const dailyRate = Number(product?.dailyRate || 0);
  const totalCareFee = dailyRate * totalDays;
  const setupDeliveryFee = pickupMode === "home" ? 250 : 0;
  const totalAtPickup = refundableDeposit + totalCareFee + setupDeliveryFee;

  useEffect(() => {
    if (allProducts?.length === 0) {
      dispatch(getAllProducts());
    }
  }, [allProducts?.length, dispatch]);

  const inCareList =
    auth.role === "user" &&
    allCareList?.some(
      (item) => String(item.carId || item.id) === String(id) && item.userPhone === auth.phone
    );

  const userRequestEntry =
    auth.role === "user" &&
    allRequests?.find(
      (item) => String(item.carId || item.id) === String(id) && item.userPhone === auth.phone
    );

  const approvedLoan = orders?.find(
    (order) =>
      order.status === "Approved" &&
      order.items?.some((item) => String(item.carId || item.id) === String(id))
  );

  const isOnLoan = Boolean(approvedLoan);
  const loanedToCurrentUser =
    auth.role === "user" && approvedLoan && approvedLoan.userPhone === auth.phone;
  const userAlreadyInBorrowList = Boolean(userRequestEntry);

  const requireCaregiverLogin = async (actionText) => {
    const res = await Swal.fire({
      title: "Caregiver Sign-In Required",
      text: `Please sign in with your name and mobile number to ${actionText}.`,
      icon: "info",
      showCancelButton: true,
      confirmButtonText: "Go to Sign In",
    });
    if (res.isConfirmed) navigate("/login");
  };

  const handleCareList = async () => {
    if (!product) return;
    if (auth.role !== "user") {
      await requireCaregiverLogin("save equipment to your Care List");
      return;
    }
    if (isOnLoan) {
      Swal.fire("Currently On Loan", "Equipment on loan cannot be added to Care List.", "warning");
      return;
    }
    if (inCareList) {
      Swal.fire("Already Saved", "This equipment is already in your Care List.", "info");
      return;
    }
    const res = await dispatch(addToWishlist(product));
    if (addToWishlist.fulfilled.match(res)) {
      Swal.fire(
        "Saved to Care List",
        `${product.title} has been added to your Patient Care List.`,
        "success"
      );
    } else {
      Swal.fire("Notice", res.payload || "Unable to save equipment.", "info");
    }
  };

  const handleBorrowNow = async (goToCheckout = false) => {
    if (!product) return;
    if (auth.role !== "user") {
      await requireCaregiverLogin("borrow this medical equipment");
      return;
    }
    if (isOnLoan) {
      Swal.fire("Currently On Loan", "This equipment is currently allocated to another family.", "warning");
      return;
    }
    if (!pickupDate || !returnDate) {
      Swal.fire("Select Dates", "Please choose both a pickup date and a return date.", "info");
      return;
    }
    if (new Date(returnDate) <= new Date(pickupDate)) {
      Swal.fire("Invalid Return Date", "Return date must be after the pickup date.", "warning");
      return;
    }
    if (userAlreadyInBorrowList) {
      if (goToCheckout) {
        navigate("/cart");
      } else {
        Swal.fire("Already in Borrow List", "Proceed to Loan Request to complete payment.", "info");
      }
      return;
    }
    const res = await dispatch(
      addCart({
        ...product,
        preferredDate: pickupDate,
        returnDate,
        loanDays: totalDays,
        pickupMode,
      })
    );
    if (addCart.fulfilled.match(res)) {
      if (goToCheckout) {
        navigate("/cart");
      } else {
        Swal.fire(
          "Added to Borrow List",
          `${product.title} scheduled from ${pickupDate} to ${returnDate} (${totalDays} days).`,
          "success"
        );
      }
    } else {
      Swal.fire("Notice", res.payload || "Unable to add equipment.", "warning");
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!product) return;
    const updatedReviews = [
      ...(product.reviews || []),
      {
        reviewerName: reviewForm.reviewerName,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment,
      },
    ];
    await dispatch(addEquipmentReview({ id: product.id, reviews: updatedReviews }));
    setReviewForm({ reviewerName: "", rating: 5, comment: "" });
    Swal.fire("Feedback Added", "Thank you for helping other families!", "success");
  };

  return (
    <>
      <Header />
      <div className="container my-5 pt-5">
        {loading && !product ? (
          <LoadingSpinner text="Loading Equipment Details..." />
        ) : !product ? (
          <div className="text-center p-5">
            <h3 className="fw-bold">Equipment not found</h3>
            <Link to="/" className="btn btn-dark mt-3">
              Back to Catalog
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-3 d-flex justify-content-between align-items-center">
              <Link to="/" className="btn btn-outline-dark btn-sm fw-semibold">
                &larr; Back to Catalog
              </Link>
              {isOnLoan && (
                <span className="badge bg-danger px-3 py-2 fs-6">
                  <FontAwesomeIcon icon={faLock} className="me-2" />
                  {loanedToCurrentUser ? "BORROWED BY YOU" : "CURRENTLY ON LOAN"}
                </span>
              )}
            </div>

            <div className="row g-4 align-items-start">
              <div className="col-lg-6">
                <div className="care-item-card p-2">
                  <img
                    className="img-fluid w-100 rounded-3"
                    style={{ maxHeight: "400px", objectFit: "cover" }}
                    src={product.thumbnail}
                    alt={product.title}
                  />
                </div>

                {/* Unified Borrow Date, Duration & Deposit Card */}
                <div className="filter-bar-card p-4 mt-4">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="fw-bold text-dark mb-0">
                      <FontAwesomeIcon icon={faCalculator} className="me-2" style={{ color: "#be185d" }} />
                      Schedule &amp; Borrow Estimator
                    </h5>
                    <span className="badge bg-info text-dark fw-bold fs-6">
                      Total Due: {formatINR(totalAtPickup)}
                    </span>
                  </div>

                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-secondary mb-1">
                        <FontAwesomeIcon icon={faCalendarCheck} className="me-1" /> Pickup Date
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
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-secondary mb-1">
                        <FontAwesomeIcon icon={faCalendarCheck} className="me-1" /> Return Date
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
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-secondary mb-1">
                        Handover Mode
                      </label>
                      <select
                        className="form-select form-select-sm bg-white text-dark"
                        style={{ borderColor: "#f9a8d4" }}
                        value={pickupMode}
                        onChange={(e) => setPickupMode(e.target.value)}
                      >
                        <option value="hub">Self Hub Pickup (Free)</option>
                        <option value="home">Home Delivery &amp; Setup (+₹250)</option>
                      </select>
                    </div>
                    <div className="col-md-6 d-flex flex-column justify-content-end">
                      <div className="spec-chip text-start px-3 py-2">
                        <small className="text-secondary d-block" style={{ fontSize: "0.7rem" }}>
                          Duration
                        </small>
                        <strong className="text-dark">{totalDays} {totalDays === 1 ? "Day" : "Days"}</strong>
                      </div>
                    </div>

                    <div className="col-6 small">
                      <span className="text-secondary d-block">
                        Care Fee ({formatINR(dailyRate)}/day &times; {totalDays}d)
                      </span>
                      <strong className="text-dark">{formatINR(totalCareFee)}</strong>
                    </div>
                    <div className="col-6 small text-end">
                      <span className="text-secondary d-block">Refundable Deposit</span>
                      <strong className="text-success">{formatINR(refundableDeposit)} (100% Back)</strong>
                    </div>
                  </div>

                  {auth.role !== "admin" && (
                    <div className="d-flex gap-2 mt-4 pt-3 border-top" style={{ borderColor: "#fbcfe8" }}>
                      <button
                        onClick={handleCareList}
                        disabled={inCareList || isOnLoan}
                        className={`btn btn-sm fw-semibold px-3 ${
                          inCareList ? "btn-danger" : "btn-outline-dark"
                        }`}
                      >
                        <FontAwesomeIcon icon={faHeartPulse} className="me-1" />
                        {inCareList ? "Saved" : "Care List"}
                      </button>
                      <button
                        onClick={() => handleBorrowNow(true)}
                        disabled={isOnLoan}
                        className={`btn flex-grow-1 fw-bold ${
                          isOnLoan ? "btn-secondary" : "btn-dark text-white"
                        }`}
                      >
                        <FontAwesomeIcon
                          icon={isOnLoan ? faLock : faHandHoldingMedical}
                          className="me-2"
                        />
                        {loanedToCurrentUser
                          ? "BORROWED BY YOU"
                          : isOnLoan
                          ? "CURRENTLY ON LOAN"
                          : userAlreadyInBorrowList
                          ? "GO TO PAYMENT & CONFIRM"
                          : "BORROW & PAY NOW"}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="col-lg-6">
                <span className="badge bg-info text-dark fw-bold px-3 py-1 mb-2">
                  {product.category} &bull; {product.condition || "Clinic Certified"}
                </span>
                <h1 className="fw-bold text-dark mb-1">{product.title}</h1>
                <h3 className="fw-bold mb-3" style={{ color: "#be185d" }}>
                  {formatINR(product.price)}{" "}
                  <small className="fs-6 text-secondary fw-normal">
                    Refundable Deposit &bull; {formatINR(product.dailyRate || 0)}/day care fee
                  </small>
                </h3>
                <p className="text-secondary">{product.description}</p>

                <div className="row g-2 my-3">
                  <div className="col-6">
                    <div className="spec-chip text-start p-3">
                      <small className="text-secondary d-block">Manufacturer &amp; Year</small>
                      <strong className="text-dark">
                        {product.brand} ({product.year})
                      </strong>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="spec-chip text-start p-3">
                      <small className="text-secondary d-block">Power Source</small>
                      <strong className="text-dark">{product.powerType}</strong>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="spec-chip text-start p-3">
                      <small className="text-secondary d-block">Sanitization</small>
                      <strong className="text-dark">{product.sanitization}</strong>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="spec-chip text-start p-3">
                      <small className="text-secondary d-block">Capacity / Output</small>
                      <strong className="text-dark">{product.weightCapacity}</strong>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="spec-chip text-start p-3">
                      <small className="text-secondary d-block">Hub Location</small>
                      <strong className="text-dark">{product.hubLocation}</strong>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="spec-chip text-start p-3">
                      <small className="text-secondary d-block">Certification</small>
                      <strong className="text-dark">{product.warranty || "Clinic Certified"}</strong>
                    </div>
                  </div>
                </div>

                {/* Reviews Section */}
                <h5 className="fw-bold text-dark mt-4">Caregiver &amp; Patient Feedback</h5>
                {product.reviews?.length > 0 ? (
                  product.reviews.map((item, index) => (
                    <div
                      key={index}
                      className="filter-bar-card p-3 my-2"
                    >
                      <div className="d-flex justify-content-between">
                        <span className="fw-bold text-dark">{item.reviewerName}</span>
                        <span className="text-dark">
                          {item.rating} <FontAwesomeIcon icon={faStar} className="text-warning" />
                        </span>
                      </div>
                      <p className="mb-0 text-secondary small mt-1">{item.comment}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-secondary small">
                    No feedback yet. Share your recovery experience to help other families!
                  </p>
                )}

                <form
                  onSubmit={handleReviewSubmit}
                  className="filter-bar-card p-3 mt-3"
                >
                  <h6 className="fw-bold mb-2 text-dark">Share Caregiver Feedback</h6>
                  <div className="row g-2">
                    <div className="col-md-8">
                      <input
                        type="text"
                        required
                        className="form-control form-control-sm"
                        placeholder="Your Name"
                        value={reviewForm.reviewerName}
                        onChange={(e) =>
                          setReviewForm({ ...reviewForm, reviewerName: e.target.value })
                        }
                      />
                    </div>
                    <div className="col-md-4">
                      <select
                        className="form-select form-select-sm"
                        value={reviewForm.rating}
                        onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                      >
                        <option value={5}>5 Stars</option>
                        <option value={4}>4 Stars</option>
                        <option value={3}>3 Stars</option>
                        <option value={2}>2 Stars</option>
                        <option value={1}>1 Star</option>
                      </select>
                    </div>
                    <div className="col-12">
                      <textarea
                        required
                        rows={2}
                        className="form-control form-control-sm"
                        placeholder="How did this equipment help your recovery?"
                        value={reviewForm.comment}
                        onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                      />
                    </div>
                    <div className="col-12 text-end">
                      <button type="submit" className="btn btn-info text-dark fw-bold btn-sm">
                        Post Feedback
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

export default View;
