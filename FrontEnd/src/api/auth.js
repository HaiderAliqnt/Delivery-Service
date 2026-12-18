import { request } from './http.js';

export async function login(phone_number, password) {
  return request('/user/login', { method: 'POST', auth: false, body: { phone_number, password } });
}

export async function signup(name, phone_number, password) {
  return request('/user/signup', { method: 'POST', auth: false, body: { name, phone_number, password } });
}
