import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ── API Base URL ──
const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://drink-buddy-b.onrender.com/api';

const TOKEN_KEY = 'drinkbuddy_token';
const REFRESH_KEY = 'drinkbuddy_refresh';

class ApiService {
  constructor() {
    this.baseUrl = BASE_URL;
    this._sessionExpiredCallback = null;
  }

  /** Register a callback that fires when tokens can't be refreshed (forces re-login). */
  onSessionExpired(cb) {
    this._sessionExpiredCallback = cb;
  }

  _fireSessionExpired() {
    if (this._sessionExpiredCallback) {
      try { this._sessionExpiredCallback(); } catch {}
    }
  }

  // Resolve a possibly-relative image URL into an absolute one.
  // Handles: full http(s) URLs, data: URIs, file:// URIs, and relative paths
  // like "/uploads/foo.jpg" by prefixing the API host.
  resolveImageUrl(uri) {
    if (!uri || typeof uri !== 'string') return null;
    if (uri.startsWith('http://') || uri.startsWith('https://')) return uri;
    if (uri.startsWith('data:') || uri.startsWith('file://')) return uri;
    const host = this.baseUrl.replace(/\/api\/?$/, '');
    return uri.startsWith('/') ? host + uri : host + '/' + uri;
  }

  setBaseUrl(url) {
    this.baseUrl = url;
  }

  async getToken() {
    try {
      return await AsyncStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }

  async getRefreshToken() {
    try {
      return await AsyncStorage.getItem(REFRESH_KEY);
    } catch {
      return null;
    }
  }

  async setTokens(accessToken, refreshToken) {
    try {
      const pairs = [[TOKEN_KEY, accessToken]];
      if (refreshToken) pairs.push([REFRESH_KEY, refreshToken]);
      await AsyncStorage.multiSet(pairs);
    } catch (e) {
      console.warn('Failed to save tokens:', e);
    }
  }

  async clearTokens() {
    try {
      await AsyncStorage.multiRemove([TOKEN_KEY, REFRESH_KEY]);
    } catch (e) {
      console.warn('Failed to clear tokens:', e);
    }
  }

  async request(endpoint, options = {}) {
    const { method = 'GET', body, auth = false, headers = {}, retries = 0 } = options;

    const config = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };

    if (auth) {
      const token = await this.getToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }

    if (body) {
      config.body = JSON.stringify(body);
    }

    try {
      // Timeout after 30 seconds to prevent infinite waiting on slow servers
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);
      config.signal = controller.signal;
      const response = await fetch(`${this.baseUrl}${endpoint}`, config);
      clearTimeout(timeoutId);

      // Render cold-start: 502/503/504 means service is waking up — retry silently
      if ([502, 503, 504].includes(response.status) && retries < 4) {
        const wait = 1500 * (retries + 1); // 1.5s, 3s, 4.5s, 6s
        console.log(`[API] Server warming up (${response.status}) — retry ${retries + 1}/4 in ${wait}ms`);
        await new Promise(r => setTimeout(r, wait));
        return this.request(endpoint, { ...options, retries: retries + 1 });
      }

      let data;
      try {
        data = await response.json();
      } catch {
        // Server returned non-JSON (e.g. HTML error page, 502 gateway)
        throw { status: response.status || 502, message: 'Server unavailable. Please try again.' };
      }

      // Handle 401 by trying to refresh
      if (response.status === 401 && auth) {
        const refreshed = await this.refreshAccessToken();
        if (refreshed) {
          return this.request(endpoint, options);
        }
        // Refresh failed — tokens are invalid; clear them and signal logout
        await this.clearTokens();
        this._fireSessionExpired();
      }

      if (!response.ok) {
        throw {
          status: response.status,
          message: data.message || 'Something went wrong',
          errors: data.errors,
          requiresVerification: data.requiresVerification,
          data: data.data,
        };
      }

      return data;
    } catch (error) {
      // Retry logic for network errors
      if (error && error.status === undefined && retries < 2) {
        console.log(`[API] Retrying request (${retries + 1}/2)...`);
        await new Promise(resolve => setTimeout(resolve, 1000 * (retries + 1)));
        return this.request(endpoint, { ...options, retries: retries + 1 });
      }

      // Cold-start gateway errors thrown from inside try block
      if (error && [502, 503, 504].includes(error.status) && retries < 4) {
        const wait = 1500 * (retries + 1);
        console.log(`[API] Gateway ${error.status} — retry ${retries + 1}/4 in ${wait}ms`);
        await new Promise(r => setTimeout(r, wait));
        return this.request(endpoint, { ...options, retries: retries + 1 });
      }

      if (error && error.status !== undefined) throw error;
      const errMsg = error?.message || '';
      const isTimeout = error?.name === 'AbortError' || errMsg.includes('aborted');
      console.log('API NETWORK ERROR:', isTimeout ? 'TIMEOUT' : errMsg);
      throw { status: 0, message: isTimeout ? 'Server is slow. Please try again.' : `Network error: ${errMsg || 'Cannot connect to server'}` };
    }
  }

  async refreshAccessToken() {
    try {
      const refreshToken = await this.getRefreshToken();
      if (!refreshToken) return false;

      const response = await fetch(`${this.baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) return false;

      const result = await response.json();
      const data = result.data || result;
      if (data.accessToken) {
        await this.setTokens(data.accessToken, data.refreshToken || refreshToken);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  // ===== AUTH ENDPOINTS =====
  // Backend returns: { success, message, data: { user, accessToken, refreshToken } }

  async register({ firstName, lastName, email, password, dateOfBirth }) {
    // Sanitize inputs before sending
    const sanitizedData = {
      firstName: firstName?.trim(),
      lastName: lastName?.trim(),
      email: email?.trim().toLowerCase(),
      password,
      dateOfBirth,
    };
    
    const result = await this.request('/auth/register', {
      method: 'POST',
      body: sanitizedData,
    });

    const data = result.data || result;

    // Backend requires email verification before issuing tokens
    if (data.accessToken) {
      await this.setTokens(data.accessToken, data.refreshToken);
    }

    return {
      ...data,
      message: result.message,
      requiresVerification: data.requiresEmailVerification || !data.accessToken,
    };
  }

  // Called after the Google OAuth deep-link returns access + refresh tokens
  async googleLogin(accessToken, refreshToken) {
    await this.setTokens(accessToken, refreshToken);
    const { user } = await this.getMe();
    return { user, accessToken, refreshToken };
  }

  async login(email, password) {
    const result = await this.request('/auth/login', {
      method: 'POST',
      body: { email, password },
    });

    const data = result.data || result;

    if (data.accessToken) {
      await this.setTokens(data.accessToken, data.refreshToken);
    }

    return {
      user: data.user,
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      message: result.message,
    };
  }

  async verifyEmail(email, code) {
    const result = await this.request('/auth/verify-email', {
      method: 'POST',
      body: { email, token: code },
    });

    const data = result.data || result;
    if (data.accessToken) {
      await this.setTokens(data.accessToken, data.refreshToken);
    }

    return { ...data, message: result.message };
  }

  async resendVerification(email) {
    return this.request('/auth/resend-verification', {
      method: 'POST',
      body: { email },
    });
  }

  async forgotPassword(email) {
    return this.request('/auth/forgot-password', {
      method: 'POST',
      body: { email },
    });
  }

  async resetPassword(email, otp, newPassword) {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: { email, token: otp, newPassword },
    });
  }

  async logout() {
    try {
      const refreshToken = await this.getRefreshToken();
      await this.request('/auth/logout', {
        method: 'POST',
        body: { refreshToken },
        auth: true,
      });
    } catch {
      // Ignore errors on logout
    }
    await this.clearTokens();
  }

  async getMe() {
    const result = await this.request('/auth/me', { auth: true });
    const data = result.data || result;
    // API returns user data directly in data (not data.user)
    const user = data.user || data;
    return { user };
  }

  // ===== USER / PROFILE =====
  async getProfile() {
    const result = await this.request('/user/profile', { auth: true });
    return result.data || result;
  }

  async updateProfile(profileData) {
    const result = await this.request('/user/profile', {
      method: 'PUT',
      body: profileData,
      auth: true,
    });
    return result.data || result;
  }

  async uploadProfileImage(uri) {
    const formData = new FormData();
    if (Platform.OS === 'web') {
      // On web, fetch the blob from the URI and append it
      const response = await fetch(uri);
      const blob = await response.blob();
      formData.append('profileImage', blob, 'profile.jpg');
    } else {
      formData.append('profileImage', { uri, name: 'profile.jpg', type: 'image/jpeg' });
    }
    const token = await this.getToken();
    const res = await fetch(`${this.baseUrl}/profile/upload-image`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    const json = await res.json();
    if (!res.ok) throw { status: res.status, message: json.message || 'Upload failed' };
    return json.data || json;
  }

  async deleteProfileImage() {
    return this.request('/profile/image/profile', { method: 'DELETE', auth: true });
  }

  async getFriends(status) {
    const query = status ? `?status=${status}` : '';
    const result = await this.request(`/user/friends${query}`, { auth: true });
    return result.data || result;
  }

  async sendFriendRequest(userId) {
    const result = await this.request('/user/friends/request', {
      method: 'POST',
      body: { userId },
      auth: true,
    });
    return result.data || result;
  }

  async respondToFriendRequest(userId, action) {
    const result = await this.request('/user/friends/respond', {
      method: 'PUT',
      body: { userId, action },
      auth: true,
    });
    return result.data || result;
  }

  async removeFriend(userId) {
    const result = await this.request(`/user/friends/${userId}`, {
      method: 'DELETE',
      auth: true,
    });
    return result.data || result;
  }

  async searchUsers(query, page = 1, limit = 20) {
    const result = await this.request(`/user/search?q=${encodeURIComponent(query)}&page=${page}&limit=${limit}`, { auth: true });
    return result.data || result;
  }

  // ===== CHAT =====
  async getMessages(friendId) {
    const result = await this.request(`/chat/messages/${friendId}`, { auth: true });
    return result.data || result;
  }

  async uploadChatImage(uri) {
    const token = await this.getToken();
    const formData = new FormData();
    formData.append('chatImage', { uri, name: 'chat_image.jpg', type: 'image/jpeg' });
    const res = await fetch(`${this.baseUrl}/chat/upload-image`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    const json = await res.json();
    if (!res.ok) throw { status: res.status, message: json.message || 'Upload failed' };
    return json.data;
  }

  async uploadChatVideo(uri) {
    const token = await this.getToken();
    const formData = new FormData();
    formData.append('chatVideo', { uri, name: 'chat_video.mp4', type: 'video/mp4' });
    const res = await fetch(`${this.baseUrl}/chat/upload-video`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    const json = await res.json();
    if (!res.ok) throw { status: res.status, message: json.message || 'Upload failed' };
    return json.data;
  }

  async sendChatMessage(recipientId, content, type = 'text', extra = {}) {
    const result = await this.request('/chat/send', {
      method: 'POST',
      body: { recipientId, content, type, ...extra },
      auth: true,
    });
    return result.data || result;
  }

  async editChatMessage(messageId, content) {
    const result = await this.request(`/chat/messages/${messageId}/edit`, {
      method: 'PUT',
      body: { content },
      auth: true,
    });
    return result.data || result;
  }

  async deleteChatMessage(messageId) {
    const result = await this.request(`/chat/messages/${messageId}`, {
      method: 'DELETE',
      auth: true,
    });
    return result.data || result;
  }

  async reactToMessage(messageId, emoji) {
    const result = await this.request(`/chat/messages/${messageId}/react`, {
      method: 'POST',
      body: { emoji },
      auth: true,
    });
    return result?.data || result;
  }

  async pinChatMessage(messageId) {
    const result = await this.request(`/chat/messages/${messageId}/pin`, {
      method: 'POST',
      auth: true,
    });
    return result.data || result;
  }

  async searchChatMessages(friendId, query) {
    const q = encodeURIComponent((query || '').trim());
    const result = await this.request(`/chat/messages/${friendId}/search?q=${q}`, { auth: true });
    return result?.data || result || { messages: [] };
  }

  // ===== GROUPS =====
  async createGroup({ name, description, memberIds, image }) {
    const res = await this.request('/groups', { method: 'POST', body: { name, description, memberIds, image }, auth: true });
    return res?.data?.group || res?.data || res;
  }
  async listGroups() {
    const res = await this.request('/groups', { auth: true });
    return res?.data?.groups || res?.groups || [];
  }
  async getGroup(id) {
    const res = await this.request(`/groups/${id}`, { auth: true });
    return res?.data?.group || res?.data || res;
  }
  async updateGroup(id, payload) {
    const res = await this.request(`/groups/${id}`, { method: 'PUT', body: payload, auth: true });
    return res?.data?.group || res;
  }
  async deleteGroup(id) {
    return this.request(`/groups/${id}`, { method: 'DELETE', auth: true });
  }
  async getGroupMessages(id) {
    const res = await this.request(`/groups/${id}/messages`, { auth: true });
    return res?.data?.messages || res?.messages || [];
  }
  // ===== PUBLIC VENDORS =====
  async listPublicVendors(query = '') {
    const q = query ? `?q=${encodeURIComponent(query)}` : '';
    const result = await this.request(`/public-vendors${q}`);
    return result?.data?.vendors || result?.vendors || [];
  }
  async getPublicVendor(id) {
    const result = await this.request(`/public-vendors/${id}`);
    return result?.data?.vendor || result;
  }

  async sendGroupMessage(id, payload) {
    const res = await this.request(`/groups/${id}/messages`, { method: 'POST', body: payload, auth: true });
    return res?.data?.message || res;
  }

  async getConversations() {
    const result = await this.request('/chat/conversations', { auth: true });
    return result.data || result;
  }

  async markMessagesRead(friendId) {
    const result = await this.request(`/chat/mark-read/${friendId}`, {
      method: 'PUT',
      auth: true,
    });
    return result.data || result;
  }

  async uploadChatVoice(uri, duration) {
    const formData = new FormData();
    formData.append('voice', { uri, name: 'voice.m4a', type: 'audio/m4a' });
    // Backend reads req.body.voiceDuration (not 'duration')
    formData.append('voiceDuration', String(duration || 0));
    const token = await this.getToken();
    const res = await fetch(`${this.baseUrl}/chat/upload-voice`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    const json = await res.json();
    if (!res.ok) throw { status: res.status, message: json?.message || 'Upload failed' };
    return json.data || json;
  }

  // ===== SESSIONS =====
  async startSession({ alcoholType, alcoholName, drinkLimit, sessionName, theme, budget }) {
    const result = await this.request('/sessions/start', {
      method: 'POST',
      body: { alcoholType, alcoholName, drinkLimit, sessionName, theme, budget },
      auth: true,
    });
    return result.data || result;
  }

  async getActiveSession() {
    const result = await this.request('/sessions/active', { auth: true });
    return result.data || result;
  }

  async addDrink(sessionId) {
    const result = await this.request(`/sessions/${sessionId}/add-drink`, {
      method: 'POST',
      auth: true,
    });
    return result.data || result;
  }

  async removeDrink(sessionId) {
    const result = await this.request(`/sessions/${sessionId}/remove-drink`, {
      method: 'POST',
      auth: true,
    });
    return result.data || result;
  }

  async endSession(sessionId) {
    const result = await this.request(`/sessions/${sessionId}/end`, {
      method: 'POST',
      auth: true,
    });
    return result.data || result;
  }

  async finalizeSession(sessionId, data) {
    const result = await this.request(`/sessions/${sessionId}/finalize`, {
      method: 'POST',
      body: data,
      auth: true,
    });
    return result.data || result;
  }

  async editCompletedSession(sessionId, data) {
    const result = await this.request(`/sessions/${sessionId}/edit`, {
      method: 'PUT',
      body: data,
      auth: true,
    });
    return result.data || result;
  }

  async saveSession(sessionData) {
    const result = await this.request('/sessions/save', {
      method: 'POST',
      body: sessionData,
      auth: true,
    });
    return result.data || result;
  }

  async getSessionHistory(page = 1, limit = 10) {
    const result = await this.request(`/sessions/history?page=${page}&limit=${limit}`, {
      auth: true,
    });
    if (__DEV__) console.log('[API] Session history raw:', JSON.stringify({
      hasData: !!result?.data,
      dataLength: result?.data?.length,
      isArray: Array.isArray(result),
      total: result?.pagination?.total,
    }));
    return result.data || result;
  }

  // ===== CHATBOT =====
  async askChatBot(message, conversationHistory = []) {
    const result = await this.request('/chatbot/ask', {
      method: 'POST',
      body: { message, conversationHistory },
      auth: true,
    });
    return result.data || result;
  }

  async deleteSession(sessionId) {
    return this.request(`/sessions/${sessionId}`, {
      method: 'DELETE',
      auth: true,
    });
  }

  // ===== STORIES =====
  async createStory(uri, mediaType, caption = '') {
    const formData = new FormData();
    const ext = mediaType === 'video' ? 'mp4' : 'jpg';
    const mime = mediaType === 'video' ? 'video/mp4' : 'image/jpeg';
    formData.append('media', { uri, name: `story.${ext}`, type: mime });
    formData.append('mediaType', mediaType);
    if (caption) formData.append('caption', caption);
    const token = await this.getToken();
    if (__DEV__) console.log('[Story] Uploading to:', `${this.baseUrl}/stories/create`);
    const res = await fetch(`${this.baseUrl}/stories/create`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    const json = await res.json();
    if (__DEV__) console.log('[Story] Response:', res.status, JSON.stringify(json));
    if (!res.ok || !json.success) {
      throw { status: res.status, message: json.message || 'Story upload failed' };
    }
    return json.data || json;
  }

  async getFriendsStories() {
    const result = await this.request('/stories/friends', { auth: true });
    if (__DEV__) console.log('[Story] Friends stories:', JSON.stringify(result?.data?.length || 0), 'groups');
    return result.data || result;
  }

  async getUserStories(userId) {
    const result = await this.request(`/stories/user/${userId}`, { auth: true });
    return result.data || result;
  }

  async viewStory(userId, storyId) {
    return this.request(`/stories/view/${userId}/${storyId}`, {
      method: 'POST',
      auth: true,
    });
  }

  async deleteStory(storyId) {
    return this.request(`/stories/${storyId}`, {
      method: 'DELETE',
      auth: true,
    });
  }

  // ===== BARS (admin-added venues) =====
  async getAlcoholBrands({ category, search, page = 1, limit = 50 } = {}) {
    let qs = `?page=${page}&limit=${limit}`;
    if (category) qs += `&category=${encodeURIComponent(category)}`;
    if (search)   qs += `&search=${encodeURIComponent(search)}`;
    const result = await this.request(`/alcohol-brands${qs}`, { auth: false });
    return result.data?.brands || [];
  }

  async getBars({ search, type, page = 1, limit = 100 } = {}) {
    let qs = `?page=${page}&limit=${limit}`;
    if (search) qs += `&search=${encodeURIComponent(search)}`;
    if (type)   qs += `&type=${encodeURIComponent(type)}`;
    const result = await this.request(`/bars${qs}`, { auth: false });
    return result.data?.bars || [];
  }

  async getBar(id) {
    const result = await this.request(`/bars/${id}`, { auth: false });
    return result.data?.bar || null;
  }

  // ===== NOTIFICATIONS =====
  async getNotifications(page = 1, limit = 30) {
    const result = await this.request(`/notifications?page=${page}&limit=${limit}`, { auth: true });
    return result.data || result;
  }

  async getUnreadCount() {
    const result = await this.request('/notifications/unread-count', { auth: true });
    if (__DEV__) console.log('[API] Unread count response:', JSON.stringify(result, null, 2));
    // Backend returns { success: true, data: { count } }
    return result.data || result;
  }

  async getNotification(id) {
    const result = await this.request(`/notifications/${id}`, { auth: true });
    return result.data || result;
  }

  async markNotificationRead(id) {
    return this.request(`/notifications/${id}/read`, { method: 'PUT', auth: true });
  }

  async markAllNotificationsRead() {
    return this.request('/notifications/read-all', { method: 'PUT', auth: true });
  }

  async deleteNotification(id) {
    return this.request(`/notifications/${id}`, { method: 'DELETE', auth: true });
  }

  async deleteAllNotifications() {
    return this.request('/notifications/all', { method: 'DELETE', auth: true });
  }

  // ===== HEALTH =====
  async getHealthReport() {
    const result = await this.request('/health/report', { auth: true });
    return result.data || result;
  }

  // ===== FAVORITES =====
  async getFavorites(type) {
    const query = type ? `?type=${type}` : '';
    const result = await this.request(`/favorites${query}`, { auth: true });
    return result.data || result;
  }

  async addFavorite(data) {
    const result = await this.request('/favorites', { method: 'POST', body: data, auth: true });
    return result.data || result;
  }

  async removeFavorite(id) {
    return this.request(`/favorites/${id}`, { method: 'DELETE', auth: true });
  }

  // ===== ROOMS =====
  async uploadRoomCover(uri) {
    const token = await this.getToken();
    const formData = new FormData();
    formData.append('chatImage', { uri, name: 'room_cover.jpg', type: 'image/jpeg' });
    const res = await fetch(`${this.baseUrl}/chat/upload-image`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    const json = await res.json();
    if (!res.ok) throw { status: res.status, message: json.message || 'Cover upload failed' };
    return json.data?.imageUri || json.imageUri || json.url;
  }

  async createRoom(data) {
    const result = await this.request('/rooms/create', { method: 'POST', body: data, auth: true });
    return result.data || result;
  }

  async getRooms() {
    const result = await this.request('/rooms', { auth: true });
    return result.data || result;
  }

  async getRoom(id) {
    const result = await this.request(`/rooms/${id}`, { auth: true });
    return result.data || result;
  }

  async joinRoom(id) {
    const result = await this.request(`/rooms/${id}/join`, { method: 'POST', auth: true });
    return result.data || result;
  }

  async joinRoomByCode(code) {
    const result = await this.request('/rooms/join-by-code', { method: 'POST', body: { code }, auth: true });
    return result.data || result;
  }

  async leaveRoom(id) {
    return this.request(`/rooms/${id}/leave`, { method: 'POST', auth: true });
  }

  async deleteRoom(id) {
    return this.request(`/rooms/${id}`, { method: 'DELETE', auth: true });
  }

  async clearAllRooms() {
    return this.request('/rooms/clear-all', { method: 'DELETE', auth: true });
  }

  async requestJoinRoom(id, message = '') {
    const result = await this.request(`/rooms/${id}/request-join`, { method: 'POST', body: { message }, auth: true });
    return result.data || result;
  }

  async handleJoinRequest(roomId, userId, action) {
    const result = await this.request(`/rooms/${roomId}/handle-request`, { method: 'POST', body: { userId, action }, auth: true });
    return result.data || result;
  }

  async updateDrinkSelection(roomId, data) {
    const result = await this.request(`/rooms/${roomId}/drink-selection`, { method: 'POST', body: data, auth: true });
    return result.data || result;
  }

  async startRoomSession(roomId) {
    const result = await this.request(`/rooms/${roomId}/start-session`, { method: 'POST', auth: true });
    return result.data || result;
  }

  async endRoomSession(roomId) {
    const result = await this.request(`/rooms/${roomId}/end-session`, { method: 'POST', auth: true });
    return result.data || result;
  }

  async sendRoomChat(roomId, message, type = 'text') {
    const result = await this.request(`/rooms/${roomId}/chat`, { method: 'POST', body: { message, type }, auth: true });
    return result.data || result;
  }

  async sendRoomCheers(roomId, emoji) {
    const result = await this.request(`/rooms/${roomId}/cheers`, { method: 'POST', body: { emoji }, auth: true });
    return result.data || result;
  }

  async sendSafetyWarning(roomId, targetUserId, type) {
    return this.request(`/rooms/${roomId}/safety-warning`, { method: 'POST', body: { targetUserId, type }, auth: true });
  }

  async kickMember(roomId, userId) {
    const result = await this.request(`/rooms/${roomId}/kick`, { method: 'POST', body: { userId }, auth: true });
    return result.data || result;
  }

  // ===== CALLS =====
  async getCallHistory(page = 1, limit = 20) {
    const result = await this.request(`/calls/history?page=${page}&limit=${limit}`, { auth: true });
    return result.data || result;
  }

  async getCall(callId) {
    const result = await this.request(`/calls/${callId}`, { auth: true });
    return result.data || result;
  }

  // ===== PRIVACY & SECURITY =====
  async getPrivacySettings() {
    const result = await this.request('/user/privacy/settings', { auth: true });
    return result.data || result;
  }
  async updatePrivacySettings(settings) {
    const result = await this.request('/user/privacy/settings', { method: 'PUT', body: settings, auth: true });
    return result.data || result;
  }
  async changePassword(currentPassword, newPassword) {
    return this.request('/user/change-password', { method: 'PUT', body: { currentPassword, newPassword }, auth: true });
  }
  async getActiveSessions() {
    const result = await this.request('/user/sessions/active', { auth: true });
    return result.data || result;
  }
  async removeSession(tokenId) {
    return this.request(`/user/sessions/${tokenId}`, { method: 'DELETE', auth: true });
  }
  async getBlockedUsers() {
    const result = await this.request('/user/blocked/list', { auth: true });
    return result.data || result;
  }
  async blockUser(userId) {
    return this.request(`/user/block/${userId}`, { method: 'POST', auth: true });
  }
  async unblockUser(userId) {
    return this.request(`/user/unblock/${userId}`, { method: 'POST', auth: true });
  }
  async exportMyData() {
    const result = await this.request('/user/data/export', { auth: true });
    return result.data || result;
  }
  async deleteMyAccount(password) {
    return this.request('/user/account/delete', { method: 'DELETE', body: { password }, auth: true });
  }

  // ===== HEALTH =====
  async healthCheck() {
    return this.request('/health');
  }

  // ===== APP CONFIG (admin-controlled global settings) =====
  // Public endpoint — no auth needed. Returns { drinkCooldownSeconds, sessionMaxDrinks }
  async getAppConfig() {
    try {
      const result = await this.request('/app-config');
      return result?.data || {};
    } catch {
      return {};
    }
  }

  // ===== FUNNY MESSAGES =====
  async getActiveFunnyMessages() {
    const result = await this.request('/funny-messages/active', { auth: true });
    return result.data || result;
  }

  async getRandomFunnyMessage() {
    const result = await this.request('/funny-messages/random', { auth: true });
    return result.data || result;
  }

  // Public endpoint: pass the current drinkCount so the backend can filter
  // messages by triggerAfterDrinks. Returns the message object directly, or
  // null if no matching message / backend unavailable (silent failure).
  async getRandomFunnyMessageByCount(drinkCount) {
    try {
      const n = Math.max(0, Number(drinkCount) || 0);
      const result = await this.request(`/funny-messages/random?drinkCount=${n}`);
      if (!result || result.success === false) return null;
      return result.data || null;
    } catch {
      return null;
    }
  }

  // ===== DRINK COMMENTS =====
  async getDrinkComments(drinkId) {
    try {
      const result = await this.request(`/drink-comments/${encodeURIComponent(drinkId)}`);
      return result?.data || { comments: [], total: 0, stats: { avg: 0, count: 0 } };
    } catch {
      return { comments: [], total: 0, stats: { avg: 0, count: 0 } };
    }
  }

  async postDrinkComment(drinkId, payload) {
    const result = await this.request(`/drink-comments/${encodeURIComponent(drinkId)}`, {
      method: 'POST',
      body: payload,
      auth: true,
    });
    return result?.data?.comment || null;
  }

  async likeDrinkComment(drinkId, commentId) {
    const result = await this.request(
      `/drink-comments/${encodeURIComponent(drinkId)}/${commentId}/like`,
      { method: 'POST', auth: true }
    );
    return result?.data || { likes: 0, liked: false };
  }

  async deleteDrinkComment(drinkId, commentId) {
    return this.request(
      `/drink-comments/${encodeURIComponent(drinkId)}/${commentId}`,
      { method: 'DELETE', auth: true }
    );
  }
}

const apiService = new ApiService();
export default apiService;
