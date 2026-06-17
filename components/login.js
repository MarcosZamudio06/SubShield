import { icons } from "./icons.js";
import { login, setSession } from "../services/auth.js";
import { createAccount } from "../services/storage.js";

export function renderLogin(root, onAuth) {
  root.innerHTML = `
    <main class="login-page">
      <section class="login-brand">
        <a class="brand" href="#login" aria-label="SubShield inicio">
          <span class="brand-mark" aria-hidden="true"><img src="assets/subshield_icon_transparent.png" alt="" /></span>
          <span>SubShield</span>
        </a>
        <div>
          <p class="eyebrow">Proteccion de pagos recurrentes</p>
          <h1>Corta lo que no usas, antes de que se cobre otra vez.</h1>
          <p class="login-copy">Centraliza tus suscripciones, recordatorios y decisiones de ahorro en un solo lugar.</p>
        </div>
      </section>

      <section class="login-panel" aria-label="Inicio de sesion">
        <div class="panel-header compact">
          <div>
            <h2>Iniciar sesion</h2>
            <p>Entra con tu correo y contrasena.</p>
          </div>
        </div>

        <form id="loginForm" class="auth-form">
          <label>
            Correo
            <input name="email" type="email" required placeholder="correo@ejemplo.com" />
          </label>
          <label>
            Contrasena
            <input name="password" type="password" required placeholder="Tu contrasena" />
          </label>
          <button class="primary-button full" type="submit">${icons.login} Entrar</button>
          <p id="loginError" class="form-error" role="alert"></p>
        </form>

        <div class="signup-entry">
          <p>Nuevo en SubShield</p>
          <button id="openSignupBtn" class="secondary-button full" type="button">Crear cuenta local</button>
        </div>
      </section>

      <dialog id="signupDialog" class="modal">
        <form id="signupForm" class="auth-form" method="dialog">
          <div class="modal-header">
            <h2>Crear cuenta local</h2>
            <button class="icon-button" type="button" id="closeSignupBtn" aria-label="Cerrar">${icons.close}</button>
          </div>
          <label>
            Nombre
            <input name="name" required placeholder="Tu nombre" />
          </label>
          <label>
            Correo
            <input name="email" type="email" required placeholder="tu@email.com" />
          </label>
          <label>
            Contrasena
            <input name="password" type="password" minlength="4" required placeholder="Minimo 4 caracteres" />
          </label>
          <button class="secondary-button full" type="submit">Crear y entrar</button>
          <p id="signupError" class="form-error" role="alert"></p>
        </form>
      </dialog>
    </main>
  `;

  root.querySelector("#openSignupBtn").addEventListener("click", () => {
    root.querySelector("#signupDialog").showModal();
  });

  root.querySelector("#closeSignupBtn").addEventListener("click", () => {
    root.querySelector("#signupDialog").close();
  });

  root.querySelector("#loginForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      login(data.get("email").toString(), data.get("password").toString());
      onAuth();
    } catch (error) {
      root.querySelector("#loginError").textContent = error.message;
    }
  });

  root.querySelector("#signupForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      const account = createAccount({
        name: data.get("name").toString(),
        email: data.get("email").toString(),
        password: data.get("password").toString(),
      });
      setSession(account);
      onAuth();
    } catch (error) {
      root.querySelector("#signupError").textContent = error.message;
    }
  });
}
