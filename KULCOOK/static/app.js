/**
 * KULCOOK — Vanilla ES6+ Frontend Application
 * Strictly uses safe DOM creation helpers (no unsanitized innerHTML with user or model data).
 * Strictly fail-closed: never synthesizes or substitutes mock recipes on API errors.
 */

(() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // Constants & Configuration
  // ---------------------------------------------------------------------------

  const STORAGE_KEYS = {
    theme: 'kulcook_theme',
    staples: 'kulcook_staples_v1',
    saved: 'kulcook_saved_recipes_v1',
  };

  const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;
  const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

  const DEFAULT_STAPLES = [
    'salt',
    'black pepper',
    'olive oil',
    'garlic',
    'onion',
    'cumin',
    'soy sauce',
    'lemon',
  ];

  const QUICK_ADD_ITEMS = [
    'tomatoes',
    'spinach',
    'eggs',
    'rice',
    'bananas',
    'paneer',
    'tofu',
    'lentils',
    'chickpeas',
    'yogurt',
  ];

  const AUTOCOMPLETE_CATALOG = [
    { name: 'tomatoes', category: 'Produce' },
    { name: 'cherry tomatoes', category: 'Produce' },
    { name: 'spinach', category: 'Greens' },
    { name: 'kale', category: 'Greens' },
    { name: 'eggs', category: 'Protein' },
    { name: 'rice', category: 'Grains' },
    { name: 'basmati rice', category: 'Grains' },
    { name: 'quinoa', category: 'Grains' },
    { name: 'oats', category: 'Grains' },
    { name: 'pasta', category: 'Grains' },
    { name: 'bananas', category: 'Fruit' },
    { name: 'apples', category: 'Fruit' },
    { name: 'avocado', category: 'Produce' },
    { name: 'lemon', category: 'Citrus' },
    { name: 'lime', category: 'Citrus' },
    { name: 'paneer', category: 'Dairy' },
    { name: 'tofu', category: 'Protein' },
    { name: 'chickpeas', category: 'Legumes' },
    { name: 'lentils', category: 'Legumes' },
    { name: 'red lentils', category: 'Legumes' },
    { name: 'black beans', category: 'Legumes' },
    { name: 'chicken breast', category: 'Protein' },
    { name: 'salmon', category: 'Protein' },
    { name: 'yogurt', category: 'Dairy' },
    { name: 'greek yogurt', category: 'Dairy' },
    { name: 'cheddar cheese', category: 'Dairy' },
    { name: 'feta cheese', category: 'Dairy' },
    { name: 'milk', category: 'Dairy' },
    { name: 'butter', category: 'Dairy' },
    { name: 'coconut milk', category: 'Pantry' },
    { name: 'potatoes', category: 'Produce' },
    { name: 'sweet potato', category: 'Produce' },
    { name: 'carrots', category: 'Produce' },
    { name: 'broccoli', category: 'Produce' },
    { name: 'cauliflower', category: 'Produce' },
    { name: 'zucchini', category: 'Produce' },
    { name: 'bell pepper', category: 'Produce' },
    { name: 'mushrooms', category: 'Produce' },
    { name: 'cucumber', category: 'Produce' },
    { name: 'ginger', category: 'Aromatics' },
    { name: 'garlic', category: 'Aromatics' },
    { name: 'onion', category: 'Aromatics' },
    { name: 'green onion', category: 'Aromatics' },
    { name: 'cilantro', category: 'Herbs' },
    { name: 'basil', category: 'Herbs' },
    { name: 'parsley', category: 'Herbs' },
    { name: 'mint', category: 'Herbs' },
    { name: 'turmeric', category: 'Spices' },
    { name: 'paprika', category: 'Spices' },
    { name: 'garam masala', category: 'Spices' },
    { name: 'chili flakes', category: 'Spices' },
    { name: 'peanut butter', category: 'Pantry' },
    { name: 'tahini', category: 'Pantry' },
    { name: 'bread', category: 'Bakery' },
    { name: 'tortillas', category: 'Bakery' },
  ];

  const DIETARY_OPTIONS = [
    { id: 'vegetarian', label: 'Vegetarian' },
    { id: 'vegan', label: 'Vegan' },
    { id: 'eggitarian', label: 'Eggitarian' },
    { id: 'gluten-free', label: 'Gluten-Free' },
    { id: 'dairy-free', label: 'Dairy-Free' },
  ];

  const TIME_OPTIONS = [
    { value: 15, label: '15m' },
    { value: 30, label: '30m' },
    { value: 45, label: '45m' },
    { value: 60, label: '60m' },
  ];

  const SKILL_OPTIONS = [
    { value: 'beginner', label: 'Beginner' },
    { value: 'quick', label: 'Quick' },
    { value: 'chef', label: 'Chef' },
  ];

  const RESULT_FILTERS = [
    { value: 'all', label: 'All' },
    { value: 'quick', label: '≤ 20 min' },
    { value: 'few-missing', label: '≤ 2 missing' },
    { value: 'best', label: '80%+ match' },
  ];

  const VISUAL_ASSETS = {
    bowl: '/static/assets/recipe-bowl.jpg',
    skillet: '/static/assets/recipe-skillet.jpg',
    curry: '/static/assets/recipe-curry.jpg',
    fresh: '/static/assets/hero-pantry.jpg',
  };

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------

  const state = {
    ingredients: [], // { name: string, expiring: boolean }
    detected: [], // { name, category, freshness_hint, confidence }
    staples: loadStaples(),
    disabledStaples: new Set(),
    dietary: new Set(),
    maxTime: 30,
    skill: 'quick',
    servings: 2,
    useExpiringFirst: true,

    pendingPhoto: null, // { base64, mime, sizeBytes, objectUrl, label }
    isScanning: false,
    isGenerating: false,

    recipes: [],
    savedRecipes: loadSavedRecipes(),
    resultFilter: 'all',
    sortBy: 'match',
    variationCount: 0,

    activeAutocompleteIdx: -1,
    activeCookRecipe: null,
    cookServings: 2,
    cookCheckedIngredients: new Set(),
    cookDoneSteps: new Set(),
    cookCurrentStep: 0,

    timerInterval: null,
    timerRemainingSec: 0,
    timerInitialSec: 0,
    timerRunning: false,
  };

  // ---------------------------------------------------------------------------
  // Safe DOM Helpers
  // ---------------------------------------------------------------------------

  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, val] of Object.entries(attrs)) {
      if (val === null || val === undefined || val === false) continue;
      if (key === 'className') {
        node.className = String(val);
      } else if (key === 'text') {
        node.textContent = String(val);
      } else if (key.startsWith('on') && typeof val === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), val);
      } else if (key === 'checked' || key === 'disabled' || key === 'selected') {
        node[key] = Boolean(val);
      } else {
        node.setAttribute(key, String(val));
      }
    }
    const list = Array.isArray(children) ? children : [children];
    for (const child of list) {
      if (child === null || child === undefined || child === false) continue;
      if (typeof child === 'string' || typeof child === 'number') {
        node.appendChild(document.createTextNode(String(child)));
      } else {
        node.appendChild(child);
      }
    }
    return node;
  }

  function svgIcon(paths, size = 20) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    for (const def of paths) {
      const shape = document.createElementNS(ns, def.tag);
      for (const [k, v] of Object.entries(def.attrs)) {
        shape.setAttribute(k, String(v));
      }
      svg.appendChild(shape);
    }
    return svg;
  }

  const ICONS = {
    camera: (size = 20) =>
      svgIcon(
        [
          { tag: 'path', attrs: { d: 'M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z' } },
          { tag: 'circle', attrs: { cx: '12', cy: '13', r: '3' } },
        ],
        size
      ),
    sun: (size = 19) =>
      svgIcon(
        [
          { tag: 'circle', attrs: { cx: '12', cy: '12', r: '4' } },
          { tag: 'path', attrs: { d: 'M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41' } },
        ],
        size
      ),
    moon: (size = 19) =>
      svgIcon([{ tag: 'path', attrs: { d: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z' } }], size),
    bookmark: (filled = false, size = 18) => {
      const icon = svgIcon(
        [{ tag: 'path', attrs: { d: 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z' } }],
        size
      );
      if (filled) icon.setAttribute('fill', 'currentColor');
      return icon;
    },
    close: (size = 20) =>
      svgIcon([{ tag: 'path', attrs: { d: 'M18 6 6 18M6 6l12 12' } }], size),
  };

  function $(id) {
    return document.getElementById(id);
  }

  // ---------------------------------------------------------------------------
  // Local Storage Helpers
  // ---------------------------------------------------------------------------

  function loadStaples() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.staples);
      if (raw === null) return [...DEFAULT_STAPLES];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [...DEFAULT_STAPLES];
      return parsed.filter((s) => typeof s === 'string' && s.trim()).slice(0, 30);
    } catch {
      return [...DEFAULT_STAPLES];
    }
  }

  function saveStaples() {
    try {
      localStorage.setItem(STORAGE_KEYS.staples, JSON.stringify(state.staples));
    } catch {
      // Ignore quota errors
    }
  }

  function loadSavedRecipes() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.saved);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 40) : [];
    } catch {
      return [];
    }
  }

  function saveBookmarks() {
    try {
      localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(state.savedRecipes));
    } catch {
      // Ignore quota errors
    }
  }

  // ---------------------------------------------------------------------------
  // Toast Notifications
  // ---------------------------------------------------------------------------

  function showToast(message, variant = 'default', action = null) {
    const region = $('toast-region');
    if (!region) return;
    const toast = el('div', {
      className: `toast${variant === 'error' ? ' is-error' : variant === 'success' ? ' is-success' : ''}`,
    });
    toast.appendChild(el('span', { text: message }));
    if (action && typeof action.onClick === 'function') {
      const actBtn = el('button', {
        type: 'button',
        className: 'btn btn-text btn-sm',
        text: action.label,
        onClick: () => {
          action.onClick();
          toast.remove();
        },
      });
      actBtn.style.color = 'inherit';
      actBtn.style.textDecoration = 'underline';
      toast.appendChild(actBtn);
    }
    region.appendChild(toast);
    window.setTimeout(() => {
      toast.remove();
    }, 3800);
  }

  // ---------------------------------------------------------------------------
  // Theme Handling
  // ---------------------------------------------------------------------------

  function applyTheme(theme) {
    const safe = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', safe);
    const btn = $('theme-toggle');
    if (btn) {
      btn.replaceChildren(safe === 'dark' ? ICONS.sun() : ICONS.moon());
      btn.setAttribute('aria-label', safe === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, safe);
    } catch {
      // Ignore
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEYS.theme);
    } catch {
      saved = null;
    }
    if (saved === 'dark' || saved === 'light') {
      applyTheme(saved);
      return;
    }
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(prefersDark ? 'dark' : 'light');
  }

  // ---------------------------------------------------------------------------
  // Image Validation & Compression (Magic Bytes + Canvas Resize)
  // ---------------------------------------------------------------------------

  async function inspectFileMagic(file) {
    const slice = await file.slice(0, 12).arrayBuffer();
    const bytes = new Uint8Array(slice);
    if (bytes.length < 12) return null;
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
    if (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    ) {
      return 'image/png';
    }
    if (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    ) {
      return 'image/webp';
    }
    return null;
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function readBlobAsDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read image file.'));
      reader.readAsDataURL(blob);
    });
  }

  async function compressImageBlob(file, maxEdge = 1600, quality = 0.85) {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = () => reject(new Error('Could not decode image.'));
        i.src = objectUrl;
      });
      const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const width = Math.max(1, Math.round(img.naturalWidth * scale));
      const height = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return { blob: file, mime: file.type };
      ctx.drawImage(img, 0, 0, width, height);
      const outMime = 'image/jpeg';
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, outMime, quality));
      if (!blob || blob.size >= file.size) {
        return { blob: file, mime: file.type };
      }
      return { blob, mime: outMime };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  function clearPendingPhoto() {
    if (state.pendingPhoto?.objectUrl) {
      URL.revokeObjectURL(state.pendingPhoto.objectUrl);
    }
    state.pendingPhoto = null;
    $('photo-input').value = '';
    $('camera-input').value = '';
    $('dropzone-preview').classList.add('hidden');
    $('dropzone-empty').classList.remove('hidden');
    $('preview-img').removeAttribute('src');
  }

  async function handleSelectedPhoto(file) {
    if (!file) return;
    if (!ALLOWED_MIMES.has(file.type)) {
      showToast('Please choose a JPEG, PNG, or WebP photo.', 'error');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      showToast('Photo must be 6 MB or smaller.', 'error');
      return;
    }
    const detectedMime = await inspectFileMagic(file);
    if (!detectedMime || !ALLOWED_MIMES.has(detectedMime)) {
      showToast('This file does not appear to be a valid JPEG, PNG, or WebP image.', 'error');
      return;
    }

    try {
      const shouldCompress = $('compress-toggle').checked;
      let targetBlob = file;
      let targetMime = detectedMime;
      if (shouldCompress) {
        const compressed = await compressImageBlob(file);
        targetBlob = compressed.blob;
        targetMime = compressed.mime === 'image/jpeg' ? 'image/jpeg' : detectedMime;
      }

      if (targetBlob.size > MAX_UPLOAD_BYTES) {
        showToast('Compressed image still exceeds 6 MB.', 'error');
        return;
      }

      const dataUrl = await readBlobAsDataUrl(targetBlob);
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      if (state.pendingPhoto?.objectUrl) {
        URL.revokeObjectURL(state.pendingPhoto.objectUrl);
      }
      const objectUrl = URL.createObjectURL(targetBlob);
      state.pendingPhoto = {
        base64,
        mime: targetMime,
        sizeBytes: targetBlob.size,
        objectUrl,
        wasCompressed: targetBlob.size < file.size,
      };

      $('preview-img').src = objectUrl;
      const metaText = state.pendingPhoto.wasCompressed
        ? `Ready · ${formatBytes(targetBlob.size)} (optimized from ${formatBytes(file.size)})`
        : `Ready · ${formatBytes(targetBlob.size)}`;
      $('preview-meta').textContent = metaText;
      $('dropzone-empty').classList.add('hidden');
      $('dropzone-preview').classList.remove('hidden');
    } catch {
      showToast('Could not read the selected photo. Try another image.', 'error');
    }
  }

  async function scanPendingPhoto() {
    if (!state.pendingPhoto || state.isScanning) return;
    $('upload-error').classList.add('hidden');
    state.isScanning = true;
    const scanBtn = $('scan-photo-btn');
    scanBtn.disabled = true;
    scanBtn.textContent = 'Scanning...';
    $('preview-meta').textContent = 'Looking for ingredients...';

    try {
      const res = await fetch('/api/detect-ingredients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image_base64: state.pendingPhoto.base64,
          mime_type: state.pendingPhoto.mime,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const fallback =
          res.status === 404 || res.status === 405 || res.status === 501
            ? `Backend API not found (HTTP ${res.status}). Run "python3 server.py" and open http://localhost:8000.`
            : `Server returned HTTP ${res.status} without details. Check your server terminal output.`;
        const apiErr = new Error((data && data.error) || fallback);
        apiErr.code = data && data.code ? String(data.code) : `HTTP_${res.status}`;
        throw apiErr;
      }
      if (!data || !Array.isArray(data.ingredients)) {
        const apiErr = new Error('Received an invalid response from the server.');
        apiErr.code = 'INVALID_RESPONSE';
        throw apiErr;
      }

      const found = data.ingredients;
      if (found.length === 0) {
        showToast('No ingredients stood out. Try a brighter angle or type them below.');
        $('preview-meta').textContent = 'No items detected';
        return;
      }

      state.detected = found;
      renderDetectedPanel(data.note || '');
      $('preview-meta').textContent = `Found ${found.length} item${found.length === 1 ? '' : 's'}`;
      showToast(`Detected ${found.length} ingredient${found.length === 1 ? '' : 's'}. Review and confirm!`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Detection failed.';
      const code = err && typeof err === 'object' && 'code' in err ? String(err.code || '') : '';
      $('upload-error-text').textContent = msg;
      const codeEl = $('upload-error-code');
      if (codeEl) {
        if (code) {
          codeEl.textContent = `Code: ${code}`;
          codeEl.classList.remove('hidden');
        } else {
          codeEl.textContent = '';
          codeEl.classList.add('hidden');
        }
      }
      $('upload-error').classList.remove('hidden');
      $('preview-meta').textContent = 'Scan failed — see error below';
    } finally {
      state.isScanning = false;
      scanBtn.disabled = false;
      scanBtn.textContent = 'Detect ingredients';
    }
  }

  function renderDetectedPanel(noteText = '') {
    const panel = $('detected-panel');
    const list = $('detected-list');
    if (state.detected.length === 0) {
      panel.classList.add('hidden');
      return;
    }

    $('detected-summary').textContent = `Detected ${state.detected.length} item${state.detected.length === 1 ? '' : 's'} — tap to add`;
    list.replaceChildren(
      ...state.detected.map((item, idx) => {
        const isSoon = item.freshness_hint === 'use soon';
        const btn = el(
          'button',
          {
            type: 'button',
            className: `detected-item${isSoon ? ' is-soon' : ''}`,
            onClick: () => {
              addIngredient(item.name, isSoon);
              state.detected.splice(idx, 1);
              renderDetectedPanel($('detected-note').textContent);
            },
          },
          [
            el('span', { text: `+ ${item.name}` }),
            isSoon ? el('span', { className: 'detected-item-flag', text: 'soon' }) : null,
          ]
        );
        return btn;
      })
    );
    $('detected-note').textContent = noteText;
    panel.classList.remove('hidden');
  }

  // ---------------------------------------------------------------------------
  // Ingredient Management & Autocomplete
  // ---------------------------------------------------------------------------

  function cleanName(raw) {
    return String(raw || '')
      .replace(/[\x00-\x1f\x7f]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase()
      .slice(0, 60);
  }

  function addIngredient(rawName, expiring = false) {
    const name = cleanName(rawName);
    if (!name || name.length < 2) return false;
    const existing = state.ingredients.find((item) => item.name === name);
    if (existing) {
      if (expiring && !existing.expiring) {
        existing.expiring = true;
        renderIngredients();
      }
      return false;
    }
    if (state.ingredients.length >= 40) {
      showToast('You can add up to 40 ingredients at a time.', 'error');
      return false;
    }
    state.ingredients.push({ name, expiring: Boolean(expiring) });
    renderIngredients();
    renderQuickAdd();
    updateGenerateState();
    return true;
  }

  function removeIngredient(name) {
    state.ingredients = state.ingredients.filter((item) => item.name !== name);
    renderIngredients();
    renderQuickAdd();
    updateGenerateState();
  }

  function toggleExpiring(name) {
    const item = state.ingredients.find((i) => i.name === name);
    if (!item) return;
    item.expiring = !item.expiring;
    renderIngredients();
  }

  function renderIngredients() {
    const container = $('active-ingredients-list');
    const countEl = $('ingredient-count');
    const n = state.ingredients.length;
    countEl.textContent = `${n} item${n === 1 ? '' : 's'}`;

    if (n === 0) {
      container.replaceChildren(
        el('p', {
          className: 'empty-inline',
          text: 'No ingredients added yet. Snap a photo or pick a quick-add item above.',
        })
      );
      return;
    }

    container.replaceChildren(
      ...state.ingredients.map((item) =>
        el(
          'div',
          { className: `ing-chip${item.expiring ? ' is-expiring' : ''}` },
          [
            el(
              'button',
              {
                type: 'button',
                className: 'ing-chip-main',
                title: item.expiring ? 'Unmark use soon' : 'Mark as use soon',
                'aria-pressed': item.expiring ? 'true' : 'false',
                onClick: () => toggleExpiring(item.name),
              },
              [
                el('span', { text: item.name }),
                item.expiring ? el('span', { className: 'ing-chip-tag', text: '· soon' }) : null,
              ]
            ),
            el('button', {
              type: 'button',
              className: 'ing-chip-remove',
              'aria-label': `Remove ${item.name}`,
              text: '×',
              onClick: () => removeIngredient(item.name),
            }),
          ]
        )
      )
    );
  }

  function renderQuickAdd() {
    const row = $('quick-add-chips');
    const activeSet = new Set(state.ingredients.map((i) => i.name));
    row.replaceChildren(
      ...QUICK_ADD_ITEMS.map((item) => {
        const active = activeSet.has(item);
        return el('button', {
          type: 'button',
          className: `chip-btn${active ? ' is-active' : ''}`,
          text: active ? `✓ ${item}` : `+ ${item}`,
          onClick: () => {
            if (active) removeIngredient(item);
            else addIngredient(item);
          },
        });
      })
    );
  }

  function renderAutocomplete(query) {
    const list = $('autocomplete-list');
    const input = $('ingredient-input');
    const q = cleanName(query);
    if (!q) {
      list.classList.add('hidden');
      input.setAttribute('aria-expanded', 'false');
      state.activeAutocompleteIdx = -1;
      return;
    }

    const activeSet = new Set(state.ingredients.map((i) => i.name));
    const matches = AUTOCOMPLETE_CATALOG.filter(
      (entry) => entry.name.includes(q) && !activeSet.has(entry.name)
    ).slice(0, 6);

    if (matches.length === 0) {
      list.classList.add('hidden');
      input.setAttribute('aria-expanded', 'false');
      state.activeAutocompleteIdx = -1;
      return;
    }

    list.replaceChildren(
      ...matches.map((entry, idx) =>
        el(
          'li',
          {
            role: 'option',
            className: `autocomplete-option${idx === state.activeAutocompleteIdx ? ' is-active' : ''}`,
            onMouseDown: (e) => {
              e.preventDefault();
              addIngredient(entry.name);
              input.value = '';
              renderAutocomplete('');
            },
          },
          [
            el('span', { text: entry.name }),
            el('span', { className: 'autocomplete-cat', text: entry.category }),
          ]
        )
      )
    );
    list.classList.remove('hidden');
    input.setAttribute('aria-expanded', 'true');
  }

  // ---------------------------------------------------------------------------
  // Preferences & Pantry Memory
  // ---------------------------------------------------------------------------

  function renderPreferences() {
    $('dietary-group').replaceChildren(
      ...DIETARY_OPTIONS.map((opt) => {
        const active = state.dietary.has(opt.id);
        return el('button', {
          type: 'button',
          className: `chip-btn${active ? ' is-active' : ''}`,
          'aria-pressed': active ? 'true' : 'false',
          text: opt.label,
          onClick: () => {
            if (state.dietary.has(opt.id)) state.dietary.delete(opt.id);
            else state.dietary.add(opt.id);
            renderPreferences();
          },
        });
      })
    );

    $('time-group').replaceChildren(
      ...TIME_OPTIONS.map((opt) =>
        el('button', {
          type: 'button',
          className: `seg-btn${state.maxTime === opt.value ? ' is-active' : ''}`,
          'aria-pressed': state.maxTime === opt.value ? 'true' : 'false',
          text: opt.label,
          onClick: () => {
            state.maxTime = opt.value;
            renderPreferences();
          },
        })
      )
    );

    $('skill-group').replaceChildren(
      ...SKILL_OPTIONS.map((opt) =>
        el('button', {
          type: 'button',
          className: `seg-btn${state.skill === opt.value ? ' is-active' : ''}`,
          'aria-pressed': state.skill === opt.value ? 'true' : 'false',
          text: opt.label,
          onClick: () => {
            state.skill = opt.value;
            renderPreferences();
          },
        })
      )
    );

    $('servings-val').textContent = String(state.servings);
  }

  function renderStaples() {
    const container = $('staples-list');
    if (state.staples.length === 0) {
      container.replaceChildren(
        el('p', { className: 'empty-inline', text: 'No staples saved.' })
      );
      updateGenerateState();
      return;
    }
    container.replaceChildren(
      ...state.staples.map((staple) => {
        const enabled = !state.disabledStaples.has(staple);
        return el('button', {
          type: 'button',
          className: `chip-btn${enabled ? ' is-active' : ''}`,
          'aria-pressed': enabled ? 'true' : 'false',
          title: enabled ? 'Click to exclude for this search' : 'Click to include',
          text: enabled ? `✓ ${staple}` : staple,
          onClick: () => {
            if (state.disabledStaples.has(staple)) state.disabledStaples.delete(staple);
            else state.disabledStaples.add(staple);
            renderStaples();
          },
        });
      })
    );
    updateGenerateState();
  }

  function activeStaples() {
    return state.staples.filter((s) => !state.disabledStaples.has(s));
  }

  function updateGenerateState() {
    const ingCount = state.ingredients.length;
    const stapleCount = activeStaples().length;
    const total = ingCount + stapleCount;
    const label = ingCount > 0 ? `Generate Recipes (${ingCount})` : 'Generate Recipes';
    $('generate-btn').textContent = state.isGenerating ? 'Cooking up ideas...' : label;
    $('mobile-generate-btn').textContent = state.isGenerating ? 'Generating...' : ingCount > 0 ? `Find Recipes (${ingCount})` : 'Find Recipes';

    if (ingCount === 0 && stapleCount === 0) {
      $('generate-hint').textContent = 'Add at least one ingredient above.';
    } else if (ingCount === 0) {
      $('generate-hint').textContent = `Using ${stapleCount} pantry staples — add produce or proteins for richer matches.`;
    } else {
      $('generate-hint').textContent = `${ingCount} ingredient${ingCount === 1 ? '' : 's'} · ${stapleCount} staple${stapleCount === 1 ? '' : 's'} ready`;
    }

    $('generate-btn').disabled = state.isGenerating || total === 0;
    $('mobile-generate-btn').disabled = state.isGenerating || total === 0;
  }

  // ---------------------------------------------------------------------------
  // Recipe Generation & Rendering
  // ---------------------------------------------------------------------------

  function renderLoadingSkeletons() {
    const grid = $('recipes-loading');
    grid.replaceChildren(
      ...[0, 1, 2].map(() =>
        el('div', { className: 'skeleton-card' }, [
          el('div', { className: 'skel skel-media' }),
          el('div', { className: 'skel-body' }, [
            el('div', { className: 'skel skel-line skel-short' }),
            el('div', { className: 'skel skel-line skel-title' }),
            el('div', { className: 'skel skel-line' }),
            el('div', { className: 'skel skel-line skel-short' }),
          ]),
        ])
      )
    );
  }

  async function generateRecipes(isVariation = false) {
    if (state.isGenerating) return;
    const mainList = state.ingredients.map((i) => i.name);
    const staples = activeStaples();
    if (mainList.length === 0 && staples.length === 0) {
      showToast('Add an ingredient first so we know what to cook!', 'error');
      $('ingredient-input').focus();
      return;
    }

    if (isVariation) state.variationCount += 1;
    else state.variationCount = 0;

    state.isGenerating = true;
    updateGenerateState();
    $('recipes-error').classList.add('hidden');
    $('recipes-empty').classList.add('hidden');
    $('recipes-grid').classList.add('hidden');
    renderLoadingSkeletons();
    $('recipes-loading').classList.remove('hidden');

    $('recipes-section').scrollIntoView({ behavior: 'smooth', block: 'start' });

    try {
      const expiringItems = state.ingredients.filter((i) => i.expiring).map((i) => i.name);
      const res = await fetch('/api/generate-recipes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ingredients: mainList,
          pantry_staples: staples,
          expiring_items: expiringItems,
          dietary: Array.from(state.dietary),
          max_time_minutes: state.maxTime,
          skill_level: state.skill,
          servings: state.servings,
          use_expiring_first: state.useExpiringFirst,
          variation_note: isVariation ? `batch-${state.variationCount}-${Date.now()}` : '',
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const fallback =
          res.status === 404 || res.status === 405 || res.status === 501
            ? `Backend API not found (HTTP ${res.status}). Run "python3 server.py" and open http://localhost:8000.`
            : `Server returned HTTP ${res.status} without details. Check your server terminal output.`;
        const apiErr = new Error((data && data.error) || fallback);
        apiErr.code = data && data.code ? String(data.code) : `HTTP_${res.status}`;
        throw apiErr;
      }
      if (!data || !Array.isArray(data.recipes) || data.recipes.length === 0) {
        const apiErr = new Error('Server returned no valid recipes. Please try again.');
        apiErr.code = 'INVALID_RESPONSE';
        throw apiErr;
      }

      state.recipes = data.recipes;

      $('recipes-subtitle').textContent = `${state.recipes.length} ideas tailored to ${mainList.length || staples.length} ingredients and ${state.servings} serving${state.servings === 1 ? '' : 's'}.`;
      $('regenerate-btn').disabled = false;
      $('copy-all-shopping-btn').disabled = false;
      $('recipes-toolbar').classList.remove('hidden');
      renderResultFilters();
      renderRecipes();
      showToast(`Found ${state.recipes.length} recipes you can cook right now.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      const code = err && typeof err === 'object' && 'code' in err ? String(err.code || '') : '';
      $('recipes-error-title').textContent = 'Couldn’t whip up recipes';
      $('recipes-error-text').textContent = msg;
      const codeEl = $('recipes-error-code');
      if (codeEl) {
        if (code) {
          codeEl.textContent = `Code: ${code}`;
          codeEl.classList.remove('hidden');
        } else {
          codeEl.textContent = '';
          codeEl.classList.add('hidden');
        }
      }
      $('recipes-error').classList.remove('hidden');
      if (state.recipes.length > 0) {
        $('recipes-grid').classList.remove('hidden');
      } else {
        $('recipes-empty').classList.remove('hidden');
      }
    } finally {
      state.isGenerating = false;
      $('recipes-loading').classList.add('hidden');
      updateGenerateState();
    }
  }

  function renderResultFilters() {
    $('result-filter-group').replaceChildren(
      ...RESULT_FILTERS.map((f) =>
        el('button', {
          type: 'button',
          className: `seg-btn${state.resultFilter === f.value ? ' is-active' : ''}`,
          text: f.label,
          onClick: () => {
            state.resultFilter = f.value;
            renderResultFilters();
            renderRecipes();
          },
        })
      )
    );
  }

  function filteredRecipes() {
    let list = [...state.recipes];
    if (state.resultFilter === 'quick') {
      list = list.filter((r) => r.total_time_minutes <= 20);
    } else if (state.resultFilter === 'few-missing') {
      list = list.filter((r) => (r.missing_ingredients?.length || 0) <= 2);
    } else if (state.resultFilter === 'best') {
      list = list.filter((r) => (r.match_score || 0) >= 80);
    }

    if (state.sortBy === 'time') {
      list.sort((a, b) => a.total_time_minutes - b.total_time_minutes);
    } else if (state.sortBy === 'missing') {
      list.sort(
        (a, b) =>
          (a.missing_ingredients?.length || 0) - (b.missing_ingredients?.length || 0) ||
          (b.match_score || 0) - (a.match_score || 0)
      );
    } else {
      list.sort((a, b) => (b.match_score || 0) - (a.match_score || 0));
    }
    return list;
  }

  function isBookmarked(recipeId) {
    return state.savedRecipes.some((r) => r.id === recipeId);
  }

  function toggleBookmark(recipe) {
    if (isBookmarked(recipe.id)) {
      state.savedRecipes = state.savedRecipes.filter((r) => r.id !== recipe.id);
      showToast('Removed from saved recipes.');
    } else {
      state.savedRecipes.unshift(recipe);
      state.savedRecipes = state.savedRecipes.slice(0, 40);
      showToast('Saved to your bookmarks.', 'success');
    }
    saveBookmarks();
    renderRecipes();
    renderSavedRecipes();
    if (state.activeCookRecipe && state.activeCookRecipe.id === recipe.id) {
      updateCookBookmarkButton();
    }
  }

  function buildRecipeCard(recipe) {
    const imgSrc = VISUAL_ASSETS[recipe.visual_style] || VISUAL_ASSETS.bowl;
    const saved = isBookmarked(recipe.id);
    const missingCount = recipe.missing_ingredients?.length || 0;
    const nut = recipe.nutrition || {};

    const progressFill = el('div', { className: 'progress-fill' });
    progressFill.style.width = `${Math.max(8, Math.min(100, recipe.match_score || 0))}%`;

    const img = el('img', {
      src: imgSrc,
      alt: `${recipe.title} — ${recipe.cuisine}`,
      loading: 'lazy',
      referrerpolicy: 'no-referrer',
    });
    img.addEventListener('error', () => {
      img.classList.add('hidden');
    });

    const bookmarkBtn = el(
      'button',
      {
        type: 'button',
        className: `icon-btn${saved ? ' is-active' : ''}`,
        'aria-label': saved ? `Remove ${recipe.title} from saved` : `Save ${recipe.title}`,
        'aria-pressed': saved ? 'true' : 'false',
        onClick: () => toggleBookmark(recipe),
      },
      [ICONS.bookmark(saved, 18)]
    );

    return el('article', { className: 'recipe-card' }, [
      el('div', { className: 'recipe-media' }, [img]),
      el('div', { className: 'recipe-body' }, [
        el('p', { className: 'recipe-meta-line' }, [
          el('span', { text: recipe.cuisine || 'Home-Style' }),
          el('span', { 'aria-hidden': 'true', text: '·' }),
          el('span', { text: `${recipe.total_time_minutes} min` }),
          el('span', { 'aria-hidden': 'true', text: '·' }),
          el('span', { text: recipe.difficulty || 'Easy' }),
        ]),
        el('h3', { className: 'recipe-title', text: recipe.title }),
        el('p', { className: 'recipe-summary', text: recipe.summary }),
        el('div', { className: 'match-row' }, [
          el('div', { className: 'match-label-row' }, [
            el('span', { className: 'match-score-text', text: `${recipe.match_score}% match` }),
            el('span', {
              className: 'match-missing-text',
              text: missingCount === 0 ? 'All items on hand' : `${missingCount} missing`,
            }),
          ]),
          el('div', { className: 'progress-track' }, [progressFill]),
        ]),
        recipe.expiring_used && recipe.expiring_used.length > 0
          ? el('p', {
              className: 'expiring-line',
              text: `Uses soon: ${recipe.expiring_used.join(', ')}`,
            })
          : null,
        el('p', {
          className: 'recipe-nutrition',
          text: `${nut.calories ?? 0} kcal · ${nut.protein_g ?? 0}g P · ${nut.carbs_g ?? 0}g C · ${nut.fat_g ?? 0}g F`,
        }),
        el('div', { className: 'recipe-footer' }, [
          el('button', {
            type: 'button',
            className: 'btn btn-primary btn-sm',
            text: 'Cook Mode',
            onClick: () => openCookMode(recipe),
          }),
          bookmarkBtn,
        ]),
      ]),
    ]);
  }

  function renderRecipes() {
    const grid = $('recipes-grid');
    if (state.recipes.length === 0) return;

    const list = filteredRecipes();
    $('recipes-empty').classList.add('hidden');
    grid.classList.remove('hidden');

    if (list.length === 0) {
      grid.replaceChildren(
        el('div', { className: 'state-card' }, [
          el('p', {
            className: 'hint-text',
            text: 'No recipes match this filter. Try selecting All to see every idea.',
          }),
        ])
      );
      return;
    }

    grid.replaceChildren(...list.map(buildRecipeCard));
  }

  function renderSavedRecipes() {
    const grid = $('saved-grid');
    const empty = $('saved-empty');
    const navLink = $('nav-saved-link');
    navLink.textContent = state.savedRecipes.length > 0 ? `Saved (${state.savedRecipes.length})` : 'Saved';

    if (state.savedRecipes.length === 0) {
      grid.classList.add('hidden');
      empty.classList.remove('hidden');
      $('clear-saved-btn').disabled = true;
      return;
    }
    empty.classList.add('hidden');
    grid.classList.remove('hidden');
    $('clear-saved-btn').disabled = false;
    grid.replaceChildren(...state.savedRecipes.map(buildRecipeCard));
  }

  // ---------------------------------------------------------------------------
  // Shopping List Copy
  // ---------------------------------------------------------------------------

  async function copyTextSafe(text, successMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        showToast(successMsg, 'success');
        return;
      }
    } catch {
      // Fallback below
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg, 'success');
    } catch {
      showToast('Could not copy automatically.', 'error');
    } finally {
      ta.remove();
    }
  }

  function copyMissingForRecipes(recipes) {
    const missingSet = new Set();
    for (const r of recipes) {
      for (const item of r.missing_ingredients || []) {
        const cleaned = cleanName(item);
        if (cleaned) missingSet.add(cleaned);
      }
    }
    if (missingSet.size === 0) {
      showToast('You already have everything needed!', 'success');
      return;
    }
    const lines = ['KULCOOK Shopping List', ...Array.from(missingSet).map((i) => `- ${i}`)];
    copyTextSafe(lines.join('\n'), `Copied ${missingSet.size} missing item${missingSet.size === 1 ? '' : 's'}.`);
  }

  // ---------------------------------------------------------------------------
  // Interactive Cook Mode & Built-in Step Timer
  // ---------------------------------------------------------------------------

  function scaleAmountString(amount, ratio) {
    if (!amount || Math.abs(ratio - 1) < 0.01) return amount;
    return amount.replace(/(\d+(?:\.\d+)?)/g, (match) => {
      const val = parseFloat(match) * ratio;
      if (!Number.isFinite(val)) return match;
      return val % 1 === 0 ? String(val) : val.toFixed(1).replace(/\.0$/, '');
    });
  }

  function detectMinutesInStep(stepText) {
    const match = String(stepText || '').match(/\b(\d{1,3})\s*(?:-\s*(\d{1,3})\s*)?(?:min|mins|minute|minutes)\b/i);
    if (!match) return 0;
    const mins = parseInt(match[1], 10);
    if (!Number.isFinite(mins) || mins < 1 || mins > 120) return 0;
    return mins;
  }

  function stopTimerInterval() {
    if (state.timerInterval) {
      window.clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
    state.timerRunning = false;
  }

  function formatTimer(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  function playGentleChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch {
      // Ignore if audio is blocked
    }
  }

  function configureTimerForCurrentStep() {
    stopTimerInterval();
    const recipe = state.activeCookRecipe;
    const bar = $('timer-bar');
    if (!recipe) {
      bar.classList.add('hidden');
      return;
    }
    const stepText = (recipe.instructions || [])[state.cookCurrentStep] || '';
    const mins = detectMinutesInStep(stepText);
    if (mins <= 0) {
      bar.classList.add('hidden');
      return;
    }
    state.timerInitialSec = mins * 60;
    state.timerRemainingSec = mins * 60;
    $('timer-label').textContent = `Step ${state.cookCurrentStep + 1} timer (${mins} min)`;
    $('timer-time').textContent = formatTimer(state.timerRemainingSec);
    $('timer-toggle-btn').textContent = 'Start';
    bar.classList.remove('hidden');
  }

  function updateCookBookmarkButton() {
    const recipe = state.activeCookRecipe;
    if (!recipe) return;
    const saved = isBookmarked(recipe.id);
    const btn = $('cook-bookmark-btn');
    btn.className = `icon-btn${saved ? ' is-active' : ''}`;
    btn.replaceChildren(ICONS.bookmark(saved, 18));
    btn.setAttribute('aria-label', saved ? 'Remove from saved recipes' : 'Save recipe');
  }

  function openCookMode(recipe) {
    state.activeCookRecipe = recipe;
    state.cookServings = recipe.servings || 2;
    state.cookCheckedIngredients = new Set();
    state.cookDoneSteps = new Set();
    state.cookCurrentStep = 0;

    $('cook-title').textContent = recipe.title;
    $('cook-meta').textContent = `${recipe.cuisine} · Prep ${recipe.prep_time_minutes}m · Cook ${recipe.cook_time_minutes}m · ${recipe.difficulty}`;
    updateCookBookmarkButton();
    renderCookModeBody();
    configureTimerForCurrentStep();

    const dialog = $('cook-dialog');
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', 'open');
    }
  }

  function closeCookMode() {
    stopTimerInterval();
    const dialog = $('cook-dialog');
    if (dialog.open && typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }

  function renderCookModeBody() {
    const recipe = state.activeCookRecipe;
    if (!recipe) return;
    const ratio = state.cookServings / (recipe.servings || 1);
    $('cook-servings-val').textContent = String(state.cookServings);

    const ingList = $('cook-ingredients-list');
    ingList.replaceChildren(
      ...(recipe.ingredients_list || []).map((entry, idx) => {
        const checked = state.cookCheckedIngredients.has(idx);
        const checkbox = el('input', {
          type: 'checkbox',
          checked,
          onChange: () => {
            if (checkbox.checked) state.cookCheckedIngredients.add(idx);
            else state.cookCheckedIngredients.delete(idx);
            li.classList.toggle('is-done', checkbox.checked);
          },
        });
        const li = el('li', { className: `check-item${checked ? ' is-done' : ''}` }, [
          checkbox,
          el('span', { className: 'check-item-text' }, [
            el('span', {
              className: 'check-item-amount',
              text: scaleAmountString(entry.amount, ratio),
            }),
            el('span', { text: entry.item }),
          ]),
          !entry.have ? el('span', { className: 'check-item-need', text: 'need' }) : null,
        ]);
        li.addEventListener('click', (e) => {
          if (e.target === checkbox) return;
          checkbox.checked = !checkbox.checked;
          if (checkbox.checked) state.cookCheckedIngredients.add(idx);
          else state.cookCheckedIngredients.delete(idx);
          li.classList.toggle('is-done', checkbox.checked);
        });
        return li;
      })
    );

    const missingCount = recipe.missing_ingredients?.length || 0;
    $('cook-copy-missing-btn').disabled = missingCount === 0;
    $('cook-copy-missing-btn').textContent =
      missingCount === 0 ? 'All ingredients on hand' : `Copy ${missingCount} missing item${missingCount === 1 ? '' : 's'}`;

    const nut = recipe.nutrition || {};
    const nutItems = [
      ['Calories', `${nut.calories ?? 0} kcal`],
      ['Protein', `${nut.protein_g ?? 0} g`],
      ['Carbs', `${nut.carbs_g ?? 0} g`],
      ['Fat', `${nut.fat_g ?? 0} g`],
      ['Fiber', `${nut.fiber_g ?? 0} g`],
      ['Servings', String(state.cookServings)],
    ];
    $('cook-nutrition-grid').replaceChildren(
      ...nutItems.map(([k, v]) =>
        el('div', { className: 'nut-cell' }, [el('dt', { text: k }), el('dd', { text: v })])
      )
    );

    const subs = recipe.substitutions || [];
    if (subs.length > 0) {
      $('cook-subs-box').classList.remove('hidden');
      $('cook-subs-list').replaceChildren(...subs.map((s) => el('li', { text: s })));
    } else {
      $('cook-subs-box').classList.add('hidden');
    }

    const steps = recipe.instructions || [];
    const doneCount = state.cookDoneSteps.size;
    $('cook-progress-text').textContent = `${doneCount} of ${steps.length} done`;
    $('cook-progress-fill').style.width = `${steps.length ? Math.round((doneCount / steps.length) * 100) : 0}%`;

    $('cook-steps-list').replaceChildren(
      ...steps.map((text, idx) => {
        const done = state.cookDoneSteps.has(idx);
        const current = idx === state.cookCurrentStep && !done;
        return el(
          'li',
          {
            className: `step-card${done ? ' is-done' : current ? ' is-current' : ''}`,
            onClick: () => {
              state.cookCurrentStep = idx;
              if (state.cookDoneSteps.has(idx)) state.cookDoneSteps.delete(idx);
              else state.cookDoneSteps.add(idx);
              renderCookModeBody();
              configureTimerForCurrentStep();
            },
          },
          [
            el('span', { className: 'step-num', text: done ? '✓' : String(idx + 1) }),
            el('p', { className: 'step-text', text }),
          ]
        );
      })
    );

    if (recipe.chef_tip) {
      $('cook-tip-box').classList.remove('hidden');
      $('cook-tip-text').textContent = recipe.chef_tip;
    } else {
      $('cook-tip-box').classList.add('hidden');
    }

    $('cook-prev-step-btn').disabled = state.cookCurrentStep <= 0;
    $('cook-next-step-btn').textContent =
      state.cookCurrentStep >= steps.length - 1 ? 'Finish cooking' : 'Mark done & next';
  }

  // ---------------------------------------------------------------------------
  // Event Binding & Boot
  // ---------------------------------------------------------------------------

  function bindEvents() {
    $('theme-toggle').addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });

    $('header-find-btn').addEventListener('click', () => {
      if (state.ingredients.length > 0) generateRecipes(false);
      else $('pantry-studio').scrollIntoView({ behavior: 'smooth' });
    });

    $('hero-upload-btn').addEventListener('click', () => {
      $('pantry-studio').scrollIntoView({ behavior: 'smooth' });
      window.setTimeout(() => $('photo-input').click(), 220);
    });

    $('choose-photo-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      $('photo-input').click();
    });
    $('take-photo-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      $('camera-input').click();
    });
    $('mobile-photo-btn').addEventListener('click', () => {
      $('pantry-studio').scrollIntoView({ behavior: 'smooth' });
      $('photo-input').click();
    });

    $('dropzone').addEventListener('click', (e) => {
      if (e.target.closest('button') || state.pendingPhoto) return;
      $('photo-input').click();
    });
    $('dropzone').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!state.pendingPhoto) $('photo-input').click();
      }
    });
    $('dropzone').addEventListener('dragover', (e) => {
      e.preventDefault();
      $('dropzone').classList.add('is-dragging');
    });
    $('dropzone').addEventListener('dragleave', () => {
      $('dropzone').classList.remove('is-dragging');
    });
    $('dropzone').addEventListener('drop', (e) => {
      e.preventDefault();
      $('dropzone').classList.remove('is-dragging');
      const file = e.dataTransfer?.files?.[0];
      if (file) handleSelectedPhoto(file);
    });

    $('photo-input').addEventListener('change', (e) => {
      handleSelectedPhoto(e.target.files?.[0]);
    });
    $('camera-input').addEventListener('change', (e) => {
      handleSelectedPhoto(e.target.files?.[0]);
    });
    $('remove-photo-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      clearPendingPhoto();
    });
    $('scan-photo-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      scanPendingPhoto();
    });

    $('confirm-all-detected-btn').addEventListener('click', () => {
      let added = 0;
      for (const item of state.detected) {
        if (addIngredient(item.name, item.freshness_hint === 'use soon')) added += 1;
      }
      state.detected = [];
      renderDetectedPanel();
      showToast(`Added ${added} ingredient${added === 1 ? '' : 's'} to your pantry.`, 'success');
    });
    $('dismiss-detected-btn').addEventListener('click', () => {
      state.detected = [];
      renderDetectedPanel();
    });

    // Ingredient text input & autocomplete
    const ingInput = $('ingredient-input');
    ingInput.addEventListener('input', () => {
      state.activeAutocompleteIdx = -1;
      renderAutocomplete(ingInput.value);
    });
    ingInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const options = $('autocomplete-list').querySelectorAll('.autocomplete-option');
        if (state.activeAutocompleteIdx >= 0 && options[state.activeAutocompleteIdx]) {
          options[state.activeAutocompleteIdx].dispatchEvent(new MouseEvent('mousedown'));
          return;
        }
        const parts = ingInput.value.split(',').map((s) => s.trim()).filter(Boolean);
        for (const p of parts) addIngredient(p);
        ingInput.value = '';
        renderAutocomplete('');
      } else if (e.key === 'ArrowDown') {
        const options = $('autocomplete-list').querySelectorAll('.autocomplete-option');
        if (options.length === 0) return;
        e.preventDefault();
        state.activeAutocompleteIdx = (state.activeAutocompleteIdx + 1) % options.length;
        renderAutocomplete(ingInput.value);
      } else if (e.key === 'Escape') {
        renderAutocomplete('');
      }
    });
    ingInput.addEventListener('blur', () => {
      window.setTimeout(() => renderAutocomplete(''), 150);
    });

    $('add-ingredient-btn').addEventListener('click', () => {
      const parts = ingInput.value.split(',').map((s) => s.trim()).filter(Boolean);
      if (parts.length === 0) {
        ingInput.focus();
        return;
      }
      for (const p of parts) addIngredient(p);
      ingInput.value = '';
      renderAutocomplete('');
    });

    $('clear-ingredients-btn').addEventListener('click', () => {
      if (state.ingredients.length === 0) return;
      const snapshot = [...state.ingredients];
      state.ingredients = [];
      renderIngredients();
      renderQuickAdd();
      updateGenerateState();
      showToast('Cleared ingredient list.', 'default', {
        label: 'Undo',
        onClick: () => {
          state.ingredients = snapshot;
          renderIngredients();
          renderQuickAdd();
          updateGenerateState();
        },
      });
    });

    // Servings & expiring switch
    $('servings-dec').addEventListener('click', () => {
      state.servings = Math.max(1, state.servings - 1);
      renderPreferences();
    });
    $('servings-inc').addEventListener('click', () => {
      state.servings = Math.min(12, state.servings + 1);
      renderPreferences();
    });
    $('expiring-toggle').addEventListener('change', (e) => {
      state.useExpiringFirst = Boolean(e.target.checked);
    });

    // Pantry Memory
    $('add-staple-btn').addEventListener('click', () => {
      const val = cleanName($('staple-input').value);
      if (!val || val.length < 2) return;
      if (!state.staples.includes(val)) {
        state.staples.push(val);
        saveStaples();
      }
      state.disabledStaples.delete(val);
      $('staple-input').value = '';
      renderStaples();
      showToast(`Saved "${val}" to pantry memory.`, 'success');
    });
    $('staple-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        $('add-staple-btn').click();
      }
    });
    $('clear-staples-btn').addEventListener('click', () => {
      if (state.staples.length === 0) return;
      const prev = [...state.staples];
      state.staples = [];
      state.disabledStaples.clear();
      saveStaples();
      renderStaples();
      showToast('Pantry memory cleared.', 'default', {
        label: 'Undo',
        onClick: () => {
          state.staples = prev;
          saveStaples();
          renderStaples();
        },
      });
    });

    // Generate & Results
    $('generate-btn').addEventListener('click', () => generateRecipes(false));
    $('mobile-generate-btn').addEventListener('click', () => generateRecipes(false));
    $('regenerate-btn').addEventListener('click', () => generateRecipes(true));
    $('retry-generate-btn').addEventListener('click', () => generateRecipes(false));
    $('recipes-error-dismiss').addEventListener('click', () => {
      $('recipes-error').classList.add('hidden');
    });
    $('sort-select').addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderRecipes();
    });
    $('copy-all-shopping-btn').addEventListener('click', () => {
      copyMissingForRecipes(filteredRecipes());
    });

    // Saved recipes
    $('clear-saved-btn').addEventListener('click', () => {
      if (state.savedRecipes.length === 0) return;
      state.savedRecipes = [];
      saveBookmarks();
      renderSavedRecipes();
      renderRecipes();
      showToast('Cleared saved recipes.');
    });

    // Cook Mode
    $('cook-close-btn').addEventListener('click', closeCookMode);
    $('cook-dialog').addEventListener('click', (e) => {
      if (e.target === $('cook-dialog')) closeCookMode();
    });
    $('cook-dialog').addEventListener('close', stopTimerInterval);
    $('cook-bookmark-btn').addEventListener('click', () => {
      if (state.activeCookRecipe) toggleBookmark(state.activeCookRecipe);
    });
    $('cook-servings-dec').addEventListener('click', () => {
      state.cookServings = Math.max(1, state.cookServings - 1);
      renderCookModeBody();
    });
    $('cook-servings-inc').addEventListener('click', () => {
      state.cookServings = Math.min(12, state.cookServings + 1);
      renderCookModeBody();
    });
    $('cook-copy-missing-btn').addEventListener('click', () => {
      if (state.activeCookRecipe) copyMissingForRecipes([state.activeCookRecipe]);
    });
    $('cook-prev-step-btn').addEventListener('click', () => {
      state.cookCurrentStep = Math.max(0, state.cookCurrentStep - 1);
      renderCookModeBody();
      configureTimerForCurrentStep();
    });
    $('cook-next-step-btn').addEventListener('click', () => {
      const steps = state.activeCookRecipe?.instructions || [];
      state.cookDoneSteps.add(state.cookCurrentStep);
      if (state.cookCurrentStep < steps.length - 1) {
        state.cookCurrentStep += 1;
        renderCookModeBody();
        configureTimerForCurrentStep();
      } else {
        renderCookModeBody();
        showToast('Enjoy your meal!', 'success');
      }
    });

    // Timer controls
    $('timer-toggle-btn').addEventListener('click', () => {
      if (state.timerRunning) {
        stopTimerInterval();
        $('timer-toggle-btn').textContent = 'Resume';
        return;
      }
      if (state.timerRemainingSec <= 0) state.timerRemainingSec = state.timerInitialSec;
      state.timerRunning = true;
      $('timer-toggle-btn').textContent = 'Pause';
      state.timerInterval = window.setInterval(() => {
        state.timerRemainingSec -= 1;
        $('timer-time').textContent = formatTimer(state.timerRemainingSec);
        if (state.timerRemainingSec <= 0) {
          stopTimerInterval();
          $('timer-toggle-btn').textContent = 'Start';
          playGentleChime();
          showToast('Step timer finished!', 'success');
        }
      }, 1000);
    });
    $('timer-reset-btn').addEventListener('click', () => {
      stopTimerInterval();
      state.timerRemainingSec = state.timerInitialSec;
      $('timer-time').textContent = formatTimer(state.timerRemainingSec);
      $('timer-toggle-btn').textContent = 'Start';
    });
  }

  function initIcons() {
    $('dropzone-icon').replaceChildren(ICONS.camera(24));
    $('mobile-photo-btn').replaceChildren(ICONS.camera(20));
    $('cook-close-btn').replaceChildren(ICONS.close(20));
  }

  function boot() {
    initTheme();
    initIcons();
    renderPreferences();
    renderQuickAdd();
    renderIngredients();
    renderStaples();
    renderSavedRecipes();
    bindEvents();
    $('upload-error-dismiss').addEventListener('click', () => {
      $('upload-error').classList.add('hidden');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
