import { configureStore } from "@reduxjs/toolkit";
import productSlice from "./slices/productSlice";
import wishlistSlice from "./slices/wishlistSlice";
import cartSlice from "./slices/cartSlice";
import testDriveSlice from "./slices/testDriveSlice";
import authSlice from "./slices/authSlice";

const cartStore = configureStore({
  reducer: {
    productReducer: productSlice,
    wishlistReducer: wishlistSlice,
    cartReducer: cartSlice,
    testDriveReducer: testDriveSlice,
    authReducer: authSlice,
  },
});

export default cartStore;
