import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import "./App.css";
import Products from "./Pages/Products";
import View from "./Pages/View";
import Wishlist from "./Pages/Wishlist";
import Cart from "./Pages/Cart";
import TestDrives from "./Pages/TestDrives";
import ManageInventory from "./Pages/ManageInventory";
import Login from "./Pages/Login";
import PageNotFound from "./Pages/PageNotFound";
import Footer from "./Components/Footer";
import LiveBackground from "./Components/LiveBackground";
import { fetchGarage } from "./redux/slices/wishlistSlice";
import { fetchBookings } from "./redux/slices/cartSlice";
import { fetchOrders, fetchTestDrives } from "./redux/slices/testDriveSlice";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pathname]);
  return null;
}

function App() {
  const dispatch = useDispatch();
  const auth = useSelector((state) => state.authReducer);

  useEffect(() => {
    dispatch(fetchGarage());
    dispatch(fetchBookings());
    dispatch(fetchTestDrives());
    dispatch(fetchOrders());
  }, [dispatch]);

  return (
    <div className="d-flex flex-column min-vh-100 position-relative">
      <ScrollToTop />
      <LiveBackground />
      <div className="flex-grow-1">
        <Routes>
          <Route path="/" element={<Products />} />
          <Route path="/login" element={<Login />} />
          <Route path="/products/:id" element={<View />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/test-drives" element={<TestDrives />} />
          <Route
            path="/manage"
            element={auth.role === "admin" ? <ManageInventory /> : <Navigate to="/login" replace />}
          />
          <Route path="/*" element={<PageNotFound />} />
        </Routes>
      </div>
      <Footer />
    </div>
  );
}

export default App;
