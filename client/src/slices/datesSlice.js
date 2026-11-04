import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../services/api.js';

export const fetchDateActivities = createAsyncThunk('dates/fetchDateActivities', async (matchId, { rejectWithValue }) => {
  try {
    const data = await api.getDateActivities(matchId);
    return { matchId, ...data };
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to fetch date activities');
  }
});

export const submitDateRankings = createAsyncThunk('dates/submitDateRankings', async ({ matchId, rankedActivityIds }, { rejectWithValue }) => {
  try {
    const data = await api.submitDateRankings(matchId, rankedActivityIds);
    return { matchId, ...data };
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to submit rankings');
  }
});

export const fetchDateVenues = createAsyncThunk('dates/fetchDateVenues', async (matchId, { rejectWithValue }) => {
  try {
    const data = await api.getDateVenues(matchId);
    return { matchId, ...data };
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to fetch venues');
  }
});

export const scheduleDate = createAsyncThunk('dates/scheduleDate', async ({ matchId, dateDetails }, { rejectWithValue }) => {
  try {
    const data = await api.scheduleDate(matchId, dateDetails);
    return { matchId, ...data };
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to schedule date');
  }
});

const initialState = {
  activities: {},
  rankings: {},
  venues: {},
  invites: {},
  loading: false,
  error: null,
};

const datesSlice = createSlice({
  name: 'dates',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDateActivities.fulfilled, (state, action) => {
        const { matchId, activities, savedRanking } = action.payload;
        state.activities[matchId] = activities || [];
        if (savedRanking) {
          state.rankings[matchId] = savedRanking;
        }
      })
      .addCase(submitDateRankings.fulfilled, (state, action) => {
        const { matchId, result } = action.payload;
        if (result) {
          state.rankings[matchId] = result;
        }
      })
      .addCase(fetchDateVenues.fulfilled, (state, action) => {
        const { matchId, venues, activeInvite } = action.payload;
        state.venues[matchId] = venues || [];
        if (activeInvite) {
          state.invites[matchId] = activeInvite;
        }
      })
      .addCase(scheduleDate.fulfilled, (state, action) => {
        const { matchId, invite } = action.payload;
        if (invite) {
          state.invites[matchId] = invite;
        }
      });
  },
});

export default datesSlice.reducer;

