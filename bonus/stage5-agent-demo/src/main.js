import "./styles.css";

const state = {
  mode: "stage4",
  running: false,
};

const nodes = {
  customer: document.querySelector('[data-agent="customer"]'),
  registry: document.querySelector('[data-agent="registry"]'),
  law: document.querySelector('[data-agent="law"]'),
  tax: document.querySelector('[data-agent="tax"]'),
  compliance: document.querySelector('[data-agent="compliance"]'),
  aggregate: document.querySelector('[data-agent="aggregate"]'),
};

const trace = document.querySelector("#trace");
const runButton = document.querySelector("#run");
const stage4Button = document.querySelector("#stage4");
const stage5Button = document.querySelector("#stage5");
const title = document.querySelector("#mode-title");
const copy = document.querySelector("#mode-copy");
const latencyValue = document.querySelector("#latency-value");
const latencyCopy = document.querySelector("#latency-copy");
const baselineInput = document.querySelector("#baseline");
const optimizedInput = document.querySelector("#optimized");
const baselineBar = document.querySelector("#baseline-bar");
const optimizedBar = document.querySelector("#optimized-bar");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function setMode(mode) {
  state.mode = mode;
  stage4Button.classList.toggle("active", mode === "stage4");
  stage5Button.classList.toggle("active", mode === "stage5");

  if (mode === "stage4") {
    title.textContent = "In-process Multi-Agent";
    copy.textContent = "LangGraph dispatches specialist agents in parallel inside one process.";
  } else {
    title.textContent = "Distributed A2A System";
    copy.textContent = "Agents discover each other through Registry and exchange A2A messages over HTTP.";
  }
}

function reset() {
  trace.innerHTML = "";
  Object.values(nodes).forEach((node) => node.classList.remove("active", "done"));
  latencyValue.textContent = "0.00s";
}

function addTrace(label, detail) {
  const item = document.createElement("li");
  item.innerHTML = `<strong>${label}</strong><span>${detail}</span>`;
  trace.appendChild(item);
  item.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

async function pulse(agent, label, detail, delay) {
  nodes[agent].classList.add("active");
  addTrace(label, detail);
  await sleep(delay);
  nodes[agent].classList.remove("active");
  nodes[agent].classList.add("done");
}

async function runDemo() {
  if (state.running) return;
  state.running = true;
  runButton.disabled = true;
  reset();

  const started = performance.now();
  const distributed = state.mode === "stage5";

  await pulse("customer", "User -> Customer Agent", "Receives the legal question and prepares delegation.", 500);

  if (distributed) {
    await pulse("registry", "Customer -> Registry", "discover('legal_question') returns the Law Agent endpoint.", 480);
  }

  await pulse("law", "Law Agent", "Runs legal analysis, then decides which specialists are needed.", 650);

  if (distributed) {
    await pulse("registry", "Law -> Registry", "Discovers Tax and Compliance agents dynamically.", 420);
  }

  nodes.tax.classList.add("active");
  nodes.compliance.classList.add("active");
  addTrace("Parallel specialist calls", "Tax and Compliance branches run at the same time.");
  await sleep(900);
  nodes.tax.classList.remove("active");
  nodes.compliance.classList.remove("active");
  nodes.tax.classList.add("done");
  nodes.compliance.classList.add("done");

  await pulse("aggregate", "Aggregate", "Combines legal, tax, and compliance analyses into the final answer.", 520);

  const elapsed = (performance.now() - started) / 1000;
  latencyValue.textContent = `${elapsed.toFixed(2)}s`;
  updateLatencyResult();

  runButton.disabled = false;
  state.running = false;
}

function updateLatencyResult() {
  const baseline = Number(baselineInput.value) || 0;
  const optimized = Number(optimizedInput.value) || 0;
  const max = Math.max(baseline, optimized, 1);
  const saved = Math.max(baseline - optimized, 0);
  const percent = baseline > 0 ? (saved / baseline) * 100 : 0;

  baselineBar.style.width = `${(baseline / max) * 100}%`;
  optimizedBar.style.width = `${(optimized / max) * 100}%`;
  latencyCopy.textContent = `Baseline ${baseline.toFixed(2)}s -> optimized ${optimized.toFixed(2)}s. Saved ${saved.toFixed(2)}s (${percent.toFixed(1)}%).`;
}

stage4Button.addEventListener("click", () => setMode("stage4"));
stage5Button.addEventListener("click", () => setMode("stage5"));
runButton.addEventListener("click", runDemo);
baselineInput.addEventListener("input", updateLatencyResult);
optimizedInput.addEventListener("input", updateLatencyResult);

setMode("stage4");
updateLatencyResult();

