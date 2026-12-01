// Skill gazetteer used for dictionary-based entity extraction.
// Format per line:  Canonical name | category | aliases (;) | skills it implies (;)
// An alias starting with @ is case-sensitive and only matches inside a list (e.g. "Python, C, Java"),
// so one-letter names like C and R don't match ordinary words.
const TAX = `Python|L|python
Java|L|java
JavaScript|L|javascript;js;es6
TypeScript|L|typescript|JavaScript
C++|L|c++;cpp
C#|L|c#;csharp
C|L|@C;c programming;c language
Go|L|golang;@Go
Rust|L|rust
Kotlin|L|kotlin
Swift|L|@Swift;swiftui
PHP|L|php
Ruby|L|ruby
Scala|L|scala
R|L|@R;r programming;rstudio
SQL|L|sql
Bash|L|bash;shell scripting
MATLAB|L|matlab
Dart|L|dart
HTML|W|html;html5
CSS|W|css;css3
React|W|react;react.js;reactjs|JavaScript
Next.js|W|next.js;nextjs|React
Vue|W|vue;vue.js;vuejs|JavaScript
Angular|W|angular;angularjs|TypeScript
Node.js|W|node.js;nodejs|JavaScript
Express|W|express.js;expressjs|Node.js
Django|W|django|Python
Flask|W|flask|Python
FastAPI|W|fastapi|Python
Spring Boot|W|spring boot;spring framework|Java
.NET|W|.net;asp.net;dotnet|C#
REST APIs|W|rest api;rest apis;restful;rest-api;@REST
GraphQL|W|graphql
Tailwind CSS|W|tailwind;tailwindcss|CSS
Redux|W|redux|React
React Native|W|react native|React
Flutter|W|flutter|Dart
Machine Learning|D|machine learning;ml
Deep Learning|D|deep learning;neural networks;neural network|Machine Learning
NLP|D|nlp;natural language processing|Machine Learning
Computer Vision|D|computer vision|Machine Learning
OpenCV|D|opencv|Computer Vision
TensorFlow|D|tensorflow|Deep Learning
PyTorch|D|pytorch|Deep Learning
Keras|D|keras|Deep Learning
scikit-learn|D|scikit-learn;sklearn;scikit learn|Machine Learning;Python
Pandas|D|pandas|Python
NumPy|D|numpy|Python
Matplotlib|D|matplotlib|Data Visualization
Seaborn|D|seaborn|Data Visualization
Data Analysis|D|data analysis;data analytics;exploratory data analysis;eda
Data Visualization|D|data visualization;data visualisation;dashboards;dashboard
Statistics|D|statistics;statistical;probability
Hugging Face|D|hugging face;huggingface;transformers|NLP
LLMs|D|llm;llms;large language model;large language models;gpt
Generative AI|D|generative ai;genai;gen ai
LangChain|D|langchain|LLMs
RAG|D|rag;retrieval-augmented generation;retrieval augmented generation|LLMs
Prompt Engineering|D|prompt engineering
MLOps|D|mlops
MLflow|D|mlflow|MLOps
Feature Engineering|D|feature engineering|Machine Learning
Spark|D|spark;pyspark;apache spark
Hadoop|D|hadoop
Airflow|D|airflow;apache airflow
ETL|D|etl;data pipelines;data pipeline
Tableau|D|tableau|Data Visualization
Power BI|D|power bi;powerbi|Data Visualization
Excel|D|@Excel;ms excel;microsoft excel;advanced excel
MySQL|B|mysql|SQL
PostgreSQL|B|postgresql;postgres|SQL
SQLite|B|sqlite|SQL
MongoDB|B|mongodb;mongo
Redis|B|redis
Firebase|B|firebase
Elasticsearch|B|elasticsearch
DynamoDB|B|dynamodb|AWS
AWS|O|aws;amazon web services;ec2;s3
SageMaker|O|sagemaker|AWS
Azure|O|azure;microsoft azure
GCP|O|gcp;google cloud
Docker|O|docker;containerised;containerized
Kubernetes|O|kubernetes;k8s
CI/CD|O|ci/cd;ci-cd;continuous integration;continuous delivery
Jenkins|O|jenkins|CI/CD
GitHub Actions|O|github actions|CI/CD
Terraform|O|terraform
Linux|O|linux;unix;ubuntu
Nginx|O|nginx
Git|T|git
GitHub|T|github|Git
GitLab|T|gitlab|Git
Jira|T|jira
Postman|T|postman
Figma|T|figma
Jupyter|T|jupyter
Data Structures & Algorithms|P|data structures;algorithms;dsa
OOP|P|oop;object-oriented;object oriented
System Design|P|system design
Microservices|P|microservices;microservice
Agile|P|agile;scrum
Unit Testing|P|unit testing;unit tests;pytest;jest;junit;tdd;test-driven
Communication|S|communication;communicate;presented;presentations
Teamwork|S|teamwork;team player;collaboration;collaborated;cross-functional
Leadership|S|leadership;led a;team lead
Problem Solving|S|problem solving;problem-solving`;

export const CATEGORIES = {L:'Languages',W:'Web & apps',D:'Data & AI',B:'Databases',O:'Cloud & DevOps',T:'Tools',P:'Practices',S:'Soft skills'};

/** Groups of interchangeable skills and the partial credit one gives for another. */
export const RELATED = [[['TensorFlow','PyTorch','Keras'],.5],[['AWS','Azure','GCP'],.5],[['MySQL','PostgreSQL','SQLite'],.6],[['React','Vue','Angular'],.4],[['Django','Flask','FastAPI'],.5],[['Tableau','Power BI'],.6],[['Spark','Hadoop'],.4],[['Java','Kotlin'],.4],[['C++','C'],.5],[['Jenkins','GitHub Actions'],.6],[['MongoDB','DynamoDB','Firebase'],.4],[['Docker','Kubernetes'],.3],[['Airflow','MLflow'],.3]];

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const aliasRegex = a => a[0] === '@'
  ? new RegExp(`(?:^\\s*|(?<=[,/(|•·:]\\s*))${esc(a.slice(1))}(?=\\s*(?:[,/)|•·]|$))`, 'gm')
  : new RegExp(`(?<![a-z0-9+#.])${esc(a)}(?![a-z0-9+#]|\\.[a-z0-9])`, 'gi');

export const SKILLS = TAX.trim().split('\n').map(line => {
  const [name, cat, aliases, implies] = line.split('|');
  const a = aliases.split(';');
  return { name, cat, aliases: a, implies: implies ? implies.split(';') : [], patterns: a.map(aliasRegex) };
});

export const SKILL_BY_NAME = new Map(SKILLS.map(s => [s.name, s]));

/** Transitive closure of "implies" (Next.js → React → JavaScript). */
const closure = name => {
  const seen = new Set(), stack = [name];
  while (stack.length) for (const x of SKILL_BY_NAME.get(stack.pop()).implies)
    if (!seen.has(x)) { seen.add(x); stack.push(x); }
  return seen;
};
export const IMPLIES = new Map(SKILLS.map(s => [s.name, closure(s.name)]));

/** Every alias and alias word, so TF-IDF keywords don't double-count skills. */
export const ALIAS_WORDS = new Set(SKILLS.flatMap(s => s.aliases.flatMap(a => {
  a = a.replace('@', '').toLowerCase();
  return [a, ...a.split(/[^a-z0-9+#.]+/)];
})));
