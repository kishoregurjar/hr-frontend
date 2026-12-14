"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getCurrentUserApi,
  loginApi,
  logoutApi,
  registerApi,
  clearAllAuthStorage,
  getUserCompaniesApi,
} from "@/lib/api/auth";
import { getCompanyProfile } from "@/lib/api/company";
import { AUTH_STORAGE_KEYS } from "../constants";

const AuthContext = createContext({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
});

export const AuthProvider = ({ children }) => {
  const queryClient = useQueryClient();
  const [token, setToken] = useState(() => {
    if (typeof window === "undefined") return null;

    // Security hygiene: If an external link or attacker passes auth_token/refresh_token in the URL,
    // strip the parameters immediately and NEVER ingest tokens from URL query parameters.
    try {
      const urlParams = new URLSearchParams(window.location.search);
      if (
        urlParams.has("auth_token") ||
        urlParams.has("refresh_token") ||
        urlParams.has("company_id") ||
        urlParams.has("company_slug")
      ) {
        urlParams.delete("auth_token");
        urlParams.delete("refresh_token");
        urlParams.delete("company_id");
        urlParams.delete("company_name");
        urlParams.delete("company_slug");
        urlParams.delete("user_name");
        urlParams.delete("user_email");

        const remainingQuery = urlParams.toString();
        const cleanUrl =
          window.location.pathname +
          (remainingQuery ? `?${remainingQuery}` : "") +
          window.location.hash;
        window.history.replaceState({}, document.title, cleanUrl);
      }
    } catch {}

    return (
      localStorage.getItem(AUTH_STORAGE_KEYS.TOKEN) ||
      localStorage.getItem("token") ||
      localStorage.getItem("accessToken") ||
      null
    );
  });

  const [user, setUser] = useState(() => {
    if (typeof window === "undefined") return null;
    try {
      const stored = localStorage.getItem(AUTH_STORAGE_KEYS.USER);
      if (stored) return JSON.parse(stored);

      const compId = localStorage.getItem("companyId");
      const compName = localStorage.getItem("companyName");
      if (compId || compName) {
        return {
          id: "",
          name: compName ? `${compName} Admin` : "Workspace Owner",
          company: compName || "",
          companyName: compName || "",
          companyId: compId || "",
          companyRole: "OWNER",
          role: "Company Owner",
          rawRole: "OWNER",
          isOwner: true,
          activeCompany: {
            id: compId || "",
            name: compName || "",
            role: "OWNER",
          },
        };
      }
      return null;
    } catch {
      return null;
    }
  });

  // If we already have token and user in storage, do NOT block the screen (0ms initial load)
  const [isLoading, setIsLoading] = useState(() => {
    if (typeof window === "undefined") return false;
    const existingToken =
      localStorage.getItem(AUTH_STORAGE_KEYS.TOKEN) ||
      localStorage.getItem("token") ||
      localStorage.getItem("accessToken");
    return !existingToken;
  });

  useEffect(() => {
    const initAuth = async () => {
      try {
        const session = await getCurrentUserApi();
        if (session?.token) {
          setToken(session.token);
          let currentUser = session.user;
          const userRole = String(currentUser?.role || currentUser?.rawRole || "").toUpperCase();
          const isSuperAdmin =
            userRole === "SUPER_ADMIN" ||
            userRole === "SUPER ADMIN" ||
            currentUser?.isSuperAdmin === true;

          if (currentUser && !isSuperAdmin) {
            const userCompanies = session?.companies || currentUser?.companies || [];
            if (userCompanies.length > 0 && userCompanies.every((c) => c.status === "SUSPENDED")) {
              clearAllAuthStorage();
              setToken(null);
              setUser(null);
              if (typeof window !== "undefined") {
                window.location.href = "/login?suspended=true";
              }
              return;
            }

            try {
              let compName = currentUser.companyName || currentUser.company;
              let compId = currentUser.companyId;
              let compLogo = currentUser.companyLogo;

              if (!compName || !compId) {
                try {
                  const companyData = await getCompanyProfile();
                  if (companyData && (companyData.name || companyData.id)) {
                    compName = companyData.name || compName;
                    compId = companyData.id || compId;
                    compLogo = companyData.logoUrl || compLogo;
                  }
                } catch {}
              }

              const primaryRole =
                currentUser?.activeCompany?.role ||
                currentUser?.companies?.[0]?.role ||
                currentUser?.companyRole ||
                (currentUser?.isOwner ? "OWNER" : "RECRUITER");

              if (compName || compId || primaryRole) {
                currentUser = {
                  ...currentUser,
                  company: compName || currentUser.company,
                  companyName: compName || currentUser.companyName,
                  companyId: compId || currentUser.companyId,
                  companyLogo: compLogo || currentUser.companyLogo,
                  companyRole: primaryRole,
                  isOwner: String(primaryRole).toUpperCase() === "OWNER" || Boolean(currentUser?.isOwner),
                  activeCompany: {
                    id: compId || currentUser.companyId,
                    name: compName || currentUser.companyName,
                    role: primaryRole,
                    logoUrl: compLogo || currentUser.companyLogo,
                  },
                };
                if (typeof window !== "undefined") {
                  if (compName) localStorage.setItem("companyName", compName);
                  if (compLogo) {
                    localStorage.setItem("companyLogo", compLogo);
                  } else {
                    localStorage.removeItem("companyLogo");
                  }
                  if (compId) {
                    localStorage.setItem("companyId", compId);
                    localStorage.setItem("active_company_id", compId);
                  }
                  if (primaryRole) {
                    localStorage.setItem("active_company_role", primaryRole);
                    localStorage.setItem("companyRole", primaryRole);
                  }
                  localStorage.setItem(AUTH_STORAGE_KEYS.USER, JSON.stringify(currentUser));
                }
              }
            } catch {}
          }
          setUser(currentUser);
        } else if (!localStorage.getItem(AUTH_STORAGE_KEYS.TOKEN)) {
          setToken(null);
          setUser(null);
        }
      } catch (err) {
        if (
          err?.response?.status === 401 ||
          err?.response?.status === 403 ||
          err?.code === "COMPANY_SUSPENDED" ||
          err?.message?.includes("suspended")
        ) {
          queryClient.clear();
          clearAllAuthStorage();
          setToken(null);
          setUser(null);
        }
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  useEffect(() => {
    const handleProfileUpdate = () => {
      try {
        const stored = localStorage.getItem(AUTH_STORAGE_KEYS.USER);
        if (stored) {
          setUser(JSON.parse(stored));
        }
      } catch {}
    };

    window.addEventListener("userProfileUpdated", handleProfileUpdate);
    window.addEventListener("storage", handleProfileUpdate);
    return () => {
      window.removeEventListener("userProfileUpdated", handleProfileUpdate);
      window.removeEventListener("storage", handleProfileUpdate);
    };
  }, []);

  const login = useCallback(async (credentials) => {
    setIsLoading(true);
    try {
      const res = await loginApi(credentials);
      setToken(res.token);
      setUser(res.user);
      return res;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (userData) => {
    setIsLoading(true);
    try {
      const res = await registerApi(userData);
      setToken(res.token);
      setUser(res.user);
      return res;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await logoutApi();
    } finally {
      queryClient.clear();
      clearAllAuthStorage();
      setToken(null);
      setUser(null);
      setIsLoading(false);
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    }
  }, [queryClient]);

  const authValue = useMemo(
    () => ({
      user,
      setUser,
      token,
      isAuthenticated: Boolean(token && user),
      isLoading,
      login,
      register,
      logout,
    }),
    [user, token, isLoading, login, register, logout]
  );

  return (
    <AuthContext.Provider value={authValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
