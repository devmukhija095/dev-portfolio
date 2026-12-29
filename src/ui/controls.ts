import { CONTENT } from '../content';
import { computeJaipurSun, formatISTTime, formatSolarTime } from '../world/sun';

export interface ActiveSectionState {
  id: string;
  theme: 'light' | 'dark';
  index: number;
}

/**
 * Sets up lightweight DOM interactions before 3D loads:
 * - mobile navigation drawer (with Escape & focus restoration)
 * - copy email button with accessible live feedback
 * - live Jaipur clock vs true sundial time readout
 * - optional resume PDF / GitHub links if configured in content.ts
 * - scrollspy updating header theme and active navigation state
 */
export function initUI(): () => void {
  const header = document.getElementById('site-header');
  const dayRail = document.getElementById('day-rail');
  const menuToggle = document.getElementById('menu-toggle');
  const menuClose = document.getElementById('menu-close');
  const drawer = document.getElementById('nav-drawer');
  const copyBtn = document.getElementById('copy-email-btn');
  const copyFeedback = document.getElementById('copy-feedback');
  const timeLabel = document.getElementById('jaipur-time-label');
  const solarSub = document.getElementById('jaipur-solar-sub');
  const heroActions = document.getElementById('hero-actions');
  const contactLinks = document.getElementById('contact-links');

  // Optional Phase 5 hooks (rendered only when configured in content.ts)
  if (CONTENT.contact.resumePdfUrl && heroActions) {
    const a = document.createElement('a');
    a.className = 'btn btn-secondary';
    a.href = CONTENT.contact.resumePdfUrl;
    a.setAttribute('download', '');
    a.textContent = CONTENT.contact.resumeLabel;
    heroActions.appendChild(a);
  }
  if (CONTENT.contact.githubUrl && contactLinks) {
    const a = document.createElement('a');
    a.className = 'contact-link';
    a.href = CONTENT.contact.githubUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    const spanUrl = document.createElement('span');
    spanUrl.textContent = CONTENT.contact.githubUrl.replace(/^https?:\/\//, '');
    const spanLbl = document.createElement('span');
    spanLbl.className = 'contact-link-label';
    spanLbl.textContent = 'GitHub ↗';
    a.append(spanUrl, spanLbl);
    contactLinks.appendChild(a);
  }

  // Mobile drawer
  const openDrawer = () => {
    if (!drawer || !menuToggle) return;
    drawer.hidden = false;
    requestAnimationFrame(() => drawer.classList.add('is-open'));
    menuToggle.setAttribute('aria-expanded', 'true');
    menuClose?.focus();
  };

  const closeDrawer = (restoreFocus = true) => {
    if (!drawer || !menuToggle || drawer.hidden) return;
    drawer.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    window.setTimeout(() => {
      if (!drawer.classList.contains('is-open')) drawer.hidden = true;
    }, 260);
    if (restoreFocus) menuToggle.focus();
  };

  menuToggle?.addEventListener('click', openDrawer);
  menuClose?.addEventListener('click', () => closeDrawer(true));
  drawer?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => closeDrawer(false));
  });
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && drawer && !drawer.hidden) {
      closeDrawer(true);
    }
  };
  document.addEventListener('keydown', onKeyDown);

  // Copy email
  let copyTimer = 0;
  copyBtn?.addEventListener('click', async () => {
    const email = CONTENT.contact.email;
    try {
      await navigator.clipboard.writeText(email);
      if (copyFeedback) copyFeedback.textContent = `Copied ${email} to clipboard.`;
    } catch {
      const input = document.createElement('input');
      input.value = email;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      input.remove();
      if (copyFeedback) copyFeedback.textContent = `Copied ${email}.`;
    }
    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
      if (copyFeedback) copyFeedback.textContent = '';
    }, 4000);
  });

  // Live Jaipur time & solar readout
  const overviewSection = document.getElementById('overview');
  const applyHeroTheme = (isDaylight: boolean) => {
    if (!overviewSection) return;
    overviewSection.dataset.theme = isDaylight ? 'light' : 'dark';
    overviewSection.classList.toggle('section--dark', !isDaylight);
    overviewSection.classList.toggle('section--day', isDaylight);
    if (!isDaylight) {
      document.documentElement.style.setProperty('color-scheme', 'light');
    }
  };

  const updateClock = (overrideDate?: Date) => {
    if (!timeLabel || !solarSub) return;
    const now = overrideDate ?? new Date();
    const sun = computeJaipurSun(now);
    applyHeroTheme(sun.isDaylight);
    const clockText = formatISTTime(now);
    timeLabel.textContent = `${clockText} in Jaipur`;
    if (sun.isDaylight) {
      solarSub.textContent = `· sundial reads ${formatSolarTime(sun.trueSolarMinutes)}`;
    } else {
      solarSub.textContent = '· after sunset — lit dome under stars';
    }
  };

  // Support URL parameter ?jaipurTime=YYYY-MM-DDTHH:MM for deterministic testing/screenshots
  const params = new URLSearchParams(window.location.search);
  const forcedTimeParam = params.get('jaipurTime');
  let clockInterval = 0;
  if (forcedTimeParam) {
    const parsed = new Date(
      forcedTimeParam.includes('+') || forcedTimeParam.endsWith('Z')
        ? forcedTimeParam
        : `${forcedTimeParam}:00+05:30`
    );
    if (!Number.isNaN(parsed.getTime())) {
      updateClock(parsed);
    } else {
      updateClock();
    }
  } else {
    updateClock();
    clockInterval = window.setInterval(() => updateClock(), 30_000);
  }

  // Scrollspy for active nav link and light/dark header adaptation
  const sections = Array.from(document.querySelectorAll<HTMLElement>('section.chapter[id]'));
  const navLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('.nav-desktop a'));
  const railLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('.day-rail a'));

  const setActiveSection = (section: HTMLElement | undefined) => {
    if (!section) return;
    const id = section.id;
    const isDark = section.dataset.theme === 'dark';
    header?.classList.toggle('is-dark', isDark);
    dayRail?.classList.toggle('is-dark', isDark);
    navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${id}`));
    railLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${id}`));
  };

  const onScroll = () => {
    const scrollY = window.scrollY;
    header?.classList.toggle('is-scrolled', scrollY > 18);
    const probe = window.innerHeight * 0.42;
    let active = sections[0];
    for (const s of sections) {
      const rect = s.getBoundingClientRect();
      if (rect.top <= probe) {
        active = s;
      }
    }
    setActiveSection(active);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  return () => {
    document.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('scroll', onScroll);
    window.clearInterval(clockInterval);
    window.clearTimeout(copyTimer);
  };
}
