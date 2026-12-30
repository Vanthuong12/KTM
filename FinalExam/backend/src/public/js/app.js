/* =========================================================================
   ApexCRM Client Runtime v2 — Theme, Sidebar Collapse, Global Search,
   Confirm Modal, Toast, Password Toggle, API Helper, PWA Engine
   ========================================================================= */
(function () {
  // ---------- Theme (Dark / Light Mode) ----------
  function applyTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('apexcrm_theme', t);
    document.querySelectorAll('[data-theme-icon-sun]').forEach((el) => el.classList.toggle('hidden', t !== 'dark'));
    document.querySelectorAll('[data-theme-icon-moon]').forEach((el) => el.classList.toggle('hidden', t === 'dark'));
    document.querySelectorAll('[data-theme-label]').forEach((el) => {
      el.textContent = t === 'dark' ? 'Chế độ sáng' : 'Chế độ tối';
    });
    window.dispatchEvent(new CustomEvent('apexcrm:themechange', { detail: { theme: t } }));
  }

  window.getApexTheme = () => document.documentElement.getAttribute('data-theme') || 'light';
  window.setApexTheme = applyTheme;

  const savedTheme = localStorage.getItem('apexcrm_theme') || 'light';
  applyTheme(savedTheme);

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-toggle-theme]')) {
      applyTheme(window.getApexTheme() === 'dark' ? 'light' : 'dark');
    }
  });

  // ---------- Collapsible Sidebar (Desktop) ----------
  const shell = document.getElementById('appShell');
  const collapseBtn = document.getElementById('collapseSidebarBtn');
  if (shell) {
    if (localStorage.getItem('apexcrm_sidebar_collapsed') === '1') {
      shell.classList.add('sidebar-collapsed');
    }
    if (collapseBtn) {
      collapseBtn.addEventListener('click', () => {
        shell.classList.toggle('sidebar-collapsed');
        localStorage.setItem(
          'apexcrm_sidebar_collapsed',
          shell.classList.contains('sidebar-collapsed') ? '1' : '0'
        );
      });
    }
  }

  // ---------- Mobile Sidebar Drawer ----------
  const menuBtn = document.getElementById('menuToggle');
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  if (menuBtn && sidebar && overlay) {
    menuBtn.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      overlay.classList.toggle('open');
    });
    overlay.addEventListener('click', () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('open');
    });
  }

  // ---------- Toast Notifications ----------
  function getToastContainer() {
    let el = document.getElementById('toastContainer');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toastContainer';
      el.className = 'toast-container';
      document.body.appendChild(el);
    }
    return el;
  }

  const TOAST_ICONS = { success: '✓', error: '✕', warning: '!', info: 'i' };
  window.showToast = function (message, type = 'info') {
    const container = getToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span style="font-weight:800;font-size:15px;">${TOAST_ICONS[type] || 'i'}</span><span style="flex:1;"></span>`;
    toast.querySelector('span:last-child').textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 3600);
  };

  // ---------- Custom Confirm Modal (Promise-based) ----------
  window.confirmAction = function ({
    title = 'Xác nhận thao tác',
    message = 'Bạn có chắc chắn muốn thực hiện thao tác này?',
    confirmText = 'Xác nhận',
    danger = true,
  } = {}) {
    const modal = document.getElementById('confirmModal');
    if (!modal) return Promise.resolve(window.confirm(message));

    return new Promise((resolve) => {
      document.getElementById('confirmTitle').textContent = title;
      document.getElementById('confirmMessage').textContent = message;
      const okBtn = document.getElementById('confirmOkBtn');
      const cancelBtn = document.getElementById('confirmCancelBtn');
      okBtn.textContent = confirmText;
      okBtn.className = danger ? 'btn btn-danger' : 'btn btn-primary';

      const cleanup = (result) => {
        modal.classList.remove('open');
        okBtn.onclick = null;
        cancelBtn.onclick = null;
        resolve(result);
      };
      okBtn.onclick = () => cleanup(true);
      cancelBtn.onclick = () => cleanup(false);
      modal.classList.add('open');
    });
  };

  // ---------- Show / Hide Password Toggle ----------
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-toggle-password]');
    if (!btn) return;
    const input = document.getElementById(btn.dataset.togglePassword);
    if (!input) return;
    const isPw = input.type === 'password';
    input.type = isPw ? 'text' : 'password';
    btn.setAttribute('aria-label', isPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
    const eye = btn.querySelector('.pw-eye');
    const eyeOff = btn.querySelector('.pw-eye-off');
    if (eye && eyeOff) {
      eye.classList.toggle('hidden', isPw);
      eyeOff.classList.toggle('hidden', !isPw);
    }
  });

  // ---------- Unified REST API Helper ----------
  window.apiFetch = async function (url, options = {}) {
    const headers = { ...(options.headers || {}) };
    const isFormData = options.body instanceof FormData;
    if (!isFormData && options.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const token = localStorage.getItem('apexcrm_token');
    if (token && !headers.Authorization) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(url, {
      credentials: 'same-origin',
      ...options,
      headers,
      body: isFormData
        ? options.body
        : options.body && typeof options.body !== 'string'
        ? JSON.stringify(options.body)
        : options.body,
    });

    if (res.status === 204) return null;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error?.message || `Yêu cầu thất bại (HTTP ${res.status})`;
      const err = new Error(msg);
      err.status = res.status;
      err.code = data?.error?.code;
      if (res.status === 401 && !url.includes('/api/auth/login') && !url.includes('/api/auth/register')) {
        localStorage.removeItem('apexcrm_token');
        window.location.href = '/login';
      }
      throw err;
    }
    return data;
  };

  window.formatVND = function (num) {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(Number(num) || 0);
  };

  // ---------- Modals ----------
  window.openModal = function (id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('open');
  };
  window.closeModal = function (id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  };
  document.addEventListener('click', (e) => {
    if (e.target.classList && e.target.classList.contains('modal-backdrop')) {
      e.target.classList.remove('open');
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop.open').forEach((m) => m.classList.remove('open'));
      const sr = document.getElementById('globalSearchResults');
      if (sr) sr.classList.remove('open');
    }
  });

  // ---------- Global Search (Topbar) ----------
  const searchInput = document.getElementById('globalSearchInput');
  const searchResults = document.getElementById('globalSearchResults');
  let searchTimer = null;

  function escHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[m]));
  }

  if (searchInput && searchResults) {
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim();
      clearTimeout(searchTimer);
      if (q.length < 1) {
        searchResults.classList.remove('open');
        searchResults.innerHTML = '';
        return;
      }
      searchTimer = setTimeout(async () => {
        try {
          const { data } = await window.apiFetch(`/api/search?q=${encodeURIComponent(q)}`);
          const parts = [];
          if (data.leads?.length) {
            parts.push('<div class="search-group-title">Khách hàng tiềm năng</div>');
            data.leads.forEach((l) => {
              parts.push(`<a class="search-item" href="/leads/${l._id}"><div><div class="search-item-title">${escHtml(l.fullName)}</div><div class="search-item-sub">${escHtml(l.company)} · ${escHtml(l.phone)}</div></div><span class="badge badge-${l.stage}">${escHtml(l.stage)}</span></a>`);
            });
          }
          if (data.quotes?.length) {
            parts.push('<div class="search-group-title">Báo giá</div>');
            data.quotes.forEach((qt) => {
              parts.push(`<a class="search-item" href="/quotes/${qt._id}"><div><div class="search-item-title">${escHtml(qt.quoteCode)} — ${escHtml(qt.title)}</div><div class="search-item-sub">${window.formatVND(qt.totalAmount)}</div></div><span class="badge badge-${qt.status}">${escHtml(qt.status)}</span></a>`);
            });
          }
          if (data.consultations?.length) {
            parts.push('<div class="search-group-title">Lịch tư vấn</div>');
            data.consultations.forEach((c) => {
              parts.push(`<a class="search-item" href="/consultations"><div><div class="search-item-title">${escHtml(c.title)}</div><div class="search-item-sub">${escHtml(c.leadId?.fullName || '')}</div></div><span class="badge badge-${c.status}">${escHtml(c.status)}</span></a>`);
            });
          }
          if (data.users?.length) {
            parts.push('<div class="search-group-title">Tài khoản</div>');
            data.users.forEach((u) => {
              parts.push(`<a class="search-item" href="/accounts?q=${encodeURIComponent(u.email)}"><div><div class="search-item-title">${escHtml(u.name)}</div><div class="search-item-sub">${escHtml(u.email)}</div></div><span class="badge badge-role">${escHtml(u.role)}</span></a>`);
            });
          }
          searchResults.innerHTML = parts.length
            ? parts.join('')
            : '<div style="padding:16px;text-align:center;color:var(--text-muted);font-size:13px;">Không tìm thấy kết quả phù hợp.</div>';
          searchResults.classList.add('open');
        } catch (_err) {
          searchResults.classList.remove('open');
        }
      }, 220);
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.global-search')) {
        searchResults.classList.remove('open');
      }
    });
  }

  // ---------- Logout ----------
  document.querySelectorAll('[data-logout]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await window.apiFetch('/api/auth/logout', { method: 'POST' });
      } catch (_err) {}
      localStorage.removeItem('apexcrm_token');
      window.location.href = '/login';
    });
  });

  // ---------- Online / Offline Indicator ----------
  const netBanner = document.getElementById('networkBanner');
  function updateNetworkUI() {
    if (!netBanner) return;
    netBanner.classList.toggle('show', !navigator.onLine);
  }
  window.addEventListener('online', () => {
    updateNetworkUI();
    window.showToast('Đã khôi phục kết nối mạng.', 'success');
  });
  window.addEventListener('offline', updateNetworkUI);
  updateNetworkUI();

  // ---------- Progressive Web App (PWA) ----------
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    });
  }

  let deferredPrompt = null;
  const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

  function showInstallControls(show) {
    document.querySelectorAll('[data-pwa-install]').forEach((el) => {
      el.classList.toggle('hidden', !show);
    });
    const banner = document.getElementById('pwaBanner');
    if (banner && show && !localStorage.getItem('apexcrm_pwa_dismissed')) {
      banner.classList.add('show');
    }
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    showInstallControls(true);
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    showInstallControls(false);
    const banner = document.getElementById('pwaBanner');
    if (banner) banner.classList.remove('show');
    window.showToast('Đã cài đặt ApexCRM lên thiết bị!', 'success');
  });

  if (!isStandalone) {
    document.querySelectorAll('[data-pwa-install]').forEach((el) => el.classList.remove('hidden'));
  }

  document.addEventListener('click', async (e) => {
    const installBtn = e.target.closest('[data-pwa-install]');
    if (installBtn) {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          deferredPrompt = null;
          showInstallControls(false);
        }
      } else {
        const guideModal = document.getElementById('pwaGuideModal');
        if (guideModal) {
          const iosNote = document.getElementById('pwaIosHint');
          if (iosNote) iosNote.classList.toggle('hidden', !isIos);
          window.openModal('pwaGuideModal');
        }
      }
    }
    if (e.target.closest('[data-pwa-dismiss]')) {
      localStorage.setItem('apexcrm_pwa_dismissed', '1');
      const banner = document.getElementById('pwaBanner');
      if (banner) banner.classList.remove('show');
    }
  });
})();
