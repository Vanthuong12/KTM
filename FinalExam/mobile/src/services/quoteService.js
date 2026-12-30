import apiClient from './apiClient';

export const quoteService = {
  async list(params = {}) {
    const res = await apiClient.get('/quotes', { params });
    return res.data.data;
  },
  async getById(id) {
    const res = await apiClient.get(`/quotes/${id}`);
    return res.data.data;
  },
  async create(payload) {
    const res = await apiClient.post('/quotes', payload);
    return res.data.data;
  },
  async update(id, payload) {
    const res = await apiClient.put(`/quotes/${id}`, payload);
    return res.data.data;
  },
  async submit(id) {
    const res = await apiClient.put(`/quotes/${id}/submit`, {});
    return res.data.data;
  },
  async remove(id) {
    await apiClient.delete(`/quotes/${id}`);
  },
};
