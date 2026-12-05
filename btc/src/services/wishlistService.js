import { api } from './api';

export const wishlistService = {
  getWishlist: () => api.get('/wishlist'),
  add: (productId) => api.put(`/wishlist/${productId}`, {}),
  remove: (productId) => api.delete(`/wishlist/${productId}`),
  merge: (productIds) => api.post('/wishlist/merge', { productIds }),
  getProductsByIds: (productIds) => api.post('/products/by-ids', { productIds }),
};
