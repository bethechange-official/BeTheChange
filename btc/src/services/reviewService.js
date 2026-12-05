import { api } from './api';

export const reviewService = {
  list: (productSlug, page = 1) => api.get(`/products/${encodeURIComponent(productSlug)}/reviews?page=${page}`),
  submit: (productSlug, data) => api.post(`/products/${encodeURIComponent(productSlug)}/reviews`, data),
};
