import { api } from './api';

export const newsletterService = {
  subscribe: (email, source = 'footer') => api.post('/newsletter/subscribe', { email, source }),
  unsubscribe: (token) => api.post('/newsletter/unsubscribe', { token }),
};
