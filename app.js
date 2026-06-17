import { renderDashboard } from "./components/dashboard.js?v=blueprint1";
import { renderLogin } from "./components/login.js?v=blueprint1";
import { getSession } from "./services/auth.js?v=blueprint1";
import { ensureSeedData } from "./services/storage.js?v=blueprint1";

const root = document.querySelector("#app");

function renderFatalError(error) {
  console.error(error);
  root.innerHTML = `
    <main class="login-page">
      <section class="login-panel" aria-label="Error de aplicacion">
        <div class="panel-header compact">
          <div>
            <h2>No se pudo iniciar SubShield</h2>
            <p>Revisa la consola para ver el detalle tecnico.</p>
          </div>
        </div>
        <p class="form-error" role="alert">${error.message}</p>
      </section>
    </main>
  `;
}

function renderApp() {
  try {
    ensureSeedData();
    const session = getSession();

    if (!session) {
      renderLogin(root, renderApp);
      return;
    }

    renderDashboard(root, session, renderApp);
  } catch (error) {
    renderFatalError(error);
  }
}

renderApp();
