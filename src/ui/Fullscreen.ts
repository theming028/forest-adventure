/** Keep the control outside #app so scene changes never drop fullscreen. */
export function installFullscreen() {
  if (!document.fullscreenEnabled || !document.documentElement.requestFullscreen) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'display-toggle';
  button.setAttribute('aria-keyshortcuts', 'Alt+Enter');
  const sync = () => {
    const active = Boolean(document.fullscreenElement);
    const label = active ? '退出全屏' : '全屏';
    button.title = `${label} (Alt + Enter)`;
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-pressed', String(active));
    const corners = active
      ? 'M3 8h5V3M16 3v5h5M3 16h5v5M16 21v-5h5'
      : 'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6';
    button.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${corners}" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2"/></svg><span>${label}</span>`;
  };
  let busy = false;
  async function toggle() {
    if (busy) return;
    busy = true;
    button.blur();
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    } catch {
      button.title = '浏览器未允许全屏，仍可在窗口内游玩';
      button.querySelector('span')!.textContent = '未能全屏';
      window.setTimeout(sync, 2500);
    } finally {
      busy = false;
    }
  }
  sync();
  document.body.append(button);
  document.addEventListener('fullscreenchange', sync);
  button.addEventListener('click', toggle);
  window.addEventListener(
    'keydown',
    (event) => {
      if (!event.altKey || event.code !== 'Enter') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) void toggle();
    },
    true,
  );
}
