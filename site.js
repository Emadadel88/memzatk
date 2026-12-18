(() => {
  const root = document.documentElement;
  const themes = ['purple', 'ocean', 'sunset', 'mint'];
  const savedTheme = localStorage.getItem('memzatak-theme') || 'purple';
  const setTheme = (theme) => { root.dataset.theme = themes.includes(theme) ? theme : 'purple'; localStorage.setItem('memzatak-theme', root.dataset.theme); };
  setTheme(savedTheme);
  const motion = localStorage.getItem('memzatak-motion') !== 'off';
  root.classList.toggle('no-motion', !motion);
  const motionToggle = document.querySelector('#motionToggle');
  if (motionToggle) motionToggle.checked = motion;
  document.querySelectorAll('[data-theme-choice]').forEach((button) => button.addEventListener('click', () => setTheme(button.dataset.themeChoice)));
  motionToggle?.addEventListener('change', () => { root.classList.toggle('no-motion', !motionToggle.checked); localStorage.setItem('memzatak-motion', motionToggle.checked ? 'on' : 'off'); });

  const settings = document.querySelector('#settingsModal');
  document.querySelectorAll('[data-open-settings]').forEach((button) => button.addEventListener('click', () => { settings.classList.add('open'); settings.setAttribute('aria-hidden', 'false'); }));
  document.querySelectorAll('[data-close-settings]').forEach((button) => button.addEventListener('click', () => { settings.classList.remove('open'); settings.setAttribute('aria-hidden', 'true'); }));

  let installPrompt;
  const installModal = document.querySelector('#installModal');
  const instructions = document.querySelector('#installInstructions');
  const confirmButton = document.querySelector('#installConfirm');
  const installButtons = document.querySelectorAll('[data-install]');
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (installed()) installButtons.forEach((button) => { button.hidden = true; });
  window.addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); installPrompt = event; });
  const closeInstall = () => { installModal.classList.remove('open'); installModal.setAttribute('aria-hidden', 'true'); };
  document.querySelectorAll('[data-close-install]').forEach((button) => button.addEventListener('click', closeInstall));
  installButtons.forEach((button) => button.addEventListener('click', () => {
    instructions.textContent = /iphone|ipad|ipod/i.test(navigator.userAgent) ? 'اضغط زر المشاركة في Safari، ثم اختار Add to Home Screen.' : 'من قائمة المتصفح اختار Install app أو Add to Home screen.';
    confirmButton.hidden = !installPrompt;
    installModal.classList.add('open'); installModal.setAttribute('aria-hidden', 'false');
  }));
  confirmButton.addEventListener('click', async () => { if (!installPrompt) return; installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; closeInstall(); });
  window.addEventListener('appinstalled', () => installButtons.forEach((button) => { button.hidden = true; }));
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {});
})();
