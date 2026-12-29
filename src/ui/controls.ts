import { CONTENT } from '../content';
import { computeJaipurSun, formatISTTime, formatSolarTime } from '../world/sun';

/**
 * Lightweight DOM interactions:
 * - mobile navigation drawer with strict Tab / Shift+Tab focus trap (C2) & Escape close
 * - copy email button with accessible live feedback
 * - live Jaipur clock vs true solar time readout (adapts hero day/night ink cleanly)
 * - scrollspy updating header contrast & active navigation link
 */
export function initUI(): () => void {
  const header = document.getElementById('site-header');
  const mainEl = document.getElementById('main-content');
  const menuToggle = document.getElementById('menu-toggle');
  const menuClose = document.getElementById('menu-close');
  const drawer = document.getElementById('nav-drawer');
  const copyBtn = document.getElementById('copy-email-btn');
  const copyFeedback = document.getElementById('copy-feedback');
  const timeLabel = document.getElementById('jaipur-time-label');
  const solarSub = document.getElementById('jaipur-solar-sub');
  const overviewSection = document.getElementById('overview');

  const getFocusableInDrawer = (): HTMLElement[] => {
    if (!drawer) return [];
    return Array.from(
      drawer.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => el.offsetParent !== null);
  };

  const openDrawer = () => {
    if (!drawer || !menuToggle) return;
    drawer.hidden = false;
    mainEl?.setAttribute('inert', '');
    header?.setAttribute('inert', '');
    requestAnimationFrame(() => drawer.classList.add('is-open'));
    menuToggle.setAttribute('aria-expanded', 'true');
    menuClose?.focus();
  };

  const closeDrawer = (restoreFocus = true) => {
    if (!drawer || !menuToggle || drawer.hidden) return;
    drawer.classList.remove('is-open');
    mainEl?.removeAttribute('inert');
    header?.removeAttribute('inert');
    menuToggle.setAttribute('aria-expanded', 'false');
    window.setTimeout(() => {
      if (!drawer.classList.contains('is-open')) drawer.hidden = true;
    }, 240);
    if (restoreFocus) menuToggle.focus();
  };

  menuToggle?.addEventListener('click', openDrawer);
  menuClose?.addEventListener('click', () => closeDrawer(true));
  drawer?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => closeDrawer(false));
  });

  // Strict keyboard focus trap inside open mobile menu (C2)
  const onKeyDown = (e: KeyboardEvent) => {
    if (!drawer || drawer.hidden) return;
    if (e.key === 'Escape') {
      closeDrawer(true);
      return;
    }
    if (e.key === 'Tab') {
      const items = getFocusableInDrawer();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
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

  // Live Jaipur time & day/night hero theme
  let isNightHero = false;
  const updateClock = (overrideDate?: Date) => {
    if (!timeLabel || !solarSub) return;
    const now = overrideDate ?? new Date();
    const sun = computeJaipurSun(now);
    isNightHero = !sun.isDaylight;
    overviewSection?.classList.toggle('is-night-hero', isNightHero);
    overviewSection?.classList.toggle('is-dark-ctx', isNightHero);
    timeLabel.textContent = `${formatISTTime(now)} in Jaipur`;
    solarSub.textContent = sun.isDaylight
      ? `· sundial ${formatSolarTime(sun.trueSolarMinutes)}`
      : '· after sunset — lit dome under stars';
  };

  const params = new URLSearchParams(window.location.search);
  const forcedTimeParam = params.get('jaipurTime');
  let clockInterval = 0;
  if (forcedTimeParam) {
    const parsed = new Date(
      forcedTimeParam.includes('+') || forcedTimeParam.endsWith('Z')
        ? forcedTimeParam
        : `${forcedTimeParam}:00+05:30`
    );
    updateClock(Number.isNaN(parsed.getTime()) ? undefined : parsed);
  } else {
    updateClock();
    clockInterval = window.setInterval(() => updateClock(), 30_000);
  }

  // Scrollspy adapting header ink cleanly across sky hero, cashmere day & espresso night
  const sections = Array.from(document.querySelectorAll<HTMLElement>('section.chapter[id]'));
  const navLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('.nav-desktop a'));

  const onScroll = () => {
    const scrollY = window.scrollY;
    header?.classList.toggle('is-scrolled', scrollY > 48);
    const probe = window.innerHeight * 0.42;
    let active = sections[0];
    for (const s of sections) {
      if (s.getBoundingClientRect().top <= probe) {
        active = s;
      }
    }
    if (!active) return;
    const isHero = active.id === 'overview';
    const isDark = active.dataset.theme === 'dark' || (isHero && isNightHero);
    header?.classList.toggle('is-light-ink', isHero || isDark);
    header?.classList.toggle('is-dark', isDark);

    // Map secondary stops to their parent 5-item nav bucket (B3)
    const bucketMap: Record<string, string> = {
      origination: 'origination',
      servicing: 'origination',
      vault: 'origination',
      graviton: 'graviton',
      bre: 'graviton',
      skills: 'skills',
      path: 'path',
      contact: 'contact',
    };
    const activeBucket = bucketMap[active.id] ?? '';
    navLinks.forEach((a) => {
      a.classList.toggle('is-active', a.getAttribute('href') === `#${activeBucket}`);
    });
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
