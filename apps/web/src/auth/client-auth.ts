'use client';

export async function fetchCsrfToken(): Promise<string> {
  const response = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
  if (!response.ok) throw new Error('csrf');
  const body = (await response.json()) as { token?: string };
  if (!body.token) throw new Error('csrf');
  return body.token;
}

export async function postWithCsrf(url: string, init?: { body?: unknown }) {
  const token = await fetchCsrfToken();
  const request: RequestInit = {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'content-type': 'application/json',
      'x-csrf-token': token,
    },
  };
  if (init?.body !== undefined) request.body = JSON.stringify(init.body);
  return fetch(url, request);
}

export async function putWithCsrf(url: string, body?: unknown) {
  const token = await fetchCsrfToken();
  const init: RequestInit = {
    method: 'PUT',
    credentials: 'same-origin',
    headers: {
      'content-type': 'application/json',
      'x-csrf-token': token,
    },
  };
  if (body !== undefined) init.body = JSON.stringify(body);
  return fetch(url, init);
}

export async function deleteWithCsrf(url: string) {
  const token = await fetchCsrfToken();
  return fetch(url, {
    method: 'DELETE',
    credentials: 'same-origin',
    headers: { 'x-csrf-token': token },
  });
}

export async function logoutAndRedirect() {
  const response = await postWithCsrf('/api/auth/logout');
  if (!response.ok) throw new Error('logout');
  window.location.replace('/login');
}