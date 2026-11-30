import axios from 'axios';
import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { API } from './API';
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from './tokenStore';

axios.defaults.baseURL = API;
axios.defaults.timeout = 15000;

let refreshInFlight: Promise<string | null> | null = null;
let loginRedirected = false;

function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return Promise.resolve(null);
    refreshInFlight = axios
      .post(`${API}/login/refresh/`, { refresh: refreshToken })
      .then((refreshResponse) => {
        const accessToken = refreshResponse.data?.access;
        if (typeof accessToken !== 'string' || !accessToken) {
          throw new Error('Refresh response did not include an access token');
        }
        const rotatedRefreshToken = refreshResponse.data?.refresh;
        setTokens(accessToken, typeof rotatedRefreshToken === 'string' ? rotatedRefreshToken : refreshToken);
        return accessToken;
      })
      .catch(() => {
        clearTokens();
        return null;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

function isRefreshableRequest(url: string | undefined): boolean {
  if (!url) return true;
  const path = url.split(/[?#]/, 1)[0].replace(/\/+$/, '');
  return !/(^|\/)public(\/|$)/i.test(path)
    && !/(^|\/)login(?:\/refresh)?$/i.test(path);
}

function redirectToLoginOnce(): void {
  clearTokens();
  if (!loginRedirected) {
    loginRedirected = true;
    window.location.hash = '#/login';
  }
}

const setupInterceptors = (instance: AxiosInstance) => {
  instance.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      const token = getAccessToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

      const responseData = error.response?.data as { code?: string } | undefined;
      if (
        error.response?.status === 401
        && responseData?.code === 'token_not_valid'
        && originalRequest
        && !originalRequest._retry
        && isRefreshableRequest(originalRequest.url)
      ) {
        originalRequest._retry = true;
        const accessToken = await refreshAccessToken();

        if (accessToken) {
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return instance(originalRequest);
        }

        redirectToLoginOnce();
      }

      return Promise.reject(error);
    }
  );
};

setupInterceptors(axios);

const api = axios.create({ baseURL: API });
setupInterceptors(api);

export default api;
