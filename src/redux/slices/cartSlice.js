import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { api } from "../../services/api";

export const fetchBookings = createAsyncThunk("cart/fetchBookings", async () => {
  const result = await api.get("/requests");
  return result.data;
});

export const addCart = createAsyncThunk(
  "cart/addCart",
  async (equipment, { getState, rejectWithValue }) => {
    const state = getState();
    const auth = state.authReducer;
    if (auth.role !== "user") {
      return rejectWithValue("Please sign in as a caregiver or patient to borrow equipment.");
    }

    const itemIdStr = String(equipment.id);
    const alreadyApproved = state.testDriveReducer.orders.some(
      (order) =>
        order.status === "Approved" &&
        order.items?.some((item) => String(item.carId || item.id) === itemIdStr)
    );
    if (alreadyApproved) {
      return rejectWithValue("This equipment is currently borrowed by another family.");
    }

    const alreadyInUserCart = state.cartReducer.some(
      (item) => String(item.carId || item.id) === itemIdStr && item.userPhone === auth.phone
    );
    if (alreadyInUserCart) {
      return rejectWithValue("This equipment is already in your Borrow List.");
    }

    const payload = {
      ...equipment,
      id: `${auth.phone}_${itemIdStr}`,
      carId: itemIdStr,
      userPhone: auth.phone,
      userName: auth.name,
      quantity: 1,
      totalPrice: Number(equipment.price),
      preferredDate: equipment.preferredDate || "",
      loanWeeks: equipment.loanWeeks || 2,
      pickupMode: equipment.pickupMode || "hub",
    };
    const result = await api.post("/requests", payload);
    return result.data;
  }
);

export const removeCartItem = createAsyncThunk("cart/removeCartItem", async (id) => {
  await api.delete(`/requests/${id}`);
  return id;
});

export const emptyCart = createAsyncThunk("cart/emptyCart", async (_arg, { getState }) => {
  const state = getState();
  const auth = state.authReducer;
  const userItems = state.cartReducer.filter((item) => item.userPhone === auth.phone);
  await Promise.all(userItems.map((item) => api.delete(`/requests/${item.id}`)));
  return auth.phone;
});

export const placeOrder = createAsyncThunk("cart/placeOrder", async (orderData, { dispatch }) => {
  const paymentRef = orderData.paymentRef || `CL-PAY-${String(Date.now()).slice(-6)}`;
  const result = await api.post("/loans", {
    ...orderData,
    paymentRef,
    status: "Approved",
  });
  await dispatch(emptyCart());
  return result.data;
});

const cartSlice = createSlice({
  name: "cart",
  initialState: [],
  reducers: {
    clearBookingsState: () => [],
  },
  extraReducers: (builder) => {
    builder.addCase(fetchBookings.fulfilled, (_state, action) => {
      return action.payload;
    });
    builder.addCase(addCart.fulfilled, (state, action) => {
      const existing = state.find((item) => item.id === action.payload.id);
      if (!existing) {
        state.push(action.payload);
      }
    });
    builder.addCase(removeCartItem.fulfilled, (state, action) => {
      return state.filter((item) => item.id !== action.payload);
    });
    builder.addCase(emptyCart.fulfilled, (state, action) => {
      return state.filter((item) => item.userPhone !== action.payload);
    });
  },
});

export const { clearBookingsState } = cartSlice.actions;
export default cartSlice.reducer;
