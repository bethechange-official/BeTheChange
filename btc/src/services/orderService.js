import { api } from './api';

export const orderService = {
  async createOrder(data) {
    return api.post('/orders', data);
  },

  async getMyOrders() {
    return api.get('/orders/my-orders');
  },

  async trackOrder(orderNumber, email) {
    return api.post('/orders/track', { orderNumber, email });
  },

  async getOrderByNumber(orderNumber) {
    return api.get(`/orders/${orderNumber}`);
  },
};