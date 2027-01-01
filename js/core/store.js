// Lớp cất dữ liệu. Muốn bọc thành app native thì thay hai adapter này, phần còn lại giữ nguyên.
// fast (localStorage): ghi tức thì nhưng trình duyệt có thể đẩy xuống đĩa trễ, bị tắt đột ngột là mất.
// safe (IndexedDB, durability strict): ghi thẳng xuống đĩa. Lúc mở app lấy bản có rev lớn hơn.
const KEY = 'buu-coach', LINK = 'buu-coach-link', OLD = 'buu-coach-before-import';
const parse = raw => { if (!raw) return null; try { const o = JSON.parse(raw); return o && typeof o === 'object' ? o : null; } catch { return null; } };

export function makeStore(fast, safe = null) {
  const quiet = p => Promise.resolve(p).catch(() => {});
  return {
    KEY,
    async load() {
      const raw = fast.getItem(KEY), a = raw ? parse(raw) : null;
      let b = null;
      try { b = safe ? parse(await safe.get(KEY)) : null; } catch { /* không mở được IndexedDB thì dùng bản nhanh */ }
      const state = a && b ? ((b.rev || 0) > (a.rev || 0) ? b : a) : a || b;
      return state ? { state } : { state: null, broken: raw || undefined };
    },
    save(state) {
      const s = JSON.stringify(state);
      const slow = safe ? safe.set(KEY, s) : Promise.reject(new Error('không có bản an toàn'));
      try { fast.setItem(KEY, s); quiet(slow); return Promise.resolve(); } catch { return slow; }
    },
    keepOld(state) { fast.setItem(OLD, JSON.stringify(state)); },
    old() { return parse(fast.getItem(OLD)); },
    dropOld() { fast.removeItem(OLD); },
    // Địa chỉ và khoá của Sheet nằm riêng, không bao giờ vào tệp sao lưu
    async loadLink() { let a = parse(fast.getItem(LINK)); try { a ||= safe ? parse(await safe.get(LINK)) : null; } catch { /* dùng bản nhanh */ } return a; },
    saveLink(l) { const s = JSON.stringify(l); try { fast.setItem(LINK, s); } catch { /* còn bản an toàn */ } if (safe) quiet(safe.set(LINK, s)); },
    async dropLink() { fast.removeItem(LINK); if (safe) await safe.del(LINK); },
    async wipe() { for (const k of [KEY, OLD, LINK]) fast.removeItem(k); if (safe) { await safe.del(KEY); await safe.del(LINK); } },
  };
}

export function idbAdapter(factory) {
  const open = new Promise((ok, no) => { const r = factory.open('so-tap', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  open.catch(() => {});
  const run = async (mode, f) => { const db = await open; return new Promise((ok, no) => { const t = db.transaction('kv', mode, { durability: 'strict' }), q = f(t.objectStore('kv')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
  return { get: k => run('readonly', s => s.get(k)), set: (k, v) => run('readwrite', s => s.put(v, k)), del: k => run('readwrite', s => s.delete(k)) };
}
