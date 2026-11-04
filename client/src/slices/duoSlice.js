import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../services/api.js';

export const fetchDuoDrop = createAsyncThunk('duo/fetchDuoDrop', async (_, { rejectWithValue }) => {
  try {
    const data = await api.getDuoDrop();
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to fetch Duo drop');
  }
});

export const selectDuoCandidate = createAsyncThunk('duo/selectDuoCandidate', async (candidateId, { rejectWithValue }) => {
  try {
    const data = await api.selectDuoCandidate(candidateId);
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to select Duo candidate');
  }
});

export const fetchTraitMath = createAsyncThunk('duo/fetchTraitMath', async (candidateId, { rejectWithValue }) => {
  try {
    const data = await api.getTraitMath(candidateId);
    return { candidateId, ...data };
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to fetch trait math');
  }
});

const initialState = {
  currentDrop: null,
  traitMath: {},
  loading: false,
  error: null,
};

const duoSlice = createSlice({
  name: 'duo',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDuoDrop.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDuoDrop.fulfilled, (state, action) => {
        state.loading = false;
        state.currentDrop = action.payload.drop;
      })
      .addCase(fetchDuoDrop.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(selectDuoCandidate.fulfilled, (state, action) => {
        if (action.payload.drop) {
          state.currentDrop = action.payload.drop;
        }
      })
      .addCase(fetchTraitMath.fulfilled, (state, action) => {
        state.traitMath[action.payload.candidateId] = action.payload;
      });
  },
});

export default duoSlice.reducer;

