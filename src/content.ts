/**
 * Observatory — Single source of truth for Dev Mukhija's portfolio text.
 *
 * Edit ONLY this file. The Vite build plugin renders index.html directly from
 * this object so Google, screen readers, and no-JS visitors always stay in sync
 * with zero duplicate copy. Phone number is intentionally omitted for privacy.
 */

export interface ProjectDetail {
  problem: string;
  whatIDid: string;
  result: string;
}

export interface HeroMetric {
  value: string;
  label: string;
}

export interface SkillGroup {
  name: string;
  items: string;
}

export interface PathMilestone {
  period: string;
  title: string;
  subtitle: string;
  detail: string;
}

export interface SiteContent {
  meta: {
    siteTitle: string;
    description: string;
    liveUrl: string;
    author: string;
    jobTitle: string;
    location: string;
  };
  contact: {
    email: string;
    linkedinUrl: string;
    linkedinDisplay: string;
    githubUrl?: string;
    githubDisplay?: string;
    /** Drop a PDF in public/ and set e.g. './Dev_Mukhija_Resume.pdf' to enable download. */
    resumePdfUrl?: string;
    resumeLabel: string;
  };
  nav: Array<{ id: string; label: string }>;
  drawerNav: Array<{ id: string; label: string }>;
  hero: {
    name: string;
    tagline: string;
    ctaLabel: string;
    ctaHref: string;
    solarNoteTitle: string;
    solarNoteBody: string;
  };
  craft: {
    eyebrow: string;
    heading: string;
    lead: string;
    metric: HeroMetric;
    readMoreTitle: string;
    pillars: Array<{ title: string; detail: string }>;
  };
  origination: {
    eyebrow: string;
    heading: string;
    lead: string;
    metric: HeroMetric;
    readMoreTitle: string;
    steps: Array<{ index: string; title: string; detail: string }>;
    extraMetrics: string;
    readMore: ProjectDetail;
  };
  servicing: {
    eyebrow: string;
    heading: string;
    lead: string;
    metric: HeroMetric;
    readMoreTitle: string;
    points: string[];
    readMore: ProjectDetail;
  };
  vault: {
    eyebrow: string;
    heading: string;
    lead: string;
    metric: HeroMetric;
    readMoreTitle: string;
    points: string[];
    readMore: ProjectDetail;
  };
  graviton: {
    eyebrow: string;
    heading: string;
    lead: string;
    metric: HeroMetric;
    readMoreTitle: string;
    modules: Array<{ code: string; detail: string }>;
    architecture: string[];
    readMore: ProjectDetail;
  };
  bre: {
    eyebrow: string;
    heading: string;
    lead: string;
    metric: HeroMetric;
    readMoreTitle: string;
    matrices: Array<{ title: string; detail: string }>;
    readMore: ProjectDetail;
  };
  skills: {
    eyebrow: string;
    heading: string;
    lead: string;
    metric: HeroMetric;
    readMoreTitle: string;
    groups: SkillGroup[];
  };
  path: {
    eyebrow: string;
    heading: string;
    lead: string;
    metric: HeroMetric;
    milestones: PathMilestone[];
    certificatesHeading: string;
    certificates: string[];
  };
  closing: {
    eyebrow: string;
    heading: string;
    lead: string;
    availability: string;
    footerNote: string;
  };
}

export const CONTENT: SiteContent = {
  meta: {
    siteTitle: 'Dev Mukhija — Full Stack Developer · Jaipur',
    description:
      'Interactive 3D stone observatory portfolio of Dev Mukhija, a Full Stack Developer in Jaipur building enterprise lending, multi-tenant banking, and rule-engine web applications.',
    liveUrl: 'https://devmukhija095.github.io/dev-portfolio/',
    author: 'Dev Mukhija',
    jobTitle: 'Full Stack Developer',
    location: 'Jaipur, India',
  },
  contact: {
    email: 'Devmukhija999@gmail.com',
    linkedinUrl: 'https://www.linkedin.com/in/dev-mukhija-64553a250',
    linkedinDisplay: 'linkedin.com/in/dev-mukhija-64553a250',
    githubUrl: 'https://github.com/devmukhija095',
    githubDisplay: 'github.com/devmukhija095',
    resumeLabel: 'Download Resume',
  },
  /** Five clean navigation items (B3). */
  nav: [
    { id: 'origination', label: 'Work' },
    { id: 'graviton', label: 'Systems' },
    { id: 'skills', label: 'Skills' },
    { id: 'path', label: 'Path' },
    { id: 'contact', label: 'Contact' },
  ],
  drawerNav: [
    { id: 'overview', label: 'Sundial' },
    { id: 'craft', label: 'What I do' },
    { id: 'origination', label: 'Work — Origination' },
    { id: 'servicing', label: 'Loan servicing & APIs' },
    { id: 'vault', label: 'Security & limits' },
    { id: 'graviton', label: 'Systems — Graviton' },
    { id: 'bre', label: 'Business Rule Engine' },
    { id: 'skills', label: 'Skills' },
    { id: 'path', label: 'Path' },
    { id: 'contact', label: 'Contact' },
  ],
  hero: {
    name: 'Dev Mukhija',
    tagline: 'Full Stack Developer in Jaipur building enterprise lending and core-banking systems.',
    ctaLabel: 'See the work',
    ctaHref: '#origination',
    solarNoteTitle: 'Why is sundial time different?',
    solarNoteBody:
      'India keeps one clock time set for 82.5° E. Jaipur lies west at 75.82° E, so solar noon falls roughly 27 minutes after 12:00 IST, shifting slightly across the year with Earth’s orbit (between about 11:19 and 11:49 on the clock).',
  },
  craft: {
    eyebrow: '02 · Morning · What I do',
    heading: 'Screens, core APIs, and the rules between them.',
    lead: 'About two years owning enterprise web applications end-to-end — from requirement gathering through testing, debugging, and release.',
    metric: { value: '~2 yrs', label: 'Full-stack enterprise web engineering' },
    readMoreTitle: 'Read more',
    pillars: [
      {
        title: 'The screens',
        detail:
          'Angular 17 (Signals, Standalone Components, RxJS), React.js, Redux, TypeScript, reactive forms, i18n, Tailwind CSS, Material UI, PrimeNG, and ECharts.',
      },
      {
        title: 'The core',
        detail:
          'Node.js, Express.js, and Python REST APIs with JWT / Basic auth, MongoDB and MySQL schemas, background jobs, Docker, CI/CD, Nginx, and AWS (EC2, S3).',
      },
      {
        title: 'The rules',
        detail:
          'GoRules decision engines, Apache Fineract multi-tenant integration, AES document encryption, RBAC, and testing with Vitest, Jest, Playwright, and Cypress.',
      },
    ],
  },
  origination: {
    eyebrow: '03 · Morning · Kugelblitz',
    heading: 'Loan origination',
    lead: 'Shipped a 4-step pipeline for Individual & Business loans with DigiLocker e-KYC, OCR, and face-matching — replacing manual branch checks.',
    metric: { value: '500+', label: 'applications per month · 60% faster' },
    readMoreTitle: 'Read more',
    steps: [
      { index: '01', title: 'Application intake', detail: 'Individual and Business loan flows.' },
      { index: '02', title: 'DigiLocker e-KYC', detail: 'Digio / DigiLocker verification.' },
      { index: '03', title: 'Document OCR', detail: 'Automated extraction replacing manual review.' },
      { index: '04', title: 'Face-matching', detail: 'Aadhaar check at 98% liveness threshold.' },
    ],
    extraMetrics: '98% liveness threshold · 60% processing time reduced · May 2025 – Present',
    readMore: {
      problem: 'Manual branch checks slowed Individual and Business loan onboarding.',
      whatIDid:
        'Built the 4-step origination flow integrating Digio / DigiLocker e-KYC, OCR, and Aadhaar face-matching at a 98% liveness threshold.',
      result: 'Serves 500+ applications/month and reduced processing time by 60%.',
    },
  },
  servicing: {
    eyebrow: '04 · Late morning · Kugelblitz',
    heading: 'Loan servicing & APIs',
    lead: 'Maintained Node.js / Express.js REST APIs, MongoDB & MySQL schemas, background jobs, and quality guardrails across the lending lifecycle.',
    metric: { value: '90%+', label: 'ESLint compliance across legacy modules' },
    readMoreTitle: 'Read more',
    points: [
      'RESTful Node.js / Express.js APIs with JWT authentication.',
      'Background jobs automating reports and cross-system data sync.',
      'Multi-language (i18n) support added to 15+ core screens.',
      'Unit tests with Vitest; hotfix and release branch ownership in Git.',
    ],
    readMore: {
      problem: 'Growing operations needed scheduled reporting, reliable sync, safer legacy code, and i18n.',
      whatIDid:
        'Designed APIs and schemas, added background jobs, drove an ESLint rollout, localized 15+ screens, and wrote Vitest tests.',
      result: 'Reached 90%+ lint compliance and multi-language readiness across 15+ core screens.',
    },
  },
  vault: {
    eyebrow: '05 · Noon · Stepwell Vault',
    heading: 'Security & lending controls',
    lead: 'Encrypted sensitive loan and collateral documents at rest with AES and passphrase-based access, backed by RBAC and cloud deployment workflows.',
    metric: { value: 'AES', label: 'document encryption at rest' },
    readMoreTitle: 'Read more',
    points: [
      'AES encryption with passphrase-based access for loan and collateral files.',
      'Role-based access control protecting tenant workflows and records.',
      'Docker, GitHub Actions, Bitbucket Pipelines, Linux, Nginx, and AWS (EC2, S3).',
    ],
    readMore: {
      problem: 'Loan and collateral files cannot remain exposed at rest or open without authorization.',
      whatIDid: 'Implemented AES document encryption paired with passphrase-based access control.',
      result: 'Every sensitive file stays encrypted at rest and opens only via authorized passphrases.',
    },
  },
  graviton: {
    eyebrow: '06 · Afternoon · Systems',
    heading: 'Graviton',
    lead: 'A multi-tenant Angular 17 SaaS core-banking platform built on Apache Fineract, uniting five modules under role-based access control.',
    metric: { value: '5 modules', label: 'serving 3 tenant organizations' },
    readMoreTitle: 'Read more',
    modules: [
      { code: 'LOS', detail: 'Loan Origination System workflows.' },
      { code: 'LMS', detail: 'Loan Management and repayments.' },
      { code: 'Accounting', detail: 'Ledger and accounting views.' },
      { code: 'Admin', detail: 'RBAC and tenant configuration.' },
      { code: 'Dedupe', detail: 'Applicant deduplication checks.' },
    ],
    architecture: [
      'Typed Apache Fineract service layer with multi-tenant HTTP interceptor (tenant headers, dual JWT/Basic auth, centralized errors, session-expiry redirects).',
      'Reactive validation engines (day-based repayments, EMI ceilings, pincode mapping), Firebase audit logging, and Shepherd.js tours.',
    ],
    readMore: {
      problem: 'Multiple tenants needed one core-banking UI over Fineract with strict isolation.',
      whatIDid: 'Built 5 Angular 17 modules, interceptor architecture, reactive rules, audit logging, and guided tours.',
      result: 'Serves LOS, LMS, Accounting, Admin, and Dedupe for 3 tenant organizations.',
    },
  },
  bre: {
    eyebrow: '07 · Late afternoon · Systems',
    heading: 'Business Rule Engine',
    lead: 'A React.js / TypeScript decision interface over GoRules that externalizes credit policies and runs real-time underwriting risk scorecards.',
    metric: { value: '~3d → <10m', label: 'credit policy deployment turnaround' },
    readMoreTitle: 'Read more',
    matrices: [
      { title: 'Profile', detail: 'Multi-party applicant identity and profile signals.' },
      { title: 'Business', detail: 'Operational and business underwriting criteria.' },
      { title: 'Financial', detail: 'Financial capacity scored live over REST APIs.' },
    ],
    readMore: {
      problem: 'Hardcoded credit policies took roughly 3 days per change to ship.',
      whatIDid: 'Built a React/TypeScript GoRules interface and real-time 3-matrix scoring module in TypeScript and Python.',
      result: 'Cut policy deployment turnaround from ~3 days to under 10 minutes.',
    },
  },
  skills: {
    eyebrow: '08 · Sunset · Seven small sundials',
    heading: 'Technical skills',
    lead: 'Seven disciplines arranged across the terrace — inspired by the row of smaller instruments beside Jaipur’s great sundial.',
    metric: { value: '7', label: 'engineering disciplines' },
    readMoreTitle: 'Show full skill list',
    groups: [
      {
        name: 'Frontend',
        items:
          'Angular 17 (Signals, Standalone Components, RxJS), React.js (Hooks), Redux, TypeScript, JavaScript (ES6+), HTML5, CSS3, Tailwind CSS, Material UI, PrimeNG, ECharts, Vite',
      },
      {
        name: 'Backend & APIs',
        items:
          'Node.js, Express.js, Python, RESTful API design, JWT / Basic auth, Webhooks, MongoDB, MySQL, SQL, schema design, background jobs',
      },
      {
        name: 'Architecture & State',
        items:
          'Component-based architecture, reusable component libraries, state management (Redux, Signals, RxJS), reactive forms, RBAC',
      },
      {
        name: 'DevOps & Cloud',
        items: 'Docker, CI/CD (GitHub Actions, Bitbucket Pipelines), Linux, Nginx, AWS (EC2, S3)',
      },
      {
        name: 'Third-Party Integrations',
        items:
          'Apache Fineract, Digio (DigiLocker e-KYC), GoRules Decision Engine, Firebase Realtime DB, Salesforce, Zoho CRM',
      },
      {
        name: 'AI & Emerging Tech',
        items: 'AI Agents, Retrieval-Augmented Generation (RAG), AI Chatbots, AI Workflow Automation',
      },
      {
        name: 'Quality & Tooling',
        items:
          'Git, Bitbucket, ESLint, Vitest, React Testing Library, Cypress, Playwright, Jest, unit & E2E testing',
      },
    ],
  },
  path: {
    eyebrow: '09 · Dusk · Four stone markers',
    heading: 'Path',
    lead: 'Four lamps light along the stone terrace from computer science foundations to production lending systems.',
    metric: { value: '4', label: 'chapters in Jaipur' },
    milestones: [
      {
        period: '2021 – 2025',
        title: 'SKIT, Jaipur',
        subtitle: 'B.Tech in Computer Science · CGPA 9.1',
        detail: 'Flipkart Grid 5.0 Finalist.',
      },
      {
        period: 'Jan – Apr 2025',
        title: 'Concret.IO',
        subtitle: 'Salesforce Developer',
        detail: 'LWC, Apex, Async Apex (>90% coverage), Flows, Agentforce AI, and Zoho CRM webhooks.',
      },
      {
        period: 'May 2025 – Present',
        title: 'Kugelblitz',
        subtitle: 'Software Developer (Full Stack)',
        detail: 'Loan origination (500+/mo), REST APIs, AES encryption, ESLint 90%+, 15+ i18n screens, Vitest.',
      },
      {
        period: '2025 – Present',
        title: 'Graviton & BRE',
        subtitle: 'Core Banking & Risk Underwriting',
        detail: '5 Fineract SaaS modules for 3 tenants; GoRules engine cutting deployment from ~3d to <10m.',
      },
    ],
    certificatesHeading: 'Achievements & Certificates',
    certificates: [
      'Flipkart Grid 5.0: Finalist',
      'Salesforce Certified: AgentForce Specialist',
      'Salesforce Certified: AI Associate',
    ],
  },
  closing: {
    eyebrow: '10 · Night · Star trails',
    heading: 'The day is complete.',
    lead: 'Open to Full Stack Developer roles and engineering conversations around enterprise web applications.',
    availability: 'Based in Jaipur, India',
    footerNote: 'TypeScript, Vite, and Three.js · Self-hosted fonts · No tracking cookies.',
  },
};
