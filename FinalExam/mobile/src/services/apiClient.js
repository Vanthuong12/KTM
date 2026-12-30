import axios from 'axios';
import Constants from 'expo-constants';
import { getToken, removeToken } from '../storage/tokenStorage';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  Constants.expoConfig?.extra?.apiBaseUrl ||
  'http://10.0.2.2:3000/api';

let unauthorizedHandler = null;
export function registerUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const isLoginReq = error.config?.url?.includes('/auth/login');
    if (status === 401 && !isLoginReq) {
      await removeToken();
      if (unauthorizedHandler) unauthorizedHandler();
    }
    const serverMessage = error.response?.data?.error?.message;
    const message =
      serverMessage ||
      (error.code === 'ECONNABORTED'
        ? 'Kết nối quá thời gian chờ. Vui lòng thử lại.'
        : !error.response
        ? 'Không thể kết nối máy chủ. Kiểm tra kết nối mạng (Wi-Fi/4G).'
        : `Đã xảy ra lỗi (HTTP ${status}).`);

    const wrapped = new Error(message);
    wrapped.status = status;
    wrapped.code = error.response?.data?.error?.code || 'NETWORK_ERROR';
    return Promise.reject(wrapped);
  }
);

export default apiClient;
