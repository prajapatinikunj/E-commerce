import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

export const fetchCart = createAsyncThunk('cart/fetchCart', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/cart');
    return data.data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.message);
  }
});

export const addToCart = createAsyncThunk(
  'cart/addToCart',
  async ({ productId, quantity = 1 }, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/cart', { productId, quantity });
      return data.data;
    } catch (e) {
      return rejectWithValue(e.response?.data?.message || 'Failed to add to cart');
    }
  }
);

export const updateCartItem = createAsyncThunk(
  'cart/updateCartItem',
  async ({ itemId, quantity }, { rejectWithValue }) => {
    try {
      const { data } = await api.put(`/cart/${itemId}`, { quantity });
      return data.data;
    } catch (e) {
      return rejectWithValue(e.response?.data?.message);
    }
  }
);

export const removeFromCart = createAsyncThunk(
  'cart/removeFromCart',
  async (itemId, { rejectWithValue }) => {
    try {
      const { data } = await api.delete(`/cart/${itemId}`);
      return data.data;
    } catch (e) {
      return rejectWithValue(e.response?.data?.message);
    }
  }
);

const cartSlice = createSlice({
  name: 'cart',
  initialState: {
    cart: null,
    loading: false,
    error: null,
  },
  reducers: {
    clearCart: (state) => {
      state.cart = { items: [] };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.fulfilled, (state, { payload }) => {
        state.cart = payload;
        state.error = null;
      })
      .addCase(addToCart.fulfilled, (state, { payload }) => {
        state.cart = payload;
      })
      .addCase(updateCartItem.fulfilled, (state, { payload }) => {
        state.cart = payload;
      })
      .addCase(removeFromCart.fulfilled, (state, { payload }) => {
        state.cart = payload;
      });
  },
});

export const { clearCart } = cartSlice.actions;
export default cartSlice.reducer;
