import axiosInstance from '../clients/axiosInstance';
import { ApiResponse } from '../utils/responseHandler';
import axios from 'axios';

export const setupInterceptors = () => {
  // 1. REQUEST INTERCEPTOR
  axiosInstance.interceptors.request.use(async config => {
    const token = 'Your token here';
    if (token) config.headers.Authorization = `Bearer ${token}`;

    if (__DEV__) {
      console.log(
        `🚀 [API Request] ${config.method.toUpperCase()}: ${config.url}`,
      );
    }
    return config;
  });

  // 2. RESPONSE INTERCEPTOR
  axiosInstance.interceptors.response.use(
    response => {
      // Success case: response is already the data from the previous step
      return ApiResponse.success(response.data);
    },
    async error => {
      const originalRequest = error.config;

      // HANDLE 401: Token Expired
      // Ensure we don't enter an infinite loop if the refresh call itself fails (_retry flag)
      // Inside your 401 handler in interceptors.js
      if (error.response?.status === 401 && !originalRequest._retry) {
        originalRequest._retry = true;

        try {
          const state = 'store.getState()';
          const refreshToken = state?.authRed?.refreshToken; // Pull from Redux

          // Use a NEW axios instance for the refresh call to avoid interceptor loops
          const response = await axios.post(
            'https://localhost:8080/auth/refresh',
            {
              token: refreshToken,
            },
          );

          const newToken = response?.data?.accessToken;

          // 1. Update Redux
          // store.dispatch(updateTokenAction(newToken));

          // 2. Retry the original request with the NEW token
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return axiosInstance(originalRequest);
        } catch (refreshError) {
          // If refresh fails, the refresh token is also dead. Logout.
          // store.dispatch(logoutAction());
          return Promise.resolve(
            ApiResponse.error('Session expired. Please login again.', 401),
          );
        }
      }
      // HANDLE OTHER ERRORS (500, 404, Network)
      const message =
        error.response?.data?.message || error.message || 'Unknown Error';
      const status = error.response?.status;

      if (__DEV__) {
        console.error(`❌ [API Error] ${status}: ${message}`);
      }

      // Return a resolved promise so UI components don't need try/catch
      return Promise.resolve(ApiResponse.error(message, status));
    },
  );
};
