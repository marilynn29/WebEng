/**
 * auth.js - Authentication Module
 * Handles User and Admin login/logout with LocalStorage session management.
 * Credentials are hardcoded (no real backend).
 */
import { showToast } from './app.js';

// ---- Hardcoded credentials ----
const CREDENTIALS = {
  user: { email: 'user@savorbook.com', password: 'user123', name: 'Pranjal Dewani' },
  admin: { email: 'admin@savorbook.com', password: 'admin123', name: 'Admin' }
};

const SESSION_KEY = 'vrb_session';

// ---- Session helpers ----
function getSession() {
  const data = localStorage.getItem(SESSION_KEY);
  return data ? JSON.parse(data) : null;
}

function setSession(role, name, email) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ role, name, email, loggedInAt: Date.now() }));
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

// ---- Public API for other scripts ----
window.VRBAuth = { getSession, clearSession };

// ---- Init on page load ----
document.addEventListener('DOMContentLoaded', () => {
  const page = window.location.pathname.split('/').pop() || 'index.html';
  const session = getSession();

  // ---- Guard: Require login for all pages except login.html ----
  if (page !== 'login.html') {
    if (!session) {
      // Redirect to login.html immediately if not authenticated
      window.location.href = 'login.html';
      return;
    }
    // Guard: admin.html requires admin role
    if (page === 'admin.html' && session.role !== 'admin') {
      showToast('Access denied. Admin privileges required.', 'error');
      setTimeout(() => { window.location.href = 'index.html'; }, 1200);
      return;
    }
  } else {
    // Guard: if already logged in and visiting login.html, redirect appropriately
    if (session) {
      if (session.role === 'admin') {
        window.location.href = 'admin.html';
      } else {
        window.location.href = 'index.html';
      }
      return;
    }
    initLoginPage();
  }

  // ---- Update navbar based on session ----
  updateNavbar();
});

// ---- Login page logic ----
function initLoginPage() {
  // Tab switching
  const tabs = document.querySelectorAll('.login-tab');
  const userForm = document.getElementById('user-login-form');
  const adminForm = document.getElementById('admin-login-form');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      const role = tab.dataset.role;
      if (role === 'user') {
        userForm.classList.add('active');
        adminForm.classList.remove('active');
      } else {
        adminForm.classList.add('active');
        userForm.classList.remove('active');
      }
    });
  });

  // User form submit
  userForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('user-email').value.trim();
    const password = document.getElementById('user-password').value;
    const errorEl = document.getElementById('user-login-error');

    if (email === CREDENTIALS.user.email && password === CREDENTIALS.user.password) {
      setSession('user', CREDENTIALS.user.name, email);
      showToast(`Welcome back, ${CREDENTIALS.user.name}!`, 'success');
      setTimeout(() => { window.location.href = 'index.html'; }, 800);
    } else {
      errorEl.textContent = 'Invalid email or password. Please try again.';
      errorEl.style.display = 'block';
    }
  });

  // Admin form submit
  adminForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('admin-email').value.trim();
    const password = document.getElementById('admin-password').value;
    const errorEl = document.getElementById('admin-login-error');

    if (email === CREDENTIALS.admin.email && password === CREDENTIALS.admin.password) {
      setSession('admin', CREDENTIALS.admin.name, email);
      showToast('Welcome, Admin! Redirecting to dashboard...', 'success');
      setTimeout(() => { window.location.href = 'admin.html'; }, 800);
    } else {
      errorEl.textContent = 'Invalid admin credentials. Please try again.';
      errorEl.style.display = 'block';
    }
  });
}

// ---- Dynamic navbar update ----
function updateNavbar() {
  const session = getSession();
  const navMenu = document.getElementById('nav-menu');
  if (!navMenu) return;

  // Get current page name
  const page = window.location.pathname.split('/').pop() || 'index.html';

  // Remove any existing auth link (Login / Logout / Admin)
  navMenu.querySelectorAll('.nav-auth-item').forEach(el => el.remove());

  if (session) {
    // Show role-appropriate links
    if (session.role === 'admin') {
      const adminLi = document.createElement('li');
      adminLi.className = 'nav-auth-item';
      const isActive = page === 'admin.html' ? 'active' : '';
      adminLi.innerHTML = `<a href="admin.html" class="nav-link ${isActive}">Admin</a>`;
      navMenu.appendChild(adminLi);
    }

    // Add logout button
    const logoutLi = document.createElement('li');
    logoutLi.className = 'nav-auth-item';
    logoutLi.innerHTML = `<a href="#" class="nav-link" id="nav-logout-btn" style="color: #E17055;">Logout (${session.name})</a>`;
    navMenu.appendChild(logoutLi);

    logoutLi.querySelector('#nav-logout-btn').addEventListener('click', (e) => {
      e.preventDefault();
      clearSession();
      showToast('Logged out successfully.', 'info');
      setTimeout(() => { window.location.href = 'login.html'; }, 600);
    });
  } else {
    // Show Login link
    const loginLi = document.createElement('li');
    loginLi.className = 'nav-auth-item';
    const isActive = page === 'login.html' ? 'active' : '';
    loginLi.innerHTML = `<a href="login.html" class="nav-link ${isActive}">Login</a>`;
    navMenu.appendChild(loginLi);
  }
}
