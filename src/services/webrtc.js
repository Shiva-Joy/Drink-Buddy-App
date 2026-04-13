// Dynamic import — react-native-webrtc only works in native builds, not Expo Go
let RTCPeerConnection, RTCSessionDescription, RTCIceCandidate, mediaDevices;
try {
  const webrtc = require('react-native-webrtc');
  RTCPeerConnection = webrtc.RTCPeerConnection;
  RTCSessionDescription = webrtc.RTCSessionDescription;
  RTCIceCandidate = webrtc.RTCIceCandidate;
  mediaDevices = webrtc.mediaDevices;
} catch {
  console.log('[WebRTC] react-native-webrtc not available (Expo Go)');
}
import socketService from './socket';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },
  ],
};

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

  // ── Get user media (camera + mic) ──
  async getMedia(type = 'voice') {
    try {
      const constraints = {
        audio: true,
        video: type === 'video' ? { facingMode: 'user', width: 640, height: 480 } : false,
      };
      this.localStream = await mediaDevices.getUserMedia(constraints);
      console.log('[WebRTC] Got local stream:', type);
      this.onLocalStream?.(this.localStream);
      return this.localStream;
    } catch (err) {
      console.error('[WebRTC] getUserMedia error:', err);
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
        this.peerConnection.addTrack(track, this.localStream);
      });
    }

    // Handle remote stream
    this.peerConnection.ontrack = (event) => {
      console.log('[WebRTC] Remote track received');
      if (event.streams && event.streams[0]) {
        this.remoteStream = event.streams[0];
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
  // Note: speaker control requires expo-av or native module
  toggleSpeaker(enabled) {
    // This is handled at the UI level for now
    console.log('[WebRTC] Speaker:', enabled ? 'on' : 'off');
  }

  // ── End call and cleanup ──
  endCall() {
    console.log('[WebRTC] Ending call');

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
