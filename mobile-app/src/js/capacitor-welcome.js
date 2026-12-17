import { SplashScreen } from "@capacitor/splash-screen";

const apiUrl = import.meta.env.VITE_NEST_API_URL?.replace(/\/$/, "");
const app = document.querySelector("#app");

app.innerHTML = `
  <main class="screen">
    <div class="brand-mark" aria-hidden="true">A</div>
    <p class="eyebrow">YOUR ACCOUNT</p>
    <h1>Avasia</h1>
    <p class="intro">Your account, wherever you go.</p>
    <section class="connection-card" aria-live="polite">
      <span class="status-dot checking"></span>
      <div>
        <strong id="connection-title">Connecting to your account service</strong>
        <p id="connection-message">Checking the NestJS API…</p>
      </div>
    </section>
    <button class="retry-button" id="retry" type="button">Try again</button>
  </main>
`;

const dot = app.querySelector(".status-dot");
const title = app.querySelector("#connection-title");
const message = app.querySelector("#connection-message");
const retry = app.querySelector("#retry");

async function checkApi() {
  dot.className = "status-dot checking";
  title.textContent = "Connecting to your account service";
  message.textContent = apiUrl
    ? `Checking ${apiUrl}/api/health`
    : "VITE_NEST_API_URL is missing from this build.";

  if (!apiUrl) return;

  retry.disabled = true;
  try {
    const response = await fetch(`${apiUrl}/api/health`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`API returned ${response.status}`);

    const result = await response.json();
    if (!result.success) throw new Error("The API health check did not succeed.");

    dot.className = "status-dot connected";
    title.textContent = "Connected to NestJS on Railway";
    message.textContent = result.message || "The account service is online.";
  } catch (error) {
    dot.className = "status-dot offline";
    title.textContent = "Could not reach the account service";
    message.textContent = `${error.message} Check the Railway URL and backend CORS settings.`;
  } finally {
    retry.disabled = false;
  }
}

retry.addEventListener("click", checkApi);
checkApi();
SplashScreen.hide().catch(() => {});
