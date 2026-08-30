async function loadConfig() {
  const response = await fetch('/api/config', {
    credentials: 'same-origin'
  });

  const config = await response.json();

  window.CSRF_TOKEN = config.csrfToken;
  window.CURRENT_USER = config.user;

  const qrCodeImage = document.getElementById('qrCodeImage');
  const portfolioLink = document.getElementById('portfolioLink');

  if (qrCodeImage) {
    qrCodeImage.src = config.qrCodeDataUrl;
  }

  if (portfolioLink) {
    portfolioLink.href = config.portfolioUrl;
  }
}

function initNavigation() {
  const navToggle = document.getElementById('navToggle');
  const navMenu = document.getElementById('navMenu');

  if (!navToggle || !navMenu) return;

  navToggle.addEventListener('click', () => {
    const isExpanded = navToggle.getAttribute('aria-expanded') === 'true';
    navToggle.setAttribute('aria-expanded', String(!isExpanded));
    navMenu.classList.toggle('show');
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  try {
    await loadConfig();
    initNavigation();
  } catch (error) {
    console.error('UI initialization error:', error);
  }
});
