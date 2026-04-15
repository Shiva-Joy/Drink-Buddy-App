// Dynamic import — react-native-webrtc only works in native builds, not Expo Go
let RTCPeerConnection, RTCSessionDescription, RTCIceCandidate, mediaDevices;
try {
  const webrtc = require('react-native-webrtc');
  RTCPeerConnection = webrtc.RTCPeerConnection;
  RTCSessionDescription = webrtc.RTCSessionDescription;
  RTCIceCandidate = webrtc.RTCIceCandidate;
  mediaDevices = webrtc.mediaDevices;
  if (webrtc.RTCPeerConnection) console.log('[WebRTC] Module loaded');
} catch {
  console.log('[WebRTC] react-native-webrtc not available (Expo Go)');
}

import { PermissionsAndroid, Platform } from 'react-native';
import socketService from './socket';

// Import InCallManager for audio routing (if available)
let InCallManager = null;
try {
  InCallManager = require('react-native-incall-manager').default;
} catch { /* optional */ }

// ── STUN + free public TURN (Metered.ca open relay) ──
// STUN handles most cases; TURN is the fallback for strict NAT / firewalls.
const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.relay.metered.ca:80' },
    {
      urls: 'turn:openrelay.metered.ca:80',
      username: 'openrelayproject',
      credential: 'openrelayproject',
    },
    {
      urls: 'turn:openrelay.metered.ca:443',
      username: 'openrelayproject',
      credential: 'openrelayproject',
    },
    {
      urls: 'turn:openrelay.metered.ca:443?transport=tcp',
      username: 'openrelayproject',
      credential: 'openrelayproject',
    },
  ],
  iceCandidatePoolSize: 10,
};

// ── Request camera + mic permissions on Android (iOS handles via Info.plist automatically) ──
async function requestAndroidPermissions(needsVideo) {
  if (Platform.OS !== 'android' || !PermissionsAndroid) return true;
  try {
    const perms = [PermissionsAndroid.PERMISSIONS.RECORD_AUDIO];
    if (needsVideo) perms.push(PermissionsAndroid.PERMISSIONS.CAMERA);
    const results = await PermissionsAndroid.requestMultiple(perms);
    const micOk = results[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] === 'granted';
    const camOk = !needsVideo || results[PermissionsAndroid.PERMISSIONS.CAMERA] === 'granted';
    if (!micOk) console.warn('[WebRTC] Microphone permission denied');
    if (needsVideo && !camOk) console.warn('[WebRTC] Camera permission denied');
    return micOk && camOk;
  } catch (err) {
    console.warn('[WebRTC] Permission request failed:', err?.message);
    return false;
  }
}

class WebRTCService {
  constructor() {
    this.peerConnection = null;
    this.localStream = null;
    this.remoteStream = null;
    this.callId = null;
    this.targetUserId = null;
    this.onRemoteStream = null;
    this.onLocalStream = null;
    this.onCallEnded = null;
    this.onConnectionStateChange = null;
    this.iceCandidateQueue = [];
  }

  // ── Get user media (camera + mic) with permission check ──
  async getMedia(type = 'voice') {
    if (!mediaDevices) {
      throw new Error('WebRTC not available. Use a development build, not Expo Go.');
    }

    // Request Android permissions first (iOS handles via plist)
    const needsVideo = type === 'video';
    const granted = await requestAndroidPermissions(needsVideo);
    if (!granted) {
      throw new Error(needsVideo
        ? 'Camera and microphone permissions are required for video calls.'
        : 'Microphone permission is required for voice calls.');
    }

    try {
      const constraints = {
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: needsVideo ? {
          facingMode: 'user',
          width: { ideal: 640, max: 1280 },
          height: { ideal: 480, max: 720 },
          frameRate: { ideal: 24, max: 30 },
        } : false,
      };
      this.localStream = await mediaDevices.getUserMedia(constraints);
      console.log('[WebRTC] Got local stream:', type,
        '| audio:', this.localStream.getAudioTracks().length,
        '| video:', this.localStream.getVideoTracks().length);

      // Ensure tracks are enabled
      this.localStream.getAudioTracks().forEach(t => { t.enabled = true; });
      this.localStream.getVideoTracks().forEach(t => { t.enabled = true; });

      this.onLocalStream?.(this.localStream);
      return this.localStream;
    } catch (err) {
      console.error('[WebRTC] getUserMedia error:', err?.message || err);
      // Convert to a more user-friendly error
      const msg = (err?.message || '').toLowerCase();
      if (msg.includes('permission') || msg.includes('denied')) {
        throw new Error(needsVideo
          ? 'Camera/microphone access denied. Please enable in settings.'
          : 'Microphone access denied. Please enable in settings.');
      }
      if (msg.includes('not found') || msg.includes('notfound')) {
        throw new Error('Camera or microphone not found on this device.');
      }
      throw err;
    }
  }

  // ── Create peer connection ──
  createPeerConnection() {
    if (this.peerConnection) {
      this.peerConnection.close();
    }

    this.peerConnection = new RTCPeerConnection(ICE_SERVERS);

    // Add local stream tracks to peer connection
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        console.log('[WebRTC] Adding track to peer connection:', track.kind, track.id);
        this.peerConnection.addTrack(track, this.localStream);
      });
    }

    // Handle remote stream
    this.peerConnection.ontrack = (event) => {
      console.log('[WebRTC] Remote track received:', event.track.kind);
      if (event.streams && event.streams[0]) {
        this.remoteStream = event.streams[0];
        console.log('[WebRTC] Remote stream tracks:', this.remoteStream.getTracks().length);
        
        // Ensure remote audio tracks are enabled and playing
        this.remoteStream.getAudioTracks().forEach(track => {
          track.enabled = true;
          console.log('[WebRTC] Remote audio track enabled:', track.id, 'readyState:', track.readyState);
        });
        
        this.onRemoteStream?.(this.remoteStream);
      }
    };

    // Handle ICE candidates
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate && this.callId && this.targetUserId) {
        console.log('[WebRTC] Sending ICE candidate');
        socketService.sendIceCandidate(this.callId, this.targetUserId, event.candidate);
      }
    };

    // Connection state changes
    this.peerConnection.oniceconnectionstatechange = () => {
      const state = this.peerConnection?.iceConnectionState;
      console.log('[WebRTC] ICE state:', state);
      this.onConnectionStateChange?.(state);

      if (state === 'connected') {
        console.log('[WebRTC] Connection established - checking audio');
        // Log audio track states when connected
        if (this.localStream) {
          this.localStream.getAudioTracks().forEach(track => {
            console.log('[WebRTC] Local audio:', track.enabled, track.readyState);
          });
        }
        if (this.remoteStream) {
          this.remoteStream.getAudioTracks().forEach(track => {
            console.log('[WebRTC] Remote audio:', track.enabled, track.readyState);
          });
        }
      }

      if (state === 'disconnected' || state === 'failed' || state === 'closed') {
        this.onCallEnded?.('disconnected');
      }
    };

    // Process queued ICE candidates
    this.iceCandidateQueue.forEach(candidate => {
      this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate)).catch(console.warn);
    });
    this.iceCandidateQueue = [];

    console.log('[WebRTC] Peer connection created');
    return this.peerConnection;
  }

  // ── Start outgoing call ──
  async startCall(callId, targetUserId, type = 'voice') {
    this.callId = callId;
    this.targetUserId = targetUserId;

    // Start audio routing
    if (InCallManager) {
      InCallManager.start({ media: type === 'video' ? 'video' : 'audio' });
      InCallManager.setForceSpeakerphoneOn(type === 'video'); // Speaker on for video calls
      console.log('[WebRTC] InCallManager started');
    }

    await this.getMedia(type);
    this.createPeerConnection();

    // Create and send offer
    const offer = await this.peerConnection.createOffer({
      offerToReceiveAudio: true,
      offerToReceiveVideo: type === 'video',
    });
    await this.peerConnection.setLocalDescription(offer);

    console.log('[WebRTC] Sending offer');
    socketService.sendOffer(callId, targetUserId, offer);
  }

  // ── Accept incoming call ──
  async acceptCall(callId, callerId, type = 'voice', offer) {
    this.callId = callId;
    this.targetUserId = callerId;

    // Start audio routing
    if (InCallManager) {
      InCallManager.start({ media: type === 'video' ? 'video' : 'audio' });
      InCallManager.setForceSpeakerphoneOn(type === 'video'); // Speaker on for video calls
      console.log('[WebRTC] InCallManager started');
    }

    await this.getMedia(type);
    this.createPeerConnection();

    // Set remote offer
    await this.peerConnection.setRemoteDescription(new RTCSessionDescription(offer));

    // Create and send answer
    const answer = await this.peerConnection.createAnswer();
    await this.peerConnection.setLocalDescription(answer);

    console.log('[WebRTC] Sending answer');
    socketService.sendAnswer(callId, callerId, answer);
  }

  // ── Handle incoming answer ──
  async handleAnswer(answer) {
    if (!this.peerConnection) return;
    try {
      await this.peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
      console.log('[WebRTC] Remote description set (answer)');
    } catch (err) {
      console.error('[WebRTC] setRemoteDescription error:', err);
    }
  }

  // ── Handle incoming ICE candidate ──
  async handleIceCandidate(candidate) {
    if (!this.peerConnection || !this.peerConnection.remoteDescription) {
      // Queue if remote description not yet set
      this.iceCandidateQueue.push(candidate);
      return;
    }
    try {
      await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (err) {
      console.warn('[WebRTC] addIceCandidate error:', err);
    }
  }

  // ── Toggle mute ──
  toggleMute() {
    if (!this.localStream) return false;
    const audioTrack = this.localStream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      if (this.callId && this.targetUserId) {
        socketService.toggleMedia(this.callId, this.targetUserId, 'audio', audioTrack.enabled);
      }
      return !audioTrack.enabled; // returns true if muted
    }
    return false;
  }

  // ── Toggle camera ──
  toggleCamera() {
    if (!this.localStream) return false;
    const videoTrack = this.localStream.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      if (this.callId && this.targetUserId) {
        socketService.toggleMedia(this.callId, this.targetUserId, 'video', videoTrack.enabled);
      }
      return !videoTrack.enabled; // returns true if camera off
    }
    return false;
  }

  // ── Switch camera (front/back) ──
  async switchCamera() {
    if (!this.localStream) return;
    const videoTrack = this.localStream.getVideoTracks()[0];
    if (videoTrack && videoTrack._switchCamera) {
      videoTrack._switchCamera();
    }
  }

  // ── Toggle speaker ──
  toggleSpeaker(enabled) {
    if (InCallManager) {
      InCallManager.setForceSpeakerphoneOn(enabled);
      console.log('[WebRTC] Speaker:', enabled ? 'on' : 'off');
      return enabled;
    }
    console.log('[WebRTC] InCallManager not available, speaker control not supported');
    return false;
  }

  // ── End call and cleanup ──
  endCall() {
    console.log('[WebRTC] Ending call');

    // Stop audio routing
    if (InCallManager) {
      InCallManager.stop();
      console.log('[WebRTC] InCallManager stopped');
    }

    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }
    if (this.remoteStream) {
      this.remoteStream.getTracks().forEach(track => track.stop());
      this.remoteStream = null;
    }
    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }

    if (this.callId) {
      socketService.endCall(this.callId);
    }

    this.callId = null;
    this.targetUserId = null;
    this.iceCandidateQueue = [];
  }

  // ── Setup socket listeners for WebRTC signaling ──
  setupListeners(callbacks = {}) {
    const { onOffer, onAnswer, onIceCandidate, onCallEnded, onMediaToggle } = callbacks;

    const unsubs = [];

    unsubs.push(socketService.on('callOffer', async (data) => {
      console.log('[WebRTC] Received offer');
      onOffer?.(data);
    }));

    unsubs.push(socketService.on('callAnswer', async (data) => {
      console.log('[WebRTC] Received answer');
      await this.handleAnswer(data.answer);
      onAnswer?.(data);
    }));

    unsubs.push(socketService.on('callIceCandidate', async (data) => {
      await this.handleIceCandidate(data.candidate);
      onIceCandidate?.(data);
    }));

    unsubs.push(socketService.on('callEnded', (data) => {
      console.log('[WebRTC] Call ended by remote');
      this.endCall();
      onCallEnded?.(data);
    }));

    unsubs.push(socketService.on('callToggleMedia', (data) => {
      onMediaToggle?.(data);
    }));

    return () => unsubs.forEach(u => u?.());
  }
}

export default new WebRTCService();
