import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { api } from "../../services/api";

export const getAllProducts = createAsyncThunk("products/getAllProducts", async () => {
  const result = await api.get("/equipment");
  return result.data;
});

export const addEquipment = createAsyncThunk("products/addEquipment", async (itemData) => {
  const result = await api.post("/equipment", itemData);
  return result.data;
});

export const updateEquipment = createAsyncThunk("products/updateEquipment", async ({ id, data }) => {
  const result = await api.patch(`/equipment/${id}`, data);
  return result.data;
});

export const deleteEquipment = createAsyncThunk("products/deleteEquipment", async (id) => {
  await api.delete(`/equipment/${id}`);
  return id;
});

export const addEquipmentReview = createAsyncThunk(
  "products/addEquipmentReview",
  async ({ id, reviews }) => {
    const result = await api.patch(`/equipment/${id}`, { reviews });
    return result.data;
  }
);

const applyFilters = (items, { search, category, powerType, depositTier, sortBy }) => {
  let filtered = [...items];

  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.hubLocation && item.hubLocation.toLowerCase().includes(q))
    );
  }

  if (category && category !== "All") {
    filtered = filtered.filter((item) => item.category === category);
  }

  if (powerType && powerType !== "All") {
    filtered = filtered.filter((item) => item.powerType === powerType);
  }

  if (depositTier === "under1500") {
    filtered = filtered.filter((item) => Number(item.price) <= 1500);
  } else if (depositTier === "1500to4000") {
    filtered = filtered.filter(
      (item) => Number(item.price) > 1500 && Number(item.price) <= 4000
    );
  } else if (depositTier === "above4000") {
    filtered = filtered.filter((item) => Number(item.price) > 4000);
  }

  if (sortBy === "deposit-asc") {
    filtered.sort((a, b) => a.price - b.price);
  } else if (sortBy === "deposit-desc") {
    filtered.sort((a, b) => b.price - a.price);
  } else if (sortBy === "daily-asc") {
    filtered.sort((a, b) => (a.dailyRate || 0) - (b.dailyRate || 0));
  }

  return filtered;
};

const productSlice = createSlice({
  name: "products",
  initialState: {
    loading: true,
    allProducts: [],
    dummyAllProducts: [],
    filters: {
      search: "",
      category: "All",
      powerType: "All",
      depositTier: "All",
      availableOnly: false,
      sortBy: "default",
    },
    error: "",
  },
  reducers: {
    searchProduct: (state, action) => {
      state.filters.search = action.payload;
      state.allProducts = applyFilters(state.dummyAllProducts, state.filters);
    },
    setFilter: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
      state.allProducts = applyFilters(state.dummyAllProducts, state.filters);
    },
    resetFilters: (state) => {
      state.filters = {
        search: "",
        category: "All",
        powerType: "All",
        depositTier: "All",
        availableOnly: false,
        sortBy: "default",
      };
      state.allProducts = [...state.dummyAllProducts];
    },
  },
  extraReducers: (builder) => {
    builder.addCase(getAllProducts.pending, (state) => {
      state.loading = true;
      state.error = "";
    });
    builder.addCase(getAllProducts.fulfilled, (state, action) => {
      state.loading = false;
      state.dummyAllProducts = action.payload;
      state.allProducts = applyFilters(action.payload, state.filters);
      state.error = "";
    });
    builder.addCase(getAllProducts.rejected, (state) => {
      state.loading = false;
      state.allProducts = [];
      state.dummyAllProducts = [];
      state.error =
        "Unable to connect to JSON Server. Make sure `npm run server` is running on port 3000.";
    });
    builder.addCase(addEquipment.fulfilled, (state, action) => {
      state.dummyAllProducts.push(action.payload);
      state.allProducts = applyFilters(state.dummyAllProducts, state.filters);
    });
    builder.addCase(updateEquipment.fulfilled, (state, action) => {
      state.dummyAllProducts = state.dummyAllProducts.map((item) =>
        item.id === action.payload.id ? action.payload : item
      );
      state.allProducts = applyFilters(state.dummyAllProducts, state.filters);
    });
    builder.addCase(deleteEquipment.fulfilled, (state, action) => {
      state.dummyAllProducts = state.dummyAllProducts.filter((item) => item.id !== action.payload);
      state.allProducts = applyFilters(state.dummyAllProducts, state.filters);
    });
    builder.addCase(addEquipmentReview.fulfilled, (state, action) => {
      state.dummyAllProducts = state.dummyAllProducts.map((item) =>
        item.id === action.payload.id ? action.payload : item
      );
      state.allProducts = applyFilters(state.dummyAllProducts, state.filters);
    });
  },
});

export const { searchProduct, setFilter, resetFilters } = productSlice.actions;
export default productSlice.reducer;
