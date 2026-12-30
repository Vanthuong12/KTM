import apiClient from './apiClient';

export const consultationService = {
  async list(params = {}) {
    const res = await apiClient.get('/consultations', { params });
    return res.data.data;
  },
  async create(payload) {
    const res = await apiClient.post('/consultations', payload);
    return res.data.data;
  },
  async update(id, payload) {
    const res = await apiClient.put(`/consultations/${id}`, payload);
    return res.data.data;
  },
  async remove(id) {
    await apiClient.delete(`/consultations/${id}`);
  },
};
