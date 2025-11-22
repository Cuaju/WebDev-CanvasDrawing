const API_BASE = "http://localhost:4000/api";

function saveToken(token, email) {
  localStorage.setItem("paint_token", token);
  localStorage.setItem("paint_email", email);
}

function getToken() {
  return localStorage.getItem("paint_token");
}

function requireAuth() {
  const token = getToken();
  if (!token) {
    window.location.href = "/Login";
  }
}

function logout() {
  localStorage.removeItem("paint_token");
  localStorage.removeItem("paint_email");
  window.location.href = "/Login";
}

function setupLogin() {
  const form = document.getElementById("loginForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || "Login failed");
        return;
      }
      saveToken(data.token, data.email);
      window.location.href = "/Dashboard";
    } catch (err) {
      alert("Network error");
    }
  });
}

function setupRegister() {
  const form = document.getElementById("registerForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || "Register failed");
        return;
      }
      alert("User created, now login");
      window.location.href = "/Login";
    } catch (err) {
      alert("Network error");
    }
  });
}
