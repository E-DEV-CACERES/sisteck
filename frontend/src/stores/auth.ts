import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { AuthResponse, AuthUser, LoginPayload, RegisterPayload } from '@/types/auth';
import api from '@/services/api';

export const useAuthStore = defineStore('auth', () => {
  const accessToken = ref<string | null>(null);
  const user = ref<AuthUser | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const initialized = ref(false);

  const isAuthenticated = computed(() => !!accessToken.value && !!user.value);

  function applyAuth(data: AuthResponse) {
    accessToken.value = data.accessToken;
    user.value = data.user;
    error.value = null;
  }

  function clearAuth() {
    accessToken.value = null;
    user.value = null;
  }

  async function initialize() {
    if (initialized.value) return;
    loading.value = true;
    try {
      const { data } = await api.post<AuthResponse>('/auth/refresh');
      applyAuth(data);
    } catch {
      clearAuth();
    } finally {
      loading.value = false;
      initialized.value = true;
    }
  }

  async function login(payload: LoginPayload) {
    loading.value = true;
    error.value = null;
    try {
      const { data } = await api.post<AuthResponse>('/auth/login', payload);
      applyAuth(data);
      return data;
    } catch (e: unknown) {
      const err = e as { response?: { data?: { error?: string } } };
      error.value = err.response?.data?.error ?? 'Error al iniciar sesión';
      throw new Error(error.value);
    } finally {
      loading.value = false;
    }
  }

  async function register(payload: RegisterPayload) {
    loading.value = true;
    error.value = null;
    try {
      const { data } = await api.post<AuthResponse>('/auth/register', payload);
      applyAuth(data);
      return data;
    } catch (e: unknown) {
      const err = e as { response?: { data?: { error?: string } } };
      error.value = err.response?.data?.error ?? 'Error al registrarse';
      throw new Error(error.value);
    } finally {
      loading.value = false;
    }
  }

  async function logout() {
    try {
      await api.post('/auth/logout');
    } catch {
      // limpiar sesión local aunque falle el servidor
    } finally {
      clearAuth();
    }
  }

  return {
    accessToken,
    user,
    loading,
    error,
    initialized,
    isAuthenticated,
    initialize,
    login,
    register,
    logout,
    clearAuth,
    applyAuth,
  };
});
