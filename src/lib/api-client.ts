export function request(url: string, init?: RequestInit) {
  return fetch(url, init).catch(() => null);
}

export function sendJson(url: string, method: "POST" | "PATCH", body: unknown) {
  return request(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
}
