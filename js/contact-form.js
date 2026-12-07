/* ==========================================================================
   Accessible Contact Form Validation & Delivery Workflow
   - Validates on blur (if edited) and submit; clears errors on input.
   - Moves focus to first invalid field on failed submit.
   - Supports optional Formspree endpoint via data-endpoint attribute,
     plus direct Email & WhatsApp message composition fallback.
   ========================================================================== */

(() => {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const statusBox = document.getElementById('form-status');
  const submitBtn = form.querySelector('button[type="submit"]');
  const whatsappSendBtn = document.getElementById('send-whatsapp-btn');

  const fields = Array.from(form.querySelectorAll('input[name], select[name], textarea[name]')).filter(
    (el) => el.type !== 'hidden' && el.getAttribute('aria-hidden') !== 'true'
  );

  function getErrorMessage(field) {
    const { validity, value } = field;
    const trimmed = value.trim();

    if (field.required && !trimmed) {
      return `Please enter your ${field.dataset.label || field.name}.`;
    }
    if (validity.typeMismatch && field.type === 'email') {
      return 'Please enter a valid email address (e.g. name@company.com).';
    }
    if (validity.tooShort) {
      return `Please provide at least ${field.minLength} characters.`;
    }
    return '';
  }

  function setFieldError(field, message) {
    const errorEl = document.getElementById(`${field.id}-error`);
    if (message) {
      field.setAttribute('aria-invalid', 'true');
      if (errorEl) errorEl.textContent = message;
    } else {
      field.removeAttribute('aria-invalid');
      if (errorEl) errorEl.textContent = '';
    }
  }

  function validateField(field) {
    const msg = getErrorMessage(field);
    setFieldError(field, msg);
    return !msg;
  }

  fields.forEach((field) => {
    let touched = false;
    field.addEventListener('input', () => {
      if (field.getAttribute('aria-invalid') === 'true') {
        validateField(field);
      }
      if (field.value.trim().length > 0) touched = true;
    });

    field.addEventListener('blur', () => {
      if (touched || field.value.trim().length > 0) {
        validateField(field);
      }
    });
  });

  function showStatus(type, htmlText) {
    if (!statusBox) return;
    statusBox.hidden = false;
    statusBox.className = `form-status form-status--${type}`;
    statusBox.textContent = htmlText;
  }

  function buildSummaryText() {
    const data = new FormData(form);
    const name = (data.get('name') || '').toString().trim();
    const email = (data.get('email') || '').toString().trim();
    const service = (data.get('service') || '').toString().trim();
    const message = (data.get('message') || '').toString().trim();
    return { name, email, service, message };
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    // Honeypot check
    const trap = form.querySelector('input[name="website_url"]');
    if (trap && trap.value.trim() !== '') {
      return;
    }

    let firstInvalid = null;
    for (const field of fields) {
      const ok = validateField(field);
      if (!ok && !firstInvalid) {
        firstInvalid = field;
      }
    }

    if (firstInvalid) {
      showStatus('error', 'Please review the highlighted fields before sending.');
      firstInvalid.focus();
      return;
    }

    const endpoint = (form.dataset.endpoint || '').trim();
    const { name, email, service, message } = buildSummaryText();

    if (endpoint) {
      if (submitBtn) submitBtn.disabled = true;
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: new FormData(form),
        });
        if (!res.ok) throw new Error('Submission failed');
        form.reset();
        showStatus('success', 'Thank you. Your inquiry has been sent and I will reply shortly.');
      } catch {
        showStatus(
          'error',
          'Could not submit via form endpoint right now. Please use the Email or WhatsApp option below.'
        );
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
      return;
    }

    // Static-hosting fallback: open pre-filled email client and confirm visually
    const subject = encodeURIComponent(`Portfolio Inquiry (${service || 'Project'}) — ${name}`);
    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\nService: ${service}\n\nProject Details:\n${message}`
    );
    window.location.href = `mailto:abdullkais.a@gmail.com?subject=${subject}&body=${body}`;
    showStatus(
      'success',
      'Your email app has been opened with your inquiry details. You can also send directly via WhatsApp.'
    );
  });

  if (whatsappSendBtn) {
    whatsappSendBtn.addEventListener('click', () => {
      let firstInvalid = null;
      for (const field of fields) {
        const ok = validateField(field);
        if (!ok && !firstInvalid) firstInvalid = field;
      }
      if (firstInvalid) {
        showStatus('error', 'Please complete the required fields to compose your WhatsApp message.');
        firstInvalid.focus();
        return;
      }
      const { name, email, service, message } = buildSummaryText();
      const text = encodeURIComponent(
        `Hi Abdul Kais, I'm ${name} (${email}).\nService: ${service}\n\n${message}`
      );
      window.open(`https://wa.me/919567519543?text=${text}`, '_blank', 'noopener,noreferrer');
      showStatus('success', 'WhatsApp chat opened with your pre-filled project inquiry.');
    });
  }
})();
