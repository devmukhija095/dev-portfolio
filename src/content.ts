/**
 * Observatory — Single source of truth for Dev Mukhija's portfolio text.
 *
 * Edit only this file to update copy, metrics, links, or project case studies.
 * Every fact here is taken directly from Dev Mukhija's resume (phone number
 * intentionally omitted for privacy on a public site).
 */

export interface ProjectDetail {
  problem: string;
  whatIDid: string;
  result: string;
}

export interface MetricItem {
  value: string;
  label: string;
}

export interface SkillGroup {
  name: string;
  items: string[];
}

export interface PathMilestone {
  period: string;
  title: string;
  subtitle: string;
  location?: string;
  highlights: string[];
  badge?: string;
}

export interface SiteContent {
  meta: {
    siteTitle: string;
    description: string;
    canonicalUrl?: string;
    author: string;
    jobTitle: string;
    location: string;
    cityCoords: {
      lat: number;
      lon: number;
      name: string;
      utcOffsetMinutes: number;
    };
  };
  contact: {
    email: string;
    linkedinUrl: string;
    linkedinDisplay: string;
    /** Add your GitHub profile URL here when ready (optional). */
    githubUrl?: string;
    /** Drop a PDF in public/ and set e.g. './Dev_Mukhija_Resume.pdf' to enable download. */
    resumePdfUrl?: string;
    resumeLabel: string;
  };
  nav: Array<{ id: string; label: string }>;
  hero: {
    eyebrow: string;
    name: string;
    role: string;
    summary: string;
    scrollCue: string;
    solarNoteTitle: string;
    solarNoteBody: string;
  };
  craft: {
    eyebrow: string;
    heading: string;
    lead: string;
    pillars: Array<{
      title: string;
      detail: string;
    }>;
  };
  origination: {
    eyebrow: string;
    heading: string;
    company: string;
    period: string;
    lead: string;
    steps: Array<{
      index: string;
      title: string;
      detail: string;
    }>;
    metrics: MetricItem[];
    readMore: ProjectDetail;
  };
  servicing: {
    eyebrow: string;
    heading: string;
    company: string;
    period: string;
    lead: string;
    points: string[];
    metrics: MetricItem[];
    readMore: ProjectDetail;
  };
  vault: {
    eyebrow: string;
    heading: string;
    company: string;
    period: string;
    lead: string;
    tankNote: string;
    points: string[];
    metrics: MetricItem[];
    readMore: ProjectDetail;
  };
  graviton: {
    eyebrow: string;
    heading: string;
    subtitle: string;
    period: string;
    lead: string;
    modules: Array<{
      code: string;
      title: string;
      detail: string;
    }>;
    architecture: string[];
    metrics: MetricItem[];
    /** Add live or repository URL when available. */
    linkUrl?: string;
    linkLabel?: string;
    readMore: ProjectDetail;
  };
  bre: {
    eyebrow: string;
    heading: string;
    subtitle: string;
    period: string;
    lead: string;
    matrices: Array<{
      title: string;
      detail: string;
    }>;
    highlights: string[];
    metrics: MetricItem[];
    /** Add live or repository URL when available. */
    linkUrl?: string;
    linkLabel?: string;
    readMore: ProjectDetail;
  };
  skills: {
    eyebrow: string;
    heading: string;
    lead: string;
    groups: SkillGroup[];
  };
  path: {
    eyebrow: string;
    heading: string;
    lead: string;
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
      'Interactive 3D stone observatory portfolio of Dev Mukhija, a Full Stack Developer in Jaipur building enterprise lending, multi-tenant banking, and rule-engine web applications with TypeScript, Angular 17, React, Node.js, and Python.',
    author: 'Dev Mukhija',
    jobTitle: 'Full Stack Developer',
    location: 'Jaipur, India',
    cityCoords: {
      lat: 26.92,
      lon: 75.82,
      name: 'Jaipur',
      utcOffsetMinutes: 330,
    },
  },
  contact: {
    email: 'Devmukhija999@gmail.com',
    linkedinUrl: 'https://www.linkedin.com/in/dev-mukhija-64553a250',
    linkedinDisplay: 'linkedin.com/in/dev-mukhija-64553a250',
    resumeLabel: 'Download Resume',
  },
  nav: [
    { id: 'overview', label: 'Sundial' },
    { id: 'craft', label: 'What I do' },
    { id: 'origination', label: 'Origination' },
    { id: 'servicing', label: 'Core & LMS' },
    { id: 'vault', label: 'Security' },
    { id: 'graviton', label: 'Graviton' },
    { id: 'bre', label: 'BRE' },
    { id: 'skills', label: 'Skills' },
    { id: 'path', label: 'Path' },
    { id: 'contact', label: 'Contact' },
  ],
  hero: {
    eyebrow: 'Full Stack Developer · Jaipur, India',
    name: 'Dev Mukhija',
    role: 'Enterprise web applications, built end-to-end.',
    summary:
      'About 2 years shipping lending platforms, multi-tenant core banking apps, and rule-driven underwriting systems with TypeScript, Angular 17, React.js, Node.js, and Python.',
    scrollCue: 'Scroll to walk through the day',
    solarNoteTitle: 'Why is sundial time different from the clock?',
    solarNoteBody:
      'India uses one clock time set for 82.5° E. Jaipur sits farther west at 75.82° E, so the sun reaches its highest point roughly 27 minutes later than 12:00 IST. Earth’s elliptical orbit shifts it further across the year (the Equation of Time), placing solar noon in Jaipur between about 11:19 and 11:49 on the clock.',
  },
  craft: {
    eyebrow: '02 · Morning · What I do',
    heading: 'Screens, core APIs, and the rules between them.',
    lead:
      'Full Stack Developer with ~2 years of experience building enterprise web applications end-to-end. Comfortable owning features from requirement gathering through testing, debugging, and release.',
    pillars: [
      {
        title: 'The screens',
        detail:
          'Angular 17 (Signals, Standalone Components, RxJS), React.js, Redux, TypeScript, reactive forms, multi-language (i18n) interfaces, Tailwind CSS, Material UI, PrimeNG, and ECharts.',
      },
      {
        title: 'The core',
        detail:
          'Node.js, Express.js, and Python REST APIs with JWT and Basic authentication, MongoDB and MySQL schema design, background jobs, Docker, CI/CD pipelines, Nginx, and AWS (EC2, S3).',
      },
      {
        title: 'The rules',
        detail:
          'GoRules decision engines, Apache Fineract multi-tenant integration, AES document encryption, role-based access control, and automated testing with Vitest, Jest, Playwright, and Cypress.',
      },
    ],
  },
  origination: {
    eyebrow: '03 · Morning · Kugelblitz',
    heading: 'Loan origination',
    company: 'Kugelblitz · Software Developer (Full Stack)',
    period: 'May 2025 – Present · Jaipur',
    lead:
      'Shipped an end-to-end 4-step origination pipeline for Individual & Business loans, replacing manual branch checks with automated e-KYC, document OCR, and live face-matching.',
    steps: [
      {
        index: '01',
        title: 'Application intake',
        detail: 'Structured flows for both Individual and Business loan applications.',
      },
      {
        index: '02',
        title: 'DigiLocker e-KYC',
        detail: 'Integrated third-party Digio / DigiLocker e-KYC verification.',
      },
      {
        index: '03',
        title: 'Document OCR',
        detail: 'Automated document capture and extraction replacing manual checks.',
      },
      {
        index: '04',
        title: 'Face-matching',
        detail: 'Aadhaar face-matching verified at a 98% liveness threshold.',
      },
    ],
    metrics: [
      { value: '500+', label: 'Applications per month' },
      { value: '98%', label: 'Liveness threshold' },
      { value: '60%', label: 'Processing time reduced' },
    ],
    readMore: {
      problem:
        'Individual and Business loan verification depended on manual branch checks, slowing onboarding and introducing operational friction across applications.',
      whatIDid:
        'Built the 4-step end-to-end loan origination pipeline integrating Digio / DigiLocker e-KYC, document OCR, and Aadhaar face-matching calibrated to a 98% liveness threshold.',
      result:
        'Serves 500+ loan applications per month and reduced overall processing time by 60%.',
    },
  },
  servicing: {
    eyebrow: '04 · Late morning · Backend & LMS',
    heading: 'Loan servicing & APIs',
    company: 'Kugelblitz · Backend & Maintainability',
    period: 'May 2025 – Present · Jaipur',
    lead:
      'Designed and maintained the Node.js / Express.js REST APIs, database schemas, background jobs, and quality practices that keep lending workflows reliable past origination.',
    points: [
      'RESTful Node.js / Express.js APIs with JWT authentication and typed integration contracts.',
      'Database schemas across MongoDB and MySQL supporting loan lifecycle records.',
      'Background jobs automating scheduled report generation and cross-system data synchronization.',
      'Day-based repayment schedules and EMI ceiling validation rules across the lending platform.',
    ],
    metrics: [
      { value: '90%+', label: 'ESLint compliance across legacy modules' },
      { value: '15+', label: 'Core screens with i18n support' },
      { value: 'Vitest', label: 'Unit tests & Git release branches' },
    ],
    readMore: {
      problem:
        'Growing lending operations needed reliable scheduled reporting, consistent data synchronization, safer legacy modules, and multi-language screens.',
      whatIDid:
        'Maintained Node.js / Express.js APIs with JWT auth, modeled MongoDB and MySQL schemas, implemented background jobs, drove an ESLint rollout, added i18n across core screens, and wrote Vitest unit tests while managing Git hotfix and release branches.',
      result:
        'Reached 90%+ lint compliance across legacy modules and delivered multi-language support across 15+ core screens.',
    },
  },
  vault: {
    eyebrow: '05 · Noon · Stepwell Vault',
    heading: 'Secure documents & lending limits',
    company: 'Kugelblitz · Security & Controls',
    period: 'May 2025 – Present · Jaipur',
    lead:
      'Sensitive loan and collateral documents are encrypted at rest and gated behind authorized passphrases, alongside role-based access control and multi-tenant isolation.',
    tankNote:
      'The stepwell water rises to the 75% architectural ceiling mark — an architectural visual for controlled threshold access and collateral limits. Only verified metrics from the resume appear in the text.',
    points: [
      'AES document encryption with passphrase-based access control for loan and collateral files.',
      'Documents remain encrypted at rest and accessible solely through authorized passphrases.',
      'Role-based access control protecting tenant workflows and sensitive financial records.',
      'CI/CD automation, Docker packaging, Linux / Nginx hosting, and AWS (EC2, S3) deployment experience.',
    ],
    metrics: [
      { value: 'AES', label: 'Encryption at rest' },
      { value: 'RBAC', label: 'Role-based access control' },
      { value: 'JWT', label: 'Stateless API authentication' },
    ],
    readMore: {
      problem:
        'Loan and collateral files contain sensitive borrower information that cannot sit exposed at rest or be accessed without strict authorization.',
      whatIDid:
        'Implemented AES document encryption paired with passphrase-based access control across document handling APIs and workflows.',
      result:
        'Every sensitive loan and collateral document is encrypted at rest and unlocked only with authorized passphrases.',
    },
  },
  graviton: {
    eyebrow: '06 · Afternoon · Project',
    heading: 'Graviton',
    subtitle: 'Core Banking & Lending Platform · Angular 17, TypeScript',
    period: '2025 – Present',
    lead:
      'A multi-tenant SaaS core-banking web application spanning five modules on top of Apache Fineract, with role-based access control serving three tenant organizations.',
    modules: [
      { code: 'LOS', title: 'LOS', detail: 'Loan Origination System workflows and intake.' },
      { code: 'LMS', title: 'LMS', detail: 'Loan Management System and repayment rules.' },
      { code: 'ACC', title: 'Accounting', detail: 'Core banking ledger and accounting views.' },
      { code: 'ADM', title: 'Admin', detail: 'Role-based access and tenant configuration.' },
      { code: 'DDP', title: 'Dedupe', detail: 'Applicant deduplication checks across entries.' },
    ],
    architecture: [
      'Integrated Apache Fineract REST APIs behind a typed Angular service layer.',
      'Multi-tenant HTTP interceptor: tenant-scoped headers, dual-mode JWT / Basic auth, centralized error handling, and session-expiry redirects.',
      'Reactive form validation engines for day-based repayments, EMI ceilings, and pincode mapping.',
      'Firebase audit logging paired with Shepherd.js in-app onboarding tours.',
    ],
    metrics: [
      { value: '5', label: 'Core banking modules' },
      { value: '3', label: 'Tenant organizations' },
      { value: 'Fineract', label: 'Typed REST integration' },
    ],
    readMore: {
      problem:
        'Multiple tenant organizations needed one unified SaaS core-banking interface over Apache Fineract without leaking tenant context or duplicating complex lending validations.',
      whatIDid:
        'Built five Angular 17 modules with RBAC, a typed service layer with a multi-tenant HTTP interceptor (tenant headers, dual JWT/Basic auth, centralized errors, session-expiry redirects), reactive validation engines, Firebase audit logging, and Shepherd.js onboarding tours.',
      result:
        'Delivers core-banking operations across LOS, LMS, Accounting, Admin, and Dedupe for 3 tenant organizations from a single codebase.',
    },
  },
  bre: {
    eyebrow: '07 · Late afternoon · Project',
    heading: 'Business Rule Engine',
    subtitle: 'BRE & Risk Underwriting Platform · React.js, TypeScript, Python',
    period: '2025 – Present',
    lead:
      'A React.js / TypeScript decision interface over the GoRules decision engine that externalizes credit policies, paired with a real-time underwriting risk scorecard.',
    matrices: [
      {
        title: 'Profile',
        detail: 'Evaluates multi-party applicant identity and profile signals.',
      },
      {
        title: 'Business',
        detail: 'Assesses operational and business underwriting criteria.',
      },
      {
        title: 'Financial',
        detail: 'Scores financial capacity and credit metrics in real time.',
      },
    ],
    highlights: [
      'Externalized credit policies in GoRules, eliminating hardcoded business logic.',
      'Real-time risk scoring generating automated risk categories and decision reports over REST APIs.',
    ],
    metrics: [
      { value: '~3d → <10m', label: 'Policy deployment turnaround' },
      { value: '3', label: 'Risk scoring matrices' },
      { value: 'GoRules', label: 'Externalized decision engine' },
    ],
    readMore: {
      problem:
        'Hardcoded credit policies forced code changes and took roughly three days to deploy, slowing underwriting adjustments.',
      whatIDid:
        'Built a React.js / TypeScript interface on top of the GoRules decision engine and a real-time multi-party risk scorecard spanning Profile, Business, and Financial matrices over REST APIs.',
      result:
        'Cut policy deployment turnaround from ~3 days to under 10 minutes while automating risk categories and decision reports.',
    },
  },
  skills: {
    eyebrow: '08 · Sunset · Seven small sundials',
    heading: 'Technical skills',
    lead:
      'Seven disciplines aligned across the terrace — modelled after the smaller instruments arranged beside Jaipur’s Samrat Yantra.',
    groups: [
      {
        name: 'Frontend',
        items: [
          'Angular 17 (Signals, Standalone Components, RxJS)',
          'React.js (Hooks, functional components)',
          'Redux',
          'TypeScript',
          'JavaScript (ES6+)',
          'HTML5',
          'CSS3',
          'Tailwind CSS',
          'Material UI',
          'PrimeNG',
          'ECharts',
          'Vite',
        ],
      },
      {
        name: 'Backend & APIs',
        items: [
          'Node.js',
          'Express.js',
          'Python',
          'RESTful API design & integration',
          'JWT / Basic auth',
          'Webhooks',
          'MongoDB',
          'MySQL',
          'SQL',
          'Database schema design',
          'Background jobs',
        ],
      },
      {
        name: 'Architecture & State',
        items: [
          'Component-based architecture',
          'Reusable component libraries',
          'State management (Redux, Signals, RxJS)',
          'Reactive forms',
          'Role-based access control',
        ],
      },
      {
        name: 'DevOps & Cloud',
        items: [
          'Docker',
          'CI/CD (GitHub Actions, Bitbucket Pipelines)',
          'Linux',
          'Nginx',
          'AWS (EC2, S3)',
        ],
      },
      {
        name: 'Third-Party Integrations',
        items: [
          'Apache Fineract',
          'Digio (DigiLocker e-KYC)',
          'GoRules Decision Engine',
          'Firebase Realtime DB',
          'Salesforce',
          'Zoho CRM',
        ],
      },
      {
        name: 'AI & Emerging Tech',
        items: [
          'AI Agents',
          'Retrieval-Augmented Generation (RAG)',
          'AI Chatbots',
          'AI Workflow Automation',
        ],
      },
      {
        name: 'Quality & Tooling',
        items: [
          'Git',
          'Bitbucket',
          'ESLint',
          'Vitest',
          'React Testing Library',
          'Cypress',
          'Playwright',
          'Jest',
          'Unit & E2E testing',
        ],
      },
    ],
  },
  path: {
    eyebrow: '09 · Dusk · Four stone markers',
    heading: 'Path',
    lead: 'Four lamps light along the stone terrace from university foundations to production lending systems.',
    milestones: [
      {
        period: '2021 – 2025',
        title: 'Swami Keshvanand Institute of Technology (SKIT)',
        subtitle: 'B.Tech in Computer Science (full time) · CGPA: 9.1',
        location: 'Jaipur, India',
        highlights: [
          'Built core computer science fundamentals while shipping full-stack web projects.',
          'Flipkart Grid 5.0: Finalist.',
        ],
        badge: 'CGPA 9.1',
      },
      {
        period: 'Jan 2025 – Apr 2025',
        title: 'Concret.IO',
        subtitle: 'Salesforce Developer',
        location: 'Jaipur, India',
        highlights: [
          'Built reusable Lightning Web Components, Apex controllers, and Async Apex (Batch / Queueable) with >90% test coverage.',
          'Configured record-triggered Flows, Agentforce AI agents, and webhook integrations in Zoho CRM.',
        ],
        badge: '>90% coverage',
      },
      {
        period: 'May 2025 – Present',
        title: 'Kugelblitz',
        subtitle: 'Software Developer (Full Stack)',
        location: 'Jaipur, India',
        highlights: [
          'Shipped 4-step loan origination serving 500+ apps/month (60% faster processing, 98% liveness).',
          'Built Node.js / Express APIs, MongoDB & MySQL schemas, background jobs, AES document encryption, ESLint 90%+, i18n across 15+ core screens, and Vitest tests.',
        ],
        badge: 'Present',
      },
      {
        period: '2025 – Present',
        title: 'Graviton & BRE',
        subtitle: 'Core Banking & Risk Underwriting Platforms',
        location: 'Angular 17 · React.js · Python',
        highlights: [
          'Graviton: 5 multi-tenant SaaS modules over Apache Fineract serving 3 tenant organizations.',
          'BRE: GoRules decision interface cutting credit policy deployment from ~3 days to under 10 minutes across 3 risk matrices.',
        ],
        badge: 'Production',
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
    lead:
      'Open to Full Stack Developer roles and engineering conversations around enterprise web applications, lending systems, and developer tooling.',
    availability: 'Based in Jaipur, India',
    footerNote:
      'Built with TypeScript, Vite, and Three.js. Self-hosted fonts, no tracking cookies, no external CDNs.',
  },
};
