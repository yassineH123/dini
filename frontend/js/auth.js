// js/auth.js
import { showAlert, validateEmail, validateMoroccanPhone } from './utils.js';

// ================ LOGIN ================
export function setupLogin() {
  const loginForm = document.getElementById('loginForm');
  if (!loginForm) return;

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const identifier = document.getElementById('identifier').value.trim();
    const password = document.getElementById('password').value;
    const btn = e.target.querySelector('button');
    const originalText = btn.innerHTML;

    if (!identifier || !password) {
      showAlert('Veuillez remplir tous les champs', 'danger');
      return;
    }

    btn.disabled = true;
    btn.innerHTML = '<span class="loader"></span> Connexion en cours...';

    const API_URL = 'http://localhost:5000/api/auth/login';

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Erreur du serveur');
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user || {}));

      showAlert(`Connexion réussie ! Bienvenue ${data.user?.name || ''} 🎉`, 'success');

      setTimeout(() => {
        window.location.href = 'search.html';
      }, 1500);

    } catch (err) {
      let message = 'Erreur inconnue';
      if (err.message.includes('Failed to fetch') || err.name === 'TypeError') {
        message = 'Impossible de contacter le serveur. Vérifiez que le backend est lancé';
      } else if (err.message.includes('404')) {
        message = 'Endpoint non trouvé. Vérifiez l\'URL du backend';
      } else if (err.message.includes('CORS')) {
        message = 'Problème CORS. Ajoutez cors() dans votre serveur Express';
      } else {
        message = err.message || 'Identifiants incorrects';
      }
      showAlert(message, 'danger');
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalText;
    }
  });
}

// ================ SIGNUP ================
export function setupSignup() {
  const signupForm = document.getElementById('signupForm');
  const otpSection = document.getElementById('otpSection');
  const otpForm = document.getElementById('otpForm');
  
  if (!signupForm) return;

  let tempData = {};

  // Formulaire d'inscription
  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value.trim();
    const identifier = document.getElementById('identifier').value.trim();
    const password = document.getElementById('password').value;

    if (!validateEmail(identifier) && !validateMoroccanPhone(identifier)) {
      return showAlert('Veuillez entrer un email valide ou un numéro marocain (+212...)', 'danger');
    }

    const btn = e.target.querySelector('button');
    btn.innerHTML = '<span class="loader"></span> Envoi en cours...';
    btn.disabled = true;

    try {
      await apiFetch('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ name, identifier, password })
      });

      tempData = { name, identifier, password };
      showAlert('Code OTP envoyé avec succès !', 'success');
      signupForm.style.display = 'none';
      otpSection.style.display = 'block';
    } catch (err) {
      showAlert(err.message);
    } finally {
      btn.innerHTML = '<i class="fas fa-arrow-right"></i> Créer mon compte';
      btn.disabled = false;
    }
  });

  // Vérification OTP
  if (otpForm) {
    otpForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const otp = document.getElementById('otp').value.trim();
      const btn = e.target.querySelector('button');
      btn.disabled = true;

      try {
        const data = await apiFetch('/auth/verify-otp', {
          method: 'POST',
          body: JSON.stringify({ ...tempData, otp })
        });

        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        showAlert('Compte créé avec succès ! Bienvenue !', 'success');
        setTimeout(() => window.location.href = 'search.html', 1500);
      } catch (err) {
        showAlert(err.message || 'Code OTP incorrect');
      } finally {
        btn.disabled = false;
      }
    });
  }
}

// ================ LOGOUT ================
export function setupLogout() {
  const logoutLink = document.getElementById('logout');
  if (!logoutLink) return;

  logoutLink.addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.clear();
    showAlert('Déconnexion réussie !', 'success');
    setTimeout(() => window.location.href = 'index.html', 1000);
  });
}