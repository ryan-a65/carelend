import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Header from "../Components/Header";
import {
  addEquipment,
  deleteEquipment,
  getAllProducts,
  updateEquipment,
} from "../redux/slices/productSlice";
import {
  fetchCustomers,
  fetchOrders,
  resetAllDealershipData,
  updateOrderStatus,
} from "../redux/slices/testDriveSlice";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCheck,
  faEdit,
  faHandHoldingMedical,
  faKitMedical,
  faPlus,
  faRotate,
  faRotateLeft,
  faTrash,
  faUsers,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
import { formatINR } from "../utils/formatINR";

const EMPTY_FORM = {
  title: "",
  brand: "",
  year: 2024,
  price: "",
  dailyRate: 50,
  category: "Mobility",
  powerType: "Manual",
  sanitization: "UV + Hospital-Grade Sanitized",
  weightCapacity: "100 kg",
  condition: "Like New",
  hubLocation: "Andheri West Hub, Mumbai",
  warranty: "Checked & Certified",
  thumbnail: "",
  description: "",
};

function ManageInventory() {
  const dispatch = useDispatch();
  const { dummyAllProducts } = useSelector((state) => state.productReducer);
  const { orders, customers } = useSelector((state) => state.testDriveReducer);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    if (dummyAllProducts.length === 0) {
      dispatch(getAllProducts());
    }
    dispatch(fetchOrders());
    dispatch(fetchCustomers());
  }, [dispatch, dummyAllProducts.length]);

  const totalDepositPool = dummyAllProducts.reduce((sum, item) => sum + Number(item.price || 0), 0);
  const activeLoansCount = orders.filter((o) => o.status === "Approved").length;
  const returnedLoansCount = orders.filter((o) => o.status === "Returned").length;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      year: Number(form.year),
      price: Number(form.price),
      dailyRate: Number(form.dailyRate || 0),
    };

    if (editingId) {
      await dispatch(updateEquipment({ id: editingId, data: payload }));
      Swal.fire("Updated!", "Equipment listing updated in CareLend Bank.", "success");
      setEditingId(null);
    } else {
      await dispatch(
        addEquipment({
          ...payload,
          id: String(Date.now()),
          reviews: [],
        })
      );
      Swal.fire("Added!", "New medical equipment added to CareLend Bank.", "success");
    }
    setForm(EMPTY_FORM);
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      brand: item.brand,
      year: item.year,
      price: item.price,
      dailyRate: item.dailyRate || 0,
      category: item.category,
      powerType: item.powerType,
      sanitization: item.sanitization || "UV + Hospital-Grade Sanitized",
      weightCapacity: item.weightCapacity || "",
      condition: item.condition || "Like New",
      hubLocation: item.hubLocation || "",
      warranty: item.warranty || "Checked & Certified",
      thumbnail: item.thumbnail,
      description: item.description,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id, title) => {
    const res = await Swal.fire({
      title: "Remove Equipment?",
      text: `Are you sure you want to remove ${title} from the Aid Bank?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc3545",
      confirmButtonText: "Yes, Remove",
    });
    if (!res.isConfirmed) return;
    await dispatch(deleteEquipment(id));
    Swal.fire("Removed", `${title} was removed from the Aid Bank.`, "info");
  };

  const handleLoanDecision = async (id, status) => {
    if (status === "Cancelled" || status === "Rejected" || status === "Returned") {
      const titles = {
        Cancelled: "Cancel Approved Loan?",
        Rejected: "Reject Loan Request?",
        Returned: "Mark Returned & Sanitized?",
      };
      const texts = {
        Cancelled:
          "Are you sure you want to cancel this loan? The equipment will become available again.",
        Rejected: "Are you sure you want to reject this loan request?",
        Returned:
          "Confirm equipment has been returned, inspected, and sanitized? It will be available for the next family.",
      };
      const confirmRes = await Swal.fire({
        title: titles[status],
        text: texts[status],
        icon: status === "Returned" ? "question" : "warning",
        showCancelButton: true,
        confirmButtonColor: status === "Returned" ? "#0dcaf0" : "#dc3545",
        confirmButtonText:
          status === "Returned"
            ? "Yes, Returned & Sanitized"
            : status === "Cancelled"
            ? "Yes, Cancel Loan"
            : "Yes, Reject",
      });
      if (!confirmRes.isConfirmed) return;
    }

    await dispatch(updateOrderStatus({ id, status }));
    Swal.fire(
      "Updated",
      status === "Approved"
        ? "Loan approved! Competing pending requests for the same equipment were automatically cancelled."
        : status === "Returned"
        ? "Equipment marked as Returned & Sanitized. It is now available in the catalog."
        : status === "Cancelled"
        ? "Loan cancelled. The equipment is now available again."
        : `Loan request marked as ${status}.`,
      "success"
    );
  };

  const handleResetData = async () => {
    const res = await Swal.fire({
      title: "Reset Aid Bank Activity?",
      text: "This will clear all Care Lists, loan requests, active loans, and setup slots.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc3545",
      confirmButtonText: "Yes, Reset All",
    });
    if (res.isConfirmed) {
      await dispatch(resetAllDealershipData());
      Swal.fire("Reset Complete", "All loan requests, care lists, and slots have been cleared.", "success");
    }
  };

  const statusBadgeClass = (status) => {
    if (status === "Approved") return "bg-success";
    if (status === "Returned") return "bg-info text-dark";
    if (status === "Rejected") return "bg-danger";
    if (status === "Cancelled") return "bg-secondary";
    return "bg-warning text-dark";
  };

  return (
    <>
      <Header />
      <div className="container my-5 pt-5">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div>
            <h2 className="luxury-heading fw-bold text-white mb-1">Hub Coordinator Console</h2>
            <p className="text-light opacity-75 mb-0">
              Approve equipment loans, track returns &amp; sanitization, and manage CareLend inventory.
            </p>
          </div>
          <button onClick={handleResetData} className="btn btn-outline-danger btn-sm fw-semibold">
            <FontAwesomeIcon icon={faRotate} className="me-1" /> Reset Activity Data
          </button>
        </div>

        {/* KPI Summary Cards */}
        <div className="row g-3 mb-5">
          <div className="col-6 col-lg-3">
            <div className="filter-bar-card p-3 h-100">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <small className="text-light opacity-75 fw-semibold">Bank Equipment</small>
                <FontAwesomeIcon icon={faKitMedical} className="text-info" />
              </div>
              <h3 className="fw-bold text-white mb-0">{dummyAllProducts.length}</h3>
              <small className="text-info">{formatINR(totalDepositPool)} deposit pool</small>
            </div>
          </div>
          <div className="col-6 col-lg-3">
            <div className="filter-bar-card p-3 h-100">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <small className="text-light opacity-75 fw-semibold">Active Loans</small>
                <FontAwesomeIcon icon={faHandHoldingMedical} className="text-warning" />
              </div>
              <h3 className="fw-bold text-warning mb-0">{activeLoansCount}</h3>
              <small className="text-light opacity-75">{orders.length} total requests</small>
            </div>
          </div>
          <div className="col-6 col-lg-3">
            <div className="filter-bar-card p-3 h-100">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <small className="text-light opacity-75 fw-semibold">Returned &amp; Sanitized</small>
                <FontAwesomeIcon icon={faRotateLeft} className="text-success" />
              </div>
              <h3 className="fw-bold text-success mb-0">{returnedLoansCount}</h3>
              <small className="text-light opacity-75">Completed loans</small>
            </div>
          </div>
          <div className="col-6 col-lg-3">
            <div className="filter-bar-card p-3 h-100">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <small className="text-light opacity-75 fw-semibold">Caregivers</small>
                <FontAwesomeIcon icon={faUsers} className="text-primary" />
              </div>
              <h3 className="fw-bold text-white mb-0">{customers.length}</h3>
              <small className="text-light opacity-75">Verified borrowers</small>
            </div>
          </div>
        </div>

        {/* Equipment Loans & Returns */}
        <div className="filter-bar-card p-4 mb-5">
          <h5 className="fw-bold text-info mb-3">
            <FontAwesomeIcon icon={faHandHoldingMedical} className="me-2" />
            Equipment Loans &amp; Returns ({orders?.length || 0})
          </h5>
          {orders?.length > 0 ? (
            <div className="table-responsive">
              <table
                className="table table-dark table-borderless align-middle mb-0"
                style={{ "--bs-table-bg": "transparent" }}
              >
                <thead className="border-bottom border-secondary">
                  <tr className="text-info small text-uppercase">
                    <th>Caregiver</th>
                    <th>Equipment &amp; Dates</th>
                    <th>Paid / Deposit</th>
                    <th>Status</th>
                    <th className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-bottom border-secondary border-opacity-25"
                    >
                      <td>
                        <div className="fw-semibold text-white">{order.buyerName}</div>
                        <small className="text-light opacity-75">
                          {order.userPhone} &bull; {order.buyerEmail}
                        </small>
                        {order.paymentRef && (
                          <div className="small text-success fw-semibold">
                            {order.paymentMethod || "UPI"} &bull; {order.paymentRef}
                          </div>
                        )}
                      </td>
                      <td className="text-light">
                        <div className="fw-semibold">{order.items?.map((i) => i.title).join(", ")}</div>
                        {order.preferredDate && (
                          <small className="text-secondary">
                            {order.preferredDate} &rarr; {order.returnDate || "TBD"}
                            {order.loanDays ? ` (${order.loanDays}d)` : ""}
                            {order.pickupMode === "home" ? " • Home Setup" : " • Hub Pickup"}
                          </small>
                        )}
                      </td>
                      <td className="fw-bold text-info">
                        {formatINR(order.totalPaid || order.totalAmount)}
                        <small className="d-block text-secondary fw-normal">
                          Deposit: {formatINR(order.totalAmount)}
                        </small>
                      </td>
                      <td>
                        <span className={`badge ${statusBadgeClass(order.status || "Pending")}`}>
                          {order.status || "Pending"}
                        </span>
                      </td>
                      <td className="text-end">
                        {order.status === "Approved" ? (
                          <div className="d-inline-flex gap-2">
                            <button
                              onClick={() => handleLoanDecision(order.id, "Returned")}
                              className="btn btn-outline-info btn-sm"
                            >
                              <FontAwesomeIcon icon={faRotateLeft} className="me-1" />
                              Mark Returned
                            </button>
                            <button
                              onClick={() => handleLoanDecision(order.id, "Cancelled")}
                              className="btn btn-outline-danger btn-sm"
                            >
                              <FontAwesomeIcon icon={faXmark} className="me-1" />
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              onClick={() => handleLoanDecision(order.id, "Approved")}
                              disabled={
                                order.status === "Returned" ||
                                order.status === "Cancelled" ||
                                order.status === "Rejected"
                              }
                              className="btn btn-outline-success btn-sm me-2"
                            >
                              <FontAwesomeIcon icon={faCheck} className="me-1" />
                              Approve
                            </button>
                            <button
                              onClick={() => handleLoanDecision(order.id, "Rejected")}
                              disabled={
                                order.status === "Rejected" ||
                                order.status === "Cancelled" ||
                                order.status === "Returned"
                              }
                              className={`btn btn-sm ${
                                order.status === "Rejected" ? "btn-danger" : "btn-outline-danger"
                              }`}
                            >
                              <FontAwesomeIcon icon={faXmark} className="me-1" />
                              {order.status === "Rejected"
                                ? "Rejected"
                                : order.status === "Returned"
                                ? "Returned"
                                : order.status === "Cancelled"
                                ? "Cancelled"
                                : "Reject"}
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-light opacity-75 small mb-0">No equipment loan requests yet.</p>
          )}
        </div>

        {/* Add / Edit Equipment Form */}
        <div className="filter-bar-card p-4 mb-5">
          <h5 className="fw-bold text-info mb-3">
            <FontAwesomeIcon icon={faPlus} className="me-2" />
            {editingId ? "Edit Equipment Listing" : "Add Donated / Bank Equipment"}
          </h5>
          <form onSubmit={handleSubmit} className="row g-3">
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Equipment Name</label>
              <input
                type="text"
                required
                className="form-control form-control-sm"
                placeholder="e.g. Karma Ergo Lite Wheelchair"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Manufacturer / Brand</label>
              <input
                type="text"
                required
                className="form-control form-control-sm"
                placeholder="e.g. Karma Medical"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
              />
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Deposit (₹ INR)</label>
              <input
                type="number"
                required
                className="form-control form-control-sm"
                placeholder="e.g. 1500"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Daily Care Fee (₹)</label>
              <input
                type="number"
                required
                className="form-control form-control-sm"
                placeholder="e.g. 50"
                value={form.dailyRate}
                onChange={(e) => setForm({ ...form, dailyRate: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Category</label>
              <select
                className="form-select form-select-sm"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="Mobility">Mobility</option>
                <option value="Respiratory">Respiratory</option>
                <option value="Recovery Beds">Recovery Beds</option>
                <option value="Monitoring">Monitoring</option>
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Power Source</label>
              <select
                className="form-select form-select-sm"
                value={form.powerType}
                onChange={(e) => setForm({ ...form, powerType: e.target.value })}
              >
                <option value="Manual">Manual</option>
                <option value="Electric">Electric</option>
                <option value="Battery">Battery</option>
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Capacity / Spec</label>
              <input
                type="text"
                required
                className="form-control form-control-sm"
                placeholder="e.g. 100 kg or 5 LPM"
                value={form.weightCapacity}
                onChange={(e) => setForm({ ...form, weightCapacity: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Hub Location</label>
              <input
                type="text"
                required
                className="form-control form-control-sm"
                placeholder="e.g. Indiranagar Hub, Bengaluru"
                value={form.hubLocation}
                onChange={(e) => setForm({ ...form, hubLocation: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Image URL</label>
              <input
                type="url"
                required
                className="form-control form-control-sm"
                placeholder="https://..."
                value={form.thumbnail}
                onChange={(e) => setForm({ ...form, thumbnail: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Description &amp; Usage Notes</label>
              <input
                type="text"
                required
                className="form-control form-control-sm"
                placeholder="Brief recovery & sanitization details..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="col-12 d-flex gap-2">
              <button type="submit" className="btn btn-info text-dark btn-sm px-4 fw-bold">
                {editingId ? "Update Equipment" : "Add Equipment"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setForm(EMPTY_FORM);
                  }}
                  className="btn btn-outline-light btn-sm"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Inventory Table */}
        <div className="table-responsive filter-bar-card p-3">
          <table
            className="table table-dark table-borderless align-middle mb-0"
            style={{ "--bs-table-bg": "transparent" }}
          >
            <thead className="border-bottom border-secondary">
              <tr className="text-info small text-uppercase">
                <th>Equipment</th>
                <th>Category</th>
                <th>Power</th>
                <th>Deposit</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {dummyAllProducts.map((item) => (
                <tr key={item.id} className="border-bottom border-secondary border-opacity-25">
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <img
                        src={item.thumbnail}
                        alt={item.title}
                        width="56"
                        height="38"
                        style={{ objectFit: "cover", borderRadius: "4px" }}
                      />
                      <div>
                        <div className="fw-semibold text-white">{item.title}</div>
                        <small className="text-light opacity-75">
                          {item.brand} &bull; {item.hubLocation}
                        </small>
                      </div>
                    </div>
                  </td>
                  <td>{item.category}</td>
                  <td>{item.powerType}</td>
                  <td className="fw-bold text-info">
                    {formatINR(item.price)}
                    <small className="d-block text-light opacity-75 fw-normal">
                      {formatINR(item.dailyRate || 0)}/day
                    </small>
                  </td>
                  <td className="text-end">
                    <button
                      onClick={() => handleEdit(item)}
                      className="btn btn-outline-primary btn-sm me-2"
                    >
                      <FontAwesomeIcon icon={faEdit} />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id, item.title)}
                      className="btn btn-outline-danger btn-sm"
                    >
                      <FontAwesomeIcon icon={faTrash} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Registered Caregivers Directory */}
        <div className="filter-bar-card p-4 mt-5">
          <h5 className="fw-bold text-info mb-3">
            <FontAwesomeIcon icon={faUsers} className="me-2" />
            Registered Caregivers ({customers?.length || 0})
          </h5>
          {customers?.length > 0 ? (
            <div className="table-responsive">
              <table
                className="table table-dark table-borderless align-middle mb-0"
                style={{ "--bs-table-bg": "transparent" }}
              >
                <thead className="border-bottom border-secondary">
                  <tr className="text-info small text-uppercase">
                    <th>#</th>
                    <th>Caregiver Name</th>
                    <th>Mobile Number</th>
                    <th>Registered On</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c, idx) => (
                    <tr key={c.id} className="border-bottom border-secondary border-opacity-25">
                      <td className="text-light opacity-75">{idx + 1}</td>
                      <td className="fw-semibold text-white">{c.name}</td>
                      <td className="text-info">{c.phone}</td>
                      <td className="text-light opacity-75">
                        {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-light opacity-75 small mb-0">No registered caregivers yet.</p>
          )}
        </div>
      </div>
    </>
  );
}

export default ManageInventory;
