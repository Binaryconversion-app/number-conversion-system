
(() => {
  const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  function normalize(s) { return (s||'').toString().trim().toUpperCase(); }

  function isValidForBase(s, base) {
    s = normalize(s);
    if (!s) return false;
    if (s.includes('.')) return false; // this implementation handles integers only
    if (s.startsWith('-')) s = s.slice(1);
    for (const ch of s) {
      const idx = DIGITS.indexOf(ch);
      if (idx === -1 || idx >= base) return false;
    }
    return true;
  }

  function parseBigInt(str, base) {
    let s = normalize(str);
    if (s.startsWith('-')) s = s.slice(1), varNeg = true; else varNeg = false;
    if (s === '') return 0n;
    let val = 0n;
    const B = BigInt(base);
    for (const ch of s) {
      const digit = BigInt(DIGITS.indexOf(ch));
      val = val * B + digit;
    }
    return varNeg ? -val : val;
  }

  function toBase(bigIntValue, base) {
    if (base < 2 || base > 36) throw new Error('base out of range');
    let v = BigInt(bigIntValue);
    if (v === 0n) return '0';
    const negative = v < 0n;
    if (negative) v = -v;
    let out = '';
    const B = BigInt(base);
    while (v > 0n) {
      const mod = Number(v % B);
      out = DIGITS[mod] + out;
      v = v / B;
    }
    return negative ? '-' + out : out;
  }

  // UI bindings
  const inputEl = document.getElementById('inputValue');
  const baseEl = document.getElementById('inputBase');
  const convertBtn = document.getElementById('convertBtn');
  const clearBtn = document.getElementById('clearBtn');
  const copyBtn = document.getElementById('copyBtn');
  const resultsArea = document.getElementById('resultsArea');
  const errorEl = document.getElementById('error');
  const historyEl = document.getElementById('history');

  const TARGETS = [2,8,10,16];

  function showError(msg) {
    errorEl.textContent = msg || '';
  }

  function renderResults(map, fromBase, input) {
    resultsArea.innerHTML = '';
    for (const b of TARGETS) {
      const div = document.createElement('div');
      div.className = 'result-row';
      const lbl = document.createElement('div');
      lbl.textContent = 'Base ' + b;
      const val = document.createElement('div');
      val.textContent = map[b];
      div.appendChild(lbl);
      div.appendChild(val);
      resultsArea.appendChild(div);
    }
    // also show small info
    const info = document.createElement('div');
    info.className = 'small';
    info.style.marginTop = '8px';
    info.textContent = `Input (${fromBase}): ${input}`;
    resultsArea.appendChild(info);
  }

  function convertAndShow() {
    const input = inputEl.value;
    const fromBase = parseInt(baseEl.value, 10);
    showError('');

    if (!input || input.trim() === '') { showError('Please enter a value'); return; }

    if (!isValidForBase(input, fromBase)) {
      showError('Invalid characters for base ' + fromBase + ' (letters A–Z allowed for bases >10).');
      return;
    }

    try {
      const val = parseBigInt(input, fromBase);
      const map = {};
      for (const t of TARGETS) map[t] = toBase(val, t);
      renderResults(map, fromBase, input);

      // save history (limit 50)
      const hist = JSON.parse(localStorage.getItem('nc_history')||'[]');
      hist.unshift({ input: input.trim().toUpperCase(), fromBase, results: map, ts: Date.now() });
      while (hist.length > 50) hist.pop();
      localStorage.setItem('nc_history', JSON.stringify(hist));
      renderHistory();
    } catch (err) {
      showError('Conversion failed: ' + (err && err.message ? err.message : err));
    }
  }

  function renderHistory() {
    const hist = JSON.parse(localStorage.getItem('nc_history')||'[]');
    historyEl.innerHTML = '';
    hist.forEach((h, idx) => {
      const d = document.createElement('div');
      d.className = 'history-item';
      d.innerHTML = `<div style="font-weight:600">${h.input} (base ${h.fromBase})</div>
        <div class="small">${Object.entries(h.results).map(([b,v])=>`B${b}:${v}`).join('  ')}</div>`;
      d.addEventListener('click', () => {
        inputEl.value = h.input;
        baseEl.value = h.fromBase;
        renderResults(h.results, h.fromBase, h.input);
        showError('');
      });
      historyEl.appendChild(d);
    });
  }

  // NEW: CLEAR + RESTORE HISTORY FUNCTIONALITY 
  let backupHistory = []; // will hold last cleared history

  function clearHistory() {
    const hist = JSON.parse(localStorage.getItem('nc_history')||'[]');
    if (hist.length === 0) {
      alert("No history to clear.");
      return;
    }
    if (confirm("Are you sure you want to clear all history?")) {
      backupHistory = hist; // backup before clearing
      localStorage.removeItem('nc_history');
      renderHistory();
      alert("History cleared! You can restore it if needed.");
    }
  }

  function restoreHistory() {
    if (backupHistory.length === 0) {
      alert("No history available to restore.");
      return;
    }
    localStorage.setItem('nc_history', JSON.stringify(backupHistory));
    renderHistory();
    alert("History restored successfully!");
  }
  // END NEW CODE 

  convertBtn.addEventListener('click', convertAndShow);
  clearBtn.addEventListener('click', () => {
    inputEl.value = '';
    resultsArea.innerHTML = '';
    showError('');
  });

  copyBtn.addEventListener('click', async () => {
    const txt = resultsArea.innerText || '';
    try {
      await navigator.clipboard.writeText(txt);
      alert('Copied results to clipboard');
    } catch (e) {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      alert('Copied (fallback)');
    }
  });
  
  // quick keyboard: Enter to convert
  inputEl.addEventListener('keydown', e => { if (e.key === 'Enter') convertAndShow(); });

  // init
  renderHistory();

  // OPTIONAL: Bind clear/restore buttons if present in HTML 
  const clearHistoryBtn = document.getElementById('clearHistoryBtn');
  const restoreHistoryBtn = document.getElementById('restoreHistoryBtn');
  if (clearHistoryBtn) clearHistoryBtn.addEventListener('click', clearHistory);
  if (restoreHistoryBtn) restoreHistoryBtn.addEventListener('click', restoreHistory);
})();


// THEME TOGGLE: add this to script.js near the end (after DOM elements exist)
(function setupThemeToggle(){
  const toggle = document.getElementById('themeToggle');
  const storageKey = 'nc_theme_preference'; // 'dark' or 'light' or null
  // detect saved preference or OS preference
  const saved = localStorage.getItem(storageKey);

  function applyTheme(theme) {
    // theme = 'dark' or 'light'
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    // update checkbox if present
    if (toggle) toggle.checked = (theme === 'dark');
  }

  // determine initial theme
  if (saved === 'dark' || saved === 'light') {
    applyTheme(saved);
  } else {
    // fallback to system preference
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(prefersDark ? 'dark' : 'light');
  }

  // toggle handler
  if (toggle) {
    toggle.addEventListener('change', (e) => {
      const theme = e.target.checked ? 'dark' : 'light';
      localStorage.setItem(storageKey, theme);
      applyTheme(theme);
    });
  }

  // listen to system changes (optional)
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
      // only auto-change if user hasn't set an explicit preference
      if (!localStorage.getItem(storageKey)) {
        applyTheme(e.matches ? 'dark' : 'light');
      }
    });
  }
})();
