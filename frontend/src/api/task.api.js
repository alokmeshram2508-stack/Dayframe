import { apiRequest } from './client.js';

export const taskApi = {
  list: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value));
      }
    });
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return apiRequest(`/tasks${suffix}`);
  },
  getById: (id) => apiRequest(`/tasks/${id}`),
  create: (payload) =>
    apiRequest('/tasks', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id, payload) =>
    apiRequest(`/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  remove: (id) =>
    apiRequest(`/tasks/${id}`, {
      method: 'DELETE',
    }),
  stats: () => apiRequest('/tasks/stats'),
};
