import { CONTENT } from './content';

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderReadMoreDetails(title: string, innerHtml: string): string {
  return `
          <details class="readmore">
            <summary>${esc(title)}</summary>
            <div class="readmore-body">${innerHtml}</div>
          </details>`;
}

export function renderPageMarkup(): string {
  const c = CONTENT;
  const navLinks = c.nav
    .map((n) => `<a href="#${esc(n.id)}">${esc(n.label)}</a>`)
    .join('\n        ');

  const drawerLinks = c.drawerNav
    .map((n) => `<li><a href="#${esc(n.id)}">${esc(n.label)}</a></li>`)
    .join('\n        ');

  const resumeHeroBtn = c.contact.resumePdfUrl
    ? `<a class="btn btn-secondary" href="${esc(c.contact.resumePdfUrl)}" download>${esc(c.contact.resumeLabel)}</a>`
    : '';

  const githubLink = c.contact.githubUrl
    ? `<a class="contact-link" href="${esc(c.contact.githubUrl)}" target="_blank" rel="noopener noreferrer">
              <span>${esc(c.contact.githubDisplay ?? c.contact.githubUrl)}</span>
              <span class="contact-link-label">GitHub ↗</span>
            </a>`
    : '';

  const resumeContactLink = c.contact.resumePdfUrl
    ? `<a class="contact-link" href="${esc(c.contact.resumePdfUrl)}" download>
              <span>${esc(c.contact.resumeLabel)}</span>
              <span class="contact-link-label">PDF ↓</span>
            </a>`
    : '';

  return `
    <a class="skip-link" href="#main-content">Skip to main content</a>

    <canvas id="observatory-canvas" class="world-canvas" aria-hidden="true"></canvas>

    <header class="site-header" id="site-header">
      <a class="brand" href="#overview" aria-label="${esc(c.meta.author)} — Observatory home">
        <svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
          <path d="M5 23 A11 11 0 0 0 27 23" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" opacity="0.85" />
          <path d="M16 5 L24 23 L16 23 Z" fill="currentColor" />
          <path d="M16 5 L8 23 L16 23 Z" fill="currentColor" opacity="0.45" />
        </svg>
        <span>${esc(c.meta.author)}</span>
      </a>

      <nav class="nav-desktop" aria-label="Primary navigation">
        ${navLinks}
      </nav>

      <button
        type="button"
        class="menu-toggle"
        id="menu-toggle"
        aria-expanded="false"
        aria-controls="nav-drawer"
      >
        Menu
      </button>
    </header>

    <div
      class="nav-drawer"
      id="nav-drawer"
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation"
      hidden
    >
      <div class="nav-drawer-top">
        <span class="brand">${esc(c.meta.author)}</span>
        <button type="button" class="nav-drawer-close" id="menu-close">Close</button>
      </div>
      <ul class="nav-drawer-list">
        ${drawerLinks}
      </ul>
      <div class="nav-drawer-meta">
        <span>${esc(c.meta.location)}</span>
        <span>·</span>
        <span>${esc(c.contact.email)}</span>
      </div>
    </div>

    <main id="main-content" class="observatory-main">
      <!-- 01 · Hero: Big monumental name directly in the cornflower sky (A2) -->
      <section
        id="overview"
        class="chapter chapter--hero"
        data-theme="hero-day"
        data-stop="0"
      >
        <div class="hero-sky-title">
          <h1 class="hero-display">${esc(c.hero.name)}</h1>
        </div>

        <div class="hero-footer">
          <div class="hero-intro">
            <p class="hero-tagline">${esc(c.hero.tagline)}</p>
            <div class="solar-status" aria-live="polite">
              <p class="solar-time">
                <span class="solar-dot" aria-hidden="true"></span>
                <span id="jaipur-time-label">Checking Jaipur time…</span>
                <span class="solar-time-sub" id="jaipur-solar-sub"></span>
              </p>
              <details class="note-details">
                <summary>${esc(c.hero.solarNoteTitle)}</summary>
                <p class="note-details-body">${esc(c.hero.solarNoteBody)}</p>
              </details>
            </div>
          </div>

          <div class="hero-actions" id="hero-actions">
            <a class="btn btn-primary" href="${esc(c.hero.ctaHref)}">${esc(c.hero.ctaLabel)}</a>
            ${resumeHeroBtn}
          </div>
        </div>
      </section>

      <!-- 02 · What I do -->
      <section id="craft" class="chapter chapter--left section--day" data-theme="light" data-stop="1">
        <div class="editorial">
          <p class="eyebrow">${esc(c.craft.eyebrow)}</p>
          <h2>${esc(c.craft.heading)}</h2>
          <p class="lead">${esc(c.craft.lead)}</p>
          <p class="big-stat">
            <span class="big-stat-value">${esc(c.craft.metric.value)}</span>
            <span class="big-stat-label">${esc(c.craft.metric.label)}</span>
          </p>
          ${renderReadMoreDetails(
            c.craft.readMoreTitle,
            `<ul class="detail-list">${c.craft.pillars
              .map((p) => `<li><h3>${esc(p.title)}</h3><p>${esc(p.detail)}</p></li>`)
              .join('')}</ul>`
          )}
        </div>
      </section>

      <!-- 03 · Loan origination -->
      <section id="origination" class="chapter chapter--right section--day" data-theme="light" data-stop="2">
        <div class="editorial">
          <p class="eyebrow">${esc(c.origination.eyebrow)}</p>
          <h2>${esc(c.origination.heading)}</h2>
          <p class="lead">${esc(c.origination.lead)}</p>
          <p class="big-stat">
            <span class="big-stat-value">${esc(c.origination.metric.value)}</span>
            <span class="big-stat-label">${esc(c.origination.metric.label)}</span>
          </p>
          ${renderReadMoreDetails(
            c.origination.readMoreTitle,
            `<ol class="step-list">${c.origination.steps
              .map(
                (s) =>
                  `<li><span class="step-num">${esc(s.index)}</span><div><h3>${esc(s.title)}</h3><p>${esc(s.detail)}</p></div></li>`
              )
              .join('')}</ol>
             <p class="extra-meta">${esc(c.origination.extraMetrics)}</p>
             <p><strong>Problem:</strong> ${esc(c.origination.readMore.problem)}</p>
             <p><strong>Result:</strong> ${esc(c.origination.readMore.result)}</p>`
          )}
        </div>
      </section>

      <!-- 04 · Loan servicing & APIs -->
      <section id="servicing" class="chapter chapter--left section--day" data-theme="light" data-stop="3">
        <div class="editorial">
          <p class="eyebrow">${esc(c.servicing.eyebrow)}</p>
          <h2>${esc(c.servicing.heading)}</h2>
          <p class="lead">${esc(c.servicing.lead)}</p>
          <p class="big-stat">
            <span class="big-stat-value">${esc(c.servicing.metric.value)}</span>
            <span class="big-stat-label">${esc(c.servicing.metric.label)}</span>
          </p>
          ${renderReadMoreDetails(
            c.servicing.readMoreTitle,
            `<ul class="bullet-list">${c.servicing.points.map((pt) => `<li>${esc(pt)}</li>`).join('')}</ul>
             <p><strong>Result:</strong> ${esc(c.servicing.readMore.result)}</p>`
          )}
        </div>
      </section>

      <!-- 05 · Stepwell Vault -->
      <section id="vault" class="chapter chapter--right section--noon" data-theme="light" data-stop="4">
        <div class="editorial">
          <p class="eyebrow">${esc(c.vault.eyebrow)}</p>
          <h2>${esc(c.vault.heading)}</h2>
          <p class="lead">${esc(c.vault.lead)}</p>
          <p class="big-stat">
            <span class="big-stat-value">${esc(c.vault.metric.value)}</span>
            <span class="big-stat-label">${esc(c.vault.metric.label)}</span>
          </p>
          ${renderReadMoreDetails(
            c.vault.readMoreTitle,
            `<ul class="bullet-list">${c.vault.points.map((pt) => `<li>${esc(pt)}</li>`).join('')}</ul>
             <p><strong>Result:</strong> ${esc(c.vault.readMore.result)}</p>`
          )}
        </div>
      </section>

      <!-- 06 · Graviton -->
      <section id="graviton" class="chapter chapter--left section--day" data-theme="light" data-stop="5">
        <div class="editorial">
          <p class="eyebrow">${esc(c.graviton.eyebrow)}</p>
          <h2>${esc(c.graviton.heading)}</h2>
          <p class="lead">${esc(c.graviton.lead)}</p>
          <p class="big-stat">
            <span class="big-stat-value">${esc(c.graviton.metric.value)}</span>
            <span class="big-stat-label">${esc(c.graviton.metric.label)}</span>
          </p>
          ${renderReadMoreDetails(
            c.graviton.readMoreTitle,
            `<ul class="detail-list">${c.graviton.modules
              .map((m) => `<li><h3>${esc(m.code)}</h3><p>${esc(m.detail)}</p></li>`)
              .join('')}</ul>
             <ul class="bullet-list">${c.graviton.architecture.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>`
          )}
        </div>
      </section>

      <!-- 07 · Business Rule Engine -->
      <section id="bre" class="chapter chapter--right section--sunset" data-theme="light" data-stop="6">
        <div class="editorial">
          <p class="eyebrow">${esc(c.bre.eyebrow)}</p>
          <h2>${esc(c.bre.heading)}</h2>
          <p class="lead">${esc(c.bre.lead)}</p>
          <p class="big-stat">
            <span class="big-stat-value">${esc(c.bre.metric.value)}</span>
            <span class="big-stat-label">${esc(c.bre.metric.label)}</span>
          </p>
          ${renderReadMoreDetails(
            c.bre.readMoreTitle,
            `<ul class="detail-list">${c.bre.matrices
              .map((m) => `<li><h3>${esc(m.title)}</h3><p>${esc(m.detail)}</p></li>`)
              .join('')}</ul>
             <p><strong>Result:</strong> ${esc(c.bre.readMore.result)}</p>`
          )}
        </div>
      </section>

      <!-- 08 · Technical skills (Seven small sundials) -->
      <section id="skills" class="chapter chapter--left section--sunset" data-theme="light" data-stop="7">
        <div class="editorial editorial--skills">
          <p class="eyebrow">${esc(c.skills.eyebrow)}</p>
          <h2>${esc(c.skills.heading)}</h2>
          <p class="lead">${esc(c.skills.lead)}</p>
          <p class="big-stat">
            <span class="big-stat-value">${esc(c.skills.metric.value)}</span>
            <span class="big-stat-label">${esc(c.skills.metric.label)}</span>
          </p>
          ${renderReadMoreDetails(
            c.skills.readMoreTitle,
            `<ul class="detail-list">${c.skills.groups
              .map((g) => `<li><h3>${esc(g.name)}</h3><p>${esc(g.items)}</p></li>`)
              .join('')}</ul>`
          )}
        </div>
      </section>

      <!-- 09 · Path (Four stone markers) -->
      <section id="path" class="chapter chapter--left section--dark" data-theme="dark" data-stop="8">
        <div class="editorial editorial--path">
          <p class="eyebrow">${esc(c.path.eyebrow)}</p>
          <h2>${esc(c.path.heading)}</h2>
          <p class="lead">${esc(c.path.lead)}</p>
          <p class="big-stat">
            <span class="big-stat-value">${esc(c.path.metric.value)}</span>
            <span class="big-stat-label">${esc(c.path.metric.label)}</span>
          </p>
          <ol class="milestone-list">
            ${c.path.milestones
              .map(
                (m) => `
              <li>
                <p class="milestone-period">${esc(m.period)}</p>
                <h3>${esc(m.title)}</h3>
                <p class="milestone-sub">${esc(m.subtitle)} — ${esc(m.detail)}</p>
              </li>`
              )
              .join('')}
          </ol>
          <p class="certs-inline">
            <strong>${esc(c.path.certificatesHeading)}:</strong>
            ${c.path.certificates.map(esc).join(' · ')}
          </p>
        </div>
      </section>

      <!-- 10 · Contact (Night under polar star trails) -->
      <section id="contact" class="chapter chapter--left chapter--closing section--dark" data-theme="dark" data-stop="9">
        <div class="editorial">
          <p class="eyebrow">${esc(c.closing.eyebrow)}</p>
          <h2>${esc(c.closing.heading)}</h2>
          <p class="lead">${esc(c.closing.lead)}</p>
          <p class="meta-line">${esc(c.closing.availability)}</p>

          <div class="contact-links" id="contact-links">
            <a class="contact-link" href="mailto:${esc(c.contact.email)}" id="email-link">
              <span>${esc(c.contact.email)}</span>
              <span class="contact-link-label">Email ↗</span>
            </a>
            <a class="contact-link" href="${esc(c.contact.linkedinUrl)}" target="_blank" rel="noopener noreferrer" id="linkedin-link">
              <span>${esc(c.contact.linkedinDisplay)}</span>
              <span class="contact-link-label">LinkedIn ↗</span>
            </a>
            ${githubLink}
            ${resumeContactLink}
          </div>

          <div class="action-row">
            <button type="button" class="btn btn-primary" id="copy-email-btn">Copy email address</button>
            <a class="btn btn-secondary" href="#overview">Back to sundial ↑</a>
          </div>
          <p class="copy-feedback" id="copy-feedback" role="status" aria-live="polite"></p>

          <footer class="site-footer">${esc(c.closing.footerNote)}</footer>
        </div>
      </section>
    </main>
  `;
}

export function renderJsonLd(): string {
  const c = CONTENT;
  const sameAs = [c.contact.linkedinUrl];
  if (c.contact.githubUrl) sameAs.push(c.contact.githubUrl);
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: c.meta.author,
    url: c.meta.liveUrl,
    jobTitle: c.meta.jobTitle,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Jaipur',
      addressCountry: 'IN',
    },
    email: `mailto:${c.contact.email}`,
    sameAs,
  });
}
