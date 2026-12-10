let deferredPrompt = null;

// ==================== INISIALISASI ====================
document.addEventListener('DOMContentLoaded', () => {
  loadDB();
  initTheme();
  initPWA();
  initNetworkBadge();
  initKeyboardShortcuts();
  renderQuickLoginList();
  restoreSession();
});

window.addEventListener('popstate', (event) => {
  if (!state.user) return;
  const targetPage = (event.state && event.state.page) || 'beranda';
  navigateTo(targetPage, false);
});

// ==================== TEMA (DARK/LIGHT) ====================
function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'dark') {
    document.documentElement.classList.add('dark');
  }
}

function toggleDarkMode() {
  const isDark = document.documentElement.classList.toggle('dark');
  localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
  showToast(isDark ? 'Mode Gelap diaktifkan.' : 'Mode Terang diaktifkan.', 'info');
  if (state.user && state.activePage === 'beranda') {
    renderDashboardCharts();
  }
}

// ==================== PWA & JARINGAN ====================
function initPWA() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    const banner = document.getElementById('pwaInstallBanner');
    if (banner) banner.classList.remove('hidden');
  });
  const btn = document.getElementById('pwaInstallBtn');
  if (btn) {
    btn.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      document.getElementById('pwaInstallBanner').classList.add('hidden');
    });
  }
}

function initNetworkBadge() {
  const update = () => {
    const badge = document.getElementById('connectionBadge');
    if (!badge) return;
    if (navigator.onLine) {
      badge.className = 'hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800';
      badge.innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-500"></span><span>Online</span>';
    } else {
      badge.className = 'hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800';
      badge.innerHTML = '<span class="w-2 h-2 rounded-full bg-amber-500"></span><span>Offline</span>';
    }
  };
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  update();
}

// ==================== SHORTCUT KEYBOARD ====================
function initKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    if (!state.user) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCommandPalette();
    }
    if (e.key === 'Escape') {
      ['commandPaletteModal', 'dynamicModal', 'backupSyncModal', 'shareAppModal', 'confirmModal'].forEach(closeModal);
      closeMobileDrawer();
    }
  });
}

// ==================== TOAST & MODAL UTILITAS ====================
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const styles = {
    success: 'bg-emerald-600 text-white',
    info: 'bg-blue-700 text-white',
    warning: 'bg-amber-500 text-slate-950',
    error: 'bg-red-600 text-white'
  };
  const toast = document.createElement('div');
  toast.className = `pointer-events-auto px-4 py-3 rounded-xl shadow-lg text-xs font-extrabold flex items-center justify-between gap-3 animate-toast ${styles[type] || styles.info}`;
  toast.innerHTML = `<span>${escapeHTML(message)}</span><button type="button" onclick="this.parentElement.remove()" class="opacity-80 hover:opacity-100">✕</button>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

function escapeHTML(str = '') {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('hidden');
  if (id !== 'mobileDrawer') el.classList.add('flex');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('hidden');
  el.classList.remove('flex');
}

function openDynamicModal(title, bodyHTML, maxWidth = 'max-w-lg') {
  document.getElementById('dynamicModalTitle').textContent = title;
  document.getElementById('dynamicModalBody').innerHTML = bodyHTML;
  const card = document.getElementById('dynamicModalCard');
  card.className = `bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden animate-fade-in`;
  openModal('dynamicModal');
}

function showConfirm(title, message, onOk, opts = {}) {
  document.getElementById('confirmTitle').textContent = title;
  document.getElementById('confirmMessage').textContent = message;
  const subEl = document.getElementById('confirmSubtitle');
  const okBtn = document.getElementById('confirmOkBtn');
  const cancelBtn = document.getElementById('confirmCancelBtn');

  if (opts.subtitle) {
    subEl.textContent = opts.subtitle;
    subEl.classList.remove('hidden');
  } else {
    subEl.classList.add('hidden');
  }
  okBtn.textContent = opts.okText || 'Ya, Lanjutkan';
  cancelBtn.textContent = opts.cancelText || 'Batal';

  const cleanup = () => {
    closeModal('confirmModal');
    okBtn.onclick = null;
    cancelBtn.onclick = null;
  };
  okBtn.onclick = () => {
    cleanup();
    if (typeof onOk === 'function') onOk();
  };
  cancelBtn.onclick = cleanup;
  openModal('confirmModal');
}

// ==================== AUTH & LOG OUT ====================
function switchLoginTab(mode) {
  const qPanel = document.getElementById('quickLoginPanel');
  const mPanel = document.getElementById('manualLoginPanel');
  const qBtn = document.getElementById('tabQuickBtn');
  const mBtn = document.getElementById('tabManualBtn');
  showLoginError('');

  if (mode === 'quick') {
    qPanel.classList.remove('hidden');
    mPanel.classList.add('hidden');
    qBtn.className = 'py-2 rounded-lg text-xs font-extrabold transition bg-white dark:bg-slate-700 text-blue-700 dark:text-white shadow-sm';
    mBtn.className = 'py-2 rounded-lg text-xs font-extrabold transition text-slate-500 dark:text-slate-400';
  } else {
    qPanel.classList.add('hidden');
    mPanel.classList.remove('hidden');
    mBtn.className = 'py-2 rounded-lg text-xs font-extrabold transition bg-white dark:bg-slate-700 text-blue-700 dark:text-white shadow-sm';
    qBtn.className = 'py-2 rounded-lg text-xs font-extrabold transition text-slate-500 dark:text-slate-400';
  }
}

function showLoginError(msg) {
  const box = document.getElementById('loginErrorBox');
  if (!box) return;
  if (!msg) {
    box.classList.add('hidden');
    box.textContent = '';
  } else {
    box.textContent = msg;
    box.classList.remove('hidden');
  }
}

function renderQuickLoginList() {
  const container = document.getElementById('quickAccountsList');
  if (!container) return;
  container.innerHTML = state.db.users.map((u) => `
    <button type="button" onclick="loginAsUser('${u.id}', true)"
      class="w-full flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 hover:border-blue-500 hover:bg-blue-50/60 dark:hover:bg-blue-950/50 transition text-left group">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-9 h-9 rounded-full ${u.role === 'Admin' ? 'bg-indigo-100 text-indigo-700' : 'bg-blue-100 text-blue-700'} font-extrabold text-xs flex items-center justify-center shrink-0">
          ${escapeHTML(u.nama.charAt(0).toUpperCase())}
        </div>
        <div class="min-w-0">
          <p class="text-xs font-extrabold text-slate-900 dark:text-white truncate group-hover:text-blue-700">${escapeHTML(u.nama)}</p>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">${u.role === 'Admin' ? 'Administrator • Semua Kelas' : 'Guru Kelas ' + escapeHTML(u.kelasAkses)}</p>
        </div>
      </div>
      <span class="text-xs font-bold text-blue-700 dark:text-blue-400 shrink-0">Masuk →</span>
    </button>
  `).join('');
}

function handleManualLogin(e) {
  e.preventDefault();
  const username = document.getElementById('loginUsername').value.trim().toLowerCase();
  const password = document.getElementById('loginPassword').value;
  const remember = document.getElementById('loginRemember').checked;
  const found = state.db.users.find((u) => u.username.toLowerCase() === username && u.password === password);

  if (!found) {
    showLoginError('Username atau kata sandi tidak sesuai.');
    return;
  }
  loginAsUser(found.id, remember);
}

function loginAsUser(userId, persist = true) {
  const user = state.db.users.find((u) => u.id === userId);
  if (!user) return;

  state.user = user;
  state.activeKelas = user.kelasAkses && user.kelasAkses !== 'Semua' ? user.kelasAkses : '3A';
  state.navHistory = ['beranda'];
  state.historyIndex = 0;
  state.activePage = 'beranda';

  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id }));
    if (persist) {
      localStorage.setItem(PERSIST_USER_KEY, JSON.stringify({ userId: user.id }));
    } else {
      localStorage.removeItem(PERSIST_USER_KEY);
    }
  } catch (e) {}

  window.history.replaceState({ page: 'beranda' }, '', '#beranda');
  enterApp();
  showToast(`Selamat datang, ${user.nama}!`, 'success');
}

function restoreSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(PERSIST_USER_KEY);
    if (raw) {
      const { userId } = JSON.parse(raw);
      const user = state.db.users.find((u) => u.id === userId);
      if (user) {
        state.user = user;
        state.activeKelas = user.kelasAkses && user.kelasAkses !== 'Semua' ? user.kelasAkses : '3A';
        const hashPage = window.location.hash.replace('#', '');
        const validIds = getAvailableNavItems().map((n) => n.id);
        state.activePage = validIds.includes(hashPage) ? hashPage : 'beranda';
        state.navHistory = [state.activePage];
        state.historyIndex = 0;
        enterApp();
        return;
      }
    }
  } catch (e) {}
  performCleanLogout();
}

function enterApp() {
  document.getElementById('loginView').classList.add('hidden');
  document.getElementById('loginView').classList.remove('flex');
  document.getElementById('appShell').classList.remove('hidden');

  const roleText = state.user.role === 'Admin' ? 'Administrator' : `Guru Kelas ${state.user.kelasAkses}`;
  const initialChar = (state.user.nama || 'G').charAt(0).toUpperCase();

  ['sidebarUserName', 'drawerUserName'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.textContent = state.user.nama;
  });
  ['sidebarUserRole', 'drawerUserRole'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.textContent = roleText;
  });
  ['sidebarAvatar', 'drawerAvatar'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.textContent = initialChar;
  });

  renderNav();
  renderClassSwitchBar();
  renderPage();
}

function destroyAllCharts() {
  Object.values(state.charts).forEach((ch) => {
    try { ch.destroy(); } catch (e) {}
  });
  state.charts = {};
}

function performCleanLogout() {
  closeMobileDrawer();
  destroyAllCharts();
  ['commandPaletteModal', 'dynamicModal', 'backupSyncModal', 'shareAppModal', 'confirmModal'].forEach(closeModal);

  state.user = null;
  state.activePage = 'beranda';
  state.navHistory = ['beranda'];
  state.historyIndex = 0;
  state.hasUnsavedDraft = false;

  try {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(PERSIST_USER_KEY);
  } catch (e) {}

  document.getElementById('appShell').classList.add('hidden');
  const loginView = document.getElementById('loginView');
  loginView.classList.remove('hidden');
  loginView.classList.add('flex');

  const pwdEl = document.getElementById('loginPassword');
  if (pwdEl) pwdEl.value = '';
  showLoginError('');
  renderQuickLoginList();
  switchLoginTab('quick');
  window.history.replaceState({}, '', window.location.pathname);
}

function handleLogout() {
  const currentName = (state.user && state.user.nama) || 'Pengguna Aktif';
  const draftWarn = state.hasUnsavedDraft ? ' Terdapat perubahan draft yang belum disimpan.' : '';
  showConfirm(
    'Konfirmasi Log Out (Keluar)',
    `Sesi aktif untuk "${currentName}" akan ditutup dan dikembalikan ke halaman login.${draftWarn} Lanjutkan Log Out?`,
    () => {
      performCleanLogout();
      showToast('Anda telah berhasil Log Out dari sesi aktif.', 'info');
    },
    {
      subtitle: 'SiKelas 3 • SDN 016 Sangatta Utara',
      okText: 'Ya, Log Out',
      cancelText: 'Batal'
    }
  );
}

// ==================== NAVIGASI, BACK & HOME ====================
function getAvailableNavItems() {
  const items = [...NAV_ITEMS];
  if (state.user && state.user.role === 'Admin') {
    items.push({
      id: 'akun',
      label: 'Kelola Akun',
      shortLabel: 'Akun',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.273-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01-.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>'
    });
  }
  return items;
}

function getPageLabel(pageId) {
  const item = getAvailableNavItems().find((i) => i.id === pageId);
  return item ? item.label : 'Beranda';
}

function navigateTo(pageId, pushHistory = true) {
  const valid = getAvailableNavItems().some((i) => i.id === pageId);
  if (!valid) pageId = 'beranda';

  if (pushHistory && pageId !== state.activePage) {
    state.navHistory = state.navHistory.slice(0, state.historyIndex + 1);
    state.navHistory.push(pageId);
    state.historyIndex = state.navHistory.length - 1;
    window.history.pushState({ page: pageId }, '', `#${pageId}`);
  }

  state.activePage = pageId;
  renderNav();
  renderPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setActivePage(pageId) {
  navigateTo(pageId, true);
}

function goBack() {
  if (state.historyIndex > 0) {
    state.historyIndex -= 1;
    const prevPage = state.navHistory[state.historyIndex];
    navigateTo(prevPage, false);
    window.history.replaceState({ page: prevPage }, '', `#${prevPage}`);
  } else if (state.activePage !== 'beranda') {
    goHome();
  } else {
    showToast('Anda sudah berada di halaman awal (Beranda).', 'info');
  }
}

function goHome() {
  if (state.activePage === 'beranda') {
    showToast('Anda sudah berada di Beranda.', 'info');
    return;
  }
  navigateTo('beranda', true);
}

function updateHeaderNavigationState() {
  const backBtn = document.getElementById('headerBackBtn');
  const homeBtn = document.getElementById('headerHomeBtn');
  const titleEl = document.getElementById('pageTitle');
  const bcEl = document.getElementById('breadcrumbBar');

  const currentLabel = getPageLabel(state.activePage);
  titleEl.textContent = currentLabel;

  const canGoBack = state.historyIndex > 0 || state.activePage !== 'beranda';
  backBtn.disabled = !canGoBack;
  if (state.historyIndex > 0) {
    const prevLabel = getPageLabel(state.navHistory[state.historyIndex - 1]);
    backBtn.title = `Kembali ke ${prevLabel}`;
  } else {
    backBtn.title = state.activePage !== 'beranda' ? 'Kembali ke Beranda' : 'Sudah di halaman awal';
  }

  if (state.activePage === 'beranda') {
    homeBtn.classList.add('opacity-50');
    bcEl.innerHTML = `<span>SDN 016 Sangatta Utara</span> <span>•</span> <span class="font-bold text-blue-700 dark:text-blue-400">Kelas ${state.activeKelas}</span>`;
  } else {
    homeBtn.classList.remove('opacity-50');
    bcEl.innerHTML = `
      <button type="button" onclick="goHome()" class="hover:text-blue-700 hover:underline font-semibold">Beranda</button>
      <span>/</span>
      <span class="font-bold text-slate-700 dark:text-slate-200">${escapeHTML(currentLabel)}</span>
      <span>•</span>
      <span class="text-blue-700 dark:text-blue-400 font-bold">Kelas ${state.activeKelas}</span>
    `;
  }
}

function openMobileDrawer() {
  renderMobileDrawerNav();
  openModal('mobileDrawer');
}

function closeMobileDrawer() {
  closeModal('mobileDrawer');
}

function renderMobileDrawerNav() {
  const items = getAvailableNavItems();
  const el = document.getElementById('mobileDrawerNav');
  if (!el) return;
  el.innerHTML = items.map((item) => {
    const active = state.activePage === item.id;
    return `
      <button type="button" onclick="closeMobileDrawer(); setActivePage('${item.id}');"
        class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-extrabold transition ${
          active ? 'bg-blue-700 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
        }">
        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">${item.icon}</svg>
        <span class="truncate">${item.label}</span>
      </button>
    `;
  }).join('');
}

function renderNav() {
  const items = getAvailableNavItems();
  document.getElementById('desktopNav').innerHTML = items.map((item) => {
    const active = state.activePage === item.id;
    return `
      <button type="button" onclick="setActivePage('${item.id}')"
        class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition ${
          active ? 'bg-blue-700 text-white shadow-md shadow-blue-700/20' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
        }">
        <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">${item.icon}</svg>
        <span class="truncate">${item.label}</span>
      </button>
    `;
  }).join('');

  const mobileItems = items.slice(0, 5);
  document.getElementById('mobileBottomNav').innerHTML = mobileItems.map((item) => {
    const active = state.activePage === item.id;
    return `
      <button type="button" onclick="setActivePage('${item.id}')"
        class="flex flex-col items-center justify-center py-1 px-2 rounded-xl min-w-[52px] transition ${
          active ? 'text-blue-700 dark:text-blue-400' : 'text-slate-400 hover:text-slate-600'
        }">
        <div class="p-1 rounded-lg ${active ? 'bg-blue-50 dark:bg-blue-950' : ''}">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="${active ? '2.3' : '1.8'}" viewBox="0 0 24 24">${item.icon}</svg>
        </div>
        <span class="text-[10px] font-bold mt-0.5">${item.shortLabel || item.label}</span>
      </button>
    `;
  }).join('');

  renderMobileDrawerNav();
}

function renderClassSwitchBar() {
  const bar = document.getElementById('classSwitchBar');
  const allowed = state.user.role === 'Admin' || state.user.kelasAkses === 'Semua'
    ? KELAS_LIST
    : [state.user.kelasAkses];

  if (!allowed.includes(state.activeKelas)) {
    state.activeKelas = allowed[0];
  }

  bar.innerHTML = `
    <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0">Kelas Aktif:</span>
    ${allowed.map((kls) => `
      <button type="button" onclick="switchKelas('${kls}')"
        class="px-3 py-1 rounded-lg text-xs font-extrabold transition shrink-0 ${
          state.activeKelas === kls
            ? 'bg-blue-700 text-white shadow-sm'
            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
        }">
        Kelas ${kls}
      </button>
    `).join('')}
    <span class="ml-auto text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0 hidden sm:inline">
      KKM Sekolah: <strong class="text-blue-700 dark:text-blue-400">${state.db.kkm}</strong>
    </span>
  `;
}

function switchKelas(kls) {
  state.activeKelas = kls;
  renderClassSwitchBar();
  renderPage();
  showToast(`Beralih ke Kelas ${kls}`, 'info');
}

// ==================== ROUTER HALAMAN ====================
function renderPage() {
  updateHeaderNavigationState();
  destroyAllCharts();
  const main = document.getElementById('mainContent');

  switch (state.activePage) {
    case 'beranda':
      renderBerandaPage(main);
      break;
    case 'murid':
      renderMuridPage(main);
      break;
    case 'absensi':
      renderAbsensiPage(main);
      break;
    case 'nilai':
      renderNilaiPage(main);
      break;
    case 'jurnal':
      renderJurnalPage(main);
      break;
    case 'jadwal':
      renderJadwalPage(main);
      break;
    case 'akun':
      renderAkunPage(main);
      break;
    default:
      renderBerandaPage(main);
  }
}

// ==================== 1. HALAMAN BERANDA ====================
function renderBerandaPage(main) {
  const muridKelas = state.db.murid.filter((m) => m.kelas === state.activeKelas);
  const absenToday = state.db.absensi[`${todayISO()}|${state.activeKelas}`] || {};
  const hadirCount = Object.values(absenToday).filter((v) => v === 'H').length;
  const jurnalKelas = state.db.jurnal.filter((j) => j.kelas === state.activeKelas);

  const remedialList = [];
  muridKelas.forEach((m) => {
    MAPEL_LIST.forEach((mp) => {
      const avg = hitungNilaiAkhir(state.db.nilai[`${m.id}|${mp}`]);
      if (avg !== null && avg < state.db.kkm) {
        remedialList.push({ murid: m, mapel: mp, nilai: avg });
      }
    });
  });

  main.innerHTML = `
    <div class="rounded-3xl bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-800 text-white p-6 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <span class="inline-block px-2.5 py-1 rounded-full bg-white/15 text-[11px] font-bold mb-2">Tahun Ajaran Aktif • Kelas ${state.activeKelas}</span>
        <h2 class="text-xl sm:text-2xl font-extrabold tracking-tight">Halo, ${escapeHTML(state.user.nama)}</h2>
        <p class="text-xs sm:text-sm text-blue-100 mt-1">Pantau kehadiran, capaian nilai KKM, dan jurnal harian Kelas ${state.activeKelas} dari satu tempat.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" onclick="setActivePage('absensi')" class="px-4 py-2.5 rounded-xl bg-white text-blue-800 font-extrabold text-xs hover:bg-blue-50 transition shadow-sm">
          Isi Absensi Hari Ini
        </button>
        <button type="button" onclick="openJurnalModal()" class="px-4 py-2.5 rounded-xl bg-blue-600/80 hover:bg-blue-600 border border-white/20 text-white font-extrabold text-xs transition">
          + Jurnal Mengajar
        </button>
      </div>
    </div>

    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <div onclick="setActivePage('murid')" class="cursor-pointer p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 transition shadow-xs">
        <p class="text-xs font-bold text-slate-500 dark:text-slate-400">Total Murid (${state.activeKelas})</p>
        <p class="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">${muridKelas.length}</p>
        <p class="text-[11px] text-blue-600 dark:text-blue-400 font-semibold mt-1">L: ${muridKelas.filter(m => m.jk === 'L').length} • P: ${muridKelas.filter(m => m.jk === 'P').length}</p>
      </div>

      <div onclick="setActivePage('absensi')" class="cursor-pointer p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition shadow-xs">
        <p class="text-xs font-bold text-slate-500 dark:text-slate-400">Hadir Hari Ini</p>
        <p class="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">${hadirCount} / ${muridKelas.length}</p>
        <p class="text-[11px] text-slate-500 mt-1">${muridKelas.length ? Math.round((hadirCount / muridKelas.length) * 100) : 0}% tercatat hadir</p>
      </div>

      <div onclick="setActivePage('nilai')" class="cursor-pointer p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500 transition shadow-xs">
        <p class="text-xs font-bold text-slate-500 dark:text-slate-400">Perlu Pendampingan</p>
        <p class="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">${remedialList.length}</p>
        <p class="text-[11px] text-slate-500 mt-1">Nilai di bawah KKM (${state.db.kkm})</p>
      </div>

      <div onclick="setActivePage('jurnal')" class="cursor-pointer p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 transition shadow-xs">
        <p class="text-xs font-bold text-slate-500 dark:text-slate-400">Jurnal Mengajar</p>
        <p class="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">${jurnalKelas.length}</p>
        <p class="text-[11px] text-slate-500 mt-1">Catatan tersimpan</p>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-sm font-extrabold text-slate-900 dark:text-white">Distribusi Kehadiran (${todayISO()})</h3>
          <button type="button" onclick="setActivePage('absensi')" class="text-xs font-bold text-blue-700 dark:text-blue-400 hover:underline">Kelola →</button>
        </div>
        <div class="h-56 flex items-center justify-center">
          <canvas id="attendanceChart"></canvas>
        </div>
      </div>

      <div class="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-sm font-extrabold text-slate-900 dark:text-white">Rata-rata Nilai vs KKM (${state.db.kkm})</h3>
          <button type="button" onclick="setActivePage('nilai')" class="text-xs font-bold text-blue-700 dark:text-blue-400 hover:underline">Detail →</button>
        </div>
        <div class="h-56">
          <canvas id="gradesChart"></canvas>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <h3 class="text-sm font-extrabold text-slate-900 dark:text-white mb-3">Murid di Bawah KKM (${state.db.kkm})</h3>
        ${remedialList.length === 0 ? `
          <p class="text-xs text-emerald-600 dark:text-emerald-400 font-semibold py-4">Semua nilai tercatat di kelas ${state.activeKelas} sudah memenuhi KKM.</p>
        ` : `
          <div class="space-y-2">
            ${remedialList.map((r) => `
              <div onclick="openMurid360Modal('${r.murid.id}')" class="cursor-pointer flex items-center justify-between p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 hover:bg-amber-100/70 transition">
                <div>
                  <p class="text-xs font-extrabold text-slate-900 dark:text-white">${escapeHTML(r.murid.nama)}</p>
                  <p class="text-[11px] text-slate-500 dark:text-slate-400">${escapeHTML(r.mapel)}</p>
                </div>
                <span class="px-2.5 py-1 rounded-lg bg-amber-500 text-white text-xs font-extrabold">${r.nilai}</span>
              </div>
            `).join('')}
          </div>
        `}
      </div>

      <div class="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-sm font-extrabold text-slate-900 dark:text-white">Jurnal Mengajar Terbaru</h3>
          <button type="button" onclick="setActivePage('jurnal')" class="text-xs font-bold text-blue-700 dark:text-blue-400 hover:underline">Lihat Semua</button>
        </div>
        ${jurnalKelas.length === 0 ? `
          <p class="text-xs text-slate-400 py-4">Belum ada jurnal untuk kelas ${state.activeKelas}.</p>
        ` : `
          <div class="space-y-2">
            ${jurnalKelas.slice(0, 3).map((j) => `
              <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700">
                <div class="flex items-center justify-between text-[11px] font-bold text-blue-700 dark:text-blue-400">
                  <span>${escapeHTML(j.mapel)}</span>
                  <span class="text-slate-400">${escapeHTML(j.tanggal)}</span>
                </div>
                <p class="text-xs font-bold text-slate-800 dark:text-white mt-1">${escapeHTML(j.materi)}</p>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </div>
  `;

  renderDashboardCharts();
}

function renderDashboardCharts() {
  destroyAllCharts();
  const isDark = document.documentElement.classList.contains('dark');
  const textColor = isDark ? '#cbd5e1' : '#475569';
  const gridColor = isDark ? 'rgba(148,163,184,0.15)' : 'rgba(148,163,184,0.25)';

  const absen = state.db.absensi[`${todayISO()}|${state.activeKelas}`] || {};
  const counts = { H: 0, I: 0, S: 0, A: 0 };
  Object.values(absen).forEach((s) => { if (counts[s] !== undefined) counts[s]++; });
  const totalMarked = counts.H + counts.I + counts.S + counts.A;

  const ctx1 = document.getElementById('attendanceChart');
  if (ctx1 && typeof Chart !== 'undefined') {
    state.charts.attendance = new Chart(ctx1, {
      type: 'doughnut',
      data: {
        labels: totalMarked ? ['Hadir', 'Izin', 'Sakit', 'Alpa'] : ['Belum Diisi'],
        datasets: [{
          data: totalMarked ? [counts.H, counts.I, counts.S, counts.A] : [1],
          backgroundColor: totalMarked ? ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'] : ['#cbd5e1'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { color: textColor, font: { size: 11, weight: 'bold' } } }
        }
      }
    });
  }

  const muridKelas = state.db.murid.filter((m) => m.kelas === state.activeKelas);
  const avgs = MAPEL_LIST.map((mp) => {
    const scores = muridKelas
      .map((m) => hitungNilaiAkhir(state.db.nilai[`${m.id}|${mp}`]))
      .filter((v) => v !== null);
    return scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  });

  const ctx2 = document.getElementById('gradesChart');
  if (ctx2 && typeof Chart !== 'undefined') {
    state.charts.grades = new Chart(ctx2, {
      type: 'bar',
      data: {
        labels: MAPEL_LIST.map((m) => m.length > 10 ? m.slice(0, 10) + '.' : m),
        datasets: [{
          label: 'Rata-rata Kelas',
          data: avgs,
          backgroundColor: avgs.map((v) => (v >= state.db.kkm ? '#2563eb' : v > 0 ? '#f59e0b' : '#94a3b8')),
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { beginAtZero: true, max: 100, ticks: { color: textColor }, grid: { color: gridColor } },
          x: { ticks: { color: textColor, font: { size: 10 } }, grid: { display: false } }
        },
        plugins: {
          legend: { display: false }
        }
      }
    });
  }
}

// ==================== 2. HALAMAN DATA MURID & PROFIL 360 ====================
function renderMuridPage(main) {
  main.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="flex flex-1 gap-2">
        <input id="muridSearchInput" type="text" value="${escapeHTML(state.muridSearch)}" oninput="state.muridSearch=this.value; renderMuridTableRows();"
          placeholder="Cari nama atau NISN murid..." class="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-600" />
        <select onchange="state.muridGenderFilter=this.value; renderMuridTableRows();"
          class="px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold">
          <option value="Semua" ${state.muridGenderFilter === 'Semua' ? 'selected' : ''}>Semua L/P</option>
          <option value="L" ${state.muridGenderFilter === 'L' ? 'selected' : ''}>Laki-laki</option>
          <option value="P" ${state.muridGenderFilter === 'P' ? 'selected' : ''}>Perempuan</option>
        </select>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" onclick="openBulkMuridModal()" class="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-extrabold transition">Import Massal</button>
        <button type="button" onclick="exportMuridCSV()" class="px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-extrabold transition">Ekspor CSV</button>
        <button type="button" onclick="openMuridFormModal()" class="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold shadow-sm transition">+ Tambah Murid</button>
      </div>
    </div>

    <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 dark:bg-slate-800/80 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
              <th class="py-3 px-4">Murid</th>
              <th class="py-3 px-4">NISN</th>
              <th class="py-3 px-4">L/P</th>
              <th class="py-3 px-4">Wali Murid</th>
              <th class="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody id="muridTableBody" class="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm"></tbody>
        </table>
      </div>
    </div>
  `;
  renderMuridTableRows();
}

function renderMuridTableRows() {
  const tbody = document.getElementById('muridTableBody');
  if (!tbody) return;
  const q = state.muridSearch.toLowerCase();
  const list = state.db.murid.filter((m) => {
    const matchKelas = m.kelas === state.activeKelas;
    const matchJK = state.muridGenderFilter === 'Semua' || m.jk === state.muridGenderFilter;
    const matchQ = !q || m.nama.toLowerCase().includes(q) || (m.nisn || '').toLowerCase().includes(q);
    return matchKelas && matchJK && matchQ;
  });

  tbody.innerHTML = list.length === 0 ? `
    <tr><td colspan="5" class="py-10 text-center text-slate-400 text-xs">Tidak ada data murid yang cocok di Kelas ${state.activeKelas}.</td></tr>
  ` : list.map((m) => `
    <tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
      <td class="py-3 px-4 font-bold text-slate-900 dark:text-white">
        <button type="button" onclick="openMurid360Modal('${m.id}')" class="hover:text-blue-700 dark:hover:text-blue-400 text-left">
          ${escapeHTML(m.nama)}
        </button>
      </td>
      <td class="py-3 px-4 font-mono text-xs text-slate-500">${escapeHTML(m.nisn || '-')}</td>
      <td class="py-3 px-4">
        <span class="px-2 py-0.5 rounded-md text-[11px] font-extrabold ${m.jk === 'L' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'}">${m.jk}</span>
      </td>
      <td class="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">${escapeHTML(m.wali || '-')}</td>
      <td class="py-3 px-4 text-right space-x-1 whitespace-nowrap">
        <button type="button" onclick="openMurid360Modal('${m.id}')" class="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-bold">Profil 360°</button>
        <button type="button" onclick="openMuridFormModal('${m.id}')" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold">Edit</button>
        <button type="button" onclick="deleteMurid('${m.id}')" class="px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400 text-xs font-bold">Hapus</button>
      </td>
    </tr>
  `).join('');
}

function openMuridFormModal(id = null) {
  const m = id ? state.db.murid.find((x) => x.id === id) : null;
  openDynamicModal(m ? 'Edit Data Murid' : 'Tambah Murid Baru', `
    <form onsubmit="saveMuridForm(event, '${id || ''}')" class="space-y-3">
      <div>
        <label class="block text-xs font-bold mb-1">Nama Lengkap *</label>
        <input id="fMuridNama" required value="${escapeHTML(m ? m.nama : '')}" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold mb-1">NISN</label>
          <input id="fMuridNisn" value="${escapeHTML(m ? m.nisn : '')}" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold mb-1">Jenis Kelamin</label>
          <select id="fMuridJK" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="L" ${!m || m.jk === 'L' ? 'selected' : ''}>Laki-laki (L)</option>
            <option value="P" ${m && m.jk === 'P' ? 'selected' : ''}>Perempuan (P)</option>
          </select>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold mb-1">Nama Wali</label>
          <input id="fMuridWali" value="${escapeHTML(m ? m.wali : '')}" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold mb-1">No. HP Wali</label>
          <input id="fMuridHp" value="${escapeHTML(m ? m.hp : '')}" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
        </div>
      </div>
      <div class="pt-3 flex justify-end gap-2">
        <button type="button" onclick="closeModal('dynamicModal')" class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-extrabold">Simpan Murid</button>
      </div>
    </form>
  `);
}

function saveMuridForm(e, id) {
  e.preventDefault();
  const payload = {
    nama: document.getElementById('fMuridNama').value.trim(),
    nisn: document.getElementById('fMuridNisn').value.trim(),
    jk: document.getElementById('fMuridJK').value,
    wali: document.getElementById('fMuridWali').value.trim(),
    hp: document.getElementById('fMuridHp').value.trim(),
    kelas: state.activeKelas
  };
  if (id) {
    const idx = state.db.murid.findIndex((x) => x.id === id);
    if (idx >= 0) state.db.murid[idx] = { ...state.db.murid[idx], ...payload };
    showToast('Data murid diperbarui.');
  } else {
    state.db.murid.push({ id: genId('m'), ...payload, catatan: [] });
    showToast('Murid baru ditambahkan.');
  }
  saveDB();
  closeModal('dynamicModal');
  renderPage();
}

function deleteMurid(id) {
  const m = state.db.murid.find((x) => x.id === id);
  if (!m) return;
  showConfirm('Hapus Data Murid', `Hapus "${m.nama}" dari Kelas ${m.kelas}?`, () => {
    state.db.murid = state.db.murid.filter((x) => x.id !== id);
    saveDB();
    renderPage();
    showToast('Data murid dihapus.', 'warning');
  });
}

function openBulkMuridModal() {
  openDynamicModal(`Import Massal Murid — Kelas ${state.activeKelas}`, `
    <p class="text-xs text-slate-500 mb-2">Masukkan satu murid per baris dengan format: <code>Nama, L/P, NISN</code> (L/P dan NISN opsional).</p>
    <textarea id="bulkMuridInput" rows="6" placeholder="Contoh:&#10;Budi Santoso, L, 0154009911&#10;Siti Aminah, P" class="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"></textarea>
    <div class="pt-3 flex justify-end gap-2">
      <button type="button" onclick="closeModal('dynamicModal')" class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">Batal</button>
      <button type="button" onclick="processBulkMurid()" class="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-extrabold">Import Sekarang</button>
    </div>
  `);
}

function processBulkMurid() {
  const lines = document.getElementById('bulkMuridInput').value.split('\n').map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return showToast('Daftar masih kosong.', 'warning');
  lines.forEach((line) => {
    const [nama, jkRaw, nisn] = line.split(',').map((s) => (s || '').trim());
    if (!nama) return;
    const jk = jkRaw && jkRaw.toUpperCase() === 'P' ? 'P' : 'L';
    state.db.murid.push({ id: genId('m'), nama, jk, nisn: nisn || '-', kelas: state.activeKelas, wali: '-', hp: '-', catatan: [] });
  });
  saveDB();
  closeModal('dynamicModal');
  renderPage();
  showToast(`${lines.length} murid berhasil diimpor ke Kelas ${state.activeKelas}.`);
}

function openMurid360Modal(id) {
  const m = state.db.murid.find((x) => x.id === id);
  if (!m) return;

  const abs = { H: 0, I: 0, S: 0, A: 0 };
  Object.values(state.db.absensi).forEach((dayRec) => {
    if (dayRec[id] && abs[dayRec[id]] !== undefined) abs[dayRec[id]]++;
  });

  const nilaiRows = MAPEL_LIST.map((mp) => {
    const avg = hitungNilaiAkhir(state.db.nilai[`${id}|${mp}`]);
    const badge = avg === null
      ? '<span class="text-slate-400">-</span>'
      : avg >= state.db.kkm
        ? `<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold">${avg} (Tuntas)</span>`
        : `<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-700 font-bold">${avg} (Remedial)</span>`;
    return `<div class="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800 text-xs"><span>${escapeHTML(mp)}</span>${badge}</div>`;
  }).join('');

  const catatanHTML = (m.catatan || []).length
    ? m.catatan.map((c, idx) => `<li class="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-xs flex justify-between gap-2"><span>${escapeHTML(c)}</span><button type="button" onclick="removeMuridNote('${id}', ${idx})" class="text-red-500 text-[10px] font-bold">✕</button></li>`).join('')
    : '<p class="text-xs text-slate-400">Belum ada catatan perkembangan.</p>';

  openDynamicModal(`Profil 360° — ${m.nama}`, `
    <div class="space-y-4">
      <div class="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800">
        <div>
          <p class="text-sm font-extrabold text-slate-900 dark:text-white">${escapeHTML(m.nama)}</p>
          <p class="text-xs text-slate-600 dark:text-slate-300">Kelas ${m.kelas} • NISN: ${escapeHTML(m.nisn || '-')} • Wali: ${escapeHTML(m.wali || '-')}</p>
        </div>
        <button type="button" onclick="window.print()" class="no-print px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-bold shrink-0">Cetak</button>
      </div>

      <div class="grid grid-cols-4 gap-2 text-center">
        <div class="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50"><p class="text-[10px] font-bold text-emerald-700">Hadir</p><p class="text-lg font-extrabold text-emerald-700">${abs.H}</p></div>
        <div class="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50"><p class="text-[10px] font-bold text-blue-700">Izin</p><p class="text-lg font-extrabold text-blue-700">${abs.I}</p></div>
        <div class="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50"><p class="text-[10px] font-bold text-amber-700">Sakit</p><p class="text-lg font-extrabold text-amber-700">${abs.S}</p></div>
        <div class="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/50"><p class="text-[10px] font-bold text-red-700">Alpa</p><p class="text-lg font-extrabold text-red-700">${abs.A}</p></div>
      </div>

      <div>
        <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">Capaian Nilai (KKM ${state.db.kkm})</h4>
        <div>${nilaiRows}</div>
      </div>

      <div>
        <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">Catatan Perkembangan Guru</h4>
        <ul class="space-y-1.5 mb-2">${catatanHTML}</ul>
        <form onsubmit="addMuridNote(event, '${id}')" class="no-print flex gap-2">
          <input id="newNoteInput" required placeholder="Tambah catatan sikap/belajar..." class="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
          <button type="submit" class="px-3.5 py-2 rounded-xl bg-blue-700 text-white text-xs font-bold">Simpan</button>
        </form>
      </div>
    </div>
  `, 'max-w-xl');
}

function addMuridNote(e, id) {
  e.preventDefault();
  const val = document.getElementById('newNoteInput').value.trim();
  const m = state.db.murid.find((x) => x.id === id);
  if (!m || !val) return;
  m.catatan = m.catatan || [];
  m.catatan.push(val);
  saveDB();
  openMurid360Modal(id);
  showToast('Catatan murid disimpan.');
}

function removeMuridNote(id, idx) {
  const m = state.db.murid.find((x) => x.id === id);
  if (!m || !m.catatan) return;
  m.catatan.splice(idx, 1);
  saveDB();
  openMurid360Modal(id);
}

// ==================== 3. HALAMAN ABSENSI HARIAN ====================
function renderAbsensiPage(main) {
  const key = `${state.selectedDate}|${state.activeKelas}`;
  const muridKelas = state.db.murid.filter((m) => m.kelas === state.activeKelas);
  const currentRec = state.db.absensi[key] || {};

  main.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
      <div class="flex items-center gap-2">
        <label class="text-xs font-extrabold text-slate-500">Tanggal:</label>
        <input type="date" value="${state.selectedDate}" onchange="state.selectedDate=this.value; renderPage();"
          class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold" />
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" onclick="markAllHadir()" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition">Tandai Semua Hadir</button>
        <button type="button" onclick="exportAbsensiCSV()" class="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold">Ekspor CSV</button>
      </div>
    </div>

    <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
      ${muridKelas.length === 0 ? `<p class="p-8 text-center text-xs text-slate-400">Belum ada murid di Kelas ${state.activeKelas}.</p>` : muridKelas.map((m, i) => {
        const st = currentRec[m.id] || '';
        return `
          <div class="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <span class="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-extrabold flex items-center justify-center">${i + 1}</span>
              <div>
                <p class="text-sm font-bold text-slate-900 dark:text-white">${escapeHTML(m.nama)}</p>
                <p class="text-[11px] text-slate-400">NISN: ${escapeHTML(m.nisn || '-')}</p>
              </div>
            </div>
            <div class="grid grid-cols-4 gap-1.5">
              ${[
                { code: 'H', label: 'Hadir', active: 'bg-emerald-600 text-white border-emerald-600' },
                { code: 'I', label: 'Izin', active: 'bg-blue-600 text-white border-blue-600' },
                { code: 'S', label: 'Sakit', active: 'bg-amber-500 text-white border-amber-500' },
                { code: 'A', label: 'Alpa', active: 'bg-red-600 text-white border-red-600' }
              ].map((b) => `
                <button type="button" onclick="setAbsensiStatus('${m.id}', '${b.code}')"
                  class="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                    st === b.code ? b.active : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }">
                  ${b.label}
                </button>
              `).join('')}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function setAbsensiStatus(muridId, code) {
  const key = `${state.selectedDate}|${state.activeKelas}`;
  state.db.absensi[key] = state.db.absensi[key] || {};
  state.db.absensi[key][muridId] = code;
  saveDB();
  renderPage();
}

function markAllHadir() {
  const key = `${state.selectedDate}|${state.activeKelas}`;
  state.db.absensi[key] = state.db.absensi[key] || {};
  state.db.murid.filter((m) => m.kelas === state.activeKelas).forEach((m) => {
    state.db.absensi[key][m.id] = 'H';
  });
  saveDB();
  renderPage();
  showToast(`Seluruh murid Kelas ${state.activeKelas} ditandai Hadir.`);
}

// ==================== 4. HALAMAN PENILAIAN & KKM ====================
function renderNilaiPage(main) {
  const muridKelas = state.db.murid.filter((m) => m.kelas === state.activeKelas);
  main.innerHTML = `
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
      <div class="flex flex-wrap items-center gap-2">
        <label class="text-xs font-extrabold text-slate-500">Mapel:</label>
        <select onchange="state.selectedMapel=this.value; renderPage();"
          class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-extrabold">
          ${MAPEL_LIST.map((mp) => `<option value="${mp}" ${mp === state.selectedMapel ? 'selected' : ''}>${mp}</option>`).join('')}
        </select>
        <label class="text-xs font-extrabold text-slate-500 ml-2">KKM:</label>
        <input type="number" min="50" max="100" value="${state.db.kkm}" onchange="updateKKM(this.value)"
          class="w-16 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-extrabold text-center" />
      </div>
      <button type="button" onclick="exportNilaiCSV()" class="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-extrabold">Ekspor Nilai CSV</button>
    </div>

    <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="bg-slate-50 dark:bg-slate-800/80 text-[11px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
            <th class="py-3 px-4">Nama Murid</th>
            <th class="py-3 px-2 text-center">Tugas</th>
            <th class="py-3 px-2 text-center">UH</th>
            <th class="py-3 px-2 text-center">UTS</th>
            <th class="py-3 px-2 text-center">UAS</th>
            <th class="py-3 px-4 text-center">Akhir</th>
            <th class="py-3 px-4 text-center">Status</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          ${muridKelas.map((m) => {
            const rec = state.db.nilai[`${m.id}|${state.selectedMapel}`] || {};
            const avg = hitungNilaiAkhir(rec);
            const statusBadge = avg === null
              ? '<span class="text-slate-400">Belum dinilai</span>'
              : avg >= state.db.kkm
                ? '<span class="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 font-extrabold">Tuntas</span>'
                : '<span class="px-2 py-0.5 rounded-md bg-amber-100 text-amber-700 font-extrabold">Remedial</span>';
            return `
              <tr>
                <td class="py-3 px-4 font-bold text-slate-900 dark:text-white">${escapeHTML(m.nama)}</td>
                ${['tugas', 'uh', 'uts', 'uas'].map((field) => `
                  <td class="py-2 px-2 text-center">
                    <input type="number" min="0" max="100" value="${rec[field] ?? ''}" onchange="updateNilai('${m.id}', '${field}', this.value)"
                      class="w-16 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center font-bold" />
                  </td>
                `).join('')}
                <td class="py-3 px-4 text-center font-extrabold text-sm">${avg ?? '-'}</td>
                <td class="py-3 px-4 text-center">${statusBadge}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function updateKKM(val) {
  const num = Math.max(50, Math.min(100, Number(val) || 75));
  state.db.kkm = num;
  saveDB();
  renderClassSwitchBar();
  renderPage();
  showToast(`KKM diperbarui menjadi ${num}.`);
}

function updateNilai(muridId, field, value) {
  const key = `${muridId}|${state.selectedMapel}`;
  state.db.nilai[key] = state.db.nilai[key] || {};
  state.db.nilai[key][field] = value === '' ? '' : Math.max(0, Math.min(100, Number(value)));
  saveDB();
  renderPage();
}

// ==================== 5. HALAMAN JURNAL MENGAJAR ====================
function renderJurnalPage(main) {
  const list = state.db.jurnal.filter((j) => j.kelas === state.activeKelas);
  main.innerHTML = `
    <div class="flex items-center justify-between">
      <p class="text-xs font-bold text-slate-500">Total ${list.length} catatan jurnal di Kelas ${state.activeKelas}</p>
      <button type="button" onclick="openJurnalModal()" class="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold shadow-sm">+ Tambah Jurnal</button>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      ${list.length === 0 ? `<div class="col-span-full p-10 text-center text-xs text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">Belum ada jurnal mengajar di Kelas ${state.activeKelas}.</div>` : list.map((j) => `
        <div class="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 shadow-xs">
          <div class="flex items-center justify-between gap-2">
            <span class="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-extrabold">${escapeHTML(j.mapel)}</span>
            <span class="text-xs font-semibold text-slate-400">${escapeHTML(j.tanggal)}</span>
          </div>
          <h4 class="text-sm font-extrabold text-slate-900 dark:text-white">${escapeHTML(j.materi)}</h4>
          <p class="text-xs text-slate-600 dark:text-slate-300"><strong>Metode:</strong> ${escapeHTML(j.metode || '-')}</p>
          <p class="text-xs text-slate-500 dark:text-slate-400"><strong>Refleksi:</strong> ${escapeHTML(j.refleksi || '-')}</p>
          <div class="pt-2 flex justify-end gap-2">
            <button type="button" onclick="deleteJurnal('${j.id}')" class="px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400 text-xs font-bold">Hapus</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function openJurnalModal() {
  openDynamicModal(`Tambah Jurnal — Kelas ${state.activeKelas}`, `
    <form onsubmit="saveJurnalForm(event)" class="space-y-3">
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold mb-1">Tanggal</label>
          <input id="fJurnalTgl" type="date" value="${todayISO()}" required class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
        </div>
        <div>
          <label class="block text-xs font-bold mb-1">Mata Pelajaran</label>
          <select id="fJurnalMapel" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
            ${MAPEL_LIST.map((mp) => `<option value="${mp}">${mp}</option>`).join('')}
          </select>
        </div>
      </div>
      <div>
        <label class="block text-xs font-bold mb-1">Materi Pembelajaran *</label>
        <input id="fJurnalMateri" required placeholder="Pokok bahasan hari ini..." class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-bold mb-1">Metode / Aktivitas</label>
        <input id="fJurnalMetode" placeholder="Diskusi, praktik, lembar kerja..." class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-bold mb-1">Refleksi &amp; Tindak Lanjut</label>
        <textarea id="fJurnalRefleksi" rows="3" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"></textarea>
      </div>
      <div class="pt-2 flex justify-end gap-2">
        <button type="button" onclick="closeModal('dynamicModal')" class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-extrabold">Simpan Jurnal</button>
      </div>
    </form>
  `);
}

function saveJurnalForm(e) {
  e.preventDefault();
  state.db.jurnal.unshift({
    id: genId('j'),
    kelas: state.activeKelas,
    tanggal: document.getElementById('fJurnalTgl').value,
    mapel: document.getElementById('fJurnalMapel').value,
    materi: document.getElementById('fJurnalMateri').value.trim(),
    metode: document.getElementById('fJurnalMetode').value.trim(),
    refleksi: document.getElementById('fJurnalRefleksi').value.trim()
  });
  saveDB();
  closeModal('dynamicModal');
  renderPage();
  showToast('Jurnal mengajar tersimpan.');
}

function deleteJurnal(id) {
  showConfirm('Hapus Jurnal', 'Hapus catatan jurnal ini secara permanen?', () => {
    state.db.jurnal = state.db.jurnal.filter((j) => j.id !== id);
    saveDB();
    renderPage();
    showToast('Jurnal dihapus.', 'warning');
  });
}

// ==================== 6. HALAMAN JADWAL PELAJARAN ====================
function renderJadwalPage(main) {
  const list = state.db.jadwal.filter((j) => j.kelas === state.activeKelas);
  const todayName = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][new Date().getDay()];

  main.innerHTML = `
    <div class="flex items-center justify-between">
      <p class="text-xs font-bold text-slate-500">Jadwal Mingguan Kelas ${state.activeKelas}</p>
      <button type="button" onclick="openJadwalModal()" class="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold">+ Tambah Sesi</button>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      ${HARI_LIST.map((hari) => {
        const items = list.filter((j) => j.hari === hari);
        const isToday = hari === todayName;
        return `
          <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border ${isToday ? 'border-blue-600 ring-2 ring-blue-600/20' : 'border-slate-200 dark:border-slate-800'} space-y-2.5">
            <div class="flex items-center justify-between">
              <h4 class="text-sm font-extrabold text-slate-900 dark:text-white">${hari}</h4>
              ${isToday ? '<span class="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-extrabold">Hari Ini</span>' : ''}
            </div>
            ${items.length === 0 ? '<p class="text-xs text-slate-400 py-2">Belum ada jadwal.</p>' : items.map((s) => `
              <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-between gap-2">
                <div>
                  <p class="text-xs font-extrabold text-slate-900 dark:text-white">${escapeHTML(s.mapel)}</p>
                  <p class="text-[11px] text-slate-500">${escapeHTML(s.jam)} • ${escapeHTML(s.guru)}</p>
                </div>
                <button type="button" onclick="deleteJadwal('${s.id}')" class="text-red-500 text-xs font-bold px-1.5">✕</button>
              </div>
            `).join('')}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function openJadwalModal() {
  openDynamicModal(`Tambah Jadwal — Kelas ${state.activeKelas}`, `
    <form onsubmit="saveJadwalForm(event)" class="space-y-3">
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold mb-1">Hari</label>
          <select id="fJadwalHari" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
            ${HARI_LIST.map((h) => `<option value="${h}">${h}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold mb-1">Jam</label>
          <input id="fJadwalJam" required placeholder="07:30 - 09:00" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
        </div>
      </div>
      <div>
        <label class="block text-xs font-bold mb-1">Mata Pelajaran</label>
        <select id="fJadwalMapel" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
          ${MAPEL_LIST.map((mp) => `<option value="${mp}">${mp}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="block text-xs font-bold mb-1">Guru Pengampu</label>
        <input id="fJadwalGuru" value="${escapeHTML(state.user.nama)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
      </div>
      <div class="pt-2 flex justify-end gap-2">
        <button type="button" onclick="closeModal('dynamicModal')" class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-extrabold">Simpan Jadwal</button>
      </div>
    </form>
  `);
}

function saveJadwalForm(e) {
  e.preventDefault();
  state.db.jadwal.push({
    id: genId('jd'),
    kelas: state.activeKelas,
    hari: document.getElementById('fJadwalHari').value,
    jam: document.getElementById('fJadwalJam').value.trim(),
    mapel: document.getElementById('fJadwalMapel').value,
    guru: document.getElementById('fJadwalGuru').value.trim()
  });
  saveDB();
  closeModal('dynamicModal');
  renderPage();
  showToast('Sesi jadwal ditambahkan.');
}

function deleteJadwal(id) {
  state.db.jadwal = state.db.jadwal.filter((j) => j.id !== id);
  saveDB();
  renderPage();
  showToast('Sesi jadwal dihapus.', 'info');
}

// ==================== 7. HALAMAN KELOLA AKUN (ADMIN) ====================
function renderAkunPage(main) {
  if (state.user.role !== 'Admin') {
    goHome();
    return;
  }
  main.innerHTML = `
    <div class="flex items-center justify-between">
      <p class="text-xs font-bold text-slate-500">Kelola akun guru &amp; administrator sekolah</p>
      <button type="button" onclick="openUserModal()" class="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold">+ Tambah Akun</button>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
      ${state.db.users.map((u) => `
        <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <p class="text-sm font-extrabold text-slate-900 dark:text-white">${escapeHTML(u.nama)}</p>
            <p class="text-xs text-slate-500">@${escapeHTML(u.username)} • ${u.role} (${escapeHTML(u.kelasAkses)})</p>
          </div>
          ${u.id !== state.user.id ? `<button type="button" onclick="deleteUser('${u.id}')" class="px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400 text-xs font-bold">Hapus</button>` : '<span class="text-[11px] font-bold text-emerald-600">Aktif</span>'}
        </div>
      `).join('')}
    </div>
  `;
}

function openUserModal() {
  openDynamicModal('Tambah Akun Guru / Admin', `
    <form onsubmit="saveUserForm(event)" class="space-y-3">
      <div>
        <label class="block text-xs font-bold mb-1">Nama Lengkap *</label>
        <input id="fUserNama" required class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold mb-1">Username *</label>
          <input id="fUserUsername" required class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold mb-1">Kata Sandi *</label>
          <input id="fUserPassword" required value="guru123" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold mb-1">Peran</label>
          <select id="fUserRole" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="Guru">Guru</option>
            <option value="Admin">Admin</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold mb-1">Akses Kelas</label>
          <select id="fUserKelas" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="Semua">Semua Kelas</option>
            ${KELAS_LIST.map((k) => `<option value="${k}">Kelas ${k}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="pt-2 flex justify-end gap-2">
        <button type="button" onclick="closeModal('dynamicModal')" class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">Batal</button>
        <button type="submit" class="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-extrabold">Simpan Akun</button>
      </div>
    </form>
  `);
}

function saveUserForm(e) {
  e.preventDefault();
  state.db.users.push({
    id: genId('u'),
    nama: document.getElementById('fUserNama').value.trim(),
    username: document.getElementById('fUserUsername').value.trim().toLowerCase(),
    password: document.getElementById('fUserPassword').value,
    role: document.getElementById('fUserRole').value,
    kelasAkses: document.getElementById('fUserKelas').value
  });
  saveDB();
  closeModal('dynamicModal');
  renderPage();
  showToast('Akun baru berhasil ditambahkan.');
}

function deleteUser(id) {
  showConfirm('Hapus Akun', 'Hapus akun pengguna ini?', () => {
    state.db.users = state.db.users.filter((u) => u.id !== id);
    saveDB();
    renderPage();
    showToast('Akun dihapus.', 'warning');
  });
}

// ==================== COMMAND PALETTE (CTRL+K) ====================
function openCommandPalette() {
  openModal('commandPaletteModal');
  const input = document.getElementById('commandInput');
  input.value = '';
  renderCommandResults('');
  setTimeout(() => input.focus(), 50);
}

function renderCommandResults(query) {
  const q = query.trim().toLowerCase();
  const container = document.getElementById('commandResults');
  const actions = [
    ...getAvailableNavItems().map((n) => ({
      title: `Buka Halaman: ${n.label}`,
      sub: 'Navigasi',
      run: () => { closeModal('commandPaletteModal'); setActivePage(n.id); }
    })),
    { title: 'Kembali ke Halaman Sebelumnya', sub: 'Navigasi', run: () => { closeModal('commandPaletteModal'); goBack(); } },
    { title: 'Kembali ke Beranda (Home)', sub: 'Navigasi', run: () => { closeModal('commandPaletteModal'); goHome(); } },
    { title: 'Ganti Mode Terang / Gelap', sub: 'Tampilan', run: () => { closeModal('commandPaletteModal'); toggleDarkMode(); } },
    { title: 'Cadangkan / Pulihkan Data JSON', sub: 'Sistem', run: () => { closeModal('commandPaletteModal'); openModal('backupSyncModal'); } },
    { title: 'Log Out (Keluar dari Sesi)', sub: 'Akun', run: () => { closeModal('commandPaletteModal'); handleLogout(); } },
    ...state.db.murid.map((m) => ({
      title: `Profil 360°: ${m.nama}`,
      sub: `Murid Kelas ${m.kelas} • NISN ${m.nisn || '-'}`,
      run: () => { closeModal('commandPaletteModal'); openMurid360Modal(m.id); }
    }))
  ];

  const filtered = actions.filter((a) => !q || a.title.toLowerCase().includes(q) || a.sub.toLowerCase().includes(q)).slice(0, 10);
  window._cmdActions = filtered;

  container.innerHTML = filtered.length === 0
    ? '<p class="p-4 text-center text-xs text-slate-400">Tidak ditemukan hasil yang cocok.</p>'
    : filtered.map((a, idx) => `
      <button type="button" onclick="window._cmdActions[${idx}].run()"
        class="w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-between transition">
        <span class="text-xs font-bold text-slate-800 dark:text-white">${escapeHTML(a.title)}</span>
        <span class="text-[10px] font-bold text-slate-400">${escapeHTML(a.sub)}</span>
      </button>
    `).join('');
}

// ==================== EKSPOR CSV, BACKUP JSON & SHARE ====================
function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportMuridCSV() {
  const rows = [['NISN', 'Nama', 'L/P', 'Kelas', 'Wali', 'No HP']];
  state.db.murid.filter((m) => m.kelas === state.activeKelas).forEach((m) => {
    rows.push([m.nisn, m.nama, m.jk, m.kelas, m.wali, m.hp]);
  });
  const csv = rows.map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(',')).join('\n');
  downloadFile(`murid_kelas_${state.activeKelas}.csv`, csv, 'text/csv;charset=utf-8;');
  showToast('Data murid diekspor ke CSV.');
}

function exportAbsensiCSV() {
  const key = `${state.selectedDate}|${state.activeKelas}`;
  const rec = state.db.absensi[key] || {};
  const rows = [['Tanggal', 'Kelas', 'NISN', 'Nama', 'Status']];
  state.db.murid.filter((m) => m.kelas === state.activeKelas).forEach((m) => {
    rows.push([state.selectedDate, state.activeKelas, m.nisn, m.nama, rec[m.id] || 'Belum Diisi']);
  });
  const csv = rows.map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(',')).join('\n');
  downloadFile(`absensi_${state.activeKelas}_${state.selectedDate}.csv`, csv, 'text/csv;charset=utf-8;');
  showToast('Rekap absensi diekspor ke CSV.');
}

function exportNilaiCSV() {
  const rows = [['Kelas', 'Mapel', 'Nama', 'Tugas', 'UH', 'UTS', 'UAS', 'Nilai Akhir', 'Status']];
  state.db.murid.filter((m) => m.kelas === state.activeKelas).forEach((m) => {
    const r = state.db.nilai[`${m.id}|${state.selectedMapel}`] || {};
    const avg = hitungNilaiAkhir(r);
    rows.push([state.activeKelas, state.selectedMapel, m.nama, r.tugas ?? '', r.uh ?? '', r.uts ?? '', r.uas ?? '', avg ?? '', avg === null ? '-' : avg >= state.db.kkm ? 'Tuntas' : 'Remedial']);
  });
  const csv = rows.map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(',')).join('\n');
  downloadFile(`nilai_${state.activeKelas}_${state.selectedMapel}.csv`, csv, 'text/csv;charset=utf-8;');
  showToast('Rekap nilai diekspor ke CSV.');
}

function exportBackupJSON() {
  downloadFile(`backup_sikelas3_${todayISO()}.json`, JSON.stringify(state.db, null, 2), 'application/json');
  showToast('File backup JSON berhasil diunduh.');
}

function importBackupJSON(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!parsed.users || !parsed.murid) throw new Error('Invalid');
      state.db = parsed;
      saveDB();
      closeModal('backupSyncModal');
      renderPage();
      showToast('Data berhasil dipulihkan dari backup JSON.');
    } catch (err) {
      showToast('File JSON tidak valid.', 'error');
    }
  };
  reader.readAsText(file);
}

function confirmResetDemo() {
  showConfirm('Reset Data Demo', 'Seluruh perubahan lokal akan diganti kembali dengan data awal demo. Lanjutkan?', () => {
    state.db = createDefaultDB();
    saveDB();
    closeModal('backupSyncModal');
    renderPage();
    showToast('Data berhasil dikembalikan ke kondisi demo.', 'info');
  });
}

function openShareAppModal() {
  document.getElementById('shareLinkInput').value = window.location.origin;
  openModal('shareAppModal');
}

function copyShareLink() {
  const url = document.getElementById('shareLinkInput').value;
  navigator.clipboard.writeText(url).then(() => showToast('Tautan disalin ke clipboard.'));
}

function shareViaWhatsApp() {
  const url = document.getElementById('shareLinkInput').value;
  const text = encodeURIComponent(`Assalamu'alaikum Bapak/Ibu Guru, berikut tautan aplikasi SiKelas 3 SD Negeri 016 Sangatta Utara:\n${url}`);
  window.open(`https://wa.me/?text=${text}`, '_blank');
}
