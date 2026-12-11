window.AutoPositionAPI = (() => {
  const baseUrl = window.AUTO_POSITION_API_URL || "https://md-production-4357c881.up.railway.app";

  function getToken() {
    try {
      return JSON.parse(localStorage.getItem("mdb_autoposition_session") || "null")?.token || null;
    } catch {
      return null;
    }
  }

  async function getServerInstance() {
    return request("/api/auth/server-session", { auth: false });
  }

  async function request(path, options = {}) {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    const token = getToken();
    if (token && options.auth !== false) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`${baseUrl}${path}`, { ...options, headers });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(body.error || body.message || `Erro HTTP ${response.status}`);
    }
    return body;
  }

  async function login(email, password) {
    return request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, senha: password }),
      auth: false,
    });
  }

  return { baseUrl, login, request, getToken, getServerInstance };
})();
