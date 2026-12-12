const $ = id => document.getElementById(id);
const HASH = "9127529f972a9351ebc9d873c150c6644a9baf588f79ec99515b80f9d36be33a";
const AUTH_KEY = "rajyakaryahindi_auth";
const THEME_KEY = "rajyakaryahindi-theme";
const AUTOCONVERT_KEY = "rajyakaryahindi-autoconvert";
const DRAFT_KEY = "rajyakaryahindi-draft";
const RECENT_KEY = "rajyakaryahindi-recent";
const MAX_RECENT = 10;
const TYPING_PAUSE_MS = 600;
const WORD_BREAK_RE = /[\s।.,?!;:\-()\[\]{}"'\/\\]/;
// Optically matched S/M/L/XL sizes (DevLys 010 cap height is 516/1000 vs Unicode ~622/1000 => ~1.21x)
const EDITOR_FONT_SIZES = {
  S:  { unicode: 18, legacy: 22 },
  M:  { unicode: 22, legacy: 27 },
  L:  { unicode: 28, legacy: 34 },
  XL: { unicode: 34, legacy: 41 }
};

let activeField = null;
let currentEditorSize = "M";
let lastFocusedBeforeEditor = null;
let editorSnapshotBeforeOpen = null;
let flashTimer = null;
let autoConvertTimer = null;
let draftSaveTimer = null;
let autoConvertEnabled = true;
let isAutoConverting = false;
let isProgrammaticEdit = false;

// Pure-JS SHA-256 fallback for non-HTTPS contexts (e.g. file:// or local LAN HTTP)
function sha256Fallback(message) {
  const bytes = new TextEncoder().encode(message);
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }
  return H.map(x => x.toString(16).padStart(8, "0")).join("");
}

async function hashPassword(pwd) {
  if (window.crypto && window.crypto.subtle) {
    const buffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pwd));
    return Array.from(new Uint8Array(buffer)).map(b => b.toString(16).padStart(2, "0")).join("");
  }
  return sha256Fallback(pwd);
}

async function checkPassword() {
  const pwd = $("pwd").value;
  const message = $("msg");
  if (!pwd) {
    message.textContent = "Please enter the password.";
    return;
  }
  try {
    const hash = await hashPassword(pwd);
    if (hash === HASH) {
      try { localStorage.setItem(AUTH_KEY, "yes"); } catch (e) {}
      $("passwordOverlay").style.display = "none";
      message.textContent = "";
    } else {
      message.textContent = "Incorrect password";
      $("pwd").select();
    }
  } catch (e) {
    message.textContent = "Unable to verify password.";
  }
}

function updateCount() {
  const l = $("legacy_text").value.length;
  const u = $("unicode_text").value.length;
  $("lblcount1").textContent = "Total Characters: " + (l + u);
  if ($("legacyCount")) $("legacyCount").textContent = l + (l === 1 ? " char" : " chars");
  if ($("unicodeCount")) $("unicodeCount").textContent = u + (u === 1 ? " char" : " chars");
}

function saveDraft() {
  clearTimeout(draftSaveTimer);
  try {
    const legacy = $("legacy_text").value;
    const unicode = $("unicode_text").value;
    if (!legacy && !unicode) {
      localStorage.removeItem(DRAFT_KEY);
    } else {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ legacy, unicode }));
    }
  } catch (e) {}
}

function scheduleSaveDraft() {
  clearTimeout(draftSaveTimer);
  draftSaveTimer = setTimeout(saveDraft, 300);
}

function restoreDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (data && typeof data === "object") {
      if (typeof data.legacy === "string") $("legacy_text").value = data.legacy;
      if (typeof data.unicode === "string") $("unicode_text").value = data.unicode;
      return Boolean($("legacy_text").value || $("unicode_text").value);
    }
  } catch (e) {}
  return false;
}


function flash(s) {
  $("status").textContent = s;
  $("editorStatus").textContent = s;
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => {
    $("status").textContent = "";
    $("editorStatus").textContent = "";
  }, 2000);
}

function editorCount() {
  const text = $("fullEditor").value;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  $("editorCount").textContent = `Words: ${words} | Characters: ${text.length}`;
}

let kbFocusBlurTimer = null;
let maxViewportHeight = 0;
let lastViewportWidth = 0;

function isVirtualKeyboardOpen(vh) {
  return maxViewportHeight > 0 && (maxViewportHeight - vh) > 100;
}

function setMobileFocusMode(fieldId) {
  clearTimeout(kbFocusBlurTimer);
  const editorOpen = $("editorOverlay") && $("editorOverlay").classList.contains("open");
  const isMobile = window.innerWidth < 860;
  document.body.classList.toggle("kb-focus-legacy", !editorOpen && isMobile && fieldId === "legacy_text");
  document.body.classList.toggle("kb-focus-unicode", !editorOpen && isMobile && fieldId === "unicode_text");
  document.body.scrollTop = 0;
  if (window.scrollY !== 0) window.scrollTo(0, 0);
}

function syncWorkspaceScroll() {
  if (window.scrollY !== 0 || window.scrollX !== 0) {
    window.scrollTo(0, 0);
  }
  const editorOpen = $("editorOverlay") && $("editorOverlay").classList.contains("open");
  if (editorOpen || window.innerWidth >= 860) {
    setMobileFocusMode(null);
    return;
  }
  const vh = Math.round(window.visualViewport ? window.visualViewport.height : window.innerHeight);
  const active = document.activeElement;
  const isMainField = Boolean(active && (active.id === "legacy_text" || active.id === "unicode_text"));

  if (isMainField && isVirtualKeyboardOpen(vh)) {
    setMobileFocusMode(active.id);
  } else {
    const wasFocused = document.body.classList.contains("kb-focus-legacy") || document.body.classList.contains("kb-focus-unicode");
    setMobileFocusMode(null);
    if (wasFocused && isMainField && !isVirtualKeyboardOpen(vh)) {
      active.blur();
    }
  }
}

function setAppHeight() {
  const vh = Math.round(window.visualViewport ? window.visualViewport.height : window.innerHeight);
  const vw = Math.round(window.innerWidth);
  if (vw !== lastViewportWidth || vh > maxViewportHeight) {
    maxViewportHeight = vh;
    lastViewportWidth = vw;
  }
  document.documentElement.style.setProperty("--app-height", `${vh}px`);
  if (window.scrollY !== 0) window.scrollTo(0, 0);
  syncWorkspaceScroll();
}

// Unlimited MS Word-style Undo / Redo history manager
function createHistoryManager(equalsFn) {
  return {
    stack: [],
    index: -1,
    timer: null,
    pending: false,
    lastField: null,
    lastEditKind: null,
    init(state) {
      clearTimeout(this.timer);
      this.timer = null;
      this.pending = false;
      this.lastField = null;
      this.lastEditKind = null;
      this.stack = [state];
      this.index = 0;
    },
    commit(state) {
      clearTimeout(this.timer);
      this.timer = null;
      this.pending = false;
      const cur = this.stack[this.index];
      if (cur && equalsFn(cur, state)) return false;
      this.stack.length = this.index + 1;
      this.stack.push(state);
      this.index = this.stack.length - 1;
      return true;
    },
    replaceCurrent(state) {
      if (this.index >= 0) {
        this.stack[this.index] = state;
      } else {
        this.init(state);
      }
    },
    canUndo() {
      return this.index > 0 || this.pending;
    },
    canRedo() {
      return this.index >= 0 && this.index < this.stack.length - 1;
    },
    undo(getCurrentState) {
      if (this.pending && getCurrentState) {
        this.commit(getCurrentState());
      }
      if (this.index <= 0) return null;
      this.index -= 1;
      this.lastEditKind = null;
      return this.stack[this.index];
    },
    redo() {
      if (this.index < 0 || this.index >= this.stack.length - 1) return null;
      this.index += 1;
      this.lastEditKind = null;
      return this.stack[this.index];
    },
    recordTyping(getCurrentState, inputEvent, fieldId, onCommit) {
      const inputType = (inputEvent && inputEvent.inputType) || "";
      const data = inputEvent && typeof inputEvent.data === "string" ? inputEvent.data : "";
      const isDelete = inputType.startsWith("delete");
      const isBulk = inputType === "insertFromPaste" || inputType === "insertFromDrop" || inputType === "deleteByCut" || data.length > 1;
      const editKind = isDelete ? "delete" : "insert";

      // If switching fields or switching between typing and deleting, checkpoint the previous state first
      if (this.pending && (this.lastField !== fieldId || this.lastEditKind !== editKind)) {
        this.commit(getCurrentState());
        if (onCommit) onCommit();
      }

      this.lastField = fieldId;
      this.lastEditKind = editKind;
      this.pending = true;
      clearTimeout(this.timer);

      const isWordBreak = isBulk || inputType === "insertLineBreak" || inputType === "insertParagraph" || (data && WORD_BREAK_RE.test(data));
      if (isWordBreak) {
        this.commit(getCurrentState());
        if (onCommit) onCommit();
      } else {
        this.timer = setTimeout(() => {
          this.commit(getCurrentState());
          if (onCommit) onCommit();
        }, TYPING_PAUSE_MS);
      }
    },
    flush(getCurrentState) {
      if (this.pending && getCurrentState) {
        this.commit(getCurrentState());
      }
      clearTimeout(this.timer);
      this.timer = null;
      this.pending = false;
      this.lastEditKind = null;
    }
  };
}

const mainHistory = createHistoryManager((a, b) => a.legacy === b.legacy && a.unicode === b.unicode);
const editorHistory = createHistoryManager((a, b) => a.field === b.field && a.value === b.value);

function captureMainState(preferredId) {
  const activeId = preferredId || (document.activeElement && (document.activeElement.id === "legacy_text" || document.activeElement.id === "unicode_text") ? document.activeElement.id : null);
  const el = activeId ? $(activeId) : null;
  return {
    legacy: $("legacy_text").value,
    unicode: $("unicode_text").value,
    activeId,
    selStart: el ? (el.selectionStart ?? el.value.length) : null,
    selEnd: el ? (el.selectionEnd ?? el.value.length) : null
  };
}

function captureEditorState() {
  const fullEditor = $("fullEditor");
  return {
    field: activeField,
    value: fullEditor.value,
    selStart: fullEditor.selectionStart ?? fullEditor.value.length,
    selEnd: fullEditor.selectionEnd ?? fullEditor.value.length
  };
}

function updateUndoButtons() {
  $("undo").disabled = !mainHistory.canUndo();
  $("redo").disabled = !mainHistory.canRedo();
  $("editorUndo").disabled = !editorHistory.canUndo();
  $("editorRedo").disabled = !editorHistory.canRedo();
}

function commitMainSnapshot(preferredId) {
  mainHistory.commit(captureMainState(preferredId));
  updateUndoButtons();
}

function commitEditorSnapshot() {
  editorHistory.commit(captureEditorState());
  updateUndoButtons();
}

function applyMainSnapshot(snap, message) {
  if (!snap) return;
  clearTimeout(autoConvertTimer);
  isProgrammaticEdit = true;
  try {
    $("legacy_text").value = snap.legacy;
    $("unicode_text").value = snap.unicode;
    if (snap.activeId && $(snap.activeId)) {
      const el = $(snap.activeId);
      el.focus();
      if (typeof snap.selStart === "number" && typeof snap.selEnd === "number") {
        el.setSelectionRange(snap.selStart, snap.selEnd);
      }
    }
    updateCount();
    saveDraft();
  } finally {
    isProgrammaticEdit = false;
  }
  updateUndoButtons();
  flash(message);
}

function performUndo() {
  const snap = mainHistory.undo(() => captureMainState());
  if (!snap) return;
  applyMainSnapshot(snap, mainHistory.index > 0 ? `Undone (${mainHistory.index} left)` : "Undone (start)");
}

function performRedo() {
  const snap = mainHistory.redo();
  if (!snap) return;
  const ahead = mainHistory.stack.length - 1 - mainHistory.index;
  applyMainSnapshot(snap, ahead > 0 ? `Redone (${ahead} left)` : "Redone");
}

function applyEditorFontSize(sizeKey) {
  if (sizeKey && EDITOR_FONT_SIZES[sizeKey]) {
    currentEditorSize = sizeKey;
  }
  const preset = EDITOR_FONT_SIZES[currentEditorSize] || EDITOR_FONT_SIZES.M;
  const isLegacy = activeField === "legacy_text";
  const fullEditor = $("fullEditor");
  fullEditor.style.fontSize = (isLegacy ? preset.legacy : preset.unicode) + "px";
  fullEditor.style.lineHeight = isLegacy ? "1.5" : "1.65";
  document.querySelectorAll("[data-size]").forEach(btn =>
    btn.classList.toggle("active", btn.dataset.size === currentEditorSize)
  );
}

function applyEditorSnapshot(snap, message) {
  if (!snap) return;
  isProgrammaticEdit = true;
  try {
    activeField = snap.field;
    const fullEditor = $("fullEditor");
    fullEditor.value = snap.value;
    const isLegacy = activeField === "legacy_text";
    fullEditor.classList.toggle("legacy-font", isLegacy);
    fullEditor.lang = isLegacy ? "" : "hi";
    applyEditorFontSize();
    $("editorTitle").textContent = isLegacy ? "DevLys 010 Editor" : "Unicode / Mangal Editor";
    $("editorConvert").textContent = isLegacy ? "Convert to Unicode" : "Convert to DevLys";
    fullEditor.focus();
    if (typeof snap.selStart === "number" && typeof snap.selEnd === "number") {
      fullEditor.setSelectionRange(snap.selStart, snap.selEnd);
    }
    editorCount();
  } finally {
    isProgrammaticEdit = false;
  }
  updateUndoButtons();
  flash(message);
}

function performEditorUndo() {
  const snap = editorHistory.undo(() => captureEditorState());
  if (!snap) return;
  applyEditorSnapshot(snap, editorHistory.index > 0 ? `Undone (${editorHistory.index} left)` : "Undone (start)");
}

function performEditorRedo() {
  const snap = editorHistory.redo();
  if (!snap) return;
  const ahead = editorHistory.stack.length - 1 - editorHistory.index;
  applyEditorSnapshot(snap, ahead > 0 ? `Redone (${ahead} left)` : "Redone");
}

// Auto-convert helpers
function applyAutoConvert(enabled, save = true) {
  autoConvertEnabled = Boolean(enabled);
  const btn = $("autoConvert");
  btn.setAttribute("aria-pressed", String(autoConvertEnabled));
  btn.textContent = autoConvertEnabled ? "Auto: On" : "Auto: Off";
  if (save) {
    try { localStorage.setItem(AUTOCONVERT_KEY, autoConvertEnabled ? "1" : "0"); } catch (e) {}
  }
}

function scheduleAutoConvert(sourceId, immediate = false) {
  if (!autoConvertEnabled || isAutoConverting) return;
  clearTimeout(autoConvertTimer);
  const run = () => {
    isAutoConverting = true;
    try {
      if (sourceId === "legacy_text") {
        convert_to_unicode();
      } else {
        Convert_to_Kritidev_010();
      }
      updateCount();
      saveDraft();
      if (!mainHistory.pending) {
        mainHistory.replaceCurrent(captureMainState(sourceId));
      }
    } finally {
      isAutoConverting = false;
    }
  };
  if (immediate) {
    run();
  } else {
    autoConvertTimer = setTimeout(run, 180);
  }
}

// Share helper (Web Share API with .txt download fallback on desktop)
async function shareText(text) {
  const clean = (text || "").trim();
  if (!clean) {
    flash("Nothing to share");
    return;
  }
  if (navigator.share) {
    try {
      await navigator.share({ title: "RajyaKaryaHindi", text: clean });
      flash("Shared");
      return;
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
  }
  // Fallback: download as UTF-8 .txt file
  const blob = new Blob([clean], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "RajyaKaryaHindi-text.txt";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  flash("Saved as .txt");
}

// Recent drafts history (last 10 saved locally)
function loadRecentDrafts() {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

function saveRecentDraft(legacyVal, unicodeVal) {
  const legacy = (legacyVal !== undefined ? legacyVal : $("legacy_text").value) || "";
  const unicode = (unicodeVal !== undefined ? unicodeVal : $("unicode_text").value) || "";
  if (!legacy.trim() && !unicode.trim()) return;
  try {
    let list = loadRecentDrafts().filter(
      item => !(item.legacy === legacy && item.unicode === unicode)
    );
    list.unshift({ legacy, unicode, ts: Date.now() });
    if (list.length > MAX_RECENT) list = list.slice(0, MAX_RECENT);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch (e) {}
}

function formatRelativeTime(ts) {
  const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diff < 60) return "Just now";
  if (diff < 3600) return Math.floor(diff / 60) + "m ago";
  if (diff < 86400) return Math.floor(diff / 3600) + "h ago";
  const days = Math.floor(diff / 86400);
  return days === 1 ? "Yesterday" : days + "d ago";
}

function renderRecentList() {
  const listEl = $("recentList");
  const items = loadRecentDrafts();
  $("recentClearAll").disabled = items.length === 0;
  listEl.textContent = "";
  if (items.length === 0) {
    const empty = document.createElement("div");
    empty.className = "recent-empty";
    empty.textContent = "No recent drafts yet. Converted or cleared drafts appear here automatically.";
    listEl.appendChild(empty);
    return;
  }
  items.forEach(item => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "recent-item";
    btn.setAttribute("role", "listitem");

    const preview = document.createElement("div");
    const hasUnicode = Boolean(item.unicode && item.unicode.trim());
    preview.className = hasUnicode ? "recent-preview" : "recent-preview legacy-font";
    preview.textContent = (hasUnicode ? item.unicode : item.legacy).trim();

    const meta = document.createElement("div");
    meta.className = "recent-meta";
    const chars = Math.max((item.unicode || "").length, (item.legacy || "").length);
    const leftSpan = document.createElement("span");
    leftSpan.textContent = chars + (chars === 1 ? " char" : " chars");
    const rightSpan = document.createElement("span");
    rightSpan.textContent = formatRelativeTime(item.ts || Date.now());
    meta.appendChild(leftSpan);
    meta.appendChild(rightSpan);

    btn.appendChild(preview);
    btn.appendChild(meta);
    btn.addEventListener("click", () => {
      mainHistory.flush(() => captureMainState());
      isProgrammaticEdit = true;
      try {
        $("legacy_text").value = item.legacy || "";
        $("unicode_text").value = item.unicode || "";
        updateCount();
        saveDraft();
      } finally {
        isProgrammaticEdit = false;
      }
      commitMainSnapshot();
      closeRecentModal();
      flash("Draft restored");
    });
    listEl.appendChild(btn);
  });
}

function openRecentModal() {
  renderRecentList();
  $("recentOverlay").classList.add("open");
  $("recentOverlay").setAttribute("aria-hidden", "false");
  $("recentClose").focus();
}

function closeRecentModal() {
  $("recentOverlay").classList.remove("open");
  $("recentOverlay").setAttribute("aria-hidden", "true");
}

// Fullscreen editor (Back discards, Done saves)
function openEditor(id) {
  lastFocusedBeforeEditor = document.activeElement;
  mainHistory.flush(() => captureMainState());
  editorSnapshotBeforeOpen = {
    legacy: $("legacy_text").value,
    unicode: $("unicode_text").value
  };

  activeField = id;
  const fullEditor = $("fullEditor");
  fullEditor.value = $(id).value;
  editorHistory.init(captureEditorState());
  updateUndoButtons();
  fullEditor.classList.toggle("legacy-font", id === "legacy_text");
  fullEditor.lang = id === "unicode_text" ? "hi" : "";
  applyEditorFontSize();
  $("editorTitle").textContent = id === "legacy_text" ? "DevLys 010 Editor" : "Unicode / Mangal Editor";
  $("editorConvert").textContent = id === "legacy_text" ? "Convert to Unicode" : "Convert to DevLys";
  $("editorOverlay").classList.add("open");
  $("editorOverlay").setAttribute("aria-hidden", "false");
  document.body.classList.add("editor-open");
  setAppHeight();
  editorCount();
  setTimeout(() => fullEditor.focus(), 50);
}

function hideEditorOverlay() {
  $("editorOverlay").classList.remove("open");
  $("editorOverlay").setAttribute("aria-hidden", "true");
  document.body.classList.remove("editor-open");
  activeField = null;
  editorSnapshotBeforeOpen = null;
  editorHistory.init({ field: null, value: "", selStart: 0, selEnd: 0 });
  editorHistory.stack = [];
  editorHistory.index = -1;
  updateUndoButtons();
  if (lastFocusedBeforeEditor && typeof lastFocusedBeforeEditor.focus === "function") {
    lastFocusedBeforeEditor.focus();
  }
  lastFocusedBeforeEditor = null;
}

function saveAndCloseEditor() {
  if (activeField) {
    const prevLegacy = editorSnapshotBeforeOpen ? editorSnapshotBeforeOpen.legacy : $("legacy_text").value;
    const prevUnicode = editorSnapshotBeforeOpen ? editorSnapshotBeforeOpen.unicode : $("unicode_text").value;
    const nextValue = $("fullEditor").value;
    const changed = (activeField === "legacy_text" && nextValue !== prevLegacy) ||
                    (activeField === "unicode_text" && nextValue !== prevUnicode) ||
                    $("legacy_text").value !== prevLegacy ||
                    $("unicode_text").value !== prevUnicode;
    $(activeField).value = nextValue;
    if (autoConvertEnabled) {
      scheduleAutoConvert(activeField, true);
    }
    if (changed) {
      commitMainSnapshot(activeField);
      saveRecentDraft();
    }
    updateCount();
    saveDraft();
  }
  hideEditorOverlay();
}

function discardAndCloseEditor() {
  if (editorSnapshotBeforeOpen) {
    $("legacy_text").value = editorSnapshotBeforeOpen.legacy;
    $("unicode_text").value = editorSnapshotBeforeOpen.unicode;
    updateCount();
  }
  hideEditorOverlay();
  flash("Edits discarded");
}

function convertFromEditor() {
  editorHistory.flush(() => captureEditorState());
  const fullEditor = $("fullEditor");
  $(activeField).value = fullEditor.value;
  if (activeField === "legacy_text") {
    convert_to_unicode();
    activeField = "unicode_text";
    fullEditor.value = $("unicode_text").value;
    fullEditor.classList.remove("legacy-font");
    fullEditor.lang = "hi";
    $("editorTitle").textContent = "Unicode / Mangal Result";
    $("editorConvert").textContent = "Convert to DevLys";
  } else {
    Convert_to_Kritidev_010();
    activeField = "legacy_text";
    fullEditor.value = $("legacy_text").value;
    fullEditor.classList.add("legacy-font");
    fullEditor.lang = "";
    $("editorTitle").textContent = "DevLys 010 Result";
    $("editorConvert").textContent = "Convert to Unicode";
  }
  applyEditorFontSize();
  editorCount();
  commitEditorSnapshot();
  flash("Converted");
}

function markButtonCopied(button) {
  if (!button) return;
  clearTimeout(button._copiedTimer);
  if (!button.dataset.origLabel) {
    button.dataset.origLabel = button.textContent;
  }
  button.textContent = "Copied ✓";
  button.classList.add("copied");
  button._copiedTimer = setTimeout(() => {
    button.textContent = button.dataset.origLabel || "Copy";
    button.classList.remove("copied");
  }, 1500);
}

async function copyValue(value, triggerBtn) {
  if (!value) {
    flash("Nothing to copy");
    return;
  }
  let ok = false;
  try {
    await navigator.clipboard.writeText(value);
    ok = true;
  } catch {
    const temp = document.createElement("textarea");
    temp.value = value;
    temp.setAttribute("readonly", "");
    temp.style.position = "fixed";
    temp.style.opacity = "0";
    temp.style.pointerEvents = "none";
    document.body.appendChild(temp);
    temp.select();
    temp.setSelectionRange(0, temp.value.length);
    try { ok = document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(temp);
  }
  if (ok) {
    markButtonCopied(triggerBtn);
    flash("Copied");
  } else {
    flash("Copy failed — select and copy manually");
  }
}

async function pasteIntoTextarea(textarea) {
  if (!textarea) return;
  try {
    const text = await navigator.clipboard.readText();
    if (!text) {
      flash("Clipboard is empty");
      return;
    }
    if (textarea.id === "fullEditor") {
      editorHistory.flush(() => captureEditorState());
    } else {
      mainHistory.flush(() => captureMainState(textarea.id));
    }
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? textarea.value.length;
    isProgrammaticEdit = true;
    try {
      textarea.setRangeText(text, start, end, "end");
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      if (textarea.id !== "fullEditor" && autoConvertEnabled) {
        scheduleAutoConvert(textarea.id, true);
      }
    } finally {
      isProgrammaticEdit = false;
    }
    if (textarea.id === "fullEditor") {
      commitEditorSnapshot();
    } else {
      commitMainSnapshot(textarea.id);
    }
    textarea.focus();
    flash("Pasted");
  } catch (error) {
    flash("Allow clipboard access, then try Paste again");
    textarea.focus();
  }
}

function clearTextarea(textarea) {
  if (!textarea || !textarea.value) return;
  if (textarea.id === "fullEditor") {
    editorHistory.flush(() => captureEditorState());
  } else {
    saveRecentDraft();
    mainHistory.flush(() => captureMainState(textarea.id));
  }
  isProgrammaticEdit = true;
  try {
    textarea.value = "";
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    if (textarea.id !== "fullEditor" && autoConvertEnabled) {
      scheduleAutoConvert(textarea.id, true);
    }
  } finally {
    isProgrammaticEdit = false;
  }
  if (textarea.id === "fullEditor") {
    commitEditorSnapshot();
  } else {
    commitMainSnapshot(textarea.id);
  }
  flash("Cleared — tap Undo to restore");
}

function enableTabAsSpaces(textarea) {
  textarea.addEventListener("keydown", function (event) {
    if (event.key !== "Tab") return;
    event.preventDefault();
    if (this.id === "fullEditor") {
      editorHistory.flush(() => captureEditorState());
    } else {
      mainHistory.flush(() => captureMainState(this.id));
    }
    isProgrammaticEdit = true;
    try {
      this.setRangeText("    ", this.selectionStart, this.selectionEnd, "end");
      this.dispatchEvent(new Event("input", { bubbles: true }));
    } finally {
      isProgrammaticEdit = false;
    }
    if (this.id === "fullEditor") {
      commitEditorSnapshot();
    } else {
      commitMainSnapshot(this.id);
    }
  });
}

function applyTheme(theme, save = true) {
  const dark = theme === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  const button = $("themeToggle");
  button.setAttribute("aria-pressed", String(dark));
  button.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  $("themeLabel").textContent = dark ? "Light" : "Dark";
  $("themeIcon").textContent = dark ? "☀" : "☾";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? "#0a1e33" : "#113b66";
  if (save) {
    try { localStorage.setItem(THEME_KEY, dark ? "dark" : "light"); } catch (error) {}
  }
}

document.addEventListener("DOMContentLoaded", () => {
  applyTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light", false);
  $("themeToggle").addEventListener("click", () =>
    applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark")
  );

  try {
    const savedAuto = localStorage.getItem(AUTOCONVERT_KEY);
    applyAutoConvert(savedAuto === null ? true : savedAuto === "1", false);
  } catch (e) {
    applyAutoConvert(true, false);
  }
  $("autoConvert").addEventListener("click", () => {
    applyAutoConvert(!autoConvertEnabled);
    flash(autoConvertEnabled ? "Auto-convert On" : "Auto-convert Off");
  });

  let unlocked = false;
  try { unlocked = localStorage.getItem(AUTH_KEY) === "yes"; } catch (e) {}
  if (unlocked) {
    $("passwordOverlay").style.display = "none";
  } else {
    $("pwd").focus();
  }

  $("passwordOpen").addEventListener("click", checkPassword);
  $("pwd").addEventListener("keydown", e => {
    if (e.key === "Enter") {
      e.preventDefault();
      checkPassword();
    }
  });

  $("legacy_text").addEventListener("input", e => {
    updateCount();
    scheduleSaveDraft();
    scheduleAutoConvert("legacy_text");
    if (!isProgrammaticEdit) {
      mainHistory.recordTyping(() => captureMainState("legacy_text"), e, "legacy_text", updateUndoButtons);
      updateUndoButtons();
    }
  });
  $("unicode_text").addEventListener("input", e => {
    updateCount();
    scheduleSaveDraft();
    scheduleAutoConvert("unicode_text");
    if (!isProgrammaticEdit) {
      mainHistory.recordTyping(() => captureMainState("unicode_text"), e, "unicode_text", updateUndoButtons);
      updateUndoButtons();
    }
  });
  $("fullEditor").addEventListener("input", e => {
    editorCount();
    if (!isProgrammaticEdit) {
      editorHistory.recordTyping(() => captureEditorState(), e, "fullEditor", updateUndoButtons);
      updateUndoButtons();
    }
  });

  $("toUnicode").addEventListener("click", () => {
    mainHistory.flush(() => captureMainState("legacy_text"));
    convert_to_unicode();
    updateCount();
    saveDraft();
    saveRecentDraft();
    commitMainSnapshot("unicode_text");
    flash("Converted to Unicode");
  });
  $("toLegacy").addEventListener("click", () => {
    mainHistory.flush(() => captureMainState("unicode_text"));
    Convert_to_Kritidev_010();
    updateCount();
    saveDraft();
    saveRecentDraft();
    commitMainSnapshot("legacy_text");
    flash("Converted to DevLys 010");
  });
  $("clear").addEventListener("click", () => {
    if ($("legacy_text").value || $("unicode_text").value) {
      saveRecentDraft();
      mainHistory.flush(() => captureMainState());
      $("legacy_text").value = "";
      $("unicode_text").value = "";
      updateCount();
      saveDraft();
      commitMainSnapshot();
      flash("Cleared — tap Undo to restore");
    }
  });
  $("recentBtn").addEventListener("click", openRecentModal);
  $("recentClose").addEventListener("click", closeRecentModal);
  $("recentOverlay").addEventListener("click", e => {
    if (e.target === $("recentOverlay")) closeRecentModal();
  });
  $("recentClearAll").addEventListener("click", () => {
    try { localStorage.removeItem(RECENT_KEY); } catch (e) {}
    renderRecentList();
    flash("Recent history cleared");
  });
  $("undo").addEventListener("click", performUndo);
  $("redo").addEventListener("click", performRedo);

  document.querySelectorAll("[data-clear]").forEach(b =>
    b.addEventListener("click", () => clearTextarea($(b.dataset.clear)))
  );
  document.querySelectorAll("[data-paste]").forEach(b =>
    b.addEventListener("click", () => pasteIntoTextarea($(b.dataset.paste)))
  );
  document.querySelectorAll("[data-copy]").forEach(b =>
    b.addEventListener("click", () => copyValue($(b.dataset.copy).value, b))
  );
  document.querySelectorAll("[data-expand]").forEach(b =>
    b.addEventListener("click", () => openEditor(b.dataset.expand))
  );

  $("editorBack").addEventListener("click", discardAndCloseEditor);
  $("editorDone").addEventListener("click", saveAndCloseEditor);
  $("editorConvert").addEventListener("click", convertFromEditor);
  $("editorUndo").addEventListener("click", performEditorUndo);
  $("editorRedo").addEventListener("click", performEditorRedo);
  $("editorShare").addEventListener("click", () => shareText($("fullEditor").value));

  document.addEventListener("keydown", e => {
    const recentOpen = $("recentOverlay").classList.contains("open");
    const editorOpen = $("editorOverlay").classList.contains("open");
    if (e.key === "Escape") {
      if (recentOpen) {
        closeRecentModal();
        return;
      }
      if (editorOpen) {
        discardAndCloseEditor();
        return;
      }
    }
    const unlockedNow = $("passwordOverlay").style.display === "none";
    if (!unlockedNow || recentOpen) return;
    const mod = e.ctrlKey || e.metaKey;
    if (!mod || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === "z" && !e.shiftKey) {
      e.preventDefault();
      if (editorOpen) performEditorUndo();
      else performUndo();
    } else if (key === "y" || (key === "z" && e.shiftKey)) {
      e.preventDefault();
      if (editorOpen) performEditorRedo();
      else performRedo();
    } else if (key === "enter") {
      e.preventDefault();
      if (editorOpen) {
        convertFromEditor();
      } else if (document.activeElement && document.activeElement.id === "unicode_text") {
        $("toLegacy").click();
      } else {
        $("toUnicode").click();
      }
    } else if (key === "c" && e.shiftKey) {
      e.preventDefault();
      if (editorOpen) {
        copyValue($("fullEditor").value);
      } else if (document.activeElement && document.activeElement.id === "unicode_text") {
        copyValue($("legacy_text").value);
      } else {
        copyValue($("unicode_text").value);
      }
    } else if (key === "e" && !e.shiftKey) {
      e.preventDefault();
      if (editorOpen) {
        saveAndCloseEditor();
      } else {
        const target = (document.activeElement && document.activeElement.id === "unicode_text") ? "unicode_text" : "legacy_text";
        openEditor(target);
      }
    }
  });

  document.querySelectorAll("[data-size]").forEach(b =>
    b.addEventListener("click", () => applyEditorFontSize(b.dataset.size))
  );

  ["legacy_text", "unicode_text", "fullEditor"].forEach(id => enableTabAsSpaces($(id)));
  ["legacy_text", "unicode_text"].forEach(id => {
    $(id).addEventListener("focus", () => {
      setAppHeight();
      setTimeout(setAppHeight, 120);
    });
    $(id).addEventListener("blur", () => {
      clearTimeout(kbFocusBlurTimer);
      kbFocusBlurTimer = setTimeout(setAppHeight, 140);
    });
  });

  if (window.visualViewport) {
    visualViewport.addEventListener("resize", setAppHeight);
    visualViewport.addEventListener("scroll", setAppHeight);
  }
  window.addEventListener("resize", setAppHeight);
  const restored = restoreDraft();
  mainHistory.init(captureMainState());
  window.addEventListener("pagehide", () => { saveDraft(); saveRecentDraft(); });
  setAppHeight();
  updateCount();
  updateUndoButtons();
  if (restored && unlocked) flash("Draft restored");
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("service-worker.js"));
}
