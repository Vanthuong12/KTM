import apiClient from './apiClient';

export const leadService = {
  async list(params = {}) {
    const res = await apiClient.get('/leads', { params });
    return res.data.data;
  },
  async getById(id) {
    const res = await apiClient.get(`/leads/${id}`);
    return res.data.data;
  },
  async create(payload, cardImage = null) {
    if (cardImage?.uri) {
      const form = new FormData();
      Object.entries(payload).forEach(([k, v]) => {
        if (v !== undefined && v !== null) form.append(k, String(v));
      });
      form.append('cardImage', {
        uri: cardImage.uri,
        name: cardImage.fileName || `card-${Date.now()}.jpg`,
        type: cardImage.mimeType || 'image/jpeg',
      });
      const res = await apiClient.post('/leads', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data.data;
    }
    const res = await apiClient.post('/leads', payload);
    return res.data.data;
  },
  async update(id, payload, cardImage = null) {
    if (cardImage?.uri) {
      const form = new FormData();
      Object.entries(payload).forEach(([k, v]) => {
        if (v !== undefined && v !== null) form.append(k, String(v));
      });
      form.append('cardImage', {
        uri: cardImage.uri,
        name: cardImage.fileName || `card-${Date.now()}.jpg`,
        type: cardImage.mimeType || 'image/jpeg',
      });
      const res = await apiClient.put(`/leads/${id}`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data.data;
    }
    const res = await apiClient.put(`/leads/${id}`, payload);
    return res.data.data;
  },
  async updateStage(id, stage) {
    const res = await apiClient.put(`/leads/${id}/stage`, { stage });
    return res.data.data;
  },
  async remove(id) {
    await apiClient.delete(`/leads/${id}`);
  },
};
