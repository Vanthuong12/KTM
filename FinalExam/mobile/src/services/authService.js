import apiClient from './apiClient';

export const authService = {
  async register(payload) {
    const res = await apiClient.post('/auth/register', payload);
    return res.data.data;
  },
  async login(email, password) {
    const res = await apiClient.post('/auth/login', { email, password });
    return res.data.data;
  },
  async getProfile() {
    const res = await apiClient.get('/profile');
    return res.data.data;
  },
  async updateProfile(payload) {
    const res = await apiClient.put('/profile', payload);
    return res.data.data;
  },
};
