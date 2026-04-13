import api from '../../src/services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

describe('API Service', () => {
  beforeEach(() => {
    fetch.mockClear();
    AsyncStorage.getItem.mockClear();
    AsyncStorage.setItem.mockClear();
  });

  describe('Authentication', () => {
    it('should login successfully', async () => {
      const mockResponse = {
        success: true,
        data: {
          user: { id: 1, email: 'test@example.com' },
          accessToken: 'token123',
          refreshToken: 'refresh123',
        },
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await api.login('test@example.com', 'password123');

      expect(result.user.id).toBe(1);
      expect(result.accessToken).toBe('token123');
      expect(AsyncStorage.multiSet).toHaveBeenCalled();
    });

    it('should handle login errors', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ message: 'Invalid credentials' }),
      });

      await expect(api.login('test@example.com', 'wrong')).rejects.toMatchObject({
        status: 401,
        message: 'Invalid credentials',
      });
    });

    it('should retry on network error', async () => {
      fetch
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ success: true, data: {} }),
        });

      const result = await api.login('test@example.com', 'password123');
      expect(fetch).toHaveBeenCalledTimes(2);
    });
  });

  describe('Token Management', () => {
    it('should store tokens correctly', async () => {
      await api.setTokens('access123', 'refresh123');

      expect(AsyncStorage.multiSet).toHaveBeenCalledWith([
        ['drinkbuddy_token', 'access123'],
        ['drinkbuddy_refresh', 'refresh123'],
      ]);
    });

    it('should retrieve token', async () => {
      AsyncStorage.getItem.mockResolvedValueOnce('token123');

      const token = await api.getToken();
      expect(token).toBe('token123');
    });

    it('should clear tokens on logout', async () => {
      await api.clearTokens();

      expect(AsyncStorage.multiRemove).toHaveBeenCalledWith([
        'drinkbuddy_token',
        'drinkbuddy_refresh',
      ]);
    });
  });

  describe('Request Retry Logic', () => {
    it('should retry failed requests up to 2 times', async () => {
      fetch
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ success: true }),
        });

      await api.request('/test', { method: 'GET' });
      expect(fetch).toHaveBeenCalledTimes(3);
    });

    it('should fail after max retries', async () => {
      fetch.mockRejectedValue(new Error('Network error'));

      await expect(api.request('/test', { method: 'GET' })).rejects.toMatchObject({
        status: 0,
      });

      expect(fetch).toHaveBeenCalledTimes(3); // Initial + 2 retries
    });
  });
});
