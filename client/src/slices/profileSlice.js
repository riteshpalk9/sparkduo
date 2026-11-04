import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../services/api.js';

export const fetchProfile = createAsyncThunk('profile/fetchProfile', async (_, { rejectWithValue }) => {
  try {
    const data = await api.getProfile();
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to fetch profile');
  }
});

export const updateProfile = createAsyncThunk('profile/updateProfile', async (updates, { rejectWithValue }) => {
  try {
    const data = await api.updateProfile(updates);
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to update profile');
  }
});

export const setMode = createAsyncThunk('profile/setMode', async (mode, { rejectWithValue }) => {
  try {
    const data = await api.setMode(mode);
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to update mode');
  }
});

export const toggleLastActive = createAsyncThunk('profile/toggleLastActive', async (showLastActive, { rejectWithValue }) => {
  try {
    const data = await api.toggleLastActive(showLastActive);
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to toggle last active');
  }
});

export const submitOnboarding = createAsyncThunk('profile/submitOnboarding', async (formData, { rejectWithValue }) => {
  try {
    const data = await api.submitOnboarding(formData);
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to submit onboarding');
  }
});

const initialState = {
  data: null,
  mode: 'hybrid',
  showLastActive: true,
  loading: false,
  error: null,
};

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload.user;
        if (action.payload.user?.mode) {
          state.mode = action.payload.user.mode;
        }
        if (action.payload.user?.showLastActive !== undefined) {
          state.showLastActive = action.payload.user.showLastActive;
        }
      })
      .addCase(fetchProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.data = action.payload.user;
      })
      .addCase(setMode.fulfilled, (state, action) => {
        state.mode = action.payload.mode;
        if (state.data) {
          state.data.mode = action.payload.mode;
        }
      })
      .addCase(toggleLastActive.fulfilled, (state, action) => {
        state.showLastActive = action.payload.showLastActive;
        if (state.data) {
          state.data.showLastActive = action.payload.showLastActive;
        }
      })
      .addCase(submitOnboarding.fulfilled, (state, action) => {
        state.data = action.payload.user;
      });
  },
});

export default profileSlice.reducer;

