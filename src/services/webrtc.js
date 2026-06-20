// Dynamic import — react-native-webrtc only works in native builds, not Expo Go
let RTCPeerConnection, RTCSessionDescription, RTCIceCandidate, mediaDevices;

// Detect Expo Go FIRST — react-native-webrtc throws on import there.
let isExpoGo = false;
try {
  const Constants = require('expo-constants').default;
  isExpoGo = Constants?.executionEnvironment === 'storeClient'
    || Constants?.appOwnership === 'expo';
} catch {}

if (!isExpoGo) {
  try {
    const webrtc = require('react-native-webrtc');
    RTCPeerConnection = webrtc.RTCPeerConnection;
    RTCSessionDescription = webrtc.RTCSessionDescription;
    RTCIceCandidate = webrtc.RTCIceCandidate;
    mediaDevices = webrtc.mediaDevices;
    if (webrtc.RTCPeerConnection) console.log('[WebRTC] Module loaded');
  } catch {
    console.log('[WebRTC] react-native-webrtc not available');
  }
} else {
  console.log('[WebRTC] Expo Go detected — calls are not supported. Install the APK.');
}

export const isWebRTCAvailable = () => !!mediaDevices;

import { PermissionsAndroid, Platform } from 'react-native';
import socketService from './socket';

// ── Audio routing — InCallManager (primary) + expo-av (fallback) ──
// react-native-incall-manager sets AudioManager.MODE_IN_COMMUNICATION on Android
// which is required for WebRTC audio to work properly (echo cancellation, correct
// routing, audible volume). expo-av is the iOS fallback / supplement.

let InCallManagerRaw = null;
try {
  InCallManagerRaw = require('react-native-incall-manager').default;
  console.log('[WebRTC] InCallManager loaded:', !!InCallManagerRaw);
} catch (e) { console.warn('[WebRTC] InCallManager not available:', e?.message); }

let ExpoAudio = null;
try { ExpoAudio = require('expo-av').Audio; } catch {}

const ICM = {
  // start: activate VoIP audio session BEFORE accessing mic or speakers
  start: async (opts = {}) => {
    const media = opts.media || 'audio';
    console.log('[WebRTC] ICM.start media=', media);

    // ① InCallManager — the most reliable path on Android
    try {
      if (InCallManagerRaw) {
        InCallManagerRaw.start({ media, auto: false, ringback: '' });
        console.log('[WebRTC] InCallManager.start done');
      }
    } catch (e) { console.warn('[WebRTC] ICM.start ICM:', e?.message); }

    // ② expo-av audio session — critical on iOS, helpful on Android as supplement
    try {
      if (ExpoAudio?.setAudioModeAsync) {
        await ExpoAudio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
          staysActiveInBackground: true,
          shouldDuckAndroid: false,           // don't lower volume for notifications
          playThroughEarpieceAndroid: false,  // default to speaker (user can switch)
          interruptionModeIOS: 1,             // InterruptionModeIOS.DoNotMix
          interruptionModeAndroid: 1,         // InterruptionModeAndroid.DoNotMix
        });
        console.log('[WebRTC] expo-av audio mode set');
      }
    } catch (e) { console.warn('[WebRTC] expo-av setAudioMode:', e?.message); }
  },

  stop: () => {
    console.log('[WebRTC] ICM.stop');
    try { if (InCallManagerRaw) InCallManagerRaw.stop(); } catch (e) { console.warn('[WebRTC] ICM.stop ICM:', e?.message); }
    // Reset expo-av audio session so subsequent playback (music, etc.) works normally
    try {
      if (ExpoAudio?.setAudioModeAsync) {
        ExpoAudio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: false,
          staysActiveInBackground: false,
          shouldDuckAndroid: true,
          playThroughEarpieceAndroid: false,
          interruptionModeIOS: 0,             // InterruptionModeIOS.MixWithOthers
          interruptionModeAndroid: 2,         // InterruptionModeAndroid.DuckOthers
        }).catch(() => {});
      }
    } catch {}
  },

  setForceSpeakerphoneOn: (on) => {
    console.log('[WebRTC] setForceSpeakerphoneOn:', on);
    // InCallManager handles hardware routing on Android
    try {
      if (InCallManagerRaw) {
        InCallManagerRaw.setForceSpeakerphoneOn(!!on);
      }
    } catch (e) { console.warn('[WebRTC] setForceSpeakerphoneOn:', e?.message); }
    // expo-av fallback (affects Android earpiece routing for some OEMs)
    try {
      if (ExpoAudio?.setAudioModeAsync) {
        ExpoAudio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
          staysActiveInBackground: true,
          shouldDuckAndroid: false,
          playThroughEarpieceAndroid: !on,   // true = earpiece, false = speaker
        }).catch(() => {});
      }
    } catch {}
  },
};

// ── STUN + multiple TURN providers (more reliable than a single public relay) ──
// STUN handles ~90% of cases; TURN is the fallback for strict NAT / firewalls.
const ICE_SERVERS = {
  iceServers: [
    // Google STUN — extremely reliable
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },
    // Cloudflare STUN
    { urls: 'stun:stun.cloudflare.com:3478' },
    // Free TURN — multiple providers as fallback
    {
      urls: [
        'turn:openrelay.metered.ca:80',
        'turn:openrelay.metered.ca:443',
        'turn:openrelay.metered.ca:443?transport=tcp',
        'turns:openrelay.metered.ca:443?transport=tcp',
      ],
      username: 'openrelayproject',
      credential: 'openrelayproject',
    },
  ],
  iceCandidatePoolSize: 10,
  iceTransportPolicy: 'all',     // Use both STUN and TURN
  bundlePolicy: 'max-bundle',    // Single transport for all media
  rtcpMuxPolicy: 'require',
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
    this._callType = 'voice';
    this.onRemoteStream = null;
    this.onLocalStream = null;
    this.onCallEnded = null;
    this.onConnectionStateChange = null;
    this.iceCandidateQueue = [];
    this._iceReconnectTimer = null;  // timer for ICE reconnect grace period
  }

  // ── Get user media (camera + mic) with permission check ──
  async getMedia(type = 'voice') {
    if (!mediaDevices) {
      // Friendly message — usually means user is running in Expo Go
      throw new Error('Calls only work in the installed app — not in Expo Go. Install the latest APK to use voice and video calls.');
    }

    // ⚑ Always activate the VoIP audio session BEFORE opening the mic.
    // This is critical when getMedia() is called directly (e.g. pre-warm in
    // handleAccept) rather than from startCall/acceptCall which call ICM.start
    // themselves. Calling start() twice is a harmless no-op for InCallManager.
    await ICM.start({ media: type === 'video' ? 'video' : 'audio' });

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
          // Mono 48kHz — best for voice clarity, lowest CPU + bandwidth
          channelCount: 1,
          sampleRate: 48000,
          sampleSize: 16,
          // Tweaks that some Android implementations honour
          googEchoCancellation: true,
          googNoiseSuppression: true,
          googAutoGainControl: true,
          googHighpassFilter: true,
        },
        video: needsVideo ? {
          facingMode: this.cameraFacing || 'user',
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
        console.log('[WebRTC] Adding track to peer connection:', track.kind, track.id, 'enabled:', track.enabled);
        const sender = this.peerConnection.addTrack(track, this.localStream);
        // Bump audio bitrate for higher voice quality (default ~24kbps)
        if (track.kind === 'audio' && sender?.getParameters && sender?.setParameters) {
          try {
            const params = sender.getParameters() || {};
            params.encodings = (params.encodings && params.encodings.length)
              ? params.encodings.map(e => ({ ...e, maxBitrate: 64000, priority: 'high' }))
              : [{ maxBitrate: 64000, priority: 'high' }];
            sender.setParameters(params).catch(() => {});
          } catch {}
        }
      });
    }

    // Handle remote stream — react-native-webrtc sometimes delivers tracks
    // without `event.streams[0]`, so we accumulate them ourselves.
    this.peerConnection.ontrack = (event) => {
      console.log('[WebRTC] Remote track received:', event.track?.kind, 'streams:', event.streams?.length || 0);

      let stream = event.streams && event.streams[0];
      if (!stream) {
        // Build one if the platform didn't provide it
        const { MediaStream } = require('react-native-webrtc');
        if (!this.remoteStream) {
          this.remoteStream = new MediaStream();
        }
        try { this.remoteStream.addTrack(event.track); } catch {}
        stream = this.remoteStream;
      }

      this.remoteStream = stream;
      stream.getAudioTracks().forEach(t => {
        t.enabled = true;
        console.log('[WebRTC] Remote audio track:', t.id, 'enabled:', t.enabled, 'readyState:', t.readyState);
      });
      stream.getVideoTracks().forEach(t => {
        t.enabled = true;
        console.log('[WebRTC] Remote video track:', t.id, 'enabled:', t.enabled);
      });

      console.log('[WebRTC] Remote stream tracks:', stream.getTracks().length);
      this.onRemoteStream?.(stream);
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

      if (state === 'connected' || state === 'completed') {
        console.log('[WebRTC] ✅ ICE connected — activating audio');

        // Cancel any pending disconnect grace-period timer
        if (this._iceReconnectTimer) { clearTimeout(this._iceReconnectTimer); this._iceReconnectTimer = null; }

        // Re-ensure VoIP audio session is active (some Android OEMs reset it)
        ICM.start({ media: this._callType === 'video' ? 'video' : 'audio' });
        ICM.setForceSpeakerphoneOn(true);

        // Force-enable all tracks (defensive)
        if (this.localStream) {
          this.localStream.getAudioTracks().forEach(t => {
            t.enabled = true;
            console.log('[WebRTC] Local audio track enabled:', t.id, 'readyState:', t.readyState);
          });
        }
        if (this.remoteStream) {
          this.remoteStream.getAudioTracks().forEach(t => {
            t.enabled = true;
            console.log('[WebRTC] Remote audio track enabled:', t.id, 'readyState:', t.readyState);
          });
          // Re-notify UI so RTCView re-binds to the live stream
          this.onRemoteStream?.(this.remoteStream);
        }
      }

      if (state === 'disconnected') {
        // Transient — try ICE restart and give it 6 s to recover.
        console.log('[WebRTC] ICE disconnected — attempting restart, waiting 6 s…');
        if (this._iceReconnectTimer) clearTimeout(this._iceReconnectTimer);
        try { this.peerConnection?.restartIce?.(); } catch {}
        this._iceReconnectTimer = setTimeout(() => {
          const s = this.peerConnection?.iceConnectionState;
          if (s === 'disconnected' || s === 'failed') {
            console.log('[WebRTC] ICE did not recover — ending call');
            this.onCallEnded?.('disconnected');
          }
        }, 6000);
      }

      if (state === 'failed' || state === 'closed') {
        // Terminal — end immediately.
        if (this._iceReconnectTimer) { clearTimeout(this._iceReconnectTimer); this._iceReconnectTimer = null; }
        console.log('[WebRTC] ICE', state, '— ending call');
        this.onCallEnded?.('disconnected');
      }
    };

    // NOTE: do NOT flush iceCandidateQueue here.
    // addIceCandidate fails if remoteDescription is null. We flush from
    // _flushIceQueue() which is called AFTER setRemoteDescription.

    console.log('[WebRTC] Peer connection created');
    return this.peerConnection;
  }

  // Flush queued ICE candidates AFTER remote description is set.
  async _flushIceQueue() {
    if (!this.peerConnection?.remoteDescription) return;
    const queue = this.iceCandidateQueue.slice();
    this.iceCandidateQueue = [];
    for (const c of queue) {
      try { await this.peerConnection.addIceCandidate(new RTCIceCandidate(c)); }
      catch (e) { console.warn('[WebRTC] queued addIceCandidate failed:', e?.message); }
    }
    if (queue.length) console.log('[WebRTC] flushed', queue.length, 'queued ICE candidates');
  }

  // ── Start outgoing call ──
  async startCall(callId, targetUserId, type = 'voice') {
    if (!callId) {
      console.warn('[WebRTC] startCall() called with null callId — aborting');
      return;
    }
    this.callId = callId;
    this.targetUserId = targetUserId;
    this._callType = type;

    // ICM.start is also called inside getMedia(), but calling it here first
    // ensures the audio session is active before any mic access attempt.
    await ICM.start({ media: type === 'video' ? 'video' : 'audio' });

    await this.getMedia(type);
    this.createPeerConnection();

    // Default to SPEAKER for both voice and video — most social-app users
    // don't hold the phone to their ear. User can switch to earpiece via button.
    ICM.setForceSpeakerphoneOn(true);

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
    this._callType = type;

    // ICM.start is also called inside getMedia(), but call it explicitly here
    // too so the audio session is definitely active before peer connection setup.
    await ICM.start({ media: type === 'video' ? 'video' : 'audio' });

    // Reuse pre-warmed media if it exists (from handleAccept), otherwise fetch now
    if (!this.localStream) {
      await this.getMedia(type);
    } else {
      console.log('[WebRTC] reusing pre-warmed local stream');
      // Re-emit the local-stream callback so UI sees it
      this.onLocalStream?.(this.localStream);
      // Ensure all tracks are enabled on the pre-warmed stream
      this.localStream.getAudioTracks().forEach(t => { t.enabled = true; });
      this.localStream.getVideoTracks().forEach(t => { t.enabled = true; });
    }
    this.createPeerConnection();
    // Default to speaker — same reasoning as startCall above
    ICM.setForceSpeakerphoneOn(true);

    // Set remote offer
    await this.peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
    await this._flushIceQueue();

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
      await this._flushIceQueue();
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
  // Three-step strategy:
  //   1. Try the cheap native `_switchCamera()` (works on most devices)
  //   2. If it fails OR the track ends up muted/black → replace the track
  //      via getUserMedia with the opposite facingMode
  //   3. Update peer-connection sender with the fresh track
  async switchCamera() {
    if (!this.localStream) return;
    const videoTrack = this.localStream.getVideoTracks()[0];
    if (!videoTrack) return;

    // Track which side we're on (default 'user' = front)
    this.cameraFacing = this.cameraFacing || 'user';
    const next = this.cameraFacing === 'user' ? 'environment' : 'user';

    // Step 1 — quick native swap
    let cheapSwapWorked = false;
    if (typeof videoTrack._switchCamera === 'function') {
      try { videoTrack._switchCamera(); cheapSwapWorked = true; }
      catch (e) { console.warn('[WebRTC] _switchCamera failed:', e?.message); }
    }

    if (cheapSwapWorked) {
      this.cameraFacing = next;
      console.log('[WebRTC] Switched camera (native) →', next);
      return;
    }

    // Step 2 — fallback: stop old track and acquire a new one with the opposite facingMode
    try {
      console.log('[WebRTC] Replacing video track to switch camera');
      videoTrack.stop();

      const newStream = await mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: next,
          width: { ideal: 640, max: 1280 },
          height: { ideal: 480, max: 720 },
          frameRate: { ideal: 24, max: 30 },
        },
      });
      const newTrack = newStream.getVideoTracks()[0];
      if (!newTrack) throw new Error('No video track in new stream');

      // Replace the track in the local stream so the local PIP refreshes
      this.localStream.removeTrack(videoTrack);
      this.localStream.addTrack(newTrack);

      // Replace it in the peer connection sender so the remote sees it
      const sender = this.peerConnection?.getSenders?.().find(s => s.track && s.track.kind === 'video');
      if (sender && sender.replaceTrack) {
        await sender.replaceTrack(newTrack);
        console.log('[WebRTC] Sender video track replaced');
      }

      // Notify the UI so RTCView re-binds
      this.onLocalStream?.(this.localStream);

      this.cameraFacing = next;
      console.log('[WebRTC] Switched camera (replace) →', next);
    } catch (e) {
      console.warn('[WebRTC] Camera switch fallback failed:', e?.message);
    }
  }

  // ── Toggle speaker ──
  toggleSpeaker(enabled) {
    ICM.setForceSpeakerphoneOn(enabled);
    return enabled;
  }

  // ── Internal cleanup — stops media + peer connection, NO socket emit ──
  // Use this when the REMOTE side ended the call (so we don't ping the backend
  // a second time and cause it to re-emit call:ended back to us).
  _cleanup() {
    // Cancel any pending ICE reconnect timer
    if (this._iceReconnectTimer) {
      clearTimeout(this._iceReconnectTimer);
      this._iceReconnectTimer = null;
    }

    // Stop audio routing (safe no-op if native module unavailable)
    ICM.stop();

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

    this.callId = null;
    this.targetUserId = null;
    this.iceCandidateQueue = [];
  }

  // ── End call — LOCAL user initiated end (emits call:end to server) ──
  endCall() {
    console.log('[WebRTC] Ending call');

    // Emit to backend BEFORE clearing callId
    if (this.callId) {
      socketService.endCall(this.callId);
    }

    this._cleanup();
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
      // Use _cleanup() (not endCall()) so we don't re-emit call:end to the
      // backend — it already knows, and re-emitting would cause it to fire
      // call:ended back at us again (double-dismiss loop).
      this._cleanup();
      onCallEnded?.(data);
    }));

    unsubs.push(socketService.on('callToggleMedia', (data) => {
      onMediaToggle?.(data);
    }));

    return () => unsubs.forEach(u => u?.());
  }
}

export default new WebRTCService();
