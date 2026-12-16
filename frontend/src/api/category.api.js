import { apiRequest } from './client.js';

export const categoryApi = {
  list: () => apiRequest('/categories'),
  create: (payload) =>
    apiRequest('/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id, payload) =>
    apiRequest(`/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  remove: (id) =>
    apiRequest(`/categories/${id}`, {
      method: 'DELETE',
    }),
};
