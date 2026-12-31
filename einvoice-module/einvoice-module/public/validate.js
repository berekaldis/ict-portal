// በሰርቨሩም በገጹም የሚሠራ የመረጃ ማረጋገጫ
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EInvoiceRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const FIELDS = ['establishment_no', 'branch_name', 'source_no', 'city', 'woreda', 'house_no',
    'phone', 'email', 'registered_name', 'start_date', 'end_date', 'note'];
  function clean(input) {
    const out = {};
    for (const f of FIELDS) out[f] = String((input && input[f]) ?? '').trim();
    out.source_no = out.source_no.toUpperCase();
    return out;
  }
  function isDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const d = new Date(s + 'T00:00:00Z');
    return !isNaN(d) && d.toISOString().slice(0, 10) === s;
  }
  // r = ከ clean() የወጣ; others = የሌሎች ቅርንጫፎች ዝርዝር (የተሰረዙትን ጨምሮ)
  function check(r, others) {
    const e = {};
    if (!/^\d{8,12}$/.test(r.establishment_no)) e.establishment_no = 'ከ8 እስከ 12 አሃዝ ቁጥር ያስገቡ';
    if (!r.city) e.city = 'ክፍለ ከተማ ወይም ከተማ ያስገቡ';
    if (!r.woreda) e.woreda = 'ወረዳ ያስገቡ';
    if (!r.registered_name) e.registered_name = 'የተመዘገበውን ስም ያስገቡ';
    if (r.source_no && !/^[0-9A-F]{10}$/.test(r.source_no)) e.source_no = '10 ቁምፊ መሆን አለበት (0-9፣ A-F)';
    if (r.phone && !/^251\d{9}$/.test(r.phone)) e.phone = 'በ251 የሚጀምር 12 አሃዝ ያስገቡ';
    if (r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) e.email = 'ትክክለኛ ኢሜይል ያስገቡ';
    if (r.start_date && !isDate(r.start_date)) e.start_date = 'ትክክለኛ ቀን ያስገቡ';
    if (r.end_date && !isDate(r.end_date)) e.end_date = 'ትክክለኛ ቀን ያስገቡ';
    if (!e.start_date && !e.end_date && r.start_date && r.end_date && r.end_date < r.start_date)
      e.end_date = 'End Date ከStart Date በፊት መሆን አይችልም';
    for (const f of FIELDS) if (!e[f] && r[f].length > (f === 'note' ? 1000 : 200)) e[f] = 'ጽሑፉ በጣም ረጅም ነው';
    for (const o of others) {
      if (!e.establishment_no && o.establishment_no === r.establishment_no)
        e.establishment_no = o.deleted_at ? 'ይህ ቁጥር ከተሰረዙት ውስጥ አለ፤ ከዚያ ይመልሱት' : 'ይህ ቁጥር ቀድሞ ተመዝግቧል';
      if (!e.source_no && r.source_no && !o.deleted_at && o.source_no === r.source_no)
        e.source_no = 'ይህ Source Number የ' + (o.branch_name || o.establishment_no) + ' ነው';
    }
    return e;
  }
  return { FIELDS, clean, check };
});
