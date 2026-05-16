/* =========================================================
   AstraVault — Todo CRUD App
   - Add / edit / delete / toggle
   - Search + filter (all / active / done)
   - Persistent via localStorage
   - Confirm modal before delete
   - Progress ring + counts
   ========================================================= */

(function () {
  'use strict';

  const STORAGE_KEY = 'astra-todos';
  const $ = (s) => document.querySelector(s);

  let todos = load();
  let filter = 'all';
  let search = '';
  let pendingDelete = null;

  function load() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
    catch (_) { return []; }
  }
  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function visible() {
    return todos.filter(t => {
      if (filter === 'active' && t.done) return false;
      if (filter === 'done' && !t.done) return false;
      if (search && !t.text.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }

  function fmtDate(ts) {
    const d = new Date(ts);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function render() {
    const list = $('#todoList');
    const empty = $('#emptyState');
    const items = visible();

    list.innerHTML = '';

    if (items.length === 0) {
      empty.style.display = 'block';
      if (todos.length > 0) {
        empty.querySelector('h3').textContent = 'No matches found';
        empty.querySelector('p').textContent = 'Try a different search or filter.';
      } else {
        empty.querySelector('h3').textContent = 'The vault is quiet.';
        empty.querySelector('p').textContent = 'Add your first task above to begin.';
      }
    } else {
      empty.style.display = 'none';
      items.forEach(t => {
        const el = document.createElement('div');
        el.className = 'todo-item' + (t.done ? ' done' : '');
        el.dataset.id = t.id;
        el.innerHTML = `
          <button class="todo-check ${t.done ? 'checked' : ''}" data-toggle aria-label="Toggle">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#0a0b10" stroke-width="3"><path d="M20 6L9 17l-5-5"/></svg>
          </button>
          <div style="flex:1; min-width:0;">
            <div class="todo-text" data-text>${escapeHtml(t.text)}</div>
            <div class="todo-meta">Added ${fmtDate(t.createdAt)}${t.done ? ' · Completed' : ''}</div>
          </div>
          <div class="todo-actions">
            <button class="icon-btn" data-edit aria-label="Edit">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="icon-btn danger" data-delete aria-label="Delete">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
            </button>
          </div>
        `;
        list.appendChild(el);
      });
    }
    updateCounts();
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  function updateCounts() {
    const total = todos.length;
    const done = todos.filter(t => t.done).length;
    const active = total - done;
    $('#countAll').textContent = total;
    $('#countActive').textContent = active;
    $('#countDone').textContent = done;
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    $('#progressPct').textContent = pct;
    const circ = 2 * Math.PI * 52;
    $('#progressBar').setAttribute('stroke-dashoffset', circ - (circ * pct / 100));
  }

  /* ---------- Events ---------- */
  $('#todoForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#todoInput');
    const text = input.value.trim();
    if (!text) return;
    todos.unshift({ id: uid(), text, done: false, createdAt: Date.now() });
    save(); render();
    input.value = '';
    window.AstraToast && window.AstraToast('Task added');
  });

  $('#searchInput').addEventListener('input', (e) => {
    search = e.target.value;
    render();
  });

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      filter = btn.dataset.filter;
      render();
    });
  });

  $('#todoList').addEventListener('click', (e) => {
    const item = e.target.closest('.todo-item');
    if (!item) return;
    const id = item.dataset.id;
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    if (e.target.closest('[data-toggle]')) {
      todo.done = !todo.done;
      save(); render();
    } else if (e.target.closest('[data-delete]')) {
      pendingDelete = id;
      $('#deleteText').textContent = `"${todo.text}" will be permanently removed.`;
      window.AstraModal.open('confirmDelete');
    } else if (e.target.closest('[data-edit]')) {
      startEdit(item, todo);
    }
  });

  function startEdit(item, todo) {
    const textEl = item.querySelector('[data-text]');
    const input = document.createElement('input');
    input.className = 'input';
    input.value = todo.text;
    input.style.padding = '6px 10px';
    input.style.fontSize = '0.95rem';
    textEl.replaceWith(input);
    input.focus();
    input.select();
    const finish = (commit) => {
      const v = input.value.trim();
      if (commit && v) { todo.text = v; save(); }
      render();
    };
    input.addEventListener('blur', () => finish(true));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
      if (e.key === 'Escape') { input.value = todo.text; input.blur(); }
    });
  }

  $('#confirmDeleteBtn').addEventListener('click', () => {
    if (!pendingDelete) return;
    const item = document.querySelector(`.todo-item[data-id="${pendingDelete}"]`);
    if (item) item.classList.add('removing');
    setTimeout(() => {
      todos = todos.filter(t => t.id !== pendingDelete);
      pendingDelete = null;
      save(); render();
      window.AstraToast && window.AstraToast('Task removed');
    }, 380);
    window.AstraModal.close('confirmDelete');
  });

  $('#clearDone').addEventListener('click', () => {
    if (!todos.some(t => t.done)) return;
    todos = todos.filter(t => !t.done);
    save(); render();
    window.AstraToast && window.AstraToast('Completed cleared');
  });

  // Seed if empty (first visit)
  if (todos.length === 0) {
    todos = [
      { id: uid(), text: 'Welcome to AstraVault — click to edit me', done: false, createdAt: Date.now() },
      { id: uid(), text: 'Tick the circle to mark as complete', done: false, createdAt: Date.now() - 60000 },
      { id: uid(), text: 'Try the search and filter controls', done: true, createdAt: Date.now() - 120000 },
    ];
    save();
  }

  render();
})();
