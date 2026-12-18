import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { api } from "../../services/api";
import { clearGarageState } from "./wishlistSlice";
import { clearBookingsState, placeOrder } from "./cartSlice";

export const MAX_SLOTS_PER_DAY = 2;

export const getAvailableSlots = (setupSlots, itemId, date) => {
  if (!date) return MAX_SLOTS_PER_DAY;
  const taken = setupSlots.filter(
    (slot) =>
      String(slot.carId) === String(itemId) &&
      slot.preferredDate === date &&
      slot.status === "Approved"
  ).length;
  return Math.max(0, MAX_SLOTS_PER_DAY - taken);
};

export const fetchTestDrives = createAsyncThunk("testDrives/fetchTestDrives", async () => {
  const result = await api.get("/setupSlots");
  return result.data;
});

export const bookTestDrive = createAsyncThunk(
  "testDrives/bookTestDrive",
  async (slotData, { getState, rejectWithValue }) => {
    const state = getState();
    const auth = state.authReducer;
    if (auth.role !== "user") {
      return rejectWithValue("Please sign in as a caregiver or patient to book a setup or pickup slot.");
    }

    const isItemOnLoan = state.testDriveReducer.orders.some(
      (order) =>
        order.status === "Approved" &&
        order.items?.some((item) => String(item.carId || item.id) === String(slotData.carId))
    );
    if (isItemOnLoan) {
      return rejectWithValue("This equipment is currently on loan and unavailable for demo/pickup.");
    }

    const existing = state.testDriveReducer.testDrives.find(
      (slot) => String(slot.carId) === String(slotData.carId) && slot.userPhone === auth.phone
    );
    if (existing) {
      return rejectWithValue("You have already scheduled a setup/pickup slot for this equipment.");
    }

    const freeSlots = getAvailableSlots(
      state.testDriveReducer.testDrives,
      slotData.carId,
      slotData.preferredDate
    );
    if (freeSlots <= 0) {
      return rejectWithValue(
        "All 2 technician/pickup slots for this equipment on the selected date are full. Please choose another date."
      );
    }

    const result = await api.post("/setupSlots", {
      ...slotData,
      userPhone: auth.phone,
      status: "Approved",
      adminNote: "",
    });
    return result.data;
  }
);

export const rescheduleTestDrive = createAsyncThunk(
  "testDrives/rescheduleTestDrive",
  async ({ id, carId, preferredDate }, { getState, rejectWithValue }) => {
    const state = getState();
    const isItemOnLoan = state.testDriveReducer.orders.some(
      (order) =>
        order.status === "Approved" &&
        order.items?.some((item) => String(item.carId || item.id) === String(carId))
    );
    if (isItemOnLoan) {
      return rejectWithValue("This equipment is currently on loan and unavailable for demo/pickup.");
    }
    const freeSlots = getAvailableSlots(state.testDriveReducer.testDrives, carId, preferredDate);
    if (freeSlots <= 0) {
      return rejectWithValue(
        "All 2 technician/pickup slots for this equipment on the selected date are full. Please choose another date."
      );
    }
    const result = await api.patch(`/setupSlots/${id}`, {
      preferredDate,
      status: "Approved",
      adminNote: "",
    });
    return result.data;
  }
);

export const updateTestDriveStatus = createAsyncThunk(
  "testDrives/updateTestDriveStatus",
  async ({ id, status, adminNote = "" }) => {
    const result = await api.patch(`/setupSlots/${id}`, { status, adminNote });
    return result.data;
  }
);

export const cancelTestDrive = createAsyncThunk("testDrives/cancelTestDrive", async (id) => {
  await api.delete(`/setupSlots/${id}`);
  return id;
});

export const fetchOrders = createAsyncThunk("testDrives/fetchOrders", async () => {
  const result = await api.get("/loans");
  return result.data;
});

export const fetchCustomers = createAsyncThunk("testDrives/fetchCustomers", async () => {
  const result = await api.get("/borrowers");
  return result.data;
});

export const updateOrderStatus = createAsyncThunk(
  "testDrives/updateOrderStatus",
  async ({ id, status }, { getState, dispatch }) => {
    const result = await api.patch(`/loans/${id}`, { status });
    const updatedOrder = result.data;
    let cancelledOrderIds = [];
    let cancelledDriveIds = [];

    if (status === "Approved") {
      const state = getState();
      const approvedItemIds = new Set(
        (updatedOrder.items || []).map((item) => String(item.carId || item.id))
      );

      const competingOrders = state.testDriveReducer.orders.filter(
        (o) =>
          o.id !== updatedOrder.id &&
          (o.status || "Pending") === "Pending" &&
          o.items?.some((item) => approvedItemIds.has(String(item.carId || item.id)))
      );

      await Promise.all(
        competingOrders.map((o) => api.patch(`/loans/${o.id}`, { status: "Cancelled" }))
      );
      cancelledOrderIds = competingOrders.map((o) => o.id);

      const activeSlots = state.testDriveReducer.testDrives.filter(
        (slot) =>
          approvedItemIds.has(String(slot.carId)) &&
          slot.status !== "Cancelled" &&
          slot.status !== "Rejected"
      );
      await Promise.all(
        activeSlots.map((slot) =>
          api.patch(`/setupSlots/${slot.id}`, {
            status: "Cancelled",
            adminNote: "Equipment has been allocated to an approved loan and is no longer available.",
          })
        )
      );
      cancelledDriveIds = activeSlots.map((slot) => slot.id);

      const staleRequests = state.cartReducer.filter((b) =>
        approvedItemIds.has(String(b.carId || b.id))
      );
      await Promise.all(staleRequests.map((b) => api.delete(`/requests/${b.id}`)));
      if (staleRequests.length > 0) {
        dispatch(clearBookingsState());
        const remaining = await api.get("/requests");
        if (remaining.data.length > 0) {
          const { fetchBookings } = await import("./cartSlice");
          dispatch(fetchBookings());
        }
      }
    }

    return { updatedOrder, cancelledOrderIds, cancelledDriveIds };
  }
);

export const resetAllDealershipData = createAsyncThunk(
  "testDrives/resetAllDealershipData",
  async (_arg, { dispatch }) => {
    const [careListRes, requestsRes, slotsRes, loansRes] = await Promise.all([
      api.get("/careList"),
      api.get("/requests"),
      api.get("/setupSlots"),
      api.get("/loans"),
    ]);

    await Promise.all([
      ...careListRes.data.map((i) => api.delete(`/careList/${i.id}`)),
      ...requestsRes.data.map((i) => api.delete(`/requests/${i.id}`)),
      ...slotsRes.data.map((i) => api.delete(`/setupSlots/${i.id}`)),
      ...loansRes.data.map((i) => api.delete(`/loans/${i.id}`)),
    ]);

    dispatch(clearGarageState());
    dispatch(clearBookingsState());
    return [];
  }
);

const testDriveSlice = createSlice({
  name: "testDrives",
  initialState: {
    testDrives: [],
    orders: [],
    customers: [],
  },
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(fetchTestDrives.fulfilled, (state, action) => {
      state.testDrives = action.payload;
    });
    builder.addCase(bookTestDrive.fulfilled, (state, action) => {
      state.testDrives.push(action.payload);
    });
    builder.addCase(rescheduleTestDrive.fulfilled, (state, action) => {
      state.testDrives = state.testDrives.map((item) =>
        item.id === action.payload.id ? action.payload : item
      );
    });
    builder.addCase(updateTestDriveStatus.fulfilled, (state, action) => {
      state.testDrives = state.testDrives.map((item) =>
        item.id === action.payload.id ? action.payload : item
      );
    });
    builder.addCase(cancelTestDrive.fulfilled, (state, action) => {
      state.testDrives = state.testDrives.filter((item) => item.id !== action.payload);
    });
    builder.addCase(fetchOrders.fulfilled, (state, action) => {
      state.orders = action.payload;
    });
    builder.addCase(fetchCustomers.fulfilled, (state, action) => {
      state.customers = action.payload;
    });
    builder.addCase(placeOrder.fulfilled, (state, action) => {
      state.orders.push(action.payload);
    });
    builder.addCase(updateOrderStatus.fulfilled, (state, action) => {
      const { updatedOrder, cancelledOrderIds, cancelledDriveIds } = action.payload;
      state.orders = state.orders.map((order) => {
        if (order.id === updatedOrder.id) return updatedOrder;
        if (cancelledOrderIds.includes(order.id)) return { ...order, status: "Cancelled" };
        return order;
      });
      if (cancelledDriveIds?.length > 0) {
        state.testDrives = state.testDrives.map((slot) =>
          cancelledDriveIds.includes(slot.id)
            ? {
                ...slot,
                status: "Cancelled",
                adminNote: "Equipment has been allocated to an approved loan and is no longer available.",
              }
            : slot
        );
      }
    });
    builder.addCase(resetAllDealershipData.fulfilled, (state) => {
      state.testDrives = [];
      state.orders = [];
    });
  },
});

export default testDriveSlice.reducer;
