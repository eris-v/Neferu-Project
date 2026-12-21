import { createContext, useContext, useEffect, useState } from "react";
import {
  clearToken,
  getCurrentUser,
  getToken,
  loginUser,
  registerUser,
  setToken,
  verifyTwoFactorLogin,
} from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }

    getCurrentUser()
      .then((res) => setUser(res.data.user))
      .catch(() => {
        clearToken();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async ({ email, password }) => {
    const res = await loginUser({ email, password });

    if (res.data?.requiresTwoFactor) {
      return {
        requiresTwoFactor: true,
        challengeToken: res.data.challengeToken,
        message: res.message || res.data.message,
        devCode: res.data.devCode,
      };
    }

    setToken(res.data.token);
    setUser(res.data.user);
    return {
      requiresTwoFactor: false,
      user: res.data.user,
    };
  };

  const verifyTwoFactor = async ({ challengeToken, code }) => {
    const res = await verifyTwoFactorLogin({ challengeToken, code });
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async ({ username, email, password }) => {
    await registerUser({ username, email, password });
    return login({ email, password });
  };

  const logout = () => {
    clearToken();
    setUser(null);
  };

  const updateUser = (updatedFields) => {
    setUser((prev) => (prev ? { ...prev, ...updatedFields } : prev));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoggedIn: Boolean(user),
        loading,
        login,
        verifyTwoFactor,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
