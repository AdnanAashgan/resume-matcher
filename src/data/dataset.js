// Small labelled dataset for the demo and the evaluation page.
// All people, companies and job posts are invented. Labels were written by hand following the
// guideline in README.md ("Annotation guideline"). Replace or extend with real labelled resumes for a report.
import { SAMPLE_RESUME, SAMPLE_JD } from './samples.js';

export const JOBS = [
  { id: 'ml', title: 'Junior ML Engineer', text: SAMPLE_JD },
  {
    id: 'fe', title: 'Frontend Developer', text: `Frontend Developer — Pixelpath (Remote, India)

About the role
Build fast, accessible web interfaces for our design-collaboration product.

Requirements:
• 2+ years of experience building production web apps
• Strong JavaScript and TypeScript
• Deep knowledge of React and modern CSS
• Semantic HTML and accessibility best practices
• Consuming REST APIs and handling async state
• Writing unit tests with Jest or similar
• Comfortable with Git and code review
• Bachelor's degree in Computer Science or equivalent experience

Nice to have:
• Next.js or server-side rendering
• Figma handoff experience
• GraphQL`,
  },
  {
    id: 'da', title: 'Data Analyst', text: `Data Analyst — Basketwise Retail (Gurugram)

About the role
Turn sales and customer data into decisions for our category teams.

Requirements:
• 1+ years of experience in data analysis
• Advanced SQL for joins, window functions and aggregations
• Advanced Excel (pivot tables, lookups)
• Building dashboards in Power BI or Tableau
• Python with Pandas for cleaning and analysis
• Solid statistics, including A/B test analysis
• Clear communication of findings to non-technical stakeholders
• Bachelor's degree in a quantitative field

Nice to have:
• ETL or data pipeline experience
• Airflow
• AWS`,
  },
];

export const CANDIDATES = [
  { id: 'riya', text: SAMPLE_RESUME },
  {
    id: 'arjun', text: `Arjun Mehta
arjun.mehta@example.com · Bengaluru

EXPERIENCE
Frontend Engineer — Kitewave Labs | Jan 2023 – Present
• Rebuilt the dashboard in React and TypeScript, cutting bundle size by 38%.
• Built reusable components with Tailwind CSS and Redux for state.
• Integrated REST APIs and added Jest unit tests to every component.
Frontend Intern — Formly | Jun 2022 – Dec 2022
• Turned Figma designs into accessible HTML and CSS pages.

PROJECTS
Docs site — Next.js site with server-side rendering and a GraphQL content API.

SKILLS
JavaScript, TypeScript, React, Next.js, HTML, CSS, Git

EDUCATION
B.E. Information Technology | 2018 – 2022`,
  },
  {
    id: 'sneha', text: `Sneha Iyer
sneha.iyer@example.com · Gurugram

EXPERIENCE
Business Analyst — CartNest | Mar 2024 – Present
• Wrote SQL with window functions to track weekly cohort retention.
• Built Power BI dashboards used by five category managers.
• Analysed A/B tests on checkout changes and presented results to leadership.
Analytics Intern — Brightcart | Jun 2023 – Nov 2023
• Cleaned sales data with Python and Pandas; built pivot tables in Excel.

SKILLS
SQL, Excel, Power BI, Python, Pandas, Statistics

EDUCATION
B.Sc. Statistics | 2020 – 2023`,
  },
  {
    id: 'karan', text: `Karan Singh
karan.singh@example.com · Pune

EXPERIENCE
DevOps Engineer — Cloudmint | Aug 2021 – Present
• Run production on AWS with Terraform-managed infrastructure.
• Moved 40 services to Kubernetes; images built with Docker.
• Maintain Jenkins CI/CD pipelines and Bash automation on Linux.
• Wrote Python scripts for cost reports.

SKILLS
AWS, Terraform, Kubernetes, Docker, Jenkins, Linux, Bash, Python

EDUCATION
B.Tech Electronics | 2017 – 2021`,
  },
  {
    id: 'meera', text: `Meera Nair
meera.nair@example.com · Kochi

PROJECTS
Digit reader — trained a neural net that recognises handwritten digits from photos.
Bookshelf web app — website where users sign in and save books; backend talks to a database.
Sales charts — made charts of monthly sales in spreadsheets for a local shop.

EXPERIENCE
Teaching Assistant — College coding club | Jul 2025 – Present
• Explain programming basics to first-year students every week.

EDUCATION
B.Tech Computer Science | 2023 – 2027`,
  },
  {
    id: 'rahul', text: `Rahul Verma
rahul.verma@example.com · Noida

EXPERIENCE
Android Developer — Tapcraft | Feb 2023 – Present
• Ship features in Kotlin for an app with 1M installs.
• Integrated REST APIs and Firebase authentication.
Mobile Intern — Appforge | Jan 2022 – Jun 2022
• Fixed bugs in a Java codebase; used Git for code review.

SKILLS
Kotlin, Java, Firebase, Git

EDUCATION
B.Tech Computer Science | 2018 – 2022`,
  },
  {
    id: 'ananya', text: `Ananya Gupta
ananya.gupta@example.com · Hyderabad

EXPERIENCE
NLP Research Intern — Lexica AI | Jan 2025 – Dec 2025
• Fine-tuned transformer models in PyTorch with Hugging Face.
• Built a RAG chatbot with LangChain over 10k support articles.
• Evaluated LLM outputs and wrote up results for the team.

PROJECTS
Sentiment analysis of product reviews using NLP and scikit-learn.

SKILLS
Python, PyTorch, Hugging Face, LangChain, LLMs, NLP, scikit-learn, Pandas

EDUCATION
M.Tech Artificial Intelligence | 2024 – 2026`,
  },
  {
    id: 'vikram', text: `Vikram Rao
vikram.rao@example.com · Chennai

EXPERIENCE
Full Stack Developer — Shopsy Tech | Jul 2023 – Present
• Built Node.js and Express services backed by MongoDB.
• Wrote React front ends in JavaScript; containerized services with Docker.
• Designed REST APIs used by the mobile team.

SKILLS
JavaScript, Node.js, Express, MongoDB, React, Docker, Git

EDUCATION
B.Tech Computer Science | 2019 – 2023`,
  },
];

/** Gold skills: what a human annotator tags, in the skill dictionary's canonical names. */
export const GOLD_SKILLS = {
  riya: ['Python', 'scikit-learn', 'Pandas', 'SQL', 'PostgreSQL', 'Airflow', 'Flask', 'REST APIs', 'Docker', 'Machine Learning',
    'PyTorch', 'OpenCV', 'Computer Vision', 'NLP', 'Hugging Face', 'Power BI', 'Data Visualization', 'Java', 'C', 'NumPy',
    'Matplotlib', 'Git', 'GitHub', 'Linux', 'Jupyter', 'ETL', 'Communication'],
  arjun: ['React', 'TypeScript', 'Tailwind CSS', 'Redux', 'REST APIs', 'Unit Testing', 'Figma', 'HTML', 'CSS', 'Next.js',
    'GraphQL', 'JavaScript', 'Git'],
  sneha: ['SQL', 'Power BI', 'Data Visualization', 'Statistics', 'Python', 'Pandas', 'Excel', 'Communication', 'Data Analysis'],
  karan: ['AWS', 'Terraform', 'Kubernetes', 'Docker', 'Jenkins', 'CI/CD', 'Bash', 'Linux', 'Python'],
  meera: ['Deep Learning', 'Machine Learning', 'Computer Vision', 'Data Visualization', 'Excel', 'Communication'],
  rahul: ['Kotlin', 'REST APIs', 'Firebase', 'Java', 'Git'],
  ananya: ['PyTorch', 'Hugging Face', 'Deep Learning', 'RAG', 'LangChain', 'LLMs', 'NLP', 'scikit-learn', 'Python', 'Pandas',
    'Machine Learning', 'Communication'],
  vikram: ['Node.js', 'Express', 'MongoDB', 'React', 'JavaScript', 'Docker', 'REST APIs', 'Git'],
};

/** Human fit rating, 1 (no fit) to 5 (excellent), for every candidate × job pair. */
export const HUMAN_RATINGS = {
  ml: { riya: 4, arjun: 1, sneha: 2, karan: 2, meera: 2, rahul: 1, ananya: 4, vikram: 1 },
  fe: { riya: 1, arjun: 5, sneha: 1, karan: 1, meera: 2, rahul: 2, ananya: 1, vikram: 3 },
  da: { riya: 3, arjun: 1, sneha: 5, karan: 1, meera: 2, rahul: 1, ananya: 2, vikram: 1 },
};

/**
 * Requirement → evidence gold for the best candidate of each job: the resume line(s) that satisfy each
 * requirement (substrings; any one counts as correct), or null if no line does.
 */
export const GOLD_EVIDENCE = [
  { job: 'ml', candidate: 'riya', links: [
    ['Bachelor\'s degree', 'B.Tech, Computer Science'],
    ['1+ years of experience building', ['Data Science Intern', 'Machine Learning Intern', '1+ years of internship experience']],
    ['Strong Python', ['churn prediction model in Python', 'Libraries: NumPy, Pandas']],
    ['deep learning framework', ['Trained image classifiers in PyTorch', 'scikit-learn, PyTorch']],
    ['Solid SQL', ['Wrote SQL queries', 'Languages: Python, SQL']],
    ['Docker and Git', ['containerised with Docker', 'Tools: Git, GitHub, Docker']],
    ['deploying models behind REST', 'Flask REST API serving model'],
    ['communication', 'presented results to the team'],
    ['AWS', null],
    ['NLP or LLMs', 'NLP pipeline using Hugging Face'],
    ['Kubernetes', null],
    ['MLOps tooling', 'scheduled them with Airflow'],
  ] },
  { job: 'fe', candidate: 'arjun', links: [
    ['2+ years of experience', ['Frontend Engineer — Kitewave', 'Rebuilt the dashboard']],
    ['JavaScript and TypeScript', ['React and TypeScript', 'JavaScript, TypeScript, React']],
    ['React and modern CSS', ['Tailwind CSS and Redux', 'Rebuilt the dashboard in React', 'JavaScript, TypeScript, React', 'accessible HTML and CSS']],
    ['Semantic HTML', ['accessible HTML and CSS', 'React, Next.js, HTML, CSS']],
    ['REST APIs', 'Integrated REST APIs'],
    ['unit tests', 'Jest unit tests'],
    ['Git and code review', 'JavaScript, TypeScript, React, Next.js'],
    ['Bachelor\'s degree', 'B.E. Information Technology'],
    ['Next.js', 'Next.js site with server-side'],
    ['Figma', 'Turned Figma designs'],
    ['GraphQL', 'GraphQL content API'],
  ] },
  { job: 'da', candidate: 'sneha', links: [
    ['1+ years of experience', ['Business Analyst — CartNest', 'Analytics Intern — Brightcart', 'Wrote SQL with window functions']],
    ['Advanced SQL', ['SQL with window functions', 'SQL, Excel, Power BI']],
    ['Advanced Excel', ['pivot tables in Excel', 'SQL, Excel, Power BI']],
    ['dashboards in Power BI', ['Built Power BI dashboards', 'SQL, Excel, Power BI']],
    ['Python with Pandas', ['Python and Pandas', 'Python, Pandas, Statistics']],
    ['statistics, including A/B', ['Analysed A/B tests', 'B.Sc. Statistics']],
    ['Clear communication', 'presented results to leadership'],
    ['Bachelor\'s degree', 'B.Sc. Statistics'],
    ['ETL or data pipeline', null],
    ['Airflow', null],
    ['AWS', null],
  ] },
];

export const candidateName = text => (text.split(/\r?\n/).find(l => l.trim()) || 'Untitled').trim();
