import { request } from './http.js';

export const getFeed = (location) =>
  request(`/order/browse?location=${encodeURIComponent(location)}`);

// ---- batches (zone batching) ----
export const getAvailableBatches = () => request('/batches/available');
export const getMyBatches = () => request('/batches/mine');
export const getBatch = (batchId) => request(`/batches/${batchId}`);
export const acceptBatch = (batchId) => request(`/batches/${batchId}/accept`, { method: 'POST' });
export const startBatch = (batchId) => request(`/batches/${batchId}/start`, { method: 'POST' });
export const completeBatchStop = (orderId) =>
  request(`/batches/orders/${orderId}/complete`, { method: 'POST' });

// ---- single orders ----
// The deliverer is taken from the JWT on the server; the 2nd arg is kept for old callers.
export const claimOrder = (orderId) =>
  request(`/order/${orderId}/assign-deliverer`, { method: 'POST' });

export const updateOrderStatus = (orderId, status) =>
  request(`/order/${orderId}/status`, { method: 'PUT', body: { status } });

export const getDelivererInfo = (orderId) => request(`/order/${orderId}/deliverer`);

// ---- availability (online/offline + current hostel) ----
export const setAvailability = (payload) =>
  request('/deliverer/availability', { method: 'PUT', body: payload });
export const getMyAvailability = async () => (await request('/deliverer/availability')).availability;
export const getAvailableDeliverers = async (hostel) => {
  const q = hostel ? `?hostel=${encodeURIComponent(hostel)}` : '';
  return (await request(`/deliverer/available${q}`)).deliverers;
};
