/**
 * Single source of truth for the site's content, taken from the three CVs.
 * Edit facts here; layout picks them up everywhere.
 */

export type Role = 'ai' | 'data' | 'dev';
export type View = Role | 'all';

export const ROLES: Role[] = ['ai', 'data', 'dev'];

export const site = {
  name: 'Vishnu V Unnikrishnan',
  shortName: 'Vishnu Unnikrishnan',
  updated: '2026-12-29',
  email: 'vishnuu1690@gmail.com',
  phone: '+971 50 510 6390',
  phoneHref: 'tel:+971505106390',
  whatsapp: 'https://wa.me/971505106390',
  linkedin: 'https://www.linkedin.com/in/visxu',
  github: 'https://github.com/visxnu',
  location: 'Ajman, UAE',
  locationNote: 'Open to roles across the UAE',
  availability: 'Available to join immediately',
  visa: 'Visit visa, valid until 28 Jan 2027',
  visaShort: 'Visit visa to Jan 2027',
  languages: ['English', 'Malayalam', 'Hindi'],
  /** Web3Forms access key for the contact form. Public by design: it can only send to Vishnu's own inbox. */
  web3formsKey: '12259037-8cf8-4d6d-b53b-5fa521de5a79',
};

export interface RoleInfo {
  id: View;
  label: string;
  title: string;
  headline: string;
  summary: string;
  cv: { href: string; label: string };
  metaTitle: string;
  metaDescription: string;
}

export const roles: Record<View, RoleInfo> = {
  all: {
    id: 'all',
    label: 'Overall',
    title: 'AI Engineer · Data Analyst · Software Developer',
    headline: 'I build AI systems, data products and web apps, and I measure whether they work.',
    summary:
      'About 2 years of industry experience across a full stack internship and 1.5 years training 500+ students in AI and data. I ship LLM agents, ML services, analyses and web apps end to end, with tests and numbers to back them up.',
    cv: { href: '/cv/Vishnu_Unnikrishnan_AI_Engineer_CV.pdf', label: 'Download CV' },
    metaTitle: 'Vishnu Unnikrishnan · AI Engineer, Data Analyst, Software Developer',
    metaDescription:
      'Portfolio of Vishnu V Unnikrishnan, based in Ajman, UAE and available immediately. LLM agents, RAG, real-time ML, SQL and Power BI analysis, and full stack web apps, each with measured results.',
  },
  ai: {
    id: 'ai',
    label: 'AI Engineer',
    title: 'AI Engineer · LLM Agents, RAG & MLOps',
    headline: 'I build LLM agents, RAG systems and real-time ML services, and I test that they behave.',
    summary:
      'AI engineer with about 2 years of industry experience who builds LLM agents, RAG systems and real-time ML services end to end. Works in Python, FastAPI, LangChain, OpenAI and Gemini APIs, Docker, AWS and GitHub Actions CI/CD.',
    cv: { href: '/cv/Vishnu_Unnikrishnan_AI_Engineer_CV.pdf', label: 'Download AI Engineer CV' },
    metaTitle: 'Vishnu Unnikrishnan · AI Engineer (LLM Agents, RAG, MLOps)',
    metaDescription:
      'AI engineer in Ajman, UAE, available immediately. Built a guarded Gemini support agent with 100% task success and a real-time fraud model catching 97.2% of fraud at a 0.1% false-alarm rate.',
  },
  data: {
    id: 'data',
    label: 'Data Analyst',
    title: 'Data Analyst · SQL, Excel, Power BI, Python',
    headline: 'I turn raw data into decisions with SQL, Python and Power BI.',
    summary:
      'Data analyst with about 2 years of industry experience, including 1.5 years teaching SQL, Python, data analysis and Tableau to 500+ students. Cleans and analyses data with SQL and Python, builds KPI dashboards in Power BI, and runs A/B tests and cohort analysis.',
    cv: { href: '/cv/Vishnu_Unnikrishnan_Data_Analyst_CV.pdf', label: 'Download Data Analyst CV' },
    metaTitle: 'Vishnu Unnikrishnan · Data Analyst (SQL, Power BI, Python)',
    metaDescription:
      'Data analyst in Ajman, UAE, available immediately. SQL with CTEs and window functions, Power BI dashboards, A/B testing with a measured 17% conversion lift, cohort and RFM analysis.',
  },
  dev: {
    id: 'dev',
    label: 'Software Developer',
    title: 'Software Developer · Python, Django, FastAPI, React',
    headline: 'I build and ship tested web applications and APIs with Python and React.',
    summary:
      'Software developer with about 2 years of industry experience: a full stack internship (React, Node.js, REST APIs, SQL and NoSQL) and 1.5 years as a Python and SQL trainer. Writes automated tests (108 in one project) and ships with Docker and GitHub Actions CI/CD.',
    cv: { href: '/cv/Vishnu_Unnikrishnan_Software_Developer_CV.pdf', label: 'Download Software Developer CV' },
    metaTitle: 'Vishnu Unnikrishnan · Software Developer (Python, Django, FastAPI, React)',
    metaDescription:
      'Software developer in Ajman, UAE, available immediately. FastAPI and Django backends, React and TypeScript frontends, 108 automated tests in CI, Docker deployments.',
  },
};

export interface Figure { value: string; label: string; }

export const proof: Record<View, Figure[]> = {
  all: [
    { value: '97.2%', label: 'of fraud caught at a 0.1% false-alarm rate (FraudShield)' },
    { value: '100%', label: 'task success, zero unsafe actions, on 38 agent scenarios (ShopAssist)' },
    { value: '108', label: 'automated tests in GitHub Actions CI/CD in one project' },
    { value: '500+', label: 'students trained in Python, SQL, ML and analytics' },
  ],
  ai: [
    { value: '97.2%', label: 'of fraud caught at a 0.1% false-alarm rate, vs 34.2% for rules' },
    { value: '100%', label: 'agent task success with zero unsafe actions on 38 scenarios' },
    { value: '~1 ms', label: 'per real-time model decision, with SHAP reason codes' },
    { value: '250+', label: 'end-to-end AI projects mentored' },
  ],
  data: [
    { value: '+17%', label: 'checkout conversion lift measured (95% CI, p < 0.001)' },
    { value: '39%', label: 'of revenue found in a lapsed 25% customer segment' },
    { value: '540K', label: 'UPI payments analysed for fraud patterns' },
    { value: '500+', label: 'students taught SQL, data cleaning and dashboards' },
  ],
  dev: [
    { value: '108', label: 'automated tests in GitHub Actions CI/CD (ShopAssist)' },
    { value: '~1 ms', label: 'response time of a FastAPI scoring service' },
    { value: '4 mo', label: 'full stack internship: React, Node.js, REST APIs' },
    { value: '500+', label: 'students trained in Python and SQL' },
  ],
};

export interface Project {
  slug: string;
  name: string;
  tagline: string;
  roles: Role[];
  /** Position in each view; lower comes first. Missing = not shown in that view's main list. */
  order: Partial<Record<View, number>>;
  figure: Figure;
  summary: string;
  stack: string[];
  repo?: string;
  demo?: { href: string; label: string };
  caseStudy?: boolean;
}

export const projects: Project[] = [
  {
    slug: 'fraudshield',
    name: 'FraudShield',
    tagline: 'Real-time UPI fraud detection with MLOps',
    roles: ['ai', 'data', 'dev'],
    order: { all: 1, ai: 2, data: 4, dev: 2 },
    figure: { value: '97.2%', label: 'of fraud caught at a 0.1% false-alarm rate; a rules baseline caught 34.2%' },
    summary:
      'XGBoost model on 540K simulated UPI payments with a shared streaming feature pipeline, a ~1 ms FastAPI scoring service with SHAP reason codes, drift monitoring and shadow testing.',
    stack: ['Python', 'XGBoost', 'SHAP', 'MLflow', 'FastAPI', 'Docker', 'GitHub Actions'],
    repo: 'https://github.com/visxnu/fraudshield-upi-fraud-detection',
    demo: { href: 'https://fraudshield-rjr9.onrender.com', label: 'Analyst dashboard' },
    caseStudy: true,
  },
  {
    slug: 'shopassist',
    name: 'ShopAssist',
    tagline: 'AI customer support agent with guardrails',
    roles: ['ai', 'dev'],
    order: { all: 2, ai: 1, dev: 1 },
    figure: { value: '100%', label: 'task success and zero unsafe actions on a 38-scenario evaluation suite' },
    summary:
      'Gemini tool-calling agent that tracks, refunds and cancels orders, answers policy questions with RAG and escalates to humans, behind layered guardrails and a confirm-before-action gate.',
    stack: ['Python', 'FastAPI', 'Gemini API', 'PostgreSQL', 'React', 'TypeScript', 'Docker'],
    repo: 'https://github.com/visxnu/shopassist-ai-agent',
    demo: { href: 'https://shopassist-qyi7.onrender.com', label: 'Live demo' },
    caseStudy: true,
  },
  {
    slug: 'documind',
    name: 'DocuMind',
    tagline: 'RAG document assistant with citations',
    roles: ['ai'],
    order: { all: 3, ai: 3 },
    figure: { value: 'Cited', label: 'answers point to the exact PDF page, and it refuses when the answer is not there' },
    summary:
      'Hybrid retrieval (BM25 + vector search over Gemini embeddings in a NumPy vector store, merged with Reciprocal Rank Fusion) with an evaluation harness for hit@k, MRR, accuracy and refusal rate.',
    stack: ['Python', 'FastAPI', 'Gemini API', 'NumPy', 'Docker'],
    repo: 'https://github.com/visxnu/documind-rag-assistant',
    demo: { href: 'https://documind-ymnj.onrender.com', label: 'Live demo' },
    caseStudy: true,
  },
  {
    slug: 'dubai-buy-to-let',
    name: 'Dubai Buy-to-Let',
    tagline: 'Rental yields from official Dubai property data',
    roles: ['data'],
    order: { all: 4, data: 1 },
    figure: { value: '9.3%', label: 'top gross rental yield (Dubai Production City), against 6.4% for the median of 62 areas' },
    summary:
      'Loaded Dubai Land Department sales and rent records into PostgreSQL, cleaned and matched them with SQL, and compared 62 areas by price and rent in an interactive dashboard.',
    stack: ['SQL', 'PostgreSQL', 'Python', 'Dashboard'],
    repo: 'https://github.com/visxnu/dubai-buy-to-let',
    demo: { href: 'https://visxnu.github.io/dubai-buy-to-let/dashboard/', label: 'Live dashboard' },
  },
  {
    slug: 'ecommerce-analytics',
    name: 'E-commerce Sales & Customer Analytics',
    tagline: 'Revenue, retention and segmentation in SQL',
    roles: ['data'],
    order: { all: 5, data: 2 },
    figure: { value: '39%', label: 'of revenue sat with a 25% customer segment that had stopped buying' },
    summary:
      'Cleaned a simulated 2-year dataset (10K+ orders, 6K customers) and wrote 9 SQL queries with CTEs and window functions. Found 30% discounts were loss-making with no lift in units sold.',
    stack: ['SQL', 'Python', 'Pandas', 'Window functions', 'RFM'],
    caseStudy: true,
  },
  {
    slug: 'ab-test',
    name: 'A/B Test & Funnel Analysis',
    tagline: 'Checkout experiment, measured properly',
    roles: ['data'],
    order: { all: 7, data: 3 },
    figure: { value: '+17%', label: 'conversion lift (95% CI, p < 0.001) on a 48K-user checkout experiment' },
    summary:
      'Validated randomisation, then measured the lift with z-tests and bootstrapping. Funnel analysis traced the gain to mobile checkout; built a dashboard with a sample-size calculator.',
    stack: ['Python', 'SciPy', 'Pandas', 'Statistics'],
  },
  {
    slug: 'starbucks-dashboard',
    name: 'Starbucks Beverage Nutrition Dashboard',
    tagline: 'Interactive Power BI dashboard',
    roles: ['data'],
    order: { all: 9, data: 5 },
    figure: { value: '242', label: 'drinks compared across 9 categories with DAX KPI cards and slicers' },
    summary:
      'Showed that Frappuccinos average 57 g of sugar and that caffeine does not track calories.',
    stack: ['Power BI', 'DAX', 'Power Query'],
    repo: 'https://github.com/visxnu/Starbucks-PowerBi-Dashboard',
  },
  {
    slug: 'linklock',
    name: 'LinkLock',
    tagline: 'Real-time phishing link detection',
    roles: ['ai'],
    order: { all: 6, ai: 4 },
    figure: { value: '82%', label: 'of 16K scam links from 2026 caught, with about 2% of normal links flagged by mistake' },
    summary:
      'Found that the first model relied on https and missed new scams, then retrained it on 330K real links. A Flask REST API and web page explain each warning sign, with a browser extension.',
    stack: ['Python', 'Scikit-learn', 'NumPy', 'Flask'],
    repo: 'https://github.com/visxnu/LinkLock',
    demo: { href: 'https://linklock.onrender.com', label: 'Live demo' },
  },
  {
    slug: 'brain-tumor',
    name: 'Brain Tumor Detection and Guidance',
    tagline: 'Computer vision on MRI scans',
    roles: ['ai'],
    order: { all: 10, ai: 5 },
    figure: { value: 'CNN', label: 'detects brain tumours in MRI scans, with Gemini-powered patient guidance' },
    summary: 'A convolutional neural network served through Flask REST APIs. A proof of concept, not a medical device.',
    stack: ['Python', 'TensorFlow', 'OpenCV', 'Flask', 'Gemini API'],
    repo: 'https://github.com/visxnu/Brain-Tumor-Detection',
  },
  {
    slug: 'online-bookstore',
    name: 'Online Bookstore',
    tagline: 'Full e-commerce flow in Django',
    roles: ['dev'],
    order: { all: 8, dev: 3 },
    figure: { value: '6', label: 'core flows: catalogue search, sign-up, cart, stock, checkout, ratings and reviews' },
    summary: 'Built on the Django ORM with stock management tied to the checkout workflow.',
    stack: ['Django', 'Python', 'SQLite', 'HTML', 'CSS'],
    repo: 'https://github.com/visxnu/Online-Bookstore',
  },
  {
    slug: 'hostel-management',
    name: 'LLAI Hostel Management System',
    tagline: 'Role-based admin web app',
    roles: ['dev'],
    order: { all: 11, dev: 4 },
    figure: { value: 'RBAC', label: 'role-based authentication for students and administrators' },
    summary:
      'Student registration, room and bed allocation with capacity checks, and complaint resolution workflows.',
    stack: ['Flask', 'SQLAlchemy', 'SQLite', 'Jinja'],
    repo: 'https://github.com/visxnu/LLAI-Hostel-Management-System',
  },
];

export interface Job {
  role: string;
  company: string;
  place: string;
  start: string;
  end: string;
  bullets: Partial<Record<View, string[]>>;
}

const floneoBullets = [
  'Built full stack features end to end with JavaScript, Node.js and React.js, across frontend, backend and database layers in an agile team.',
  'Developed and integrated REST APIs, including the product’s AI features through LLM API integrations; modelled and queried data in SQL and NoSQL databases.',
  'Tested every feature I implemented (API testing and debugging) and reviewed code through Git and GitHub.',
];

export const experience: Job[] = [
  {
    role: 'Full Stack Development Intern',
    company: 'FloNeo Technologies',
    place: 'Kollam, India',
    start: 'Sep 2026',
    end: 'Dec 2026',
    bullets: {
      all: floneoBullets,
      ai: floneoBullets,
      dev: floneoBullets,
      data: [
        'Built REST APIs and full stack features with JavaScript, Node.js and React.js in an agile team, modelling and querying data in SQL and NoSQL databases, and tested every feature I implemented.',
      ],
    },
  },
  {
    role: 'IT Engineer (AI/ML Technical Trainer)',
    company: 'IPCS Global Solutions Pvt. Ltd.',
    place: 'Bangalore, India',
    start: 'Apr 2025',
    end: 'Sep 2026',
    bullets: {
      all: [
        'Trained 500+ students in Data Science, AI and Analytics (Python, SQL, Machine Learning, Deep Learning and Tableau), and delivered seminars to 1,000+ attendees.',
        'Mentored 250+ end-to-end AI projects covering preprocessing, training, evaluation and tuning with Scikit-learn and TensorFlow.',
        'Taught Git, GitHub and cloud deployment; designed 250+ industry-oriented assignments and case studies.',
      ],
      ai: [
        'Trained 500+ students in Data Science, AI and Analytics (Python, SQL, Machine Learning, Deep Learning and Tableau), and delivered seminars to 1,000+ attendees.',
        'Mentored 250+ end-to-end AI projects (for example phishing detection and emotion recognition) covering preprocessing, training, evaluation and tuning with Scikit-learn and TensorFlow.',
        'Taught Git, GitHub and cloud deployment; designed 250+ industry-oriented assignments and case studies.',
      ],
      data: [
        'Taught SQL querying, data cleaning and dashboard building to 500+ students, alongside Python, data analysis and Tableau; delivered seminars to 1,000+ attendees.',
        'Guided 250+ end-to-end projects on real-world datasets (preprocessing, EDA, feature engineering, evaluation) and designed 250+ case-study assignments.',
      ],
      dev: [
        'Delivered Python and SQL technical training to 500+ students and seminars to 1,000+ attendees; mentored 250+ end-to-end projects, including model development and evaluation.',
        'Taught Git, GitHub and cloud deployment, and designed 250+ practical programming assignments and case studies.',
      ],
    },
  },
  {
    role: 'Java Intern',
    company: 'Riss Technologies',
    place: 'Kochi, India',
    start: 'May 2023',
    end: 'Jun 2023',
    bullets: { all: ['Built mini projects applying core and advanced Java and object-oriented programming.'] },
  },
  {
    role: 'Python Intern',
    company: 'Soften Technologies',
    place: 'Kochi, India',
    start: 'May 2021',
    end: 'Jun 2021',
    bullets: { all: ['Developed and debugged real-world Python applications using standard libraries.'] },
  },
];

export interface SkillGroup { name: string; roles: Role[]; items: string[]; }

export const skills: SkillGroup[] = [
  { name: 'Generative AI & agents', roles: ['ai'], items: ['LLMs', 'AI agents', 'Tool calling', 'RAG', 'Hybrid search (BM25 + vector)', 'Chroma', 'LangChain', 'Prompt engineering', 'Guardrails', 'LLM evaluation', 'OpenAI API', 'Gemini API'] },
  { name: 'Machine learning', roles: ['ai'], items: ['Scikit-learn', 'XGBoost', 'TensorFlow', 'Keras', 'NLP', 'Computer vision', 'CNN', 'Transfer learning', 'Feature engineering', 'SHAP', 'OpenCV'] },
  { name: 'MLOps & cloud', roles: ['ai', 'dev'], items: ['Docker', 'AWS', 'GitHub Actions CI/CD', 'MLflow', 'Real-time model serving', 'Drift monitoring', 'Render'] },
  { name: 'SQL & databases', roles: ['data', 'dev'], items: ['Joins', 'CTEs', 'Window functions', 'PostgreSQL', 'MySQL', 'SQLite', 'MongoDB', 'SQLAlchemy'] },
  { name: 'Analysis & BI', roles: ['data'], items: ['Power BI (DAX, Power Query)', 'Tableau', 'Excel (Pivot tables, XLOOKUP, Power Query)', 'KPI dashboards', 'Pandas', 'NumPy', 'Jupyter', 'Matplotlib'] },
  { name: 'Statistics & experiments', roles: ['data'], items: ['A/B testing', 'Hypothesis testing', 'Confidence intervals', 'Bootstrapping', 'Cohort analysis', 'RFM segmentation', 'Funnel analysis', 'EDA'] },
  { name: 'Languages', roles: ['ai', 'data', 'dev'], items: ['Python', 'SQL', 'JavaScript', 'TypeScript', 'Java (basic)'] },
  { name: 'Backend', roles: ['dev', 'ai'], items: ['FastAPI', 'Django', 'Flask', 'Node.js', 'REST APIs', 'ORM', 'Authentication', 'SSE streaming'] },
  { name: 'Frontend & testing', roles: ['dev'], items: ['React.js', 'HTML5', 'CSS3', 'Bootstrap', 'Jinja', 'pytest', 'API testing', 'CI test automation', 'Git', 'Agile'] },
];

export const education = [
  {
    name: 'Diploma in Artificial Intelligence (1 year)',
    school: 'Learn Logic AI, Manjeri, Kerala',
    dates: 'Jul 2024 – Jul 2025',
    note: 'Machine learning, deep learning, computer vision, NLP, generative AI, data analytics',
  },
  {
    name: 'Diploma in Computer Engineering (3 years, full-time)',
    school: 'Govt. Polytechnic College, Kasaragod',
    dates: 'Jun 2021 – Mar 2024',
    note: 'CGPA 7.82 / 10. Data structures, OOP, DBMS, networks, operating systems, web development',
  },
];

/** Demo hosts on free tiers that sleep; the site wakes them when the work list is on screen. */
export const wakeUrls = projects.flatMap((p) => (p.demo ? [p.demo.href] : []));

export function projectsFor(view: View): Project[] {
  return [...projects].sort((a, b) => (a.order[view] ?? 99) - (b.order[view] ?? 99));
}
