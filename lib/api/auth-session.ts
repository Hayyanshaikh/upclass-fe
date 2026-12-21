import axios from "axios";
import Cookies from "js-cookie";

const baseURL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";
const SESSION_DAYS = 30;

export function persistSessionTokens(tokens: {
  accessToken: string;
  refreshToken: string;
}) {
  Cookies.set("accessToken", tokens.accessToken, {
    expires: SESSION_DAYS,
    path: "/",
  });
  Cookies.set("refreshToken", tokens.refreshToken, {
    expires: SESSION_DAYS,
    path: "/",
  });
}

export function clearSession() {
  Cookies.remove("accessToken", { path: "/" });
  Cookies.remove("refreshToken", { path: "/" });
}

export async function revokeSession() {
  const refreshToken = Cookies.get("refreshToken");

  clearSession();

  if (!refreshToken) return;

  try {
    await axios.post(`${baseURL}/api/auth/logout`, { refreshToken });
  } catch {
    // Revocation is best-effort; the local session is already cleared.
  }
}
