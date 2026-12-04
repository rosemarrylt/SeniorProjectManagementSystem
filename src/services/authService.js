
import { authAPI } from "./api";

const TOKEN_KEY = "auth_token";
const USER_KEY = "auth_user";

export const authService = {
  // ==========================================
  // GOOGLE LOGIN
  // ==========================================

  async loginWithGoogle(credential) {
    const result = await authAPI.googleLogin(credential);

    localStorage.setItem(TOKEN_KEY, result.token);
    localStorage.setItem(USER_KEY, JSON.stringify(result.user));

    return result.user;
  },

  // ==========================================
  // GET DEMO ACCOUNTS
  // ==========================================

  async getDemoAccounts() {
    const result = await authAPI.getDemoAccounts();

    return result;
  },

  // ==========================================
  // DEMO LOGIN
  // ==========================================

  async loginDemo(userId) {
    const result = await authAPI.demoLogin(userId);

    localStorage.setItem(TOKEN_KEY, result.token);
    localStorage.setItem(USER_KEY, JSON.stringify(result.user));

    return result.user;
  },

  // ==========================================
  // GET CURRENT USER
  // ==========================================

  async getMe() {
    const result = await authAPI.me();

    localStorage.setItem(USER_KEY, JSON.stringify(result.user));

    return result.user;
  },

  // ==========================================
  // TOKEN
  // ==========================================

  getToken() {
    return localStorage.getItem(TOKEN_KEY);
  },

  // ==========================================
  // USER
  // ==========================================

  getUser() {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY));
    } catch {
      return null;
    }
  },

  // ==========================================
  // LOGIN STATUS
  // ==========================================

  isLoggedIn() {
    return !!this.getToken();
  },

  // ==========================================
  // LOGOUT
  // ==========================================

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};
