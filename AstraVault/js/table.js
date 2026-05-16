/* =========================================================
   AstraVault — Dynamic Table Generator
   - Add / remove rows
   - Search across all columns
   - Filter by status
   - Sort by clicking column headers (asc/desc)
   - Export visible rows to CSV
   ========================================================= */

(function () {
  'use strict';

  const STORAGE_KEY = 'astra-table';
  const $ = (s) => document.querySelector(s);

  const seed = [
    { id: 1, name: 'Elena Marchetti', role: 'Creative Director', dept: 'Studio',    status: 'active'   },
    { id: 2, name: 'Kasper Lindqvist', role: 'Lead Engineer',     dept: 'Atelier',   status: 'active'   },
    { id: 3, name: 'Yui Tanaka',       role: 'Motion Designer',   dept: 'Studio',    status: 'pending'  },
    { id: 4, name: 'Marcus Aurel',     role: 'Type Designer',     dept: 'Editorial', status: 'inactive' },
    { id: 5, name: 'Noor Hassan',      role: 'Frontend Architect',dept: 'Atelier',   status: 'active'   },
    { id: 6, name: 'Leo Bernardini',   role: 'Brand Strategist',  dept: 'Editorial', status: 'pending'  },
  ];

  let rows = load();
  let sortKey = 'id';
  let sortDir = 1;
  let search = '';
  let statusFilter = 'all';

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (raw && raw.length) return raw;
    } catch (_) {}
    return seed.slice();
  }
  function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(rows)); }
  function nextId() { return rows.length ? Math.max(...rows.map(r => r.id)) + 1 : 1; }

  function visible() {
    let v = rows.slice();
    if (statusFilter !== 'all') v = v.filter(r => r.status === statusFilter);
    if (search) {
      const q = search.toLowerCase();
      v = v.filter(r => Object.values(r).some(val => String(val).toLowerCase().includes(q)));
    }
    v.sort((a, b) => {
      const av = a[sortKey], bv = b[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * sortDir;
      return String(av).localeCompare(String(bv)) * sortDir;
    });
    return v;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  function render() {
    const tbody = $('#tableBody');
    const items = visible();
    tbody.innerHTML = '';
    items.forEach((r, i) => {
      const tr = document.createElement('tr');
      tr.style.animationDelay = (i * 0.03) + 's';
      tr.innerHTML = `
        <td style="font-family: var(--font-mono); color: var(--text-dim);">#${String(r.id).padStart(3, '0')}</td>
        <td style="font-weight: 500;">${escapeHtml(r.name)}</td>
        <td style="color: var(--text-dim);">${escapeHtml(r.role)}</td>
        <td>${escapeHtml(r.dept)}</td>
        <td><span class="badge ${r.status}">${r.status}</span></td>
        <td>
          <button class="icon-btn danger" data-del="${r.id}" aria-label="Delete row">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
          </button>
        </td>
      `;
      tbody.appendChild(tr);
    });
    $('#rowCount').textContent = `${items.length} row${items.length === 1 ? '' : 's'}` +
      (items.length !== rows.length ? ` of ${rows.length}` : '');

    document.querySelectorAll('thead th[data-sort]').forEach(th => {
      th.classList.toggle('sorted', th.dataset.sort === sortKey);
      const arrow = th.querySelector('.sort-i');
      if (arrow) arrow.textContent = th.dataset.sort === sortKey ? (sortDir === 1 ? '↑' : '↓') : '↕';
    });
  }

  /* ---------- Events ---------- */
  $('#addForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#newName').value.trim();
    const role = $('#newRole').value.trim();
    const dept = $('#newDept').value.trim();
    const status = $('#newStatus').value;
    if (!name || !role || !dept) return;
    rows.push({ id: nextId(), name, role, dept, status });
    save(); render();
    e.target.reset();
    window.AstraToast && window.AstraToast('Row added');
  });

  $('#tableSearch').addEventListener('input', (e) => { search = e.target.value; render(); });
  $('#filterStatus').addEventListener('change', (e) => { statusFilter = e.target.value; render(); });

  document.querySelectorAll('thead th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
      const key = th.dataset.sort;
      if (sortKey === key) sortDir *= -1;
      else { sortKey = key; sortDir = 1; }
      render();
    });
  });

  $('#tableBody').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-del]');
    if (!btn) return;
    const id = parseInt(btn.dataset.del, 10);
    const tr = btn.closest('tr');
    tr.style.transition = 'opacity 0.3s, transform 0.3s';
    tr.style.opacity = '0';
    tr.style.transform = 'translateX(40px)';
    setTimeout(() => {
      rows = rows.filter(r => r.id !== id);
      save(); render();
      window.AstraToast && window.AstraToast('Row removed');
    }, 300);
  });

  $('#exportBtn').addEventListener('click', () => {
    const items = visible();
    const header = ['id', 'name', 'role', 'department', 'status'];
    const csv = [
      header.join(','),
      ...items.map(r => [r.id, r.name, r.role, r.dept, r.status]
        .map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'astravault-data.csv';
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    window.AstraToast && window.AstraToast('CSV exported');
  });

  render();
})();
