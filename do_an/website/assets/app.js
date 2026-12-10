const STORAGE_KEY = "ntu-event-verification-v1";
const MAX_HISTORY = 5;
const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)");

const form = document.querySelector("#checkForm");
const formError = document.querySelector("#formError");
const eventName = document.querySelector("#eventName");
const eventSource = document.querySelector("#eventSource");
const eventLink = document.querySelector("#eventLink");
const questions = Array.from(document.querySelectorAll(".question"));
const tabs = Array.from(document.querySelectorAll(".tab"));
const panels = Array.from(document.querySelectorAll(".tab-panel"));
const result = document.querySelector("#result");
const resultTitle = document.querySelector("#resultTitle");
const resultMeta = document.querySelector("#resultMeta");
const resultScoreValue = document.querySelector("#resultScoreValue");
const resultLevel = document.querySelector("#resultLevel");
const resultSummary = document.querySelector("#resultSummary");
const resultWeak = document.querySelector("#resultWeak");
const resultActions = document.querySelector("#resultActions");
const resultVerdict = document.querySelector("#resultVerdict");
const copyResult = document.querySelector("#copyResult");
const downloadResult = document.querySelector("#downloadResult");
const copyStatus = document.querySelector("#copyStatus");
const history = document.querySelector("#history");
const historyList = document.querySelector("#historyList");
const clearHistory = document.querySelector("#clearHistory");
const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector("#site-nav");

let lastResult = null;
let currentTab = 0;

/* Mobile navigation */
if (navToggle && siteNav) {
  navToggle.addEventListener("click", () => {
    const open = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", String(!open));
    siteNav.classList.toggle("is-open", !open);
  });

  siteNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      navToggle.setAttribute("aria-expanded", "false");
      siteNav.classList.remove("is-open");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && siteNav.classList.contains("is-open")) {
      navToggle.setAttribute("aria-expanded", "false");
      siteNav.classList.remove("is-open");
      navToggle.focus();
    }
  });
}

/* Tabs */
function activateTab(index, focus = false) {
  currentTab = Math.max(0, Math.min(index, tabs.length - 1));
  tabs.forEach((tab, i) => {
    const selected = i === currentTab;
    tab.classList.toggle("is-active", selected);
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panels[i].hidden = !selected;
  });
  if (focus) tabs[currentTab].focus();
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => activateTab(index));
  tab.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      activateTab((currentTab + 1) % tabs.length, true);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      activateTab((currentTab - 1 + tabs.length) % tabs.length, true);
    } else if (event.key === "Home") {
      event.preventDefault();
      activateTab(0, true);
    } else if (event.key === "End") {
      event.preventDefault();
      activateTab(tabs.length - 1, true);
    }
  });
});

/* Helpers */
function cleanLegend(fieldset) {
  const legend = fieldset.querySelector("legend");
  const clone = legend.cloneNode(true);
  clone.querySelector(".q-num")?.remove();
  return clone.textContent.replace(/\s+/g, " ").trim();
}

function checkedValue(fieldset) {
  const checked = fieldset.querySelector("input[type='radio']:checked");
  return checked ? Number(checked.value) : null;
}

function setQuestionValue(fieldset, value) {
  const input = fieldset.querySelector(`input[type="radio"][value="${value}"]`);
  if (input) input.checked = true;
}

function setQuestionError(question) {
  question.classList.add("is-missing");
  question.setAttribute("aria-invalid", "true");
  question.setAttribute("aria-describedby", "formError");
  const legend = question.querySelector("legend");
  if (legend && !legend.querySelector(".q-missing")) {
    const badge = document.createElement("span");
    badge.className = "q-missing";
    badge.textContent = "Chưa trả lời";
    legend.append(badge);
  }
}

function clearQuestionError(question) {
  question.classList.remove("is-missing");
  question.removeAttribute("aria-invalid");
  question.removeAttribute("aria-describedby");
  question.querySelector("legend .q-missing")?.remove();
}

function invalidateResult() {
  if (!result.hidden) {
    result.hidden = true;
    lastResult = null;
    copyStatus.textContent = "";
  }
}

function formHasAnswers() {
  return questions.some((question) => checkedValue(question) !== null);
}

function clearErrors() {
  formError.hidden = true;
  formError.textContent = "";
  questions.forEach(clearQuestionError);
  eventName.removeAttribute("aria-invalid");
  eventName.removeAttribute("aria-describedby");
}

function timePart(value) {
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
}

function formatDate(value) {
  try {
    const date = new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(value));
    return `${timePart(value)} · ${date}`;
  } catch {
    return "";
  }
}

function shortDate(value) {
  try {
    const date = new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
    }).format(new Date(value));
    return `${timePart(value)} · ${date}`;
  } catch {
    return "";
  }
}

function scrollToElement(element) {
  element.scrollIntoView({
    behavior: REDUCED_MOTION.matches ? "auto" : "smooth",
    block: "start",
  });
}

/* Scoring */
function evaluate() {
  let score = 0;
  let answered = 0;
  const weak = [];

  questions.forEach((question) => {
    const value = checkedValue(question);
    const weight = Number(question.dataset.weight) || 0;
    if (value !== null) {
      answered += 1;
      score += weight * value;
      if (value < 1) {
        weak.push({
          question,
          value,
          title: cleanLegend(question),
          advice: question.dataset.advice || "",
        });
      }
    }
  });

  return { score: Math.round(score), answered, weak };
}

function verdictFor(score) {
  if (score >= 80) {
    return {
      level: "Đủ tin cậy để cân nhắc",
      color: "#117a55",
      icon: "✓",
      summary:
        "Thông tin có nhiều dấu hiệu tích cực. Vẫn nên xác nhận với ban tổ chức trước khi đăng ký hoặc chuyển khoản.",
    };
  }
  if (score >= 50) {
    return {
      level: "Cần kiểm tra thêm",
      color: "#a15c00",
      icon: "!",
      summary:
        "Một số điểm chưa rõ. Hãy hoàn tất các mục còn thiếu trước khi tin, đăng ký hoặc chia sẻ thông tin cá nhân.",
    };
  }
  return {
    level: "Rủi ro cao",
    color: "#d7263d",
    icon: "×",
    summary:
      "Nhiều dấu hiệu đáng ngờ. Không nên đăng ký, chuyển khoản hoặc chia sẻ thông tin cá nhân cho đến khi xác minh.",
  };
}

function buildActions(weak) {
  const actions = [];
  const seen = new Set();

  weak.forEach((item) => {
    if (item.advice && !seen.has(item.advice)) {
      seen.add(item.advice);
      actions.push(item.advice);
    }
  });

  const generic = [
    "Mở lại bài đăng gốc và đối chiếu ngày, giờ, địa điểm với kênh chính thức.",
    "Lưu ảnh chụp màn hình và link gốc để đối chiếu nếu thông tin thay đổi.",
    "Chỉ đăng ký hoặc chuyển khoản sau khi ban tổ chức xác nhận trực tiếp.",
  ];

  generic.forEach((action) => {
    if (actions.length < 5 && !seen.has(action)) {
      seen.add(action);
      actions.push(action);
    }
  });

  return actions.slice(0, 5);
}

function renderResult(data, weak, actions) {
  const verdict = verdictFor(data.score);
  result.style.setProperty("--verdict-color", verdict.color);
  resultScoreValue.textContent = String(data.score);
  resultTitle.textContent = data.name || "Tin chưa đặt tên";
  resultMeta.textContent = `${formatDate(data.createdAt)} · ${data.source} · ${data.answered}/8 câu đã trả lời`;
  resultLevel.textContent = verdict.level;
  resultSummary.textContent = verdict.summary;
  resultVerdict.querySelector(".verdict-icon").textContent = verdict.icon;

  resultWeak.replaceChildren();
  if (weak.length === 0) {
    const item = document.createElement("li");
    item.className = "is-ok";
    item.textContent = "Đã trả lời đủ 8 mục. Không có mục nào bị đánh dấu là thiếu.";
    resultWeak.append(item);
  } else {
    weak.forEach((entry) => {
      const item = document.createElement("li");
      const label = document.createElement("strong");
      label.textContent = entry.value === 0 ? "Thiếu" : "Chưa rõ";
      item.append(label, document.createTextNode(entry.title));
      resultWeak.append(item);
    });
  }

  resultActions.replaceChildren();
  actions.forEach((action) => {
    const item = document.createElement("li");
    item.textContent = action;
    resultActions.append(item);
  });

  copyStatus.textContent = "";
  result.hidden = false;
}

/* Storage */
function readHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY) : [];
  } catch {
    return [];
  }
}

function writeHistory(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_HISTORY)));
  } catch {
    /* localStorage may be unavailable; the tool still works in-memory. */
  }
}

function renderHistory() {
  const items = readHistory();
  if (items.length === 0) {
    history.hidden = true;
    historyList.replaceChildren();
    return;
  }

  history.hidden = false;
  historyList.replaceChildren();
  items.forEach((item) => {
    const row = document.createElement("li");
    const main = document.createElement("div");
    main.className = "history-main";
    const name = document.createElement("span");
    name.className = "history-name";
    name.textContent = item.name || "Tin chưa đặt tên";
    const meta = document.createElement("span");
    meta.className = "history-meta";
    meta.textContent = `${shortDate(item.createdAt)} · ${item.level}`;
    main.append(name, meta);

    const score = document.createElement("span");
    score.className = "history-score";
    score.textContent = `${item.score}/100`;
    score.style.setProperty("--verdict-color", verdictFor(item.score).color);
    row.append(main, score);
    historyList.append(row);
  });
}

function saveHistory(data) {
  const items = readHistory();
  items.unshift({
    name: data.name,
    score: data.score,
    level: verdictFor(data.score).level,
    createdAt: data.createdAt,
  });
  writeHistory(items);
  renderHistory();
}

/* Form */
form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearErrors();

  const name = eventName.value.trim();
  if (!name) {
    formError.textContent = "Hãy điền tên sự kiện để phiếu có thể nhận diện.";
    formError.hidden = false;
    eventName.setAttribute("aria-invalid", "true");
    eventName.setAttribute("aria-describedby", "formError");
    eventName.focus();
    return;
  }

  const missing = questions.filter((question) => checkedValue(question) === null);
  if (missing.length > 0) {
    missing.forEach(setQuestionError);
    formError.textContent = `Còn ${missing.length} câu chưa trả lời. Hoàn thành đủ 8 câu để tạo phiếu.`;
    formError.hidden = false;

    const first = missing[0];
    const panel = first.closest(".tab-panel");
    const index = panels.indexOf(panel);
    if (index >= 0) activateTab(index);
    formError.focus({ preventScroll: true });
    scrollToElement(formError);
    return;
  }

  const evaluation = evaluate();
  const data = {
    name,
    source: eventSource.value,
    link: eventLink.value.trim(),
    score: evaluation.score,
    answered: evaluation.answered,
    createdAt: new Date().toISOString(),
  };
  const actions = buildActions(evaluation.weak);

  renderResult(data, evaluation.weak, actions);
  saveHistory(data);
  lastResult = { data, weak: evaluation.weak, actions };
  resultTitle.focus({ preventScroll: true });
  scrollToElement(result);
});

form.addEventListener("reset", () => {
  window.setTimeout(() => {
    clearErrors();
    result.hidden = true;
    lastResult = null;
    copyStatus.textContent = "";
    activateTab(0);
    eventName.focus();
  }, 0);
});

[eventName, eventLink, eventSource].forEach((control) => {
  ["input", "change"].forEach((type) => {
    control.addEventListener(type, () => {
      eventName.removeAttribute("aria-invalid");
      eventName.removeAttribute("aria-describedby");
      if (!formError.hidden) clearErrors();
      invalidateResult();
    });
  });
});

questions.forEach((question) => {
  question.addEventListener("change", () => {
    clearQuestionError(question);
    invalidateResult();
    const remaining = questions.filter((item) => item.classList.contains("is-missing")).length;
    if (remaining > 0) {
      formError.textContent = `Còn ${remaining} câu chưa trả lời. Hoàn thành đủ 8 câu để tạo phiếu.`;
    } else if (!eventName.getAttribute("aria-invalid")) {
      formError.hidden = true;
    }
  });
});

/* Examples */
const EXAMPLES = {
  official: {
    name: "Workshop Git & GitHub cơ bản",
    source: "Kênh chính thức của trường/khoa/CLB",
    link: "https://fit.ntu.edu.vn/workshop-git",
    answers: { q1: "1", q2: "1", q3: "1", q4: "1", q5: "1", q6: "1", q7: "1", q8: "1" },
  },
  suspicious: {
    name: "Nhận học bổng 5 triệu cho sinh viên CNTT",
    source: "Bạn bè/chuyển tiếp",
    link: "https://bit.ly/vi-du-link-la",
    answers: { q1: "0", q2: "0", q3: "0.4", q4: "0", q5: "0", q6: "0", q7: "0", q8: "0.4" },
  },
  unclear: {
    name: "Cuộc thi ý tưởng sáng tạo 2026",
    source: "Fanpage hoặc nhóm của CLB",
    link: "",
    answers: { q1: "0.4", q2: "0.4", q3: "1", q4: "0.4", q5: "1", q6: "0.4", q7: "0.4", q8: "0.4" },
  },
};

document.querySelectorAll("[data-example]").forEach((button) => {
  button.addEventListener("click", () => {
    const example = EXAMPLES[button.dataset.example];
    if (!example) return;
    if (formHasAnswers() && !window.confirm("Thay thế câu trả lời hiện tại bằng ví dụ mẫu?")) {
      return;
    }

    clearErrors();
    result.hidden = true;
    lastResult = null;
    eventName.value = example.name;
    eventSource.value = example.source;
    eventLink.value = example.link;

    Object.entries(example.answers).forEach(([name, value]) => {
      const fieldset = document.querySelector(`[data-question="${name}"]`);
      if (fieldset) setQuestionValue(fieldset, value);
    });

    activateTab(0);
    eventName.focus({ preventScroll: true });
    formError.hidden = true;
  });
});

/* Copy / download */
function resultAsText() {
  if (!lastResult) return "";
  const { data, weak, actions } = lastResult;
  const verdict = verdictFor(data.score);
  const lines = [
    "PHIẾU KIỂM CHỨNG THÔNG TIN SỰ KIỆN — NTU-EVENT",
    "=".repeat(52),
    `Sự kiện: ${data.name}`,
    `Nơi thấy tin: ${data.source}`,
    data.link ? `Link: ${data.link}` : "Link: (không có)",
    `Thời điểm tạo: ${formatDate(data.createdAt)}`,
    `Điểm tin cậy: ${data.score}/100 — ${verdict.level}`,
    "",
    "CÒN THIẾU",
    weak.length
      ? weak.map((item) => `- [${item.value === 0 ? "Thiếu" : "Chưa rõ"}] ${item.title}`).join("\n")
      : "- Không có mục nào bị đánh dấu là thiếu.",
    "",
    "LÀM GÌ TIẾP",
    actions.map((action, index) => `${index + 1}. ${action}`).join("\n"),
    "",
    "Lưu ý: Phiếu này là công cụ hỗ trợ tư duy, không phải kết luận chính thức.",
  ];
  return lines.join("\n");
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

copyResult.addEventListener("click", async () => {
  if (!lastResult) return;
  const ok = await copyText(resultAsText());
  copyStatus.textContent = ok ? "Đã sao chép phiếu." : "Không sao chép được. Hãy tải file .txt.";
  if (ok) window.setTimeout(() => (copyStatus.textContent = ""), 2500);
});

downloadResult.addEventListener("click", () => {
  if (!lastResult) return;
  const text = resultAsText();
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
  link.href = url;
  link.download = `phieu-kiem-chung-${stamp}.txt`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  copyStatus.textContent = "Đã tải phiếu .txt.";
  window.setTimeout(() => (copyStatus.textContent = ""), 2500);
});

clearHistory.addEventListener("click", () => {
  if (!window.confirm("Xóa toàn bộ lịch sử phiếu trên trình duyệt?")) return;
  writeHistory([]);
  renderHistory();
});

/* Init */
activateTab(0);
renderHistory();
