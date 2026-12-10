import axios from "axios";
import Cookies from "js-cookie";
import {
  clearSession,
  persistSessionTokens,
} from "@/lib/api/auth-session";

const baseURL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

export const axiosInstance = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const refreshToken = Cookies.get("refreshToken");

  if (!refreshToken) {
    throw new Error("Missing refresh token.");
  }

  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${baseURL}/api/auth/refresh`, { refreshToken })
      .then((response) => {
        const tokens = (response.data?.data ?? response.data) as {
          accessToken: string;
          refreshToken: string;
        };

        persistSessionTokens(tokens);
        return tokens.accessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

function forceLogout() {
  clearSession();
  localStorage.removeItem("app-storage");
  window.location.replace("/login");
}

// Attach access token and schoolId to every request
axiosInstance.interceptors.request.use((config) => {
  const token = Cookies.get("accessToken");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (typeof window !== "undefined") {
    const storage = localStorage.getItem("app-storage");

    if (storage) {
      const parsedStorage = JSON.parse(storage);
      const schoolId = parsedStorage?.state?.values?.user?.school?.id;

      if (schoolId) {
        config.headers["schoolId"] = schoolId;
      }
    }
  }

  return config;
});

// Silently refresh expired access tokens; sign out only when refresh fails
axiosInstance.interceptors.response.use(
  (response) => response,

  async (error) => {
    const status = error.response?.status;
    const requestUrl: string = error.config?.url ?? "";
    const isAuthRequest =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/refresh") ||
      requestUrl.includes("/auth/logout");

    if (status === 401 && !isAuthRequest && typeof window !== "undefined") {
      const original = error.config as typeof error.config & {
        _retried?: boolean;
      };

      if (original && !original._retried) {
        original._retried = true;

        try {
          await refreshAccessToken();
          return axiosInstance.request(original);
        } catch {
          forceLogout();
          return Promise.reject(error);
        }
      }

      forceLogout();
      return Promise.reject(error);
    }

    // Redirect to access‑denied page on 403 responses, except subscription
    // module-gate failures (stale session / background widgets should not
    // bounce the whole app).
    if (status === 403 && typeof window !== "undefined") {
      const message =
        (error.response?.data as { message?: string } | undefined)?.message ??
        "";
      const isSubscriptionGate = /subscription plan does not include/i.test(
        message,
      );

      if (!isSubscriptionGate) {
        window.location.replace("/access-denied");
      }
    }

    return Promise.reject(error);
  },
);

type ApiOptions = {
  /** Optional AbortSignal to allow request cancellation */
  signal?: AbortSignal;
  method?: string;
  headers?: Record<string, string>;
  body?: BodyInit | null;
  unwrapResponse?: boolean;
};

export const customInstance = async <T>(
  url: string,
  options?: ApiOptions,
): Promise<T> => {
  const { body, unwrapResponse = false, ...requestOptions } = options ?? {};

  const response = await axiosInstance.request({
    ...requestOptions,
    url,
    data: body,
  });

  const data = response.data;

  if (
    unwrapResponse &&
    data &&
    typeof data === "object" &&
    "statusCode" in data &&
    "data" in data
  ) {
    return data.data as T;
  }

  return data as T;
};
