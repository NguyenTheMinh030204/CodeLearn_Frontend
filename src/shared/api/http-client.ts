import { env } from '@/config/env';

const ACCESS_TOKEN_KEY = 'codelearn_access_token';
const REFRESH_TOKEN_KEY = 'codelearn_refresh_token';

export class HttpError extends Error {
  status: number;
  errorCode?: string;

  constructor(message: string, status: number, errorCode?: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.errorCode = errorCode;
  }
}

export const tokenStorage = {
  getAccessToken: (): string | null => localStorage.getItem(ACCESS_TOKEN_KEY),
  getRefreshToken: (): string | null => localStorage.getItem(REFRESH_TOKEN_KEY),
  setTokens: (accessToken: string, refreshToken: string) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  },
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};

interface ProblemDetailsPayload {
  detail?: string;
  title?: string;
  errorCode?: string;
  message?: string;
}

interface RefreshResponsePayload {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

let activeRefreshPromise: Promise<boolean> | null = null;

async function parseErrorResponse(res: Response): Promise<HttpError> {
  let payload: ProblemDetailsPayload | null = null;
  try {
    payload = (await res.json()) as ProblemDetailsPayload;
  } catch {
    payload = null;
  }

  const message =
    payload?.detail ||
    payload?.message ||
    payload?.title ||
    `Yêu cầu thất bại (HTTP ${res.status}).`;

  return new HttpError(message, res.status, payload?.errorCode);
}

async function tryRefreshTokens(): Promise<boolean> {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) {
    tokenStorage.clear();
    return false;
  }

  activeRefreshPromise = (async () => {
    try {
      const res = await fetch(`${env.apiBaseUrl}/v1/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) {
        tokenStorage.clear();
        return false;
      }

      const data = (await res.json()) as RefreshResponsePayload;
      tokenStorage.setTokens(data.accessToken, data.refreshToken);
      return true;
    } catch {
      return false;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  skipRefresh?: boolean;
  keepalive?: boolean;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {
    method = 'GET',
    body,
    auth = true,
    skipRefresh = false,
    keepalive = false,
    signal,
    headers: extraHeaders,
  } = options;

  const execute = async (): Promise<Response> => {
    const headers = new Headers(extraHeaders);
    const isFormData = body instanceof FormData;

    if (!isFormData && body !== undefined) {
      headers.set('Content-Type', 'application/json');
    }

    if (auth) {
      const token = tokenStorage.getAccessToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    }

    return fetch(`${env.apiBaseUrl}${path}`, {
      method,
      headers,
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
      keepalive,
      signal,
    });
  };

  let res = await execute();

  if (res.status === 401 && auth && !skipRefresh) {
    const refreshed = await tryRefreshTokens();
    if (refreshed) {
      res = await execute();
    }
  }

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}
