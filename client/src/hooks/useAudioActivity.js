import { useState, useEffect, useRef } from 'react';

/**
 * useAudioActivity Hook
 * Analyzes audio streams in real-time using the Web Audio API AnalyserNode.
 * Detects whether the local user and remote partner are currently speaking,
 * and provides normalized volume levels (0-100) for driving fluid wave animations.
 */
export function useAudioActivity({ localStream, remoteStream, isMicMuted, isSimulatedPeer }) {
  const [isLocalSpeaking, setIsLocalSpeaking] = useState(false);
  const [isRemoteSpeaking, setIsRemoteSpeaking] = useState(false);
  const [localLevel, setLocalLevel] = useState(0);
  const [remoteLevel, setRemoteLevel] = useState(0);

  const audioCtxRef = useRef(null);
  const animFrameRef = useRef(null);
  const localLastSpokeRef = useRef(0);
  const remoteLastSpokeRef = useRef(0);

  useEffect(() => {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    let audioCtx = audioCtxRef.current;
    if (!audioCtx || audioCtx.state === 'closed') {
      try {
        audioCtx = new AudioContextClass();
        audioCtxRef.current = audioCtx;
      } catch (e) {
        console.warn('[useAudioActivity] Could not create AudioContext:', e);
        return;
      }
    }

    // Try resuming if suspended
    const resumeContext = () => {
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
    };
    resumeContext();
    window.addEventListener('click', resumeContext, { once: true });
    window.addEventListener('touchstart', resumeContext, { once: true });

    let localSource = null;
    let localAnalyser = null;
    let localData = null;

    let remoteSource = null;
    let remoteAnalyser = null;
    let remoteData = null;

    // 1. Setup Local Stream Analyser (only if unmuted and stream has audio tracks)
    if (localStream && !isMicMuted) {
      const audioTracks = localStream.getAudioTracks().filter((t) => t.readyState === 'live');
      if (audioTracks.length > 0) {
        try {
          localSource = audioCtx.createMediaStreamSource(localStream);
          localAnalyser = audioCtx.createAnalyser();
          localAnalyser.fftSize = 256;
          localAnalyser.smoothingTimeConstant = 0.4;
          localSource.connect(localAnalyser);
          localData = new Uint8Array(localAnalyser.frequencyBinCount);
        } catch (e) {
          console.warn('[useAudioActivity] Local analyser setup:', e);
        }
      }
    }

    // 2. Setup Remote Stream Analyser (only if remote stream has audio tracks)
    if (remoteStream) {
      const audioTracks = remoteStream.getAudioTracks().filter((t) => t.readyState === 'live');
      if (audioTracks.length > 0) {
        try {
          remoteSource = audioCtx.createMediaStreamSource(remoteStream);
          remoteAnalyser = audioCtx.createAnalyser();
          remoteAnalyser.fftSize = 256;
          remoteAnalyser.smoothingTimeConstant = 0.4;
          remoteSource.connect(remoteAnalyser);
          remoteData = new Uint8Array(remoteAnalyser.frequencyBinCount);
        } catch (e) {
          console.warn('[useAudioActivity] Remote analyser setup:', e);
        }
      }
    }

    // Audio sampling loop (runs at ~60fps)
    let isRunning = true;
    const SPEAKING_THRESHOLD = 14; // Out of 255 frequency amplitude
    const HOLD_MS = 380; // Smooth speech pauses

    const sample = () => {
      if (!isRunning) return;
      const now = Date.now();

      // Sample Local Audio
      if (localAnalyser && localData && !isMicMuted) {
        localAnalyser.getByteFrequencyData(localData);
        let sum = 0;
        // Sample middle voice frequency range (human voice ~85Hz - 3.5kHz)
        const bins = Math.min(localData.length, 64);
        for (let i = 2; i < bins; i++) {
          sum += localData[i];
        }
        const avg = bins > 2 ? sum / (bins - 2) : 0;
        const norm = Math.min(100, Math.round((avg / 128) * 100));
        setLocalLevel(norm);

        if (avg > SPEAKING_THRESHOLD) {
          localLastSpokeRef.current = now;
          setIsLocalSpeaking(true);
        } else if (now - localLastSpokeRef.current > HOLD_MS) {
          setIsLocalSpeaking(false);
        }
      } else {
        setIsLocalSpeaking(false);
        setLocalLevel(0);
      }

      // Sample Remote Audio
      if (remoteAnalyser && remoteData) {
        remoteAnalyser.getByteFrequencyData(remoteData);
        let sum = 0;
        const bins = Math.min(remoteData.length, 64);
        for (let i = 2; i < bins; i++) {
          sum += remoteData[i];
        }
        const avg = bins > 2 ? sum / (bins - 2) : 0;
        const norm = Math.min(100, Math.round((avg / 128) * 100));
        setRemoteLevel(norm);

        if (avg > SPEAKING_THRESHOLD) {
          remoteLastSpokeRef.current = now;
          setIsRemoteSpeaking(true);
        } else if (now - remoteLastSpokeRef.current > HOLD_MS) {
          setIsRemoteSpeaking(false);
        }
      } else {
        setIsRemoteSpeaking(false);
        setRemoteLevel(0);
      }

      animFrameRef.current = requestAnimationFrame(sample);
    };

    animFrameRef.current = requestAnimationFrame(sample);

    return () => {
      isRunning = false;
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
      try {
        if (localSource) localSource.disconnect();
        if (localAnalyser) localAnalyser.disconnect();
        if (remoteSource) remoteSource.disconnect();
        if (remoteAnalyser) remoteAnalyser.disconnect();
      } catch (e) {}
    };
  }, [localStream, remoteStream, isMicMuted]);

  return {
    isLocalSpeaking,
    isRemoteSpeaking,
    localLevel,
    remoteLevel,
  };
}
