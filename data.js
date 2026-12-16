// Dinachari: default content. Everything here can be changed inside the app (Settings),
// and your own progress is saved only in this browser / phone.

const DEFAULT_SETTINGS = {
  name: "Varalaxmi",
  hours: { weekday: 2, weekend: 5 },        // study hours you can really give
  focusMinutes: 25,
  habits: [
    { id: "h-sleep", label: "Slept 7+ hours" },
    { id: "h-walk", label: "20-minute walk or stretch" },
    { id: "h-read", label: "Read 20 pages" },
    { id: "h-plan", label: "Planned tomorrow" },
  ],
};

// Learning tracks. mins = rough time for one sitting on that module.
const TRACKS = [
  {
    id: "cpp", name: "C++ · scratch to advanced", color: "#2563eb", icon: "⚙️",
    goal: "Interview-ready Modern C++ for platform and systems roles",
    modules: [
      ["Basics: types, input/output, if/loops", 45],
      ["Functions, scope, references", 45],
      ["Arrays, strings, vectors", 45],
      ["Pointers and memory (stack vs heap)", 60],
      ["Classes, constructors, destructors, RAII", 60],
      ["Inheritance, virtual functions, polymorphism", 60],
      ["STL containers: vector, map, unordered_map, set", 60],
      ["STL algorithms and lambdas", 45],
      ["Templates (functions and classes)", 60],
      ["Move semantics and smart pointers", 60],
      ["Threads, mutex, condition variables", 60],
      ["C++17/20 features you will be asked about", 45],
      ["DSA in C++: two pointers, hashing, sliding window", 60],
      ["DSA in C++: trees, graphs, BFS/DFS", 60],
      ["DSA in C++: recursion and dynamic programming", 60],
      ["Linux system programming: processes, threads, IPC", 60],
    ],
  },
  {
    id: "math", name: "Maths for ML", color: "#9333ea", icon: "∑",
    goal: "Comfortable with the maths behind every model",
    modules: [
      ["Vectors and the dot product", 45],
      ["Matrices: multiply, transpose, inverse", 45],
      ["Linear systems and the Normal Equation", 45],
      ["Eigenvalues and eigenvectors (intuition)", 45],
      ["Derivatives and the chain rule", 45],
      ["Partial derivatives and gradients", 45],
      ["Gradient descent by hand and in NumPy", 60],
      ["Probability basics and Bayes' rule", 45],
      ["Distributions, mean, variance", 45],
      ["Statistics: sampling, confidence, testing", 45],
    ],
  },
  {
    id: "ml", name: "Machine Learning & Data", color: "#059669", icon: "📊",
    goal: "Hands-On ML (Géron, Scikit-Learn & PyTorch) worked through with code",
    modules: [
      ["NumPy, pandas and Matplotlib basics", 60],
      ["The ML landscape (book Ch. 1)", 45],
      ["End-to-end ML project (book Ch. 2)", 90],
      ["Classification and metrics: precision, recall, F1", 60],
      ["Training models: linear and logistic regression", 60],
      ["Decision trees and ensembles", 60],
      ["Dimensionality reduction and clustering", 60],
      ["PyTorch basics (book Ch. 10)", 60],
      ["Training neural networks", 60],
      ["CNNs and sequence models (overview)", 60],
    ],
  },
  {
    id: "genai", name: "GenAI & LLMs", color: "#ea580c", icon: "🤖",
    goal: "Build LLM tools: Hands-On LLMs, then AI Engineering",
    modules: [
      ["Tokens and embeddings", 45],
      ["Transformers and attention (intuition)", 60],
      ["Prompt engineering patterns", 45],
      ["Semantic search with embeddings", 60],
      ["RAG: retrieval-augmented generation", 60],
      ["Text classification with LLMs", 45],
      ["Fine-tuning basics", 60],
      ["Evaluating LLM apps", 45],
      ["AI agents and tool use", 60],
      ["On-device LLMs (small models, C++ inference)", 60],
    ],
  },
  {
    id: "platform", name: "Android & QNX depth", color: "#0891b2", icon: "🚗",
    goal: "Keep your core platform skills sharp for interviews",
    modules: [
      ["AOSP build system: Soong, Android.bp, make targets", 45],
      ["HAL, AIDL and Binder: explain end to end", 45],
      ["Car service and Vehicle HAL", 45],
      ["Audio framework and audio routing", 45],
      ["SELinux policies for a new service", 45],
      ["CTS/VTS/STS: what fails and why", 45],
      ["QNX basics: processes, resource managers, IPC", 45],
      ["Hypervisors and multi-OS automotive SoCs", 45],
    ],
  },
];

// Learn -> Build -> Showcase: projects that go in the GitHub repo applied-ml-genai-lab.
const PROJECTS = [
  {
    id: "p01", name: "01 · Gradient descent from scratch", track: "math",
    steps: ["Run gradient_descent.py", "Explain every line out loud", "Try learning rates 0.5 and 0.001",
            "Plot the loss curve", "Write the gradient formula in the learning log"],
  },
  {
    id: "p02", name: "02 · Test-log triage with ML", track: "ml",
    steps: ["Run generate_logs.py and train_classifier.py", "Explain TF-IDF and the confusion matrix",
            "Try label_noise 0.0, 0.08, 0.2", "Add a sixth category", "Compare with MultinomialNB and LinearSVC"],
  },
  {
    id: "p03", name: "03 · Log question-answering with RAG", track: "genai",
    steps: ["Embed the log lines", "Store vectors and search them", "Ask an LLM to summarise a failure cluster",
            "Measure answer quality on 20 questions", "Write the README"],
  },
  {
    id: "p04", name: "04 · Small LLM on Android via C++", track: "genai",
    steps: ["Run a small model with llama.cpp on the laptop", "Build it for Android (NDK)",
            "Call it from an app through JNI", "Measure speed and memory", "Write the README"],
  },
];
const SHOWCASE_STEPS = ["Make the repo public", "Add to resume (Projects)", "Add to Naukri (Projects)"];

const RESUME_VARIANTS = [
  "01 Android Platform Developer",
  "02 Android/QNX Test Automation",
  "03 AI/ML Engineer",
  "04 GenAI/LLM Engineer",
  "05 C++ Systems Developer",
];
const JOB_STATUSES = ["Saved", "Applied", "Screening", "Interview", "Offer", "Rejected"];

const QUOTES = [
  "Small steps every day beat big plans once a month.",
  "Understand one line deeply before writing ten.",
  "Today's practice is tomorrow's interview answer.",
  "Consistency is the real talent.",
  "Learn it, build it, show it.",
  "If you can explain it simply, you understand it.",
];

const REVIEW_DAYS = [1, 3, 7, 14, 30];
