import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../services/api.js';

export const fetchCandidates = createAsyncThunk('candidates/fetchCandidates', async (_, { rejectWithValue }) => {
  try {
    const data = await api.getCandidates();
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to fetch candidates');
  }
});

export const recordSwipe = createAsyncThunk('candidates/recordSwipe', async ({ candidateId, action }, { rejectWithValue }) => {
  try {
    const data = await api.recordSwipe(candidateId, action);
    return { candidateId, action, ...data };
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to record swipe');
  }
});

const initialState = {
  items: [],
  currentIndex: 0,
  calibration: {
    progress: 0,
    swipesCount: 0,
    isUnlocked: false,
  },
  loading: false,
  error: null,
};

const candidatesSlice = createSlice({
  name: 'candidates',
  initialState,
  reducers: {
    nextCandidate(state) {
      if (state.currentIndex < state.items.length - 1) {
        state.currentIndex += 1;
      }
    },
    resetDeck(state) {
      state.currentIndex = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCandidates.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCandidates.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.candidates || [];
        if (action.payload.calibration) {
          state.calibration = action.payload.calibration;
        }
      })
      .addCase(fetchCandidates.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(recordSwipe.fulfilled, (state, action) => {
        if (action.payload.calibration) {
          state.calibration = action.payload.calibration;
        }
        if (state.currentIndex < state.items.length - 1) {
          state.currentIndex += 1;
        }
      });
  },
});

export const { nextCandidate, resetDeck } = candidatesSlice.actions;
export default candidatesSlice.reducer;

