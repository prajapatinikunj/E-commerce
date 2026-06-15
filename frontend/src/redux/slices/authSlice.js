import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

export const fetchProfile = createAsyncThunk('auth/fetchProfile', async (_, { rejectWithValue }) => {
  try {
    const storedUser = JSON.parse(localStorage.getItem('user') || 'null');
    const isSeller = storedUser?.role === 'seller';

    if (isSeller) {
      try {
        const { data } = await api.get('/seller/profile');
        const profile = data?.seller || data?.data || data?.user;
        return profile ? { ...storedUser, ...profile } : storedUser;
      } catch (sellerErr) {
        if (sellerErr.response?.status === 401) {
          return rejectWithValue('Session expired. Please log in again.');
        }
        return storedUser;
      }
    } else {
      const { data } = await api.get('/users/profile');
      return data.user;
    }
  } catch (e) {
    return rejectWithValue(e.response?.data?.message || 'Failed to fetch profile');
  }
});

export const login = createAsyncThunk('auth/login', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/login', payload);
    localStorage.setItem('accessToken', data.accessToken);
    return data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.message || 'Login failed');
  }
});

export const register = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/register-user', payload);
    localStorage.setItem('accessToken', data.accessToken);
    return data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.message || 'Registration failed');
  }
});

export const sellerRegister = createAsyncThunk('auth/sellerRegister', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/register-seller', payload);
    localStorage.setItem('accessToken', data.accessToken);
    return data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.message || 'Seller registration failed');
  }
});

export const sellerLogin = createAsyncThunk('auth/sellerLogin', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/seller-auth/login', payload);
    localStorage.setItem('accessToken', data.accessToken);
    return data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.message || 'Seller login failed');
  }
});

export const logout = createAsyncThunk('auth/logout', async (_, { rejectWithValue }) => {
  try {
    await api.post('/auth/logout');
  } catch (e) {
    // ignore
  }
  localStorage.removeItem('accessToken');
  localStorage.removeItem('user');
  return null;
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: JSON.parse(localStorage.getItem('user')) || null,
    accessToken: localStorage.getItem('accessToken') || null,
    loading: !!(localStorage.getItem('accessToken') && localStorage.getItem('user')),
    error: null,
  },
  reducers: {
    setUser: (state, { payload }) => {
      state.user = payload;
      if (payload) localStorage.setItem('user', JSON.stringify(payload));
      else localStorage.removeItem('user');
    },
    clearError: (state) => {
      state.error = null;
    },
    // ── NEW: Social OAuth login success ─────────────────────
    socialLoginSuccess: (state, { payload }) => {
      state.user = payload.user;
      state.accessToken = payload.accessToken;
      state.loading = false;
      state.error = null;
      localStorage.setItem('accessToken', payload.accessToken);
      localStorage.setItem('user', JSON.stringify(payload.user));
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(login.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.user = payload.user;
        state.accessToken = payload.accessToken;
        state.error = null;
        localStorage.setItem('user', JSON.stringify(payload.user));
      })
      .addCase(login.rejected, (state, { payload }) => { state.loading = false; state.error = payload; })

      .addCase(register.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(register.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.user = payload.user;
        state.accessToken = payload.accessToken;
        state.error = null;
        localStorage.setItem('user', JSON.stringify(payload.user));
      })
      .addCase(register.rejected, (state, { payload }) => { state.loading = false; state.error = payload; })

      .addCase(sellerRegister.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(sellerRegister.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.user = payload.user;
        state.accessToken = payload.accessToken;
        state.error = null;
        localStorage.setItem('user', JSON.stringify(payload.user));
      })
      .addCase(sellerRegister.rejected, (state, { payload }) => { state.loading = false; state.error = payload; })

      .addCase(sellerLogin.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(sellerLogin.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.user = payload.user;
        state.accessToken = payload.accessToken;
        state.error = null;
        localStorage.setItem('user', JSON.stringify(payload.user));
      })
      .addCase(sellerLogin.rejected, (state, { payload }) => { state.loading = false; state.error = payload; })

      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.accessToken = null;
        state.error = null;
        localStorage.removeItem('user');
        localStorage.removeItem('accessToken');
      })

      .addCase(fetchProfile.pending, (state) => { state.loading = true; })
      .addCase(fetchProfile.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.user = payload;
        localStorage.setItem('user', JSON.stringify(payload));
      })
      .addCase(fetchProfile.rejected, (state, { payload }) => {
        state.loading = false;
        state.error = payload;
        const storedUser = JSON.parse(localStorage.getItem('user') || 'null');
        if (!storedUser) {
          state.user = null;
          state.accessToken = null;
          localStorage.removeItem('user');
          localStorage.removeItem('accessToken');
        }
      });
  },
});

export const { setUser, clearError, socialLoginSuccess } = authSlice.actions;
export default authSlice.reducer;
