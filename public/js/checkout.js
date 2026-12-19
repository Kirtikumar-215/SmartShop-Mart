/**
 * SmartShop Checkout & Form Validation Module
 * Validates customer details, previews order summary, opens WhatsApp
 * Click-to-Chat, and requires explicit customer confirmation before clearing cart.
 */
(function (root) {
  'use strict';

  function normalizeCustomerPhone(raw) {
    var digits = String(raw || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.indexOf('91') === 0) {
      return digits.slice(2);
    }
    if (digits.length === 11 && digits.charAt(0) === '0') {
      return digits.slice(1);
    }
    return digits;
  }

  function validateCustomerDetails(input) {
    var data = input || {};
    var name = String(data.name || '').trim();
    var rawPhone = String(data.phone || '').trim();
    var phoneDigits = normalizeCustomerPhone(rawPhone);
    var address = String(data.address || '').trim();
    var notes = String(data.notes || '').trim();

    var errors = {};

    if (name.length < 2) {
      errors.name = 'Please enter your full name (at least 2 characters).';
    } else if (name.length > 80) {
      errors.name = 'Name must be 80 characters or fewer.';
    }

    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      errors.phone = 'Please enter a valid 10-digit Indian mobile number.';
    }

    if (address.length < 5) {
      errors.address = 'Please enter your complete delivery address (at least 5 characters).';
    } else if (address.length > 300) {
      errors.address = 'Delivery address must be 300 characters or fewer.';
    }

    if (notes.length > 300) {
      errors.notes = 'Order notes must be 300 characters or fewer.';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
      sanitized: {
        name: name,
        phone: phoneDigits,
        address: address,
        notes: notes
      }
    };
  }

  function initCheckout(deps) {
    var cart = deps.cart;
    var config = deps.config;
    var formatCurrency = deps.formatCurrency;
    var whatsapp = deps.whatsapp;
    var showToast = deps.showToast;

    var modalEl = document.getElementById('checkoutModal');
    var cartOffcanvasEl = document.getElementById('cartOffcanvas');
    var proceedBtn = document.getElementById('proceedCheckoutBtn');
    var formStep = document.getElementById('checkoutFormStep');
    var confirmStep = document.getElementById('checkoutConfirmStep');
    var form = document.getElementById('checkoutForm');
    var summaryList = document.getElementById('checkoutSummaryItems');

    var nameInput = document.getElementById('customerName');
    var phoneInput = document.getElementById('customerPhone');
    var addressInput = document.getElementById('customerAddress');
    var notesInput = document.getElementById('customerNotes');

    var nameError = document.getElementById('customerNameError');
    var phoneError = document.getElementById('customerPhoneError');
    var addressError = document.getElementById('customerAddressError');

    var messagePreview = document.getElementById('orderMessagePreview');
    var reopenLink = document.getElementById('reopenWhatsappLink');
    var copyBtn = document.getElementById('copyOrderMsgBtn');
    var keepCartBtn = document.getElementById('keepCartBtn');
    var confirmClearBtn = document.getElementById('confirmClearCartBtn');

    if (!modalEl || !form) return null;

    var checkoutModal = root.bootstrap ? root.bootstrap.Modal.getOrCreateInstance(modalEl) : null;
    var lastMessage = '';

    function showFormStep() {
      formStep.classList.remove('d-none');
      confirmStep.classList.add('d-none');
    }

    function showConfirmStep(message, url) {
      lastMessage = message;
      messagePreview.textContent = message;
      reopenLink.setAttribute('href', url);
      var longNotice = document.getElementById('longOrderNotice');
      if (longNotice) {
        longNotice.classList.toggle('d-none', String(url || '').length <= 4000);
      }
      formStep.classList.add('d-none');
      confirmStep.classList.remove('d-none');
    }

    function renderSummary(summary) {
      summaryList.textContent = '';
      if (!summary.validItems.length) {
        var empty = document.createElement('p');
        empty.className = 'small text-secondary mb-0';
        empty.textContent = 'No in-stock items selected.';
        summaryList.appendChild(empty);
        return;
      }

      summary.validItems.forEach(function (item) {
        var row = document.createElement('div');
        row.className = 'summary-row';

        var left = document.createElement('div');
        left.className = 'min-w-0';

        var title = document.createElement('div');
        title.className = 'fw-semibold text-dark';
        title.textContent = item.name;

        var meta = document.createElement('div');
        meta.className = 'text-secondary small';
        meta.textContent = formatCurrency(item.price, config) + ' × ' + item.quantity;

        left.appendChild(title);
        left.appendChild(meta);

        var right = document.createElement('div');
        right.className = 'fw-bold text-nowrap';
        right.textContent = formatCurrency(item.subtotal, config);

        row.appendChild(left);
        row.appendChild(right);
        summaryList.appendChild(row);
      });
    }

    function clearFieldErrors() {
      [nameInput, phoneInput, addressInput, notesInput].forEach(function (el) {
        if (el) el.classList.remove('is-invalid');
      });
    }

    function applyFieldErrors(errors) {
      clearFieldErrors();
      var firstInvalid = null;

      if (errors.name) {
        nameInput.classList.add('is-invalid');
        nameError.textContent = errors.name;
        firstInvalid = firstInvalid || nameInput;
      }
      if (errors.phone) {
        phoneInput.classList.add('is-invalid');
        phoneError.textContent = errors.phone;
        firstInvalid = firstInvalid || phoneInput;
      }
      if (errors.address) {
        addressInput.classList.add('is-invalid');
        addressError.textContent = errors.address;
        firstInvalid = firstInvalid || addressInput;
      }
      if (firstInvalid) {
        firstInvalid.focus();
      }
    }

    // Clear inline validation state as user types
    [nameInput, phoneInput, addressInput].forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', function () {
        el.classList.remove('is-invalid');
      });
    });

    if (proceedBtn) {
      proceedBtn.addEventListener('click', function () {
        var summary = cart.getSummary();
        if (summary.validItems.length === 0) {
          showToast('Add at least one in-stock item before placing an order.', 'warning');
          return;
        }
        if (summary.unavailableItems.length > 0) {
          showToast('Some out-of-stock items are excluded from the order total.', 'warning');
        }
        clearFieldErrors();
        renderSummary(summary);
        showFormStep();

        if (cartOffcanvasEl && root.bootstrap) {
          var offcanvas = root.bootstrap.Offcanvas.getInstance(cartOffcanvasEl);
          if (offcanvas) offcanvas.hide();
        }
        if (checkoutModal) checkoutModal.show();
      });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var summary = cart.getSummary();
      if (summary.validItems.length === 0) {
        showToast('Your cart has no available items to order.', 'warning');
        if (checkoutModal) checkoutModal.hide();
        return;
      }

      var validation = validateCustomerDetails({
        name: nameInput.value,
        phone: phoneInput.value,
        address: addressInput.value,
        notes: notesInput.value
      });

      if (!validation.valid) {
        applyFieldErrors(validation.errors);
        return;
      }

      var message = whatsapp.formatOrderMessage({
        config: config,
        customer: validation.sanitized,
        summary: summary
      });

      var waUrl;
      try {
        waUrl = whatsapp.buildWhatsAppUrl(config.WHATSAPP_NUMBER, message);
      } catch (err) {
        showToast(err.message || 'Invalid store WhatsApp number.', 'error');
        return;
      }

      // Transition to confirmation step FIRST so even if popup blocker stops window.open,
      // the customer always has a working link and copy button.
      showConfirmStep(message, waUrl);

      try {
        root.open(waUrl, '_blank', 'noopener,noreferrer');
      } catch (e) {
        // Fallback direct button is visible on the confirmation step
      }

      showToast('WhatsApp opened — tap Send there to complete your order.', 'success');
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', async function () {
        if (!lastMessage) return;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(lastMessage);
            showToast('Order message copied to clipboard.', 'success');
          } else {
            throw new Error('Clipboard unavailable');
          }
        } catch (e) {
          var range = document.createRange();
          range.selectNodeContents(messagePreview);
          var sel = root.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
          showToast('Message selected — press Ctrl+C to copy.', 'warning');
        }
      });
    }

    if (keepCartBtn) {
      keepCartBtn.addEventListener('click', function () {
        showFormStep();
        if (checkoutModal) checkoutModal.hide();
        showToast('Your cart items are safely saved.', 'success');
      });
    }

    if (confirmClearBtn) {
      confirmClearBtn.addEventListener('click', function () {
        cart.clear();
        form.reset();
        clearFieldErrors();
        showFormStep();
        if (checkoutModal) checkoutModal.hide();
        showToast('Thank you! Your cart has been cleared.', 'success');
      });
    }

    modalEl.addEventListener('hidden.bs.modal', function () {
      showFormStep();
    });

    return {
      renderSummary: renderSummary
    };
  }

  var api = {
    normalizeCustomerPhone: normalizeCustomerPhone,
    validateCustomerDetails: validateCustomerDetails,
    initCheckout: initCheckout
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.SmartShopCheckout = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
