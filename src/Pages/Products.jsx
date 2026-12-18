import { useEffect, useState } from "react";
import Card from "react-bootstrap/Card";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { getAllProducts, resetFilters, setFilter } from "../redux/slices/productSlice";
import { addToWishlist, removeWishlistItem } from "../redux/slices/wishlistSlice";
import Header from "../Components/Header";
import LoadingSpinner from "../Components/LoadingSpinner";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faBackward,
  faBolt,
  faForward,
  faHandHoldingMedical,
  faHeartPulse,
  faLock,
  faRotateLeft,
  faShieldHalved,
  faSprayCanSparkles,
  faWeightHanging,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
import { formatINR } from "../utils/formatINR";

const CATEGORIES = ["All", "Mobility", "Respiratory", "Recovery Beds", "Monitoring"];
const POWER_TYPES = ["All", "Manual", "Electric", "Battery"];

function Products() {
  const { loading, allProducts, dummyAllProducts, filters, error } = useSelector(
    (state) => state.productReducer
  );
  const allCareList = useSelector((state) => state.wishlistReducer);
  const { orders } = useSelector((state) => state.testDriveReducer);
  const auth = useSelector((state) => state.authReducer);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const isItemOnLoan = (itemId) => {
    const idStr = String(itemId);
    return orders?.some(
      (order) =>
        order.status === "Approved" &&
        order.items?.some((item) => String(item.carId || item.id) === idStr)
    );
  };

  const totalGearCount = dummyAllProducts?.length || 0;
  const availableGearCount =
    dummyAllProducts?.filter((item) => !isItemOnLoan(item.id)).length || 0;
  const activeLoansCount = orders?.filter((o) => o.status === "Approved").length || 0;
  const uniqueHubsCount = new Set(
    (dummyAllProducts || []).map((item) => item.hubLocation).filter(Boolean)
  ).size;

  const filteredByAvailability = filters.availableOnly
    ? allProducts?.filter((item) => !isItemOnLoan(item.id))
    : allProducts;

  const [currentPage, setCurrentPage] = useState(1);
  const productPerPage = 6;
  const totalPages = Math.ceil((filteredByAvailability?.length || 0) / productPerPage);
  const safeCurrentPage = totalPages > 0 ? Math.min(currentPage, totalPages) : 1;
  const currentPageLastIndex = safeCurrentPage * productPerPage;
  const currentPageFirstIndex = currentPageLastIndex - productPerPage;
  const visibleProductArray = filteredByAvailability?.slice(
    currentPageFirstIndex,
    currentPageLastIndex
  );

  const navigateNextPage = () => {
    if (safeCurrentPage < totalPages) {
      setCurrentPage(safeCurrentPage + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const navigatePrevPage = () => {
    if (safeCurrentPage > 1) {
      setCurrentPage(safeCurrentPage - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  useEffect(() => {
    dispatch(getAllProducts());
  }, [dispatch]);

  const getCareListEntry = (itemId) => {
    if (auth.role !== "user") return null;
    return allCareList?.find(
      (item) => String(item.carId || item.id) === String(itemId) && item.userPhone === auth.phone
    );
  };

  const toggleCareList = async (equipment) => {
    if (auth.role !== "user") {
      const res = await Swal.fire({
        title: "Caregiver Sign-In Required",
        text: "Please sign in with your name and mobile number to save equipment to your Care List.",
        icon: "info",
        showCancelButton: true,
        confirmButtonText: "Go to Sign In",
      });
      if (res.isConfirmed) navigate("/login");
      return;
    }

    if (isItemOnLoan(equipment.id)) {
      Swal.fire("Currently On Loan", "Equipment on loan cannot be added to your Care List.", "warning");
      return;
    }

    const existing = getCareListEntry(equipment.id);
    if (existing) {
      await dispatch(removeWishlistItem(existing.id));
    } else {
      const res = await dispatch(addToWishlist(equipment));
      if (addToWishlist.fulfilled.match(res)) {
        Swal.fire({
          title: "Saved to Care List",
          text: `${equipment.title} added to your Patient Care List.`,
          icon: "success",
          timer: 1500,
          showConfirmButton: false,
        });
      }
    }
  };

  return (
    <>
      <Header insideProduct={true} />

      <div className="hero-banner text-dark pt-5 pb-4 mt-5">
        <div className="container py-4">
          <div className="row align-items-center g-4">
            <div className="col-lg-7">
              <span className="badge bg-info text-dark px-3 py-2 rounded-pill fw-bold mb-3">
                CARELEND COMMUNITY MEDICAL BANK
              </span>
              <h1 className="fw-bold display-5 mb-3 text-dark" style={{ letterSpacing: "-0.02em" }}>
                Home Recovery Gear, Ready When Your Family Needs It
              </h1>
              <p className="text-secondary fs-6 mb-4" style={{ maxWidth: "560px" }}>
                Borrow clinic-certified wheelchairs, oxygen concentrators, hospital beds, and vital
                monitors with 100% refundable security deposits and same-day hub pickup.
              </p>
              <div className="d-flex flex-wrap gap-2 mb-4">
                <a href="#catalog-section" className="btn btn-dark text-white px-4 py-2 fw-bold">
                  Browse Equipment
                </a>
                {auth.role === "admin" ? (
                  <Link to="/manage" className="btn btn-info text-dark px-4 py-2 fw-bold">
                    + Coordinator Console
                  </Link>
                ) : auth.role === "guest" ? (
                  <Link to="/login" className="btn btn-info text-dark px-4 py-2 fw-bold">
                    Sign In / Register
                  </Link>
                ) : (
                  <Link to="/test-drives" className="btn btn-info text-dark px-4 py-2 fw-bold">
                    My Slots &amp; Loans
                  </Link>
                )}
              </div>
              <div className="d-flex flex-wrap gap-4 small fw-bold" style={{ color: "#9d174d" }}>
                <span>
                  <FontAwesomeIcon icon={faShieldHalved} className="me-2" />
                  Hospital-Grade Sanitized
                </span>
                <span>
                  <FontAwesomeIcon icon={faHandHoldingMedical} className="me-2" />
                  100% Refundable Deposit
                </span>
              </div>
            </div>

            <div className="col-lg-5">
              <div className="hero-stats-panel p-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="fw-bold text-dark small text-uppercase" style={{ letterSpacing: "0.08em" }}>
                    Live Aid Bank Status
                  </span>
                  <span className="badge bg-info text-dark fw-bold">Updated Live</span>
                </div>
                <div className="row g-3">
                  <div className="col-6">
                    <div className="hero-stat-tile p-3">
                      <small className="text-secondary fw-semibold d-block">Available Now</small>
                      <span className="fs-3 fw-bold text-success">{availableGearCount}</span>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="hero-stat-tile p-3">
                      <small className="text-secondary fw-semibold d-block">Total Bank Gear</small>
                      <span className="fs-3 fw-bold text-dark">{totalGearCount}</span>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="hero-stat-tile p-3">
                      <small className="text-secondary fw-semibold d-block">Active Loans</small>
                      <span className="fs-3 fw-bold" style={{ color: "#be185d" }}>
                        {activeLoansCount}
                      </span>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="hero-stat-tile p-3">
                      <small className="text-secondary fw-semibold d-block">City Hubs</small>
                      <span className="fs-3 fw-bold text-primary">{uniqueHubsCount}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div id="catalog-section" className="container my-4">
        <div className="filter-bar-card p-3 p-md-4 mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-3 border-bottom border-secondary border-opacity-50">
            <div className="d-flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => {
                const active = filters.category === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => {
                      dispatch(setFilter({ category: cat }));
                      setCurrentPage(1);
                    }}
                    className={`btn category-pill ${
                      active ? "active-pill" : "inactive-pill"
                    }`}
                  >
                    {cat === "All" ? "All Equipment" : cat}
                  </button>
                );
              })}
            </div>
            <span className="small text-info fw-semibold">
              Showing {filteredByAvailability?.length || 0} items
            </span>
          </div>

          <div className="row g-3 align-items-end">
            <div className="col-md-3">
              <label className="form-label small fw-bold text-light opacity-75 mb-1">
                Power Source
              </label>
              <select
                className="form-select form-select-sm bg-dark text-white border-secondary"
                value={filters.powerType}
                onChange={(e) => {
                  dispatch(setFilter({ powerType: e.target.value }));
                  setCurrentPage(1);
                }}
              >
                {POWER_TYPES.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt === "All" ? "All Power Types" : pt}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-bold text-light opacity-75 mb-1">
                Refundable Deposit
              </label>
              <select
                className="form-select form-select-sm bg-dark text-white border-secondary"
                value={filters.depositTier || "All"}
                onChange={(e) => {
                  dispatch(setFilter({ depositTier: e.target.value }));
                  setCurrentPage(1);
                }}
              >
                <option value="All">All Deposit Tiers</option>
                <option value="under1500">Up to ₹1,500</option>
                <option value="1500to4000">₹1,500 – ₹4,000</option>
                <option value="above4000">Above ₹4,000</option>
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-bold text-light opacity-75 mb-1">
                Sort Equipment
              </label>
              <select
                className="form-select form-select-sm bg-dark text-white border-secondary"
                value={filters.sortBy}
                onChange={(e) => dispatch(setFilter({ sortBy: e.target.value }))}
              >
                <option value="default">Featured Gear</option>
                <option value="deposit-asc">Deposit: Low to High</option>
                <option value="deposit-desc">Deposit: High to Low</option>
                <option value="daily-asc">Daily Care Fee: Low to High</option>
              </select>
            </div>
            <div className="col-md-3 d-flex justify-content-md-end align-items-center gap-3">
              <div className="form-check form-switch mb-0">
                <input
                  id="availableOnlySwitch"
                  className="form-check-input"
                  type="checkbox"
                  checked={Boolean(filters.availableOnly)}
                  onChange={(e) => {
                    dispatch(setFilter({ availableOnly: e.target.checked }));
                    setCurrentPage(1);
                  }}
                />
                <label className="form-check-label small fw-semibold text-dark" htmlFor="availableOnlySwitch">
                  Available Only
                </label>
              </div>
              <button
                onClick={() => {
                  dispatch(resetFilters());
                  setCurrentPage(1);
                }}
                className="btn btn-outline-dark btn-sm px-3 fw-semibold"
              >
                <FontAwesomeIcon icon={faRotateLeft} className="me-1" /> Reset
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner text="Loading Medical Aid Bank..." />
        ) : error ? (
          <div className="alert alert-danger text-center fw-semibold">{error}</div>
        ) : (
          <div className="row g-4">
            {filteredByAvailability.length > 0 ? (
              visibleProductArray.map((item) => {
                const saved = Boolean(getCareListEntry(item.id));
                const onLoan = isItemOnLoan(item.id);
                return (
                  <div key={item.id} className="col-12 col-md-6 col-lg-4">
                    <Card className="h-100 care-item-card p-3">
                      {/* Top Header Strip (no overlays blocking the equipment photo) */}
                      <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span className="badge bg-info text-dark fw-bold px-2 py-1">
                            {item.category}
                          </span>
                          <span
                            className={`badge px-2 py-1 fw-bold ${
                              onLoan ? "bg-danger text-white" : "bg-success-subtle text-success border border-success-subtle"
                            }`}
                          >
                            {onLoan ? (
                              <>
                                <FontAwesomeIcon icon={faLock} className="me-1" /> ON LOAN
                              </>
                            ) : (
                              "AVAILABLE"
                            )}
                          </span>
                        </div>
                        {auth.role !== "admin" && !onLoan && (
                          <button
                            onClick={() => toggleCareList(item)}
                            title={saved ? "Remove from Care List" : "Save to Care List"}
                            className={`btn btn-sm rounded-circle d-inline-flex align-items-center justify-content-center ${
                              saved ? "btn-danger" : "btn-outline-secondary"
                            }`}
                            style={{ width: "32px", height: "32px" }}
                          >
                            <FontAwesomeIcon icon={faHeartPulse} />
                          </button>
                        )}
                      </div>

                      {/* Clean Unobstructed Equipment Photo */}
                      <div className="care-card-media mb-3">
                        <Card.Img
                          className="care-card-img"
                          src={item.thumbnail}
                          alt={item.title}
                        />
                      </div>

                      <Card.Body className="d-flex flex-column justify-content-between p-0">
                        <div>
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <small className="fw-bold text-uppercase" style={{ color: "#be185d", letterSpacing: "0.06em" }}>
                              {item.brand}
                            </small>
                            <small className="text-secondary fw-semibold">
                              {item.condition || "Certified"}
                            </small>
                          </div>
                          <Card.Title className="fs-5 fw-bold text-dark mb-1">{item.title}</Card.Title>
                          <p className="text-secondary small mb-3" style={{ minHeight: "38px" }}>
                            {item.description?.slice(0, 88)}...
                          </p>

                          {/* 2x2 Clinical Spec Grid */}
                          <div className="row g-2 mb-3">
                            <div className="col-6">
                              <div className="spec-chip text-start px-2">
                                <FontAwesomeIcon icon={faBolt} className="text-warning me-1" />
                                {item.powerType}
                              </div>
                            </div>
                            <div className="col-6">
                              <div className="spec-chip text-start px-2">
                                <FontAwesomeIcon icon={faWeightHanging} className="text-primary me-1" />
                                {item.weightCapacity}
                              </div>
                            </div>
                            <div className="col-6">
                              <div className="spec-chip text-start px-2">
                                <FontAwesomeIcon icon={faSprayCanSparkles} className="text-success me-1" />
                                Sanitized
                              </div>
                            </div>
                            <div className="col-6">
                              <div className="spec-chip text-start px-2 text-truncate" title={item.hubLocation}>
                                {item.hubLocation?.split(",")[0] || "City Hub"}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="d-flex justify-content-between align-items-center pt-3 border-top" style={{ borderColor: "#fbcfe8" }}>
                          <div>
                            <small className="text-secondary fw-semibold d-block" style={{ fontSize: "0.68rem" }}>
                              REFUNDABLE DEPOSIT
                            </small>
                            <span className="fw-bold text-dark fs-5">
                              {formatINR(item.price)}
                            </span>
                            <small className="text-secondary ms-1">
                              +{formatINR(item.dailyRate || 0)}/d
                            </small>
                          </div>
                          <Link
                            to={`/products/${item.id}`}
                            className="btn btn-dark text-white btn-sm px-3 py-2 fw-bold"
                          >
                            Details <FontAwesomeIcon icon={faArrowRight} className="ms-1" />
                          </Link>
                        </div>
                      </Card.Body>
                    </Card>
                  </div>
                );
              })
            ) : (
              <div className="text-center p-5 fw-bolder text-muted">
                No medical equipment matches your search or filters.
              </div>
            )}
          </div>
        )}

        {totalPages > 0 && (
          <div className="d-flex justify-content-center align-items-center gap-3 my-5 fw-bold text-dark">
            <button
              onClick={navigatePrevPage}
              disabled={safeCurrentPage === 1}
              className="btn btn-outline-dark btn-sm px-3"
            >
              <FontAwesomeIcon icon={faBackward} />
            </button>
            <span className="small text-uppercase" style={{ letterSpacing: "0.08em" }}>
              Page {safeCurrentPage} of {totalPages}
            </span>
            <button
              onClick={navigateNextPage}
              disabled={safeCurrentPage === totalPages}
              className="btn btn-outline-dark btn-sm px-3"
            >
              <FontAwesomeIcon icon={faForward} />
            </button>
          </div>
        )}
      </div>
    </>
  );
}

export default Products;
