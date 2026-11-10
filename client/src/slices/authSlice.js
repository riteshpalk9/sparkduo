import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api, setAccessToken } from '../services/api.js';

export const login = createAsyncThunk('auth/login', async ({ email, password }, { rejectWithValue }) => {
  try {
    const data = await api.login(email, password);
    if (data.token) {
      setAccessToken(data.token);
      localStorage.setItem('sparkduo_user', JSON.stringify(data.user));
      localStorage.setItem('sparkduo_has_session', '1');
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
      setAccessToken(data.token);
      localStorage.setItem('sparkduo_user', JSON.stringify(data.user));
      localStorage.setItem('sparkduo_has_session', '1');
    }
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Demo login failed');
  }
});

export const register = createAsyncThunk('auth/register', async (userData, { rejectWithValue }) => {
  try {
    const data = await api.register(userData);
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Registration failed');
  }
});

export const verifyOtp = createAsyncThunk('auth/verifyOtp', async ({ email, otp }, { rejectWithValue }) => {
  try {
    const data = await api.verifyOtp(email, otp);
    if (data.token) {
      setAccessToken(data.token);
      localStorage.setItem('sparkduo_user', JSON.stringify(data.user));
      localStorage.setItem('sparkduo_has_session', '1');
    }
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'OTP verification failed');
  }
});

export const resendOtp = createAsyncThunk('auth/resendOtp', async ({ email }, { rejectWithValue }) => {
  try {
    const data = await api.resendOtp(email);
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to resend code');
  }
});

export const forgotPassword = createAsyncThunk('auth/forgotPassword', async ({ email }, { rejectWithValue }) => {
  try {
    const data = await api.forgotPassword(email);
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to request reset');
  }
});

export const resetPassword = createAsyncThunk('auth/resetPassword', async ({ email, otp, newPassword }, { rejectWithValue }) => {
  try {
    const data = await api.resetPassword({ email, otp, newPassword });
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Password reset failed');
  }
});

export const silentRefresh = createAsyncThunk('auth/silentRefresh', async (_, { rejectWithValue }) => {
  try {
    const data = await api.refresh();
    if (data.token) {
      setAccessToken(data.token);
      localStorage.setItem('sparkduo_user', JSON.stringify(data.user));
    }
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Session expired');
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
  setAccessToken(null);
  localStorage.removeItem('sparkduo_token');
  localStorage.removeItem('sparkduo_user');
  localStorage.removeItem('sparkduo_has_session');
  return null;
});

// Zero-Trust Boot State: never treat unverified localStorage user data as authenticated
// until the backend verifies the active token/session.
const initialState = {
  user: null,
  token: null,
  isAuthenticated: false,
  pendingVerificationEmail: null,
  requiresVerification: false,
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser(state, action) {
      if (!action.payload) {
        state.user = null;
        state.token = null;
        state.isAuthenticated = false;
        return;
      }
      state.user = action.payload;
      const currentToken = state.token || (typeof window !== 'undefined' ? localStorage.getItem('sparkduo_token') : null);
      state.token = currentToken;
      state.isAuthenticated = Boolean(action.payload && currentToken);
    },
    clearError(state) {
      state.error = null;
    },
    setPendingVerification(state, action) {
      state.pendingVerificationEmail = action.payload;
      state.requiresVerification = Boolean(action.payload);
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
        if (action.payload.requiresVerification) {
          state.requiresVerification = true;
          state.pendingVerificationEmail = action.payload.email;
        } else {
          state.token = action.payload.token;
          state.user = action.payload.user;
          state.isAuthenticated = true;
          state.requiresVerification = false;
          state.pendingVerificationEmail = null;
        }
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
        if (action.payload.requiresVerification) {
          state.requiresVerification = true;
          state.pendingVerificationEmail = action.payload.email;
        }
      })
      .addCase(register.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // verifyOtp
      .addCase(verifyOtp.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(verifyOtp.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.isAuthenticated = true;
        state.requiresVerification = false;
        state.pendingVerificationEmail = null;
      })
      .addCase(verifyOtp.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // silentRefresh
      .addCase(silentRefresh.fulfilled, (state, action) => {
        if (action.payload?.token) {
          state.token = action.payload.token;
          state.user = action.payload.user;
          state.isAuthenticated = true;
          localStorage.setItem('sparkduo_has_session', '1');
        }
      })
      .addCase(silentRefresh.rejected, (state) => {
        state.token = null;
        state.user = null;
        state.isAuthenticated = false;
        localStorage.removeItem('sparkduo_has_session');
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
        state.requiresVerification = false;
        state.pendingVerificationEmail = null;
      });
  },
});

export const { setUser, clearError, setPendingVerification } = authSlice.actions;
export default authSlice.reducer;
