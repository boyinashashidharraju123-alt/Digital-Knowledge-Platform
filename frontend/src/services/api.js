const TOKEN_KEY = "dkp_token";
const USER_KEY = "dkp_user";
const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export function getStoredSession() {
  const token = localStorage.getItem(TOKEN_KEY) || localStorage.getItem("token");
  const rawUser = localStorage.getItem(USER_KEY);
  if (token && rawUser) {
    try {
      return { token, user: JSON.parse(rawUser) };
    } catch {
      clearSession();
    }
  }
  return null;
}

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.setItem("token", token);
  localStorage.setItem("role", user.role);
  localStorage.setItem("username", user.username);
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem("token");
  localStorage.removeItem("role");
  localStorage.removeItem("username");
  localStorage.removeItem("loginType");
}

let onUnauthorizedCallback = null;
export function setUnauthorizedHandler(fn) {
  onUnauthorizedCallback = fn;
}

async function request(url, options = {}) {
  const session = getStoredSession();
  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(options.headers || {}),
  };

  if (session?.token && !options.skipAuth) {
    headers.Authorization = `Bearer ${session.token}`;
  }

  const resolvedUrl =
    url.startsWith("http://") || url.startsWith("https://")
      ? url
      : `${API_BASE_URL}${url.startsWith("/") ? url : `/${url}`}`;

  let response;
  try {
    response = await fetch(resolvedUrl, {
      ...options,
      headers,
    });
  } catch {
    const err = new Error(
      "Cannot reach the API Gateway. Ensure all microservices and gateway are running."
    );
    err.status = 0;
    throw err;
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !options.skipUnauthorizedHandler && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }
    const err = new Error(
      data?.error || data?.message || `Request failed with status ${response.status}`
    );
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  // Auth
  login: (username, password) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
      skipAuth: true,
      skipUnauthorizedHandler: true,
    }),

  register: ({ username, email, password, role }) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, email, password, role }),
      skipAuth: true,
      skipUnauthorizedHandler: true,
    }),

  validateToken: (token) =>
    request(`/auth/validate?token=${encodeURIComponent(token)}`, {
      skipAuth: true,
      skipUnauthorizedHandler: true,
    }),

  getMe: () => request("/auth/me"),

  // Admin User Management
  getUsers: () => request("/api/users"),
  updateUserRole: (id, role) =>
    request(`/api/users/${id}/role`, {
      method: "PUT",
      body: JSON.stringify({ role }),
    }),
  deleteUser: (id) =>
    request(`/api/users/${id}`, {
      method: "DELETE",
    }),

  // Content Catalog
  getAllContent: () => request("/api/content"),
  getContentById: (id) => request(`/api/content/${id}`),
  createContent: (payload) =>
    request("/api/content", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateContent: (id, payload) =>
    request(`/api/content/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteContent: (id) =>
    request(`/api/content/${id}`, {
      method: "DELETE",
    }),

  // Access & Subscriptions
  checkAccess: (contentId) =>
    request(`/api/access/check/${contentId}`, {
      skipUnauthorizedHandler: true,
    }),
  subscribe: ({ resourceIdentifier, resourceType, expiryDate }) =>
    request("/api/access/subscribe", {
      method: "POST",
      body: JSON.stringify({ resourceIdentifier, resourceType, expiryDate }),
    }),
  getSubscriptions: () => request("/api/access/subscriptions"),
  cancelSubscription: (id) =>
    request(`/api/access/subscriptions/${id}`, {
      method: "DELETE",
    }),

  // Usage & Analytics
  recordUsage: (payload) =>
    request("/api/usage/record", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getMyHistory: () => request("/api/usage/history"),
  getUserHistory: (username) =>
    request(`/api/usage/history/${encodeURIComponent(username)}`),
  getContentStats: (contentId) => request(`/api/usage/stats/${contentId}`),
  getAllUsage: () => request("/api/usage/all"),
  getUsageSummary: () => request("/api/usage/summary"),
};
