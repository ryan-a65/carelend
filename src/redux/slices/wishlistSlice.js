import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { api } from "../../services/api";

export const fetchGarage = createAsyncThunk("wishlist/fetchGarage", async () => {
  const result = await api.get("/careList");
  return result.data;
});

export const addToWishlist = createAsyncThunk(
  "wishlist/addToWishlist",
  async (equipment, { getState, rejectWithValue }) => {
    const state = getState();
    const auth = state.authReducer;
    if (auth.role !== "user") {
      return rejectWithValue("Please sign in as a caregiver or patient to save items to your Care List.");
    }

    const itemIdStr = String(equipment.id);
    const isOnLoan = state.testDriveReducer.orders.some(
      (order) =>
        order.status === "Approved" &&
        order.items?.some((item) => String(item.carId || item.id) === itemIdStr)
    );
    if (isOnLoan) {
      return rejectWithValue("This equipment is currently on loan and cannot be added to your Care List.");
    }

    const existing = state.wishlistReducer.find(
      (item) => String(item.carId) === itemIdStr && item.userPhone === auth.phone
    );
    if (existing) {
      return rejectWithValue("This equipment is already in your Care List.");
    }

    const payload = {
      ...equipment,
      id: `${auth.phone}_${itemIdStr}`,
      carId: itemIdStr,
      userPhone: auth.phone,
    };
    const result = await api.post("/careList", payload);
    return result.data;
  }
);

export const removeWishlistItem = createAsyncThunk("wishlist/removeWishlistItem", async (id) => {
  await api.delete(`/careList/${id}`);
  return id;
});

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState: [],
  reducers: {
    clearGarageState: () => [],
  },
  extraReducers: (builder) => {
    builder.addCase(fetchGarage.fulfilled, (_state, action) => {
      return action.payload;
    });
    builder.addCase(addToWishlist.fulfilled, (state, action) => {
      const existing = state.find((item) => item.id === action.payload.id);
      if (!existing) {
        state.push(action.payload);
      }
    });
    builder.addCase(removeWishlistItem.fulfilled, (state, action) => {
      return state.filter((item) => item.id !== action.payload);
    });
  },
});

export const { clearGarageState } = wishlistSlice.actions;
export default wishlistSlice.reducer;
