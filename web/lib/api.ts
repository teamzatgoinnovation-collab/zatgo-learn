export const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

type Tokens = { accessToken: string; refreshToken: string };
const isBrowser = () => typeof window !== 'undefined';

export const tokens = {
  get: (): Tokens | null => (isBrowser() ? JSON.parse(localStorage.getItem('zl_tokens') ?? 'null') : null),
  set: (t: Tokens | null) => (t ? localStorage.setItem('zl_tokens', JSON.stringify(t)) : localStorage.removeItem('zl_tokens')),
};

async function raw(path: string, init: RequestInit = {}, token?: string) {
  const headers: Record<string, string> = { 'content-type': 'application/json', ...(init.headers as any) };
  if (token) headers.authorization = `Bearer ${token}`;
  return fetch(API + path, { ...init, headers });
}

export async function api<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  let t = tokens.get();
  let res = await raw(path, init, t?.accessToken);
  if (res.status === 401 && t?.refreshToken) {
    const r = await raw('/auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken: t.refreshToken }) });
    if (r.ok) {
      t = await r.json();
      tokens.set(t);
      res = await raw(path, init, t!.accessToken);
    } else tokens.set(null);
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw Object.assign(new Error(body.message ?? `Request failed (${res.status})`), { status: res.status });
  }
  return res.json();
}

export const post = <T = any>(p: string, body: unknown) => api<T>(p, { method: 'POST', body: JSON.stringify(body) });

export const fmtDuration = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
