export const apiBaseUrl =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.DEV ? "http://localhost:5001/api" : "/api");

export type AuthUser = {
  id: string;
  email: string | undefined;
};

export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  user: AuthUser;
};

type ApiResponse<T> = {
  success: boolean;
  data?: T;
  message?: string;
};

const sessionKey = "dental-clinic-session";

const readSession = (): AuthSession | null => {
  try {
    const session = sessionStorage.getItem(sessionKey);
    return session ? (JSON.parse(session) as AuthSession) : null;
  } catch {
    return null;
  }
};

const saveSession = (session: AuthSession) => {
  sessionStorage.setItem(sessionKey, JSON.stringify(session));
};

export const clearSession = () => sessionStorage.removeItem(sessionKey);

async function parseResponse<T>(response: Response): Promise<T> {
  const result = (await response.json().catch(() => null)) as ApiResponse<T> | null;
  if (!response.ok || !result?.success || result.data === undefined) {
    throw new Error(result?.message ?? "The request could not be completed.");
  }
  return result.data;
}

async function refreshSession(session: AuthSession): Promise<AuthSession> {
  try {
    const response = await fetch(`${apiBaseUrl}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    });
    const updated = await parseResponse<AuthSession>(response);
    saveSession(updated);
    return updated;
  } catch (error) {
    clearSession();
    throw error;
  }
}

export async function signIn(email: string, password: string) {
  const response = await fetch(`${apiBaseUrl}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const session = await parseResponse<AuthSession>(response);
  saveSession(session);
  return session.user;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  let session = readSession();
  if (!session) return null;

  try {
    if (session.expiresAt * 1000 < Date.now() + 60_000) {
      session = await refreshSession(session);
    }
    const response = await fetch(`${apiBaseUrl}/auth/session`, {
      headers: { Authorization: `Bearer ${session.accessToken}` },
    });
    const { user } = await parseResponse<{ user: AuthUser }>(response);
    return user;
  } catch {
    clearSession();
    return null;
  }
}

export async function authenticatedFetch(
  endpoint: string,
  options: RequestInit = {},
): Promise<Response> {
  let session = readSession();
  if (!session) throw new Error("Your session has expired. Please sign in again.");
  if (session.expiresAt * 1000 < Date.now() + 60_000) {
    session = await refreshSession(session);
  }

  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${session.accessToken}`);
  let response = await fetch(`${apiBaseUrl}${endpoint}`, { ...options, headers });

  if (response.status === 401) {
    session = await refreshSession(session);
    headers.set("Authorization", `Bearer ${session.accessToken}`);
    response = await fetch(`${apiBaseUrl}${endpoint}`, { ...options, headers });
  }
  return response;
}
