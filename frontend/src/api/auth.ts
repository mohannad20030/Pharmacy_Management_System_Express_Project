import type { ItemResponse, MessageResponse } from '../types/api';
import type { LoginInput, RegisterInput, User } from '../types/models';
import { ApiError, request } from './client';

export const authApi = {
  /** Sets the HTTP-only "session" cookie on success. The token is never visible to JavaScript. */
  login: async (input: LoginInput) =>
    (await request<ItemResponse<User>>('POST', '/api/auth/login', { body: input, skipAuthHandler: true })).data,

  /** Creates an account with the CUSTOMER role. Does not sign the user in. */
  register: (input: RegisterInput) =>
    request<ItemResponse<User>>('POST', '/api/auth/register', { body: input, skipAuthHandler: true }),

  /** The signed-in user, or null when there is no valid session. */
  me: async (signal?: AbortSignal): Promise<User | null> => {
    try {
      return (await request<ItemResponse<User>>('GET', '/api/auth/me', { signal, skipAuthHandler: true })).data;
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 404)) return null;
      throw error;
    }
  },

  logout: () => request<MessageResponse>('POST', '/api/auth/logout', { skipAuthHandler: true }),
};
