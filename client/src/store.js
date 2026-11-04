// Redux Toolkit store configuration for SparkDuo

import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice.js';
import candidatesReducer from './slices/candidatesSlice.js';
import matchesReducer from './slices/matchesSlice.js';
import duoReducer from './slices/duoSlice.js';
import datesReducer from './slices/datesSlice.js';
import profileReducer from './slices/profileSlice.js';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    candidates: candidatesReducer,
    matches: matchesReducer,
    duo: duoReducer,
    dates: datesReducer,
    profile: profileReducer,
  },
});

export default store;
