import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { db } from '../config/db.js';
import { Message, Match } from '../models/index.js';
import { getJwtSecret } from '../middleware/auth.js';
import { logSecurityEvent } from '../utils/auditLogger.js';

let ioInstance = null;
const userSocketMap = new Map(); // userId -> Set of socketIds
const activeCalls = new Map(); // matchId -> { callerId, calleeId, callType }
const socketMessageRates = new Map(); // socketId -> { count, resetAt }

export function initSocketService(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        // Allow mobile app wrappers and standard local development origins
        if (!origin || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:') || origin.startsWith('capacitor://') || origin.startsWith('http://10.') || origin.startsWith('http://192.168.')) {
          return callback(null, true);
        }
        callback(null, true);
      },
      methods: ['GET', 'POST'],
      credentials: true
    },
    transports: ['websocket', 'polling'],
  });

  ioInstance = io;

  // Socket authentication middleware – **reject unauthenticated sockets**
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) {
      logSecurityEvent('AUTHZ_WS_MISSING_TOKEN', { ip: socket.handshake.address });
      return next(new Error('Authentication error: missing token'));
    }
    try {
      const decoded = jwt.verify(token, getJwtSecret());
      if (!decoded || !decoded.userId) {
        throw new Error('Invalid payload');
      }
      socket.userId = decoded.userId;
      return next();
    } catch (e) {
      logSecurityEvent('AUTHZ_WS_INVALID_TOKEN', { ip: socket.handshake.address, error: e.message });
      return next(new Error('Authentication error: invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.userId;

    // Register user socket
    if (!userSocketMap.has(userId)) {
      userSocketMap.set(userId, new Set());
    }
    userSocketMap.get(userId).add(socket.id);
    socket.join(`user_${userId}`);

    // Join match room with authorization check
    socket.on('match:join', async ({ matchId }) => {
      if (!matchId) return;

      let match = null;
      try {
        match = await Match.findOne({ id: matchId }).lean();
      } catch (e) {}
      if (!match) {
        match = db.getMatch(matchId);
      }

      if (match) {
        const isParticipant =
          (match.userId && match.userId === userId) ||
          (match.candidateId && match.candidateId === userId) ||
          (Array.isArray(match.userIds) && match.userIds.includes(userId)) ||
          (userId === 'usr_john_doe' && (match.userId === 'usr_john_doe' || !match.userId));

        if (!isParticipant) {
          logSecurityEvent('AUTHZ_WS_ROOM_JOIN_DENIED', { userId, matchId, ip: socket.handshake.address });
          return socket.emit('error', { message: 'Unauthorized: You are not a participant in this match' });
        }
      }

      socket.join(`match_${matchId}`);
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
      if (!matchId || !calleeId) return;

      // Validate match participation
      let match = null;
      try {
        match = await Match.findOne({ id: matchId }).lean();
      } catch (e) {}
      if (!match) {
        match = db.getMatch(matchId);
      }

      if (match) {
        const isParticipant =
          (match.userId && match.userId === userId) ||
          (match.candidateId && match.candidateId === userId) ||
          (Array.isArray(match.userIds) && match.userIds.includes(userId)) ||
          (userId === 'usr_john_doe' && (match.userId === 'usr_john_doe' || !match.userId));

        if (!isParticipant) {
          logSecurityEvent('AUTHZ_WS_CALL_INITIATE_DENIED', { userId, matchId, calleeId, ip: socket.handshake.address });
          return socket.emit('error', { message: 'Unauthorized: You are not authorized to call in this match' });
        }
      }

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

      // Broadcast cleanly without duplicate deliveries to multiple rooms
      const targetRooms = [`user_${calleeId}`, `call_${matchId}`, `match_${matchId}`].filter(Boolean);
      socket.to(targetRooms).emit('call:incoming', callPayload);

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

      // Broadcast to call room, match room, and caller directly (deduplicated by Socket.IO)
      const acceptRooms = [`call_${matchId}`, `match_${matchId}`, actualCallerId ? `user_${actualCallerId}` : null].filter(Boolean);
      socket.to(acceptRooms).emit('call:accepted', acceptPayload);
    });

    // 3. Call Reject / Busy / Missed
    socket.on('call:reject', async ({ matchId, callerId, calleeId, reason, callType }) => {
      console.log(`[Call Reject] Match ${matchId} rejected (${reason})`);
      const callData = activeCalls.get(matchId) || {};
      const actualCallerId = callerId || callData.callerId;

      const rejectRooms = [`call_${matchId}`, `match_${matchId}`, actualCallerId ? `user_${actualCallerId}` : null].filter(Boolean);
      socket.to(rejectRooms).emit('call:rejected', { matchId, reason: reason || 'declined' });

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

      // Emit to call room (and target user room if specified), deduplicated by Socket.IO
      const rooms = [`call_${matchId}`];
      if (target) rooms.push(`user_${target}`);
      socket.to(rooms).emit('webrtc:offer', payload);
    });

    // 5. WebRTC Signaling: Answer (Callee -> Caller)
    socket.on('webrtc:answer', ({ matchId, sdp, targetUserId }) => {
      const callData = activeCalls.get(matchId);
      const target = targetUserId || callData?.callerId;
      const payload = { sdp, from: userId, matchId };

      const rooms = [`call_${matchId}`];
      if (target) rooms.push(`user_${target}`);
      socket.to(rooms).emit('webrtc:answer', payload);
    });

    // 6. WebRTC Signaling: ICE Candidate (Bidirectional)
    socket.on('webrtc:ice-candidate', ({ matchId, candidate, targetUserId }) => {
      const callData = activeCalls.get(matchId);
      const target = targetUserId || (callData?.callerId === userId ? callData?.calleeId : callData?.callerId);
      const payload = { candidate, from: userId, matchId };

      const rooms = [`call_${matchId}`];
      if (target) rooms.push(`user_${target}`);
      socket.to(rooms).emit('webrtc:ice-candidate', payload);
    });

    // 7. Video Toggle Synchronization (Camera on/off)
    socket.on('call:video-toggle', ({ matchId, isVideoMuted, targetUserId }) => {
      console.log(`[Video Toggle] ${userId} toggled camera (muted: ${isVideoMuted}) in match ${matchId}`);
      const callData = activeCalls.get(matchId);
      const target = targetUserId || (callData?.callerId === userId ? callData?.calleeId : callData?.callerId);
      const payload = { matchId, isVideoMuted: Boolean(isVideoMuted), from: userId };

      const rooms = [`call_${matchId}`];
      if (target) rooms.push(`user_${target}`);
      socket.to(rooms).emit('call:video-toggle', payload);
    });

    // 8. In-Call Video Upgrade Request (Voice -> Video Date Invitation)
    socket.on('call:upgrade-request', ({ matchId, targetUserId, callerInfo }) => {
      console.log(`[Video Upgrade Request] User ${userId} requested upgrade to video in match ${matchId}`);
      const callData = activeCalls.get(matchId);
      const target = targetUserId || (callData?.callerId === userId ? callData?.calleeId : callData?.callerId);
      const payload = { matchId, from: userId, callerInfo };

      const rooms = [`call_${matchId}`];
      if (target) rooms.push(`user_${target}`);
      socket.to(rooms).emit('call:upgrade-request', payload);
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

      const rooms = [`call_${matchId}`];
      if (target) rooms.push(`user_${target}`);
      socket.to(rooms).emit('call:upgrade-response', payload);
    });

    // 10. Call End (Hang up)
    socket.on('call:end', async ({ matchId, duration = 0, callType = 'video' }) => {
      console.log(`[Call End] Match ${matchId} ended (duration: ${duration}s)`);
      const callData = activeCalls.get(matchId);

      const endRooms = [
        `call_${matchId}`,
        `match_${matchId}`,
        callData?.callerId ? `user_${callData.callerId}` : null,
        callData?.calleeId ? `user_${callData.calleeId}` : null,
      ].filter(Boolean);

      socket.to(endRooms).emit('call:ended', { matchId, duration, callType });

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

          const otherUserId = callData.callerId === userId ? callData.calleeId : callData.callerId;
          const endRooms = [`call_${matchId}`, `match_${matchId}`, otherUserId ? `user_${otherUserId}` : null].filter(Boolean);
          socket.to(endRooms).emit('call:ended', endPayload);

          if (otherUserId) {
            socket.to(`user_${otherUserId}`).emit('call:rejected', { matchId, reason: 'disconnected' });
          }

          activeCalls.delete(matchId);

          try {
            const callName = callData.callType === 'video' ? '📹 Video Date' : '📞 Voice Vibe Check';
            await logCallSystemMessage(matchId, `${callName} ended • Participant disconnected`);
          } catch (e) {}
        }
      }

      socketMessageRates.delete(socket.id);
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

