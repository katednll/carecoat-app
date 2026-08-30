function setMessage(elementId, message, type = '') {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = message;
  el.className = `form-message ${type}`;
}

async function postJson(url, data) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'CSRF-Token': window.CSRF_TOKEN || ''
    },
    credentials: 'same-origin',
    body: JSON.stringify(data)
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || 'Request failed.');
  }

  return result;
}

function initRegister() {
  const form = document.getElementById('registerForm');
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setMessage('registerMessage', '');

    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());

    try {
      await postJson('/api/register', payload);
      setMessage('registerMessage', 'Registration successful. You can now log in.', 'success');
      form.reset();
    } catch (error) {
      setMessage('registerMessage', error.message, 'error');
    }
  });
}

function initLogin() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setMessage('loginMessage', '');

    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());

    try {
      const result = await postJson('/api/login', payload);
      setMessage('loginMessage', `Welcome, ${result.user.username}. Logged in as ${result.user.role}.`, 'success');
      form.reset();

      if (result.user.role === 'admin') {
        window.location.href = '/dashboard';
      }
    } catch (error) {
      setMessage('loginMessage', error.message, 'error');
    }
  });
}

function initLogout() {
  const logoutBtn = document.getElementById('logoutBtn');
  if (!logoutBtn) return;

  logoutBtn.addEventListener('click', async () => {
    try {
      await postJson('/api/logout', {});
      setMessage('loginMessage', 'Logged out successfully.', 'success');
    } catch (error) {
      setMessage('loginMessage', error.message, 'error');
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initRegister();
  initLogin();
  initLogout();
});
