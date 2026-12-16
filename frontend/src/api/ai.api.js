import { apiRequest } from './client.js';

export const aiApi = {
  generateDescription: (payload) =>
    apiRequest('/ai/generate-description', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  breakdown: (payload) =>
    apiRequest('/ai/breakdown', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  dailyBrief: (payload = {}) =>
    apiRequest('/ai/daily-brief', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
