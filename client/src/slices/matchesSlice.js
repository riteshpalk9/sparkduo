import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../services/api.js';

export const fetchMatches = createAsyncThunk('matches/fetchMatches', async (_, { rejectWithValue }) => {
  try {
    const data = await api.getMatches();
    return data;
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to fetch matches');
  }
});

export const fetchChatMessages = createAsyncThunk('matches/fetchChatMessages', async (matchId, { rejectWithValue }) => {
  try {
    const data = await api.getChatMessages(matchId);
    return { matchId, ...data };
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to fetch chat messages');
  }
});

export const sendMessage = createAsyncThunk('matches/sendMessage', async ({ matchId, text, senderId }, { rejectWithValue }) => {
  try {
    const data = await api.sendMessage(matchId, text, senderId);
    return { matchId, ...data };
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to send message');
  }
});

export const toggleReaction = createAsyncThunk('matches/toggleReaction', async ({ matchId, messageId, emoji }, { rejectWithValue }) => {
  try {
    const data = await api.toggleReaction(matchId, messageId, emoji);
    return { matchId, messageId, ...data };
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to toggle reaction');
  }
});

export const sendVoiceNote = createAsyncThunk('matches/sendVoiceNote', async ({ matchId, duration, transcript, senderId }, { rejectWithValue }) => {
  try {
    const data = await api.sendVoiceNote(matchId, duration, transcript, senderId);
    return { matchId, ...data };
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to send voice note');
  }
});

export const extendMatchExpiry = createAsyncThunk('matches/extendMatchExpiry', async (matchId, { rejectWithValue }) => {
  try {
    const data = await api.extendMatchExpiry(matchId);
    return { matchId, ...data };
  } catch (err) {
    return rejectWithValue(err.message || 'Failed to extend match');
  }
});

const initialState = {
  items: [],
  activeMatchId: null,
  activeMatch: null,
  messages: {},
  loading: false,
  error: null,
};

const matchesSlice = createSlice({
  name: 'matches',
  initialState,
  reducers: {
    setActiveMatchId(state, action) {
      state.activeMatchId = action.payload;
    },
    addIncomingMessage(state, action) {
      const { matchId, message } = action.payload;
      if (!state.messages[matchId]) {
        state.messages[matchId] = [];
      }
      state.messages[matchId].push(message);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMatches.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMatches.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.matches || [];
      })
      .addCase(fetchMatches.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchChatMessages.fulfilled, (state, action) => {
        const { matchId, match, messages } = action.payload;
        state.messages[matchId] = messages || [];
        if (match) {
          state.activeMatch = match;
        }
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        const { matchId, sentMessage } = action.payload;
        if (sentMessage) {
          if (!state.messages[matchId]) {
            state.messages[matchId] = [];
          }
          state.messages[matchId].push(sentMessage);
        }
      })
      .addCase(sendVoiceNote.fulfilled, (state, action) => {
        const { matchId, voiceMsg } = action.payload;
        if (voiceMsg) {
          if (!state.messages[matchId]) {
            state.messages[matchId] = [];
          }
          state.messages[matchId].push(voiceMsg);
        }
      })
      .addCase(extendMatchExpiry.fulfilled, (state, action) => {
        const { matchId, expiresAt } = action.payload;
        const target = state.items.find((m) => m.id === matchId);
        if (target) {
          target.expiresAt = expiresAt;
          target.extended = true;
        }
      });
  },
});

export const { setActiveMatchId, addIncomingMessage } = matchesSlice.actions;
export default matchesSlice.reducer;

