import { io } from 'socket.io-client';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ── Socket URL ──
const getSocketUrl = () => process.env.EXPO_PUBLIC_SOCKET_URL || 'https://drink-buddy-b.onrender.com';

class SocketService {
  constructor() {
    this.socket = null;
    this.listeners = new Map();
    this.connected = false;
  }

  async connect() {
    if (this.socket?.connected) {
      // Remove all existing listeners to prevent duplicates
      this.socket.removeAllListeners();
    }

    try {
      const token = await AsyncStorage.getItem('drinkbuddy_token');
      if (!token) return;

      // Disconnect existing socket if any
      if (this.socket) {
        this.socket.disconnect();
        this.socket = null;
      }

      this.socket = io(getSocketUrl(), {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: 20000,
      });

      this.socket.on('connect', () => {
        console.log('[Socket] Connected:', this.socket.id);
        this.connected = true;
        this._emit('connectionChange', true);
      });

      this.socket.on('disconnect', (reason) => {
        console.log('[Socket] Disconnected:', reason);
        this.connected = false;
        this._emit('connectionChange', false);
      });

      this.socket.on('connect_error', (err) => {
        console.warn('[Socket] Connection error:', err.message);
        this.connected = false;
      });

      // ── Chat events ──
      this.socket.on('chat:receive', (message) => this._emit('chatReceive', message));
      this.socket.on('chat:typing', (data) => this._emit('chatTyping', data));
      this.socket.on('chat:read', (data) => this._emit('chatRead', data));
      this.socket.on('group:typing', (data) => this._emit('groupTyping', data));
      this.socket.on('group:message', (data) => this._emit('group:message', data));
      this.socket.on('group:created', (data) => this._emit('group:created', data));
      this.socket.on('chat:edited', (data) => this._emit('chatEdited', data));
      this.socket.on('chat:deleted', (data) => this._emit('chatDeleted', data));
      this.socket.on('chat:pinned', (data) => this._emit('chatPinned', data));
      this.socket.on('chat:reaction', (data) => this._emit('chatReaction', data));

      // ── Call events ──
      this.socket.on('call:incoming', (data) => this._emit('callIncoming', data));
      this.socket.on('call:delivered', (data) => this._emit('callDelivered', data));
      this.socket.on('call:accepted', (data) => this._emit('callAccepted', data));
      this.socket.on('call:declined', (data) => this._emit('callDeclined', data));
      this.socket.on('call:ended', (data) => this._emit('callEnded', data));
      this.socket.on('call:missed', (data) => this._emit('callMissed', data));
      this.socket.on('call:offer', (data) => this._emit('callOffer', data));
      this.socket.on('call:answer', (data) => this._emit('callAnswer', data));
      this.socket.on('call:ice-candidate', (data) => this._emit('callIceCandidate', data));
      this.socket.on('call:toggle-media', (data) => this._emit('callToggleMedia', data));

      // ── Online status ──
      this.socket.on('user:online-status', (data) => this._emit('onlineStatus', data));

      // ── Notification events ──
      this.socket.on('notification', (data) => this._emit('notification', data));

      // ── Room events ──
      this.socket.on('room:user-joined', (data) => this._emit('roomUserJoined', data));
      this.socket.on('room:user-left', (data) => this._emit('roomUserLeft', data));
      this.socket.on('room:chat-message', (data) => this._emit('roomChatMessage', data));
      this.socket.on('room:cheers', (data) => this._emit('roomCheers', data));
      this.socket.on('room:drink-updated', (data) => this._emit('roomDrinkUpdated', data));
      this.socket.on('room:session-changed', (data) => this._emit('roomSessionChanged', data));
      this.socket.on('room:safety-alert', (data) => this._emit('roomSafetyAlert', data));

    } catch (err) {
      console.error('[Socket] Setup error:', err);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;
    }
  }

  // ── Chat methods ──
  sendMessage(data, callback) {
    this.socket?.emit('chat:send', data, callback);
  }

  markRead(friendId) {
    this.socket?.emit('chat:read', { friendId });
  }

  editMessage(messageId, content, callback) {
    this.socket?.emit('chat:edit', { messageId, content }, callback);
  }

  deleteMessage(messageId, callback) {
    this.socket?.emit('chat:delete', { messageId }, callback);
  }

  // ── Chat typing indicator ──
  sendTyping(recipientId, isTyping) {
    if (!this.socket?.connected || !recipientId) return;
    this.socket.emit('chat:typing', { recipientId, isTyping: !!isTyping });
  }

  // ── Group typing indicator ──
  sendGroupTyping(groupId, isTyping, name) {
    if (!this.socket?.connected || !groupId) return;
    this.socket.emit('group:typing', { groupId, isTyping: !!isTyping, name });
  }

  // ── Call methods ──
  initiateCall(receiverId, type, callback) {
    if (!this.socket?.connected) {
      console.log('[Socket] Not connected, cannot initiate call');
      callback?.({ error: 'Not connected to server' });
      return;
    }
    console.log('[Socket] Initiating call to', receiverId, type);
    let responded = false;
    this.socket.emit('call:initiate', { receiverId, type }, (res) => {
      if (responded) return; // Prevent double callback
      responded = true;
      console.log('[Socket] Call initiate response:', JSON.stringify(res));
      callback?.(res);
    });
    // Timeout fallback — only if server never responds
    setTimeout(() => {
      if (responded) return;
      responded = true;
      callback?.({ error: 'Call timed out. Please try again.' });
    }, 15000);
  }

  acceptCall(callId, callback) {
    if (!this.socket?.connected) {
      callback?.({ error: 'Not connected' });
      return;
    }
    this.socket.emit('call:accept', { callId }, callback);
  }

  declineCall(callId, callback) {
    this.socket?.emit('call:decline', { callId }, callback);
  }

  endCall(callId, callback) {
    this.socket?.emit('call:end', { callId }, callback);
  }

  sendOffer(callId, receiverId, offer) {
    this.socket?.emit('call:offer', { callId, receiverId, offer });
  }

  sendAnswer(callId, callerId, answer) {
    this.socket?.emit('call:answer', { callId, callerId, answer });
  }

  sendIceCandidate(callId, targetUserId, candidate) {
    this.socket?.emit('call:ice-candidate', { callId, targetUserId, candidate });
  }

  toggleMedia(callId, targetUserId, mediaType, enabled) {
    this.socket?.emit('call:toggle-media', { callId, targetUserId, mediaType, enabled });
  }

  // ── Room methods ──
  joinRoom(roomId) {
    this.socket?.emit('room:join', { roomId });
  }

  leaveRoom(roomId) {
    this.socket?.emit('room:leave', { roomId });
  }

  sendRoomChat(roomId, message, type = 'text') {
    this.socket?.emit('room:chat', { roomId, message, type });
  }

  sendRoomCheers(roomId, emoji) {
    this.socket?.emit('room:cheers', { roomId, emoji });
  }

  sendRoomDrinkUpdate(roomId, drinkSelection) {
    this.socket?.emit('room:drink-update', { roomId, drinkSelection });
  }

  sendRoomSessionUpdate(roomId, status) {
    this.socket?.emit('room:session-update', { roomId, status });
  }

  sendRoomSafetyWarning(roomId, targetUserId, type) {
    this.socket?.emit('room:safety-warning', { roomId, targetUserId, type });
  }

  // ── Event listener system ──
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);
    return () => this.off(event, callback);
  }

  off(event, callback) {
    this.listeners.get(event)?.delete(callback);
  }

  _emit(event, data) {
    this.listeners.get(event)?.forEach(cb => {
      try { cb(data); } catch (e) { console.warn('[Socket] Listener error:', e); }
    });
  }
}

const socketService = new SocketService();
export default socketService;
