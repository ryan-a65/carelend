import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import Header from "../Components/Header";
import { fetchOrders } from "../redux/slices/testDriveSlice";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHandHoldingMedical, faPrint, faReceipt } from "@fortawesome/free-solid-svg-icons";
import { formatINR } from "../utils/formatINR";

function TestDrives() {
  const dispatch = useDispatch();
  const { orders } = useSelector((state) => state.testDriveReducer);
  const auth = useSelector((state) => state.authReducer);

  useEffect(() => {
    dispatch(fetchOrders());
  }, [dispatch]);

  const visibleLoans =
    auth.role === "admin"
      ? orders
      : auth.role === "user"
      ? orders.filter((o) => o.userPhone === auth.phone)
      : [];

  const statusBadgeClass = (status) => {
    if (status === "Approved") return "bg-success text-white";
    if (status === "Returned") return "bg-info text-dark";
    if (status === "Rejected") return "bg-danger text-white";
    if (status === "Cancelled") return "bg-secondary text-white";
    return "bg-warning text-dark";
  };

  const handlePrintReceipt = (order) => {
    const win = window.open("", "_blank", "width=800,height=650");
    if (!win) return;
    const rowsHtml = (order.items || [])
      .map(
        (item) => `
        <tr>
          <td style="padding:10px;border-bottom:1px solid #e2e8f0;">${item.title}</td>
          <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:center;">${item.quantity}</td>
          <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:right;">${formatINR(item.totalPrice)}</td>
        </tr>`
      )
      .join("");

    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Equipment Loan Slip #${order.id} - CareLend</title>
          <style>
            body { font-family: Arial, sans-serif; color: #0f172a; padding: 36px; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #be185d; padding-bottom: 16px; margin-bottom: 24px; }
            .brand { font-size: 24px; font-weight: 700; letter-spacing: 2px; color: #be185d; }
            .stamp { display: inline-block; padding: 6px 14px; border: 2px solid #16a34a; color: #16a34a; font-weight: 700; border-radius: 6px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background: #fdf2f8; text-align: left; padding: 10px; border-bottom: 2px solid #fbcfe8; }
            .totals { margin-top: 20px; text-align: right; font-size: 16px; }
            .footer { margin-top: 40px; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="brand">CARELEND MEDICAL BANK</div>
              <div style="color:#64748b;font-size:13px;">Community Medical Equipment &amp; Mobility Aid Bank</div>
            </div>
            <div class="stamp">PAID &amp; APPROVED</div>
          </div>
          <p><strong>Loan ID:</strong> #${order.id} ${order.paymentRef ? `| <strong>Payment Ref:</strong> ${order.paymentRef} (${order.paymentMethod || "UPI"})` : ""}</p>
          <p><strong>Pickup Date:</strong> ${order.preferredDate || new Date(order.bookedAt).toLocaleDateString()} ${order.returnDate ? `&rarr; <strong>Return Date:</strong> ${order.returnDate}` : ""} ${order.loanDays ? `(${order.loanDays} Days)` : order.loanWeeks ? `(${order.loanWeeks} Weeks)` : ""}</p>
          <p><strong>Handover Mode:</strong> ${order.pickupMode === "home" ? "Home Delivery & Setup" : "Self Hub Pickup"}</p>
          <p><strong>Caregiver:</strong> ${order.buyerName} (${order.userPhone || ""}) &bull; ${order.buyerEmail}</p>
          <table>
            <thead>
              <tr>
                <th>Medical Equipment</th>
                <th style="text-align:center;">Units</th>
                <th style="text-align:right;">Refundable Deposit</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <div class="totals">
            ${order.careFee ? `<p><strong>Care Fee:</strong> ${formatINR(order.careFee)}</p>` : ""}
            ${order.deliveryFee ? `<p><strong>Home Setup Fee:</strong> ${formatINR(order.deliveryFee)}</p>` : ""}
            <p><strong>Refundable Security Deposit:</strong> ${formatINR(order.totalAmount)}</p>
            <p style="font-size:20px;"><strong>Total Paid:</strong> ${formatINR(order.totalPaid || order.totalAmount)}</p>
          </div>
          <div class="footer">
            Official CareLend Equipment Loan Slip. Your ${formatINR(order.totalAmount)} deposit is 100% refunded upon equipment return and inspection.
          </div>
          <script>window.onload = function() { window.print(); }</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  if (auth.role === "guest") {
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
              Sign in with your mobile number and password to view your borrowed equipment, pickup dates, and loan slips.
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
      <div className="container my-5 pt-5">
        <div className="mb-4">
          <h2 className="fw-bold text-dark mb-1">
            <FontAwesomeIcon icon={faReceipt} className="me-2" style={{ color: "#be185d" }} />
            My Borrowed Equipment &amp; Loan Slips
          </h2>
          <p className="text-secondary">
            Equipment loans are auto-approved immediately upon deposit payment. Bring your Loan Slip at pickup.
          </p>
        </div>

        {visibleLoans?.length > 0 ? (
          <div className="row g-3">
            {visibleLoans.map((order) => (
              <div key={order.id} className="col-md-6">
                <div className="care-item-card p-4 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-bold text-dark">Loan #{order.id}</span>
                      <div className="d-flex gap-2 align-items-center flex-wrap justify-content-end">
                        <span className={`badge ${statusBadgeClass(order.status || "Approved")}`}>
                          {order.status || "Approved"}
                        </span>
                        {order.preferredDate && (
                          <span className="badge bg-info text-dark">
                            {order.preferredDate} &rarr; {order.returnDate || "TBD"}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="small text-secondary mb-2">
                      <strong>Caregiver:</strong> {order.buyerName} ({order.buyerEmail})
                      {order.loanDays
                        ? ` • ${order.loanDays} days`
                        : order.loanWeeks
                        ? ` • ${order.loanWeeks} wks`
                        : ""}
                      {order.pickupMode === "home" ? " • Home Setup" : " • Hub Pickup"}
                    </p>
                    {order.paymentRef && (
                      <p className="small text-success fw-semibold mb-2">
                        Paid via {order.paymentMethod || "UPI"} &bull; Ref: {order.paymentRef}
                      </p>
                    )}
                    <ul className="list-group list-group-flush mb-3">
                      {order.items?.map((item, idx) => (
                        <li
                          key={idx}
                          className="list-group-item bg-transparent text-dark px-0 d-flex justify-content-between small"
                          style={{ borderColor: "#fce7f3" }}
                        >
                          <span>
                            {item.title} &times; {item.quantity}
                          </span>
                          <span className="fw-semibold" style={{ color: "#be185d" }}>
                            {formatINR(item.totalPrice)} deposit
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="d-flex justify-content-between align-items-center border-top pt-3" style={{ borderColor: "#fbcfe8" }}>
                    <div>
                      <span className="fw-bold text-dark me-2">Total Paid:</span>
                      <span className="fw-bold text-success">
                        {formatINR(order.totalPaid || order.totalAmount)}
                      </span>
                    </div>
                    {order.status === "Approved" && (
                      <button
                        onClick={() => handlePrintReceipt(order)}
                        className="btn btn-dark text-white btn-sm fw-semibold"
                      >
                        <FontAwesomeIcon icon={faPrint} className="me-1" /> Print Loan Slip
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="filter-bar-card p-5 text-center">
            <h5 className="fw-bold text-dark mb-2">No Borrowed Equipment Yet</h5>
            <p className="text-secondary small mb-3">
              Pick any medical equipment from the catalog, select your pickup date, and complete payment for instant approval.
            </p>
            <Link to="/" className="btn btn-info text-dark fw-bold btn-sm px-4">
              Browse Equipment
            </Link>
          </div>
        )}
      </div>
    </>
  );
}

export default TestDrives;
