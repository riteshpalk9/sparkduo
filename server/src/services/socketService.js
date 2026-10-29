import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { db } from '../config/db.js';
import { Message, Match } from '../models/index.js';

const JWT_SECRET = process.env.JWT_SECRET || 'sparkduo_super_secret_jwt_key_2026_dev_prod';

let ioInstance = null;
const userSocketMap = new Map(); // userId -> Set of socketIds
const activeCalls = new Map(); // matchId -> { callerId, calleeId, callType }

export function initSocketService(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
  });

  ioInstance = io;

  // Socket authentication middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        socket.userId = decoded.userId || 'usr_john_doe';
      } catch (e) {
        socket.userId = 'usr_john_doe';
      }
    } else {
      socket.userId = 'usr_john_doe';
    }
    next();
  });

  io.on('connection', (socket) => {
    const userId = socket.userId;

    // Register user socket
    if (!userSocketMap.has(userId)) {
      userSocketMap.set(userId, new Set());
    }
    userSocketMap.get(userId).add(socket.id);
    socket.join(`user_${userId}`);

    // Join match room
    socket.on('match:join', ({ matchId }) => {
      if (matchId) {
        socket.join(`match_${matchId}`);
      }
    });

    socket.on('match:leave', ({ matchId }) => {
      if (matchId) {
        socket.leave(`match_${matchId}`);
      }
    });

    // --- CALL SIGNALING ---

    // 1. Call Initiate (Caller -> Callee)
    socket.on('call:initiate', async (data) => {
      const { matchId, calleeId, callType, callerInfo } = data;
      console.log(`[Call Initiate] ${userId} calling ${calleeId} (${callType}) in match ${matchId}`);

      socket.join(`call_${matchId}`);
      activeCalls.set(matchId, { callerId: userId, calleeId, callType });

      const callPayload = {
        callId: 'call_' + Date.now(),
        matchId,
        callerId: userId,
        calleeId,
        callerInfo: callerInfo || {
          name: 'John Doe',
          photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
          profession: 'Architectural Photographer',
        },
        callType: callType || 'video', // 'video' | 'audio'
        timestamp: new Date().toISOString(),
      };

      // Notify the callee's user room directly
      socket.to(`user_${calleeId}`).emit('call:incoming', callPayload);
      // Also broadcast to call and match rooms
      socket.to(`call_${matchId}`).emit('call:incoming', callPayload);
      socket.to(`match_${matchId}`).emit('call:incoming', callPayload);

      // If the callee is an AI / simulated candidate (e.g. cand_maya, cand_julian, maya, etc.)
      // simulate realistic auto-answer after 2.5 seconds of ringing
      const isSimulated = !calleeId || calleeId.startsWith('cand_') || ['maya', 'julian', 'elena', 'marcus', 'chloe', 'sophia'].includes(calleeId);
      if (isSimulated) {
        setTimeout(() => {
          socket.emit('call:accepted', {
            matchId,
            callId: callPayload.callId,
            calleeId,
            audioOnly: callType === 'audio',
            isCandidateSimulated: true,
          });
        }, 2500);
      }
    });

    // 2. Call Accept (Callee -> Caller)
    socket.on('call:accept', ({ matchId, callId, callerId, audioOnly }) => {
      console.log(`[Call Accept] Match ${matchId} accepted by ${userId} (audioOnly: ${audioOnly})`);
      socket.join(`call_${matchId}`);

      const callData = activeCalls.get(matchId) || {};
      const actualCallerId = callerId || callData.callerId;

      const acceptPayload = {
        matchId,
        callId,
        calleeId: userId,
        callerId: actualCallerId,
        audioOnly: Boolean(audioOnly), // Supports "Pick up without video"
        isCandidateSimulated: false,
      };

      // Broadcast to call room, match room, and caller directly
      socket.to(`call_${matchId}`).emit('call:accepted', acceptPayload);
      socket.to(`match_${matchId}`).emit('call:accepted', acceptPayload);
      if (actualCallerId) {
        socket.to(`user_${actualCallerId}`).emit('call:accepted', acceptPayload);
      }
    });

    // 3. Call Reject / Busy / Missed
    socket.on('call:reject', async ({ matchId, callerId, calleeId, reason, callType }) => {
      console.log(`[Call Reject] Match ${matchId} rejected (${reason})`);
      const callData = activeCalls.get(matchId) || {};
      const actualCallerId = callerId || callData.callerId;

      socket.to(`call_${matchId}`).emit('call:rejected', { matchId, reason: reason || 'declined' });
      socket.to(`match_${matchId}`).emit('call:rejected', { matchId, reason: reason || 'declined' });
      if (actualCallerId) {
        socket.to(`user_${actualCallerId}`).emit('call:rejected', { matchId, reason: reason || 'declined' });
      }

      activeCalls.delete(matchId);

      // Log missed / declined call in chat transcript
      try {
        const text = reason === 'busy' ? `📞 Missed ${callType === 'video' ? 'Video' : 'Voice'} Call` : `📞 Call Declined`;
        await logCallSystemMessage(matchId, text);
      } catch (e) { }
    });

    // 4. WebRTC Signaling: Offer (Caller -> Callee)
    socket.on('webrtc:offer', ({ matchId, sdp, targetUserId }) => {
      const callData = activeCalls.get(matchId);
      const target = targetUserId || callData?.calleeId;
      const payload = { sdp, from: userId, matchId };

      socket.to(`call_${matchId}`).emit('webrtc:offer', payload);
      socket.to(`match_${matchId}`).emit('webrtc:offer', payload);
      if (target) {
        socket.to(`user_${target}`).emit('webrtc:offer', payload);
      }
    });

    // 5. WebRTC Signaling: Answer (Callee -> Caller)
    socket.on('webrtc:answer', ({ matchId, sdp, targetUserId }) => {
      const callData = activeCalls.get(matchId);
      const target = targetUserId || callData?.callerId;
      const payload = { sdp, from: userId, matchId };

      socket.to(`call_${matchId}`).emit('webrtc:answer', payload);
      socket.to(`match_${matchId}`).emit('webrtc:answer', payload);
      if (target) {
        socket.to(`user_${target}`).emit('webrtc:answer', payload);
      }
    });

    // 6. WebRTC Signaling: ICE Candidate (Bidirectional)
    socket.on('webrtc:ice-candidate', ({ matchId, candidate, targetUserId }) => {
      const callData = activeCalls.get(matchId);
      const target = targetUserId || (callData?.callerId === userId ? callData?.calleeId : callData?.callerId);
      const payload = { candidate, from: userId, matchId };

      socket.to(`call_${matchId}`).emit('webrtc:ice-candidate', payload);
      socket.to(`match_${matchId}`).emit('webrtc:ice-candidate', payload);
      if (target) {
        socket.to(`user_${target}`).emit('webrtc:ice-candidate', payload);
      }
    });

    // 7. Video Toggle Synchronization (Camera on/off)
    socket.on('call:video-toggle', ({ matchId, isVideoMuted, targetUserId }) => {
      console.log(`[Video Toggle] ${userId} toggled camera (muted: ${isVideoMuted}) in match ${matchId}`);
      const callData = activeCalls.get(matchId);
      const target = targetUserId || (callData?.callerId === userId ? callData?.calleeId : callData?.callerId);
      const payload = { matchId, isVideoMuted: Boolean(isVideoMuted), from: userId };

      socket.to(`call_${matchId}`).emit('call:video-toggle', payload);
      socket.to(`match_${matchId}`).emit('call:video-toggle', payload);
      if (target) {
        socket.to(`user_${target}`).emit('call:video-toggle', payload);
      }
    });

    // 8. In-Call Video Upgrade Request (Voice -> Video Date Invitation)
    socket.on('call:upgrade-request', ({ matchId, targetUserId, callerInfo }) => {
      console.log(`[Video Upgrade Request] User ${userId} requested upgrade to video in match ${matchId}`);
      const callData = activeCalls.get(matchId);
      const target = targetUserId || (callData?.callerId === userId ? callData?.calleeId : callData?.callerId);
      const payload = { matchId, from: userId, callerInfo };

      socket.to(`call_${matchId}`).emit('call:upgrade-request', payload);
      socket.to(`match_${matchId}`).emit('call:upgrade-request', payload);
      if (target) {
        socket.to(`user_${target}`).emit('call:upgrade-request', payload);
      }
    });

    // 9. In-Call Video Upgrade Response (Partner Accepts or Declines)
    socket.on('call:upgrade-response', ({ matchId, targetUserId, accepted }) => {
      console.log(`[Video Upgrade Response] User ${userId} responded to upgrade (accepted: ${accepted}) in match ${matchId}`);
      const callData = activeCalls.get(matchId);
      if (callData && accepted) {
        callData.callType = 'video';
      }
      const target = targetUserId || (callData?.callerId === userId ? callData?.calleeId : callData?.callerId);
      const payload = { matchId, from: userId, accepted: Boolean(accepted) };

      socket.to(`call_${matchId}`).emit('call:upgrade-response', payload);
      socket.to(`match_${matchId}`).emit('call:upgrade-response', payload);
      if (target) {
        socket.to(`user_${target}`).emit('call:upgrade-response', payload);
      }
    });

    // 10. Call End (Hang up)
    socket.on('call:end', async ({ matchId, duration = 0, callType = 'video' }) => {
      console.log(`[Call End] Match ${matchId} ended (duration: ${duration}s)`);
      const callData = activeCalls.get(matchId);

      socket.to(`call_${matchId}`).emit('call:ended', { matchId, duration, callType });
      socket.to(`match_${matchId}`).emit('call:ended', { matchId, duration, callType });
      if (callData) {
        if (callData.callerId) socket.to(`user_${callData.callerId}`).emit('call:ended', { matchId, duration, callType });
        if (callData.calleeId) socket.to(`user_${callData.calleeId}`).emit('call:ended', { matchId, duration, callType });
      }

      activeCalls.delete(matchId);

      // Log call duration in chat transcript
      try {
        const minutes = Math.floor(duration / 60);
        const seconds = duration % 60;
        const timeStr = minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
        const callName = callType === 'video' ? '📹 Video Date' : '📞 Voice Vibe Check';
        const text = `${callName} ended • ${timeStr}`;
        await logCallSystemMessage(matchId, text);
      } catch (e) { }
    });

    // Clean up on disconnect
    socket.on('disconnect', async () => {
      console.log(`[Socket Disconnect] User socket disconnected: ${userId} (${socket.id})`);

      // If this user was part of an active or incoming call, terminate the call for the other participant
      for (const [matchId, callData] of activeCalls.entries()) {
        if (callData.callerId === userId || callData.calleeId === userId) {
          console.log(`[Call Terminated] User ${userId} closed tab/disconnected during call in match ${matchId}`);
          
          const endPayload = {
            matchId,
            duration: 0,
            callType: callData.callType,
            reason: 'disconnected',
          };

          socket.to(`call_${matchId}`).emit('call:ended', endPayload);
          socket.to(`match_${matchId}`).emit('call:ended', endPayload);
          
          const otherUserId = callData.callerId === userId ? callData.calleeId : callData.callerId;
          if (otherUserId) {
            socket.to(`user_${otherUserId}`).emit('call:ended', endPayload);
            socket.to(`user_${otherUserId}`).emit('call:rejected', { matchId, reason: 'disconnected' });
          }

          activeCalls.delete(matchId);

          try {
            const callName = callData.callType === 'video' ? '📹 Video Date' : '📞 Voice Vibe Check';
            await logCallSystemMessage(matchId, `${callName} ended • Participant disconnected`);
          } catch (e) {}
        }
      }

      if (userSocketMap.has(userId)) {
        userSocketMap.get(userId).delete(socket.id);
        if (userSocketMap.get(userId).size === 0) {
          userSocketMap.delete(userId);
        }
      }
    });
  });

  return io;
}

// Helper to record call events directly into the chat transcript
async function logCallSystemMessage(matchId, text) {
  if (!matchId || !text) return;

  const msgData = {
    id: 'msg_' + Date.now(),
    matchId,
    sender: 'system',
    text,
    timestamp: new Date().toISOString(),
    reactions: {},
    read: true,
  };

  try {
    await Message.create(msgData);
  } catch (e) {
    db.addMessage(matchId, msgData);
  }

  // Notify any active chat windows
  if (ioInstance) {
    ioInstance.to(`match_${matchId}`).emit('chat:system_message', msgData);
  }
}

export function getIO() {
  return ioInstance;
}

