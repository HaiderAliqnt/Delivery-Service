import { request } from './http.js';

export async function getProfile() {
  const data = await request('/user/me');
  return data.profile;
}
