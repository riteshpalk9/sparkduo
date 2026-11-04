import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../services/api.js';

export const login = createAsyncThunk('auth/login', async ({ email, password }, { rejectWithValue }) => {
  try {
    const data = await api.login(email, password);
    if (data.token) {
      localStorage.setItem('sparkduo_token', data.token);
      localStorage.setItem('sparkduo_user', JSON.stringify(data.user));
    }
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Login failed');
  }
});

export const demoLogin = createAsyncThunk('auth/demoLogin', async (_, { rejectWithValue }) => {
  try {
    const data = await api.demoLogin();
    if (data.token) {
      localStorage.setItem('sparkduo_token', data.token);
      localStorage.setItem('sparkduo_user', JSON.stringify(data.user));
    }
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Demo login failed');
  }
});

export const register = createAsyncThunk('auth/register', async (userData, { rejectWithValue }) => {
  try {
    const data = await api.register(userData);
    if (data.token) {
      localStorage.setItem('sparkduo_token', data.token);
      localStorage.setItem('sparkduo_user', JSON.stringify(data.user));
    }
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Registration failed');
  }
});

export const getMe = createAsyncThunk('auth/getMe', async (_, { rejectWithValue }) => {
  try {
    const data = await api.getMe();
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to fetch user');
  }
});

export const logout = createAsyncThunk('auth/logout', async () => {
  await api.logout();
  localStorage.removeItem('sparkduo_token');
  localStorage.removeItem('sparkduo_user');
  return null;
});

const getInitialUser = () => {
  try {
    const saved = localStorage.getItem('sparkduo_user');
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

const initialState = {
  user: getInitialUser(),
  token: typeof window !== 'undefined' ? localStorage.getItem('sparkduo_token') : null,
  isAuthenticated: Boolean(typeof window !== 'undefined' && localStorage.getItem('sparkduo_token')),
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser(state, action) {
      state.user = action.payload;
      state.isAuthenticated = Boolean(action.payload);
    },
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // login
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.isAuthenticated = true;
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // demoLogin
      .addCase(demoLogin.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(demoLogin.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.isAuthenticated = true;
      })
      .addCase(demoLogin.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // register
      .addCase(register.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.isAuthenticated = true;
      })
      .addCase(register.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // getMe
      .addCase(getMe.fulfilled, (state, action) => {
        if (action.payload?.user) {
          state.user = action.payload.user;
        }
      })
      // logout
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.isAuthenticated = false;
        state.loading = false;
        state.error = null;
      });
  },
});

export const { setUser, clearError } = authSlice.actions;
export default authSlice.reducer;

