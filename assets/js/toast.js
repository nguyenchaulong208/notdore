/**
 * toast.js — Toast notification system for NotDore
 * Replace alert() with non-blocking, styled toasts
 */
(function () {
  'use strict';

  var container = null;
  var toastQueue = [];
  var MAX_VISIBLE = 3;
  var AUTO_HIDE_DELAY = 4000;

  function initContainer() {
    if (container) return container;
    container = document.createElement('div');
    container.className = 'nd-toast-container';
    container.setAttribute('aria-live', 'polite');
    container.setAttribute('aria-atomic', 'true');
    document.body.appendChild(container);
    return container;
  }

  function createToast(title, message, type, duration) {
    type = type || 'info';
    duration = duration || AUTO_HIDE_DELAY;
    var id = 'toast-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5);

    var icons = {
      success: '\u2713',
      error: '\u2715',
      info: '\u2139\uFE0F'
    };

    var icon = icons[type] || icons.info;

    var toast = document.createElement('div');
    toast.id = id;
    toast.className = 'nd-toast nd-toast--' + type;
    toast.setAttribute('role', 'alert');

    toast.innerHTML =
      '<span class="nd-toast-icon" aria-hidden="true">' + icon + '</span>' +
      '<div class="nd-toast-body">' +
        '<div class="nd-toast-title">' + (title || '') + '</div>' +
        (message ? '<div class="nd-toast-message">' + message + '</div>' : '') +
      '</div>' +
      '<button class="nd-toast-close" aria-label="Đóng">\u00D7</button>';

    var closeBtn = toast.querySelector('.nd-toast-close');
    closeBtn.addEventListener('click', function () {
      removeToast(toast);
    });

    var c = initContainer();
    c.appendChild(toast);

    setTimeout(function () {
      removeToast(toast);
    }, duration);

    return id;
  }

  function removeToast(toast) {
    if (!toast || !toast.parentNode) return;
    toast.classList.add('removing');
    setTimeout(function () {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 300);
  }

  function showToast(title, message, type, duration) {
    if (typeof title === 'string') {
      return createToast(title, message, type, duration);
    }
    // Fallback for alert() replacement: showToast(message)
    return createToast('Thông báo', title, 'info', message);
  }

  // Public API
  window.NotDoreToast = {
    success: function (title, message, duration) {
      return createToast(title, message, 'success', duration);
    },
    error: function (title, message, duration) {
      return createToast(title, message, 'error', duration);
    },
    info: function (title, message, duration) {
      return createToast(title, message, 'info', duration);
    },
    // Replace alert() calls: showInfo('message')
    showInfo: function (message, duration) {
      return createToast('Thông báo', message, 'info', duration);
    },
    // Replace alert() calls: showError('message')
    showError: function (message, duration) {
      return createToast('Lỗi', message, 'error', duration);
    },
    // Replace alert() calls: showSuccess('message')
    showSuccess: function (message, duration) {
      return createToast('Thành công', message, 'success', duration);
    }
  };

  // Global toast function for easy access
  window.showToast = function (title, message, type, duration) {
    if (arguments.length === 1) {
      return window.NotDoreToast.showInfo(title);
    }
    return createToast(title, message, type, duration);
  };
})();
