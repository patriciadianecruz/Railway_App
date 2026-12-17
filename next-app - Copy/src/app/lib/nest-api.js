
const backendUrl =
  process.env.NEXT_PUBLIC_NEST_API_URL ||
  "http://localhost:3001";

// Check NestJS backend connection.
export async function getNestHealth(signal) {
  const response = await fetch(`${backendUrl}/api/health`, {
    signal,
  });

  if (!response.ok) {
    throw new Error(
      `NestJS health check failed (${response.status}).`
    );
  }

  return response.json();
}

// Handle API responses.
async function readApiResponse(response, action) {
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = Array.isArray(result.message)
      ? result.message.join(" ")
      : result.message;

    throw new Error(
      message || `${action} failed (${response.status}).`
    );
  }

  return result;
}

// Register account.
export async function registerWithNest(form) {
  const response = await fetch("/api?action=register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(form),
  });

  return readApiResponse(response, "Signup request");
}

// Login.
export async function loginWithNest(credentials) {
  const response = await fetch("/api?action=login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(credentials),
  });

  return readApiResponse(response, "Login request");
}

// Get logged-in user's profile.
export async function getProfileWithNest(signal) {
  const response = await fetch("/api?action=profile", {
    cache: "no-store",
    signal,
  });

  return readApiResponse(response, "Loading profile");
}

// Update profile.
export async function updateProfileWithNest(profile) {
  const response = await fetch("/api?action=profile", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(profile),
  });

  return readApiResponse(response, "Saving profile");
}

// Logout.
export async function logoutWithNest({ keepalive = false } = {}) {
  const response = await fetch("/api?action=logout", {
    method: "POST",
    keepalive,
  });

  return readApiResponse(response, "Logging out");
}

// Deactivate Account
export async function deactivateAccountWithNest() {
  const response = await fetch("/api?action=deactivate", {
    method: "POST",
  });

  return readApiResponse(response, "Deactivating account");
}
