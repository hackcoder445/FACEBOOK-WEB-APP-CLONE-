const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export function getApiBaseUrl() {
  return API_BASE_URL;
}

async function request(path, { method = "GET", body, token } = {}) {
  const headers = {
    "Content-Type": "application/json"
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  let data = null;
  try {
    data = await response.json();
  } catch (_error) {
    data = null;
  }

  if (!response.ok) {
    throw new Error(data?.error || "Request failed");
  }

  return data;
}

export function registerUser(payload) {
  return request("/api/register", { method: "POST", body: payload });
}

export function loginUser(payload) {
  return request("/api/login", { method: "POST", body: payload });
}

export function fetchPosts(token) {
  return request("/api/posts", { token });
}

export function createPost(payload, token) {
  return request("/api/posts", { method: "POST", body: payload, token });
}

export function likePost(postId, token) {
  return request(`/api/posts/${postId}/like`, { method: "POST", token });
}

export function unlikePost(postId, token) {
  return request(`/api/posts/${postId}/like`, { method: "DELETE", token });
}
