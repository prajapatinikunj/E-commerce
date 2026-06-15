import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../services/api';

export const loadWishlist = createAsyncThunk('wishlist/loadWishlist', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/wishlist');
    const products = data?.data || [];
    const productIds = products.map((p) => p._id);
    return { products, productIds };
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to load wishlist');
  }
});

export const addToWishlist = createAsyncThunk(
  'wishlist/addToWishlist',
  async ({ productId }, { dispatch, rejectWithValue }) => {
    try {
      await api.post('/wishlist', { productId });
      dispatch(loadWishlist());
      return productId;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to add to wishlist');
    }
  }
);

export const removeFromWishlist = createAsyncThunk(
  'wishlist/removeFromWishlist',
  async ({ productId }, { dispatch, rejectWithValue }) => {
    try {
      await api.delete(`/wishlist/${productId}`);
      dispatch(loadWishlist());
      return productId;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to remove from wishlist');
    }
  }
);

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState: {
    products: [],
    productIds: [],
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadWishlist.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loadWishlist.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.products = payload.products;
        state.productIds = payload.productIds;
      })
      .addCase(loadWishlist.rejected, (state, { payload }) => {
        state.loading = false;
        state.error = payload || 'Failed to load wishlist';
      });
  },
});

export default wishlistSlice.reducer;

