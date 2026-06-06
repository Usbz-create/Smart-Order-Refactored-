const ROLE_KEY = "restaurantRole";

function setRole(role) {
  localStorage.setItem(ROLE_KEY, role);
}

function clearRole() {
  localStorage.removeItem(ROLE_KEY);
}

function getRole() {
  return localStorage.getItem(ROLE_KEY);
}

async function loginWithPin(role, pin) {
  const response = await fetch("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role, pin })
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Login failed.");
  }

  setRole(role);
  return true;
}

function requireRole(expectedRole) {
  const currentRole = getRole();
  if (currentRole !== expectedRole) {
    window.location.href = "./index.html";
  }
}

function requireAnyRole(roles) {
  const currentRole = getRole();
  if (!roles.includes(currentRole)) {
    window.location.href = "./index.html";
  }
}
