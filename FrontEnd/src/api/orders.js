import { request } from './http.js';

export const createOrder = (payload) =>
  request('/order/create', { method: 'POST', body: payload });

export const getStatus = (orderId) => request(`/order/${orderId}`);

export const cancelOrder = (orderId) =>
  request(`/order/cancel/${orderId}`, { method: 'POST' });

export const updateOrderStatus = (orderId, status) =>
  request(`/order/${orderId}/status`, { method: 'PUT', body: { status } });

export const getMyOpenOrders = (user_id) => request(`/order/open/${user_id}`);

export const getMyOpenDeliveries = (user_id) => request(`/order/open/deliveries/${user_id}`);

export const estimateOrder = (text) =>
  request('/order/estimate', { method: 'POST', body: { text } });

export const addRating = (ratingData) =>
  request('/rate/add', { method: 'POST', body: ratingData });
