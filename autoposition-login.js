const SESSION_KEY = "mdb_autoposition_session";

function getSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY)) || null; } catch { return null; }
}

async function validateExistingSession() {
  const session = getSession();
  if (!session?.token) return;
  try {
    const status = await window.AutoPositionAPI.getServerInstance();
    if (session.server_instance === status.server_instance) {
      location.replace("dashboard.html");
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    localStorage.removeItem(SESSION_KEY);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  validateExistingSession();
  const form = document.querySelector("#login-form");
  const error = document.querySelector("#login-error");
  form.addEventListener("submit", async event => {
    event.preventDefault();
    error.textContent = "";
    const username = document.querySelector("#login-user").value.trim();
    const password = document.querySelector("#login-password").value;
    try {
      const result = await window.AutoPositionAPI.login(username, password);
      localStorage.setItem(SESSION_KEY, JSON.stringify({
        name: result.usuario.nome,
        role: result.usuario.perfil,
        username,
        token: result.access_token,
        server_instance: result.server_instance,
        api: true
      }));
      location.replace("dashboard.html");
    } catch (loginError) {
      error.textContent = loginError.message || "Usuário ou senha incorretos.";
    }
  });
});
