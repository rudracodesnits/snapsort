import { Platform } from 'react-native';

// For Android emulator, localhost is 10.0.2.2.
// For iOS simulator, localhost is 127.0.0.1.
// In production, this would be a real domain.
export const API_BASE_URL = Platform.OS === 'android' 
  ? 'http://10.0.2.2:3000/api'
  : 'http://127.0.0.1:3000/api';

interface RequestOptions extends RequestInit {
  params?: Record<string, unknown>;
}

class ApiClient {
  private async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    let url = `${API_BASE_URL}${endpoint}`;
    const { params, ...fetchOptions } = options;

    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, String(value));
        }
      });
      const queryString = searchParams.toString();
      if (queryString) {
        url += `?${queryString}`;
      }
    }

    const headers = new Headers(fetchOptions.headers);
    if (!headers.has('Content-Type') && !(fetchOptions.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }

    try {
      const response = await fetch(url, {
        ...fetchOptions,
        headers,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || `HTTP Error ${response.status}`);
      }

      return data as T;
    } catch (error) {
      console.error(`[ApiClient] Request failed: ${url}`, error);
      throw error;
    }
  }

  get<T>(endpoint: string, params?: Record<string, unknown>) {
    return this.request<T>(endpoint, { method: 'GET', params });
  }

  post<T>(endpoint: string, data?: unknown) {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  put<T>(endpoint: string, data?: unknown) {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  delete<T>(endpoint: string, data?: unknown) {
    return this.request<T>(endpoint, {
      method: 'DELETE',
      body: data ? JSON.stringify(data) : undefined,
    });
  }
}

export const apiClient = new ApiClient();
