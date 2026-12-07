import { play, playSound, stopSound, setVolume } from 'jiggicons';
import {
  Bell,
  Calendar,
  Door,
  Eraser,
  Money,
  Saved,
  Send,
  ToggleLeft,
} from 'jiggicons-react';
import { getIconSoundEnabled, JIGGICON_MAP } from '../components/UI';

let initialized = false;
let lastClickPlayedAt = 0;
let lastHoverPlayedAt = 0;
let lastHoveredItem = null;
let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/** Soft directional Web Audio whoosh — used ONLY on sliding tab buttons. */
export function playWhooshSound(direction = 1) {
  if (!getIconSoundEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = 0.16;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / sampleCount) * Math.PI);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.6, now);
    const startFreq = direction >= 0 ? 340 : 1200;
    const peakFreq = direction >= 0 ? 1450 : 620;
    const endFreq = direction >= 0 ? 520 : 280;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(peakFreq, now + duration * 0.45);
    filter.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + duration * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + duration);
  } catch {
    /* ignore before user gesture */
  }
}

/** Keep a smooth sliding active pill thumb synced inside every .tabs and .permit-modal-tabs container. */
function syncAllTabSliders(animate = true) {
  const containers = document.querySelectorAll('.tabs');
  containers.forEach((container) => {
    const active = container.querySelector('.tab.active');
    let slider = container.querySelector(':scope > .tabs-slider');
    if (!active) {
      if (slider) slider.style.opacity = '0';
      return;
    }
    if (!slider) {
      slider = document.createElement('span');
      slider.className = 'tabs-slider';
      slider.setAttribute('aria-hidden', 'true');
      container.prepend(slider);
      animate = false;
    }
    slider.style.transition = animate ? '' : 'none';
    slider.style.width = `${active.offsetWidth}px`;
    slider.style.height = `${active.offsetHeight}px`;
    slider.style.transform = `translateX(${active.offsetLeft}px)`;
    slider.style.opacity = '1';
    if (!animate) {
      void slider.offsetWidth;
      slider.style.transition = '';
    }
  });

  const modalTabLists = document.querySelectorAll('.permit-modal-tabs');
  modalTabLists.forEach((container) => {
    const active = container.querySelector('.permit-modal-tab.active');
    let slider = container.querySelector(':scope > .permit-tabs-slider');
    if (!active) {
      if (slider) slider.style.opacity = '0';
      return;
    }
    if (!slider) {
      slider = document.createElement('span');
      slider.className = 'permit-tabs-slider';
      slider.setAttribute('aria-hidden', 'true');
      container.prepend(slider);
      animate = false;
    }
    slider.style.transition = animate ? '' : 'none';
    slider.style.width = `${active.offsetWidth}px`;
    slider.style.height = `${active.offsetHeight}px`;
    slider.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
    slider.style.opacity = '1';
    if (!animate) {
      void slider.offsetWidth;
      slider.style.transition = '';
    }
  });
}

function pickButtonSoundIcon(control) {
  const iconEl = control.querySelector?.('[data-jiggicon]');
  const iconName = iconEl?.getAttribute('data-jiggicon');
  if (iconName && JIGGICON_MAP[iconName]?.icon) {
    return JIGGICON_MAP[iconName].icon;
  }
  if (control.matches('.btn-danger')) return Eraser.icon;
  if (control.matches('.btn-success')) return Saved.icon;
  if (control.matches('.btn-primary')) return Send.icon;
  if (control.matches('.notification-bell, .notification-item')) return Bell.icon;
  if (control.matches('.custom-datepicker-trigger, .cal-day')) return Calendar.icon;
  if (control.matches('.modal-close')) return Door.icon;
  if (control.matches('.payment-record')) return Money.icon;
  return ToggleLeft.icon;
}

export function initGlobalUiSound() {
  if (initialized || typeof document === 'undefined') return;
  initialized = true;
  setVolume(0.36);

  let rafId = 0;
  const scheduleSync = (animate = true) => {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => syncAllTabSliders(animate));
  };

  const observer = new MutationObserver(() => scheduleSync(true));
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class'],
  });
  window.addEventListener('resize', () => scheduleSync(false));
  scheduleSync(false);

  // Hovering a sidebar nav item (or stat card / icon button) animates & plays its Jiggicon sound once cleanly.
  document.addEventListener('pointerover', (event) => {
    if (!getIconSoundEnabled()) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const hoverControl = target.closest('.nav-item, .stat-card, .notification-bell, .logout-btn');
    if (!hoverControl) {
      lastHoveredItem = null;
      return;
    }
    if (hoverControl === lastHoveredItem) return;
    lastHoveredItem = hoverControl;

    const now = Date.now();
    if (now - lastHoverPlayedAt < 110) return;

    const iconEl = hoverControl.querySelector('[data-jiggicon]');
    const iconName = iconEl?.getAttribute('data-jiggicon');
    const iconData = iconName ? JIGGICON_MAP[iconName]?.icon : null;
    if (!iconEl || !iconData) return;

    lastHoverPlayedAt = now;
    try {
      stopSound();
      play(iconEl, iconData, { variant: 'duotone', sound: true, volume: 0.34 });
    } catch {
      /* ignore before first user gesture */
    }
  }, true);

  document.addEventListener('pointerleave', () => {
    lastHoveredItem = null;
  });

  document.addEventListener('click', (event) => {
    if (!getIconSoundEnabled()) return;
    const now = Date.now();
    if (now - lastClickPlayedAt < 120) return;

    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    // 1. Whoosh ONLY on buttons that actually slide (.tab and .permit-modal-tab).
    const tabBtn = target.closest('.tab');
    if (tabBtn && !tabBtn.classList.contains('active')) {
      const container = tabBtn.closest('.tabs');
      const prevActive = container?.querySelector('.tab.active');
      const dir = prevActive && tabBtn.offsetLeft < prevActive.offsetLeft ? -1 : 1;
      lastClickPlayedAt = now;
      stopSound();
      playWhooshSound(dir);
      scheduleSync(true);
      return;
    }

    const modalTab = target.closest('.permit-modal-tab');
    if (modalTab && !modalTab.classList.contains('active')) {
      const container = modalTab.closest('.permit-modal-tabs');
      const prevActive = container?.querySelector('.permit-modal-tab.active');
      const dir = prevActive && modalTab.offsetTop < prevActive.offsetTop ? -1 : 1;
      lastClickPlayedAt = now;
      stopSound();
      playWhooshSound(dir);
      scheduleSync(true);
      return;
    }

    // Skip click sound on sidebar nav items since hover already plays their Jiggicon sound.
    if (target.closest('.nav-item, .logout-btn, .notification-bell')) return;

    // 2. Crisp Jiggicon click sound on regular buttons, dropdowns, checkboxes.
    const control = target.closest(
      'button, .custom-select-trigger, .custom-select-option, .custom-datepicker-trigger, .cal-day, .ui-checkbox, input[type="checkbox"]'
    );
    if (!control) return;

    const iconData = pickButtonSoundIcon(control);
    if (!iconData) return;

    lastClickPlayedAt = now;
    try {
      stopSound();
      playSound(iconData, { variant: 'duotone', volume: 0.34, overlap: false });
    } catch {
      /* ignore before user gesture */
    }
  }, true);
}
