console.log("✅ services.js loaded");



// Utility: show messages
function setMessage(elementId, message, type = '') {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = message;
  el.className = `form-message ${type}`;
}

// Fetch CSRF + portfolio link
async function initConfig() {
  try {
    const res = await fetch('/api/config');
    const data = await res.json();

    // Insert CSRF tokens
    const contactCsrf = document.getElementById('contactCsrf');
    const serviceCsrf = document.getElementById('serviceCsrf');
    if (contactCsrf) contactCsrf.value = data.csrfToken;
    if (serviceCsrf) serviceCsrf.value = data.csrfToken;

    // Portfolio link
    const portfolioLink = document.getElementById('portfolioLink');
    if (portfolioLink) portfolioLink.href = data.portfolioUrl;
  } catch (err) {
    console.error('Failed to load config:', err);
  }
}

// Contact form handler
function initContactForm() {
  const form = document.getElementById('contactForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault(); // stop reload
    setMessage('contactMessageBox', '');

    const payload = {
      name: document.getElementById('contactName').value,
      email: document.getElementById('contactEmail').value, // ✅ visitor email
      message: document.getElementById('contactMessage').value,
      csrfToken: document.getElementById('contactCsrf').value
    };

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (res.ok) {
        setMessage('contactMessageBox', data.message, 'success');
        form.reset();
      } else {
        setMessage('contactMessageBox', data.error || 'Failed to send message.', 'error');
      }
    } catch (err) {
      setMessage('contactMessageBox', 'Error sending message.', 'error');
    }
  });
}

// Service request form handler
function initServiceRequestForm() {
  const form = document.getElementById('serviceRequestForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault(); // stop reload
    setMessage('serviceRequestMessage', '');

    const payload = {
      serviceType: document.getElementById('serviceType').value,
      location: document.getElementById('location').value,
      email: document.getElementById('serviceEmail').value, // ✅ visitor email
      preferredDate: document.getElementById('preferredDate').value,
      details: document.getElementById('details').value,
      csrfToken: document.getElementById('serviceCsrf').value
    };

    try {
      const res = await fetch('/api/service-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (res.ok) {
        setMessage('serviceRequestMessage', data.message, 'success');
        form.reset();
      } else {
        setMessage('serviceRequestMessage', data.error || 'Failed to submit request.', 'error');
      }
    } catch (err) {
      setMessage('serviceRequestMessage', 'Error submitting request.', 'error');
    }
  });
}

// Init everything
document.addEventListener('DOMContentLoaded', () => {
  console.log("✅ services.js loaded");
  initConfig();
  initContactForm();
  initServiceRequestForm();
});
