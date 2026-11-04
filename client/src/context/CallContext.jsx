// Stub CallContext – future‑proof placeholder
import React, { createContext, useContext } from 'react';

// Default (no‑op) values covering all fields used by call UI components
const defaultContext = {
  // Call state
  callState: null,
  callType: null,
  callerData: null,
  previewStream: null,
  acceptCall: () => {},
  rejectCall: () => {},
  // Call details
  currentUser: null,
  activeCandidate: null,
  localStream: null,
  remoteStream: null,
  isMicMuted: false,
  isVideoMuted: false,
  isRemoteVideoOff: false,
  isFrontCamera: false,
  callDuration: 0,
  connectionStatus: '',
  isSimulatedPeer: false,
  videoUpgradeRequest: null,
  isWaitingForUpgradeResponse: false,
  upgradeStatusMessage: '',
  respondToVideoUpgrade: () => {},
  endCall: () => {},
  toggleMute: () => {},
  toggleVideo: () => {},
  flipCamera: () => {},
};

export const CallContext = createContext(defaultContext);
export const CallProvider = ({ children }) => (
  <CallContext.Provider value={defaultContext}>{children}</CallContext.Provider>
);
export const useCall = () => useContext(CallContext);

// Preserve ICEBREAKER_PROMPTS used elsewhere
export const ICEBREAKER_PROMPTS = [
  "What slow morning ritual grounds you the most?",
  "What creative work or passion project makes you lose track of time?",
  "Coffee shop sanctuary or outdoor hike at golden hour?",
  "What made you laugh or smile this week?",
  "What was the best meal or hidden spot you discovered recently in the city?",
  "Vinyl records, curated playlists, or quiet natural acoustics?",
  "What's one thing you're genuinely looking forward to this month?",
];
