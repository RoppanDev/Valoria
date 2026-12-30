const DRAFT_PREFIX = 'valoria.liveEditor.draft.';

export function createLiveEditorSystem(systemDefinitions = []) {
  let game = null;
  let rootEl = null;
  let panelEl = null;
  let selectorEl = null;
  let configEditorEl = null;
  let recipeEditorEl = null;
  let statusEl = null;
  let activeTab = 'config';
  let selectedId = '';
  let activeSources = null;
  let applying = false;
  let draftTimer = null;
  const adapters = new Map(systemDefinitions.map((definition) => [
    definition.id,
    {
      ...definition,
      getSources: () => ({
        configText: definition.configText,
        recipeCode: definition.recipeCode,
      }),
      prepareSources: ({ configText, recipeCode }) => {
        if (configText.length > 256 * 1024 || recipeCode.length > 256 * 1024) {
          throw new Error('Config dan recipe masing-masing dibatasi 256 KiB.');
        }
        const config = JSON.parse(configText);
        if (!config || Array.isArray(config) || typeof config !== 'object') {
          throw new Error('config.json harus berisi objek JSON.');
        }
        const { recipe, helpers } = game.systems.compileAssetRecipe(recipeCode);
        return {
          system: definition.createSystem({ config, recipe, helpers }),
        };
      },
    },
  ]));
  const defaultSources = new Map(systemDefinitions.map((definition) => [
    definition.id,
    { configText: definition.configText, recipeCode: definition.recipeCode },
  ]));
  let unsubRegister = null;
  let unsubUnregister = null;

  function setStatus(message, isError = false) {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.style.color = isError ? '#fca5a5' : '#cbd5e1';
  }

  function showTab(tab) {
    activeTab = tab;
    configEditorEl.style.display = tab === 'config' ? 'block' : 'none';
    recipeEditorEl.style.display = tab === 'recipe' ? 'block' : 'none';
    rootEl.querySelectorAll('[data-editor-tab]').forEach((button) => {
      button.style.background = button.dataset.editorTab === tab ? '#2563eb' : '#334155';
    });
  }

  function refreshSelector() {
    const previous = selectedId;
    selectorEl.replaceChildren();
    adapters.forEach((adapter) => {
      const option = new Option(adapter.label, adapter.id);
      selectorEl.add(option);
    });
    if (adapters.has(previous)) {
      selectorEl.value = previous;
    } else {
      selectedId = selectorEl.options[0]?.value || '';
      selectorEl.value = selectedId;
    }
    if (selectedId) loadSelectedSources();
  }

  function persistDraft() {
    if (!selectedId) return;
    const id = selectedId;
    const draft = { configText: configEditorEl.value, recipeCode: recipeEditorEl.value };
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      try {
        localStorage.setItem(
          `${DRAFT_PREFIX}${id}`,
          JSON.stringify(draft)
        );
        setStatus('Draft lokal tersimpan.');
      } catch (error) {
        setStatus(`Gagal menyimpan draft lokal: ${error.message}`, true);
      }
    }, 350);
  }

  function loadSelectedSources() {
    const adapter = adapters.get(selectedId);
    if (!adapter) return;
    activeSources = defaultSources.get(selectedId) || adapter.getSources();
    let draft = null;
    let draftError = null;
    try {
      const stored = localStorage.getItem(`${DRAFT_PREFIX}${selectedId}`);
      if (stored) {
        draft = JSON.parse(stored);
        if (typeof draft?.configText !== 'string' || typeof draft?.recipeCode !== 'string') {
          throw new Error('Format draft tidak sesuai.');
        }
      }
    } catch (error) {
      draftError = error;
    }
    configEditorEl.value = draft?.configText ?? activeSources.configText;
    recipeEditorEl.value = draft?.recipeCode ?? activeSources.recipeCode;
    if (draftError) setStatus(`Draft lokal tidak dapat dibaca: ${draftError.message}`, true);
    else setStatus(draft ? 'Draft lokal dimuat; belum diterapkan.' : 'Sumber bawaan dimuat.');
  }

  async function saveSources(id, sources) {
    const response = await fetch('/__valoria/live-editor/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ systemId: id, ...sources }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || `Penyimpanan gagal (${response.status}).`);
  }

  async function applySources() {
    const adapter = adapters.get(selectedId);
    if (!adapter) throw new Error('Sistem visual belum terdaftar.');
    clearTimeout(draftTimer);
    const sources = {
      configText: configEditorEl.value,
      recipeCode: recipeEditorEl.value,
    };
    const compileStarted = performance.now();
    const prepared = adapter.prepareSources(sources);
    const compileMs = Math.round(performance.now() - compileStarted);
    const staged = await game.systems.prepareReplacement(selectedId, prepared.system);
    try {
      await saveSources(selectedId, sources);
    } catch (saveError) {
      try {
        staged.dispose();
      } catch (disposeError) {
        throw new AggregateError([saveError, disposeError], 'Simpan gagal dan resource stage tidak dapat dibersihkan.');
      }
      throw saveError;
    }
    staged.commit();
    try {
      localStorage.removeItem(`${DRAFT_PREFIX}${selectedId}`);
    } catch (error) {
      setStatus(`Perubahan diterapkan dan disimpan; draft lokal gagal dibersihkan: ${error.message}`, true);
      return;
    }
    setStatus(`Berhasil diterapkan dan disimpan. ${compileMs} ms; ${staged.stats.meshes} mesh; ${staged.stats.triangles} segitiga.`);
  }

  function createDownload(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function installUi(uiLayer) {
    rootEl = document.createElement('div');
    rootEl.innerHTML = `
      <button data-editor-open style="position:fixed;left:10px;top:10px;z-index:31;padding:8px 12px;border:1px solid #475569;border-radius:8px;background:#1e293b;color:#f8fafc;cursor:pointer;">Editor Aset (F8)</button>
      <section data-editor-panel style="display:none;position:fixed;right:0;top:0;bottom:0;z-index:30;width:min(460px,96vw);padding:14px;background:rgba(15,23,42,.97);border-left:1px solid #475569;color:#f8fafc;font:13px system-ui;box-shadow:-12px 0 32px rgba(0,0,0,.4);">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <strong style="font-size:15px;">Editor Aset Live</strong>
          <button data-editor-close style="padding:5px 9px;border:0;border-radius:6px;background:#334155;color:#fff;cursor:pointer;">Tutup (Esc)</button>
        </div>
        <label style="display:block;margin-bottom:10px;">Sistem aset
          <select data-editor-system style="display:block;width:100%;margin-top:4px;padding:7px;border-radius:6px;"></select>
        </label>
        <div style="display:flex;gap:6px;margin-bottom:6px;">
          <button data-editor-tab="config" style="padding:6px 10px;border:0;border-radius:5px;background:#2563eb;color:#fff;">config.json</button>
          <button data-editor-tab="recipe" style="padding:6px 10px;border:0;border-radius:5px;background:#334155;color:#fff;">recipe.js</button>
        </div>
        <textarea data-editor-config spellcheck="false" style="display:block;width:100%;height:calc(100% - 190px);resize:vertical;padding:10px;border:1px solid #475569;border-radius:6px;background:#020617;color:#e2e8f0;font:12px/1.5 ui-monospace,monospace;"></textarea>
        <textarea data-editor-recipe spellcheck="false" style="display:none;width:100%;height:calc(100% - 190px);resize:vertical;padding:10px;border:1px solid #475569;border-radius:6px;background:#020617;color:#e2e8f0;font:12px/1.5 ui-monospace,monospace;"></textarea>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
          <button data-editor-apply style="padding:7px 10px;border:0;border-radius:6px;background:#16a34a;color:#fff;cursor:pointer;">Apply (Ctrl+Enter)</button>
          <button data-editor-reset style="padding:7px 10px;border:0;border-radius:6px;background:#475569;color:#fff;cursor:pointer;">Reset</button>
          <button data-editor-copy style="padding:7px 10px;border:0;border-radius:6px;background:#334155;color:#fff;cursor:pointer;">Copy tab</button>
          <button data-editor-download style="padding:7px 10px;border:0;border-radius:6px;background:#334155;color:#fff;cursor:pointer;">Download tab</button>
        </div>
        <div data-editor-status role="status" style="min-height:32px;margin-top:8px;color:#cbd5e1;white-space:pre-wrap;"></div>
      </section>
    `;
    uiLayer.appendChild(rootEl);
    panelEl = rootEl.querySelector('[data-editor-panel]');
    selectorEl = rootEl.querySelector('[data-editor-system]');
    configEditorEl = rootEl.querySelector('[data-editor-config]');
    recipeEditorEl = rootEl.querySelector('[data-editor-recipe]');
    statusEl = rootEl.querySelector('[data-editor-status]');

    rootEl.querySelector('[data-editor-open]').addEventListener('click', () => {
      panelEl.style.display = 'block';
    });
    rootEl.querySelector('[data-editor-close]').addEventListener('click', () => {
      panelEl.style.display = 'none';
    });
    selectorEl.addEventListener('change', () => {
      selectedId = selectorEl.value;
      loadSelectedSources();
    });
    rootEl.querySelectorAll('[data-editor-tab]').forEach((button) => {
      button.addEventListener('click', () => showTab(button.dataset.editorTab));
    });
    [configEditorEl, recipeEditorEl].forEach((editor) => editor.addEventListener('input', persistDraft));
    const applyButton = rootEl.querySelector('[data-editor-apply]');
    applyButton.addEventListener('click', async () => {
      if (applying) return;
      applying = true;
      applyButton.disabled = true;
      setStatus('Menyiapkan perubahan...');
      try {
        await applySources();
      } catch (error) {
        setStatus(error.message, true);
      } finally {
        applying = false;
        applyButton.disabled = false;
      }
    });
    rootEl.querySelector('[data-editor-reset]').addEventListener('click', () => {
      activeSources = defaultSources.get(selectedId);
      if (!activeSources) return;
      configEditorEl.value = activeSources.configText;
      recipeEditorEl.value = activeSources.recipeCode;
      rootEl.querySelector('[data-editor-apply]').click();
    });
    rootEl.querySelector('[data-editor-copy]').addEventListener('click', async () => {
      const content = activeTab === 'config' ? configEditorEl.value : recipeEditorEl.value;
      try {
        await navigator.clipboard.writeText(content);
        setStatus('Tab disalin ke clipboard.');
      } catch (error) {
        setStatus(`Gagal menyalin: ${error.message}`, true);
      }
    });
    rootEl.querySelector('[data-editor-download]').addEventListener('click', () => {
      const isConfig = activeTab === 'config';
      createDownload(
        `${selectedId}.${isConfig ? 'config.json' : 'recipe.js'}`,
        isConfig ? configEditorEl.value : recipeEditorEl.value,
        isConfig ? 'application/json' : 'text/javascript'
      );
    });
  }

  function onKeyDown(event) {
    if (event.key === 'F8') {
      event.preventDefault();
      panelEl.style.display = panelEl.style.display === 'none' ? 'block' : 'none';
    } else if (event.key === 'Escape' && panelEl.style.display !== 'none') {
      panelEl.style.display = 'none';
    } else if (event.ctrlKey && event.key === 'Enter' && panelEl.style.display !== 'none') {
      event.preventDefault();
      rootEl.querySelector('[data-editor-apply]').click();
    }
  }

  return {
    name: 'liveEditor',

    init(gameContext) {
      game = gameContext;
      installUi(document.getElementById('ui-layer') || document.body);
      unsubRegister = game.events.on('liveEditor:register', (adapter) => {
        if (!adapter || typeof adapter.id !== 'string' || typeof adapter.getSources !== 'function' || typeof adapter.prepareSources !== 'function') {
          throw new Error('Adapter editor live harus menyediakan id, getSources(), dan prepareSources().');
        }
        adapters.set(adapter.id, adapter);
        refreshSelector();
      });
      unsubUnregister = game.events.on('liveEditor:unregister', (id) => {
        adapters.delete(id);
        refreshSelector();
      });
      window.addEventListener('keydown', onKeyDown);
      refreshSelector();
    },

    update() {},

    dispose() {
      clearTimeout(draftTimer);
      if (unsubRegister) unsubRegister();
      if (unsubUnregister) unsubUnregister();
      window.removeEventListener('keydown', onKeyDown);
      if (rootEl && rootEl.parentNode) rootEl.parentNode.removeChild(rootEl);
      adapters.clear();
      rootEl = null;
      game = null;
    },
  };
}
