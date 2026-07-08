import { apiClient } from '@/lib/api-client';
import type {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  User,
} from '@licitapp/shared';

export type { LoginRequest, LoginResponse, RegisterRequest, User };

export interface RefreshResponse {
  accessToken: string;
}

export const authService = {
  async register(data: RegisterRequest): Promise<LoginResponse> {
    const { data: res } = await apiClient.post<LoginResponse>('/auth/register', data);
    return res;
  },

  async login(data: LoginRequest): Promise<LoginResponse> {
    const { data: res } = await apiClient.post<LoginResponse>('/auth/login', data);
    return res;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },

  async refresh(): Promise<RefreshResponse> {
    const { data: res } = await apiClient.post<RefreshResponse>('/auth/refresh');
    return res;
  },

  async me(): Promise<User> {
    const { data: res } = await apiClient.get<User>('/auth/me');
    return res;
  },
};
