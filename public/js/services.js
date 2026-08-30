function setMessage(elementId, message, type = '') {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = message;
  el.className = `form-message ${type}`;
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'CSRF-Token': window.CSRF_TOKEN || '',
      ...(options.headers || {})
    },
    ...options
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || 'Request failed.');
  }

  return result;
}

function initContactForm() {
  const form = document.getElementById('contactForm');
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setMessage('contactMessageBox', '');

    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    payload.captcha = '7';
    try {
      await requestJson('/api/contact', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      setMessage('contactMessageBox', 'Your message has been sent successfully.', 'success');
      form.reset();
    } catch (error) {
      setMessage('contactMessageBox', error.message, 'error');
    }
  });
}

function initServiceRequestForm() {
  const form = document.getElementById('serviceRequestForm');
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setMessage('serviceRequestMessage', '');

    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());

    try {
      await requestJson('/api/service-requests', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      setMessage('serviceRequestMessage', 'Service request submitted successfully.', 'success');
      form.reset();
    } catch (error) {
      setMessage('serviceRequestMessage', error.message, 'error');
    }
  });
}

async function loadRequests() {
  const container = document.getElementById('requestsContainer');
  if (!container) return;

  try {
    const result = await requestJson('/api/service-requests');
    container.innerHTML = '';

    if (!result.requests.length) {
      container.innerHTML = '<p>No service requests found.</p>';
      return;
    }

    result.requests.forEach((request) => {
      const card = document.createElement('article');
      card.className = 'request-card';

      const adminControls = window.location.pathname === '/dashboard'
        ? `
          <label for="status-${request.id}">Update Status</label>
          <select id="status-${request.id}">
            <option ${request.status === 'Pending' ? 'selected' : ''}>Pending</option>
            <option ${request.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
            <option ${request.status === 'Completed' ? 'selected' : ''}>Completed</option>
            <option ${request.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>
          <button class="btn btn-secondary" data-request-id="${request.id}">Save</button>
        `
        : '';

      card.innerHTML = `
        <span class="status-badge">${request.status}</span>
        <h3>${request.serviceType}</h3>
        <p><strong>Customer:</strong> ${request.customerName}</p>
        <p><strong>Location:</strong> ${request.location}</p>
        <p><strong>Preferred Date:</strong> ${request.preferredDate}</p>
        <p><strong>Details:</strong> ${request.details}</p>
        ${adminControls}
      `;

      container.appendChild(card);
    });

    bindAdminStatusActions();
  } catch (error) {
    const adminMessage = document.getElementById('adminMessage');
    if (adminMessage) {
      adminMessage.textContent = error.message;
      adminMessage.className = 'form-message error';
    }
  }
}

function bindAdminStatusActions() {
  const buttons = document.querySelectorAll('[data-request-id]');

  buttons.forEach((button) => {
    button.addEventListener('click', async () => {
      const requestId = button.getAttribute('data-request-id');
      const select = document.getElementById(`status-${requestId}`);
      const status = select.value;

      try {
        await requestJson(`/api/service-requests/${requestId}`, {
          method: 'PATCH',
          body: JSON.stringify({ status })
        });

        const adminMessage = document.getElementById('adminMessage');
        if (adminMessage) {
          adminMessage.textContent = 'Request status updated successfully.';
          adminMessage.className = 'form-message success';
        }

        loadRequests();
      } catch (error) {
        const adminMessage = document.getElementById('adminMessage');
        if (adminMessage) {
          adminMessage.textContent = error.message;
          adminMessage.className = 'form-message error';
        }
      }
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initContactForm();
  initServiceRequestForm();
  loadRequests();
});
