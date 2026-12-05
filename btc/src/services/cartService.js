import { api } from './api';

export const cartService = {
  async getCart() {
    return api.get('/cart');
  },

  async addToCart(productId, quantity = 1, variantId = null) {
    return api.post('/cart/items', { productId, quantity, ...(variantId ? { variantId } : {}) });
  },

  // Bag lines are addressed by their own id: one product can have several lines (one per variant).
  async updateCartItem(cartItemId, quantity) {
    return api.put(`/cart/items/${cartItemId}`, { quantity });
  },

  async removeFromCart(cartItemId) {
    return api.delete(`/cart/items/${cartItemId}`);
  },

  async clearCart() {
    return api.delete('/cart/clear');
  },
};