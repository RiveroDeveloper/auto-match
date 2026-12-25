import axios from 'axios';
import api, { AUTH_BASE_URL, tokens } from '../api/axiosGlobalInstance';

const normalize = (username) => username.trim().toLowerCase();

/** Las cuentas usan el correo como usuario, en minúsculas; las antiguas pueden no estarlo. */
export async function login({ username, password }) {
  const attempt = (name) => axios.post(`${AUTH_BASE_URL}/api/token/`, { username: name, password });
  const typed = username.trim();
  let response;
  try {
    response = await attempt(typed);
  } catch (error) {
    if (error.response?.status !== 401 || typed === normalize(typed)) throw error;
    response = await attempt(normalize(typed));
  }
  tokens.save(response.data);
}

export const signup = ({ name, email, password }) => {
  const username = normalize(email);
  return axios.post(`${AUTH_BASE_URL}/api/signup/`, { username, email: username, first_name: name.trim(), password }, {
    headers: { 'Accept-Language': document.documentElement.lang || 'es' },
  });
};

export const getMe = () => api.get('users/me/').then((r) => r.data);
export const logout = () => tokens.clear();
export const isAuthenticated = () => Boolean(tokens.access);
