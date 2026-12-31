// E-Invoice ገጽ።  EInvoice.mount(element)  ብለው በማንኛውም ገጽ ውስጥ ያስገቡት።
(function () {
  const { clean } = window.EInvoiceRules;
  const LABELS = {
    establishment_no: 'Establishment No *', branch_name: 'የቅርንጫፍ ስም', source_no: 'Source Number',
    city: 'ክ/ከተማ / ከተማ *', woreda: 'ወረዳ *', house_no: 'House No', phone: 'ስልክ', email: 'ኢሜይል',
    registered_name: 'የተመዘገበ ስም *', start_date: 'Start Date', end_date: 'End Date', note: 'ማስታወሻ'
  };
  const DEFAULTS = { registered_name: 'KALDIS COFFEE PRIVATE LIMITED COMPANY', email: 'einvoice@kaldisbunna.et' };
  const FILTERS = [['all', 'ሁሉም'], ['live', 'POS ያላቸው'], ['nosource', 'Source የሌላቸው'], ['closed', 'End Date ያላቸው'], ['deleted', 'የተሰረዙ']];

  function httpApi(base) {
    async function call(method, url, body) {
      let res;
      try {
        res = await fetch(base + url, { method, credentials: 'same-origin',
          headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) });
      } catch { throw { error: 'ከሰርቨሩ ጋር መገናኘት አልተቻለም። እንደገና ይሞክሩ።' }; }
      const data = await res.json().catch(() => ({ error: 'ከሰርቨሩ ያልተጠበቀ ምላሽ መጥቷል' }));
      if (!res.ok) throw data;
      return data;
    }
    return { list: () => call('GET', ''), create: r => call('POST', '', r), update: (id, r) => call('PUT', '/' + id, r),
      remove: id => call('DELETE', '/' + id), restore: id => call('POST', '/' + id + '/restore') };
  }
  function h(tag, props, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (k in n && k !== 'list') n[k] = v; else n.setAttribute(k, v);
    }
    n.append(...kids.filter(x => x != null));
    return n;
  }
  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const isClosed = r => !!r.end_date && r.end_date <= today();
  function status(r) {
    if (r.deleted_at) return ['deleted', 'የተሰረዘ'];
    if (isClosed(r) && r.source_no) return ['warn', 'End Date አለው፤ POS ግን አለ'];
    if (isClosed(r)) return ['closed', 'End Date አለው'];
    return r.source_no ? ['live', 'POS አለው'] : ['nosource', 'Source የለውም'];
  }
  const inFilter = {
    all: r => !r.deleted_at, live: r => !r.deleted_at && !!r.source_no, nosource: r => !r.deleted_at && !r.source_no,
    closed: r => !r.deleted_at && isClosed(r), deleted: r => !!r.deleted_at
  };
  const nameOf = r => r.branch_name || r.establishment_no;

  function mount(el, opts = {}) {
    const api = opts.api || httpApi(opts.apiBase || '/api/einvoice/establishments');
    let rows = [], filter = 'all', query = '';
    const tabs = h('div', { className: 'ei-tabs' });
    const body = h('tbody');
    const empty = h('p', { className: 'ei-empty' });
    const msg = h('div', { className: 'ei-msg', role: 'status', hidden: true });
    const dialog = h('dialog', { className: 'ei-dialog' });
    const search = h('input', { type: 'search', placeholder: 'በስም፣ ቁጥር፣ ወረዳ ወይም ስልክ ይፈልጉ', ariaLabel: 'ፈልግ',
      oninput: e => { query = e.target.value.trim().toLowerCase(); render(); } });
    el.classList.add('ei');
    el.replaceChildren(
      h('header', { className: 'ei-head' }, h('h1', {}, 'E-Invoice Establishments'),
        h('button', { type: 'button', className: 'ei-primary', onclick: () => openForm() }, '+ አዲስ Establishment')),
      msg, h('div', { className: 'ei-bar' }, tabs, search),
      h('div', { className: 'ei-scroll' }, h('table', {}, h('thead', {}, h('tr', {},
        ...['Establishment No', 'ቅርንጫፍ', 'አድራሻ', 'Source Number', 'ስልክ', 'ሁኔታ', ''].map(t => h('th', { scope: 'col' }, t)))), body)),
      empty, dialog);

    function say(text, bad) { msg.textContent = text; msg.className = 'ei-msg' + (bad ? ' ei-bad' : ''); msg.hidden = false; }
    async function load() {
      try { rows = await api.list(); render(); } catch (e) { say(e.error || 'መረጃውን ማምጣት አልተቻለም', true); }
    }
    function render() {
      tabs.replaceChildren(...FILTERS.map(([k, t]) => h('button', { type: 'button', ariaPressed: String(filter === k),
        onclick: () => { filter = k; render(); } }, t + ' ', h('b', {}, String(rows.filter(inFilter[k]).length)))));
      const shown = rows.filter(inFilter[filter]).filter(r => !query ||
        [r.establishment_no, r.branch_name, r.source_no, r.city, 'ወረዳ ' + r.woreda, r.house_no, r.phone, r.note].join(' ').toLowerCase().includes(query));
      body.replaceChildren(...shown.map(r => {
        const [cls, text] = status(r);
        const act = r.deleted_at
          ? [h('button', { type: 'button', onclick: () => restore(r) }, 'መልስ')]
          : [h('button', { type: 'button', ariaLabel: nameOf(r) + ' አስተካክል', onclick: () => openForm(r) }, 'አስተካክል'),
             h('button', { type: 'button', className: 'ei-del', ariaLabel: nameOf(r) + ' ሰርዝ', onclick: () => confirmDelete(r) }, 'ሰርዝ')];
        return h('tr', {}, h('td', { className: 'ei-num' }, r.establishment_no),
          h('td', {}, r.branch_name || h('span', { className: 'ei-mute' }, 'ስም አልተሞላም')),
          h('td', {}, r.city, h('small', {}, (/^\d+$/.test(r.woreda) ? 'ወረዳ ' : '') + r.woreda + (r.house_no ? ' · ' + r.house_no : ''))),
          h('td', { className: 'ei-num' }, r.source_no || '–'), h('td', { className: 'ei-num' }, r.phone || '–'),
          h('td', {}, h('span', { className: 'ei-tag ei-' + cls }, text)), h('td', { className: 'ei-act' }, ...act));
      }));
      empty.hidden = shown.length > 0;
      empty.textContent = query ? 'ከፍለጋው ጋር የሚዛመድ ቅርንጫፍ የለም።' : 'እዚህ ምንም ቅርንጫፍ የለም።';
    }
    function openForm(row) {
      const data = row || DEFAULTS, inputs = {}, errs = {};
      const fields = Object.entries(LABELS).map(([f, label]) => {
        const type = f.endsWith('_date') ? 'date' : 'text';
        inputs[f] = f === 'note' ? h('textarea', { name: f, rows: 2 }) : h('input', { name: f, type, autocomplete: 'off' });
        inputs[f].value = data[f] || '';
        errs[f] = h('span', { className: 'ei-err' });
        return h('label', { className: f === 'note' || f === 'registered_name' ? 'ei-wide' : '' }, label, inputs[f], errs[f]);
      });
      const top = h('p', { className: 'ei-err' });
      const save = h('button', { type: 'submit', className: 'ei-primary' }, 'አስቀምጥ');
      const form = h('form', { noValidate: true, onsubmit: async e => {
        e.preventDefault(); save.disabled = true; top.textContent = '';
        const r = clean(Object.fromEntries(Object.entries(inputs).map(([f, i]) => [f, i.value])));
        try {
          const s = row ? await api.update(row.id, r) : await api.create(r);
          dialog.close(); await load(); say(nameOf(s) + (row ? ' ተስተካክሏል' : ' ተመዝግቧል'));
        } catch (x) {
          for (const f in errs) { errs[f].textContent = (x.fields && x.fields[f]) || ''; inputs[f].setAttribute('aria-invalid', String(!!errs[f].textContent)); }
          top.textContent = x.error || 'ማስቀመጥ አልተቻለም';
          const first = Object.keys(errs).find(f => errs[f].textContent); if (first) inputs[first].focus();
        } finally { save.disabled = false; }
      } }, h('h2', {}, row ? nameOf(row) + ' አስተካክል' : 'አዲስ Establishment'), h('div', { className: 'ei-grid' }, ...fields), top,
        h('div', { className: 'ei-foot' }, h('button', { type: 'button', onclick: () => dialog.close() }, 'ተው'), save));
      dialog.replaceChildren(form); dialog.showModal();
    }
    function confirmDelete(r) {
      const err = h('p', { className: 'ei-err' });
      dialog.replaceChildren(h('div', {}, h('h2', {}, nameOf(r) + ' ይሰረዝ?'),
        h('p', {}, 'ከዝርዝሩ ይወጣል፤ "የተሰረዙ" ውስጥ ገብተው መመለስ ይችላሉ። በገቢዎች ሚኒስቴር ፖርታል ላይ ምንም አይቀየርም።'), err,
        h('div', { className: 'ei-foot' }, h('button', { type: 'button', onclick: () => dialog.close() }, 'ተው'),
          h('button', { type: 'button', className: 'ei-danger', onclick: async () => {
            try { await api.remove(r.id); dialog.close(); await load(); say(nameOf(r) + ' ተሰርዟል'); } catch (e) { err.textContent = e.error || 'መሰረዝ አልተቻለም'; }
          } }, 'ሰርዝ'))));
      dialog.showModal();
    }
    async function restore(r) {
      try { await api.restore(r.id); await load(); say(nameOf(r) + ' ተመልሷል'); } catch (e) { say(e.error || 'መመለስ አልተቻለም', true); }
    }
    load();
  }
  window.EInvoice = { mount };
})();
