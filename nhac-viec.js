// Nhắc việc: nhận ngày trong ghi chú tiếng Việt và tạo lịch hẹn.
// Dùng chung cho index.html và lich.html.
const NhacViec = (() => {
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const compact = s => s.replace(/-/g, '');

  const make = (y, m, d) => {
    const x = new Date(y, m - 1, d);
    return x.getFullYear() === y && x.getMonth() === m - 1 && x.getDate() === d ? iso(x) : null;
  };

  // Ngày không ghi năm: lấy lần tới. Vừa qua trong 60 ngày thì không đoán, để chị tự chọn.
  function nearest(m, d, today) {
    const y = parse(today).getFullYear();
    const cur = make(y, m, d);
    if (cur && cur >= today) return cur;
    if (cur && cur >= addDays(today, -60)) return null;
    const last = make(y - 1, m, d);
    if (last && last >= addDays(today, -60)) return null;
    return make(y + 1, m, d);
  }

  const year = s => s ? (s.length === 2 ? 2000 + +s : +s) : 0;

  // Trả về { due, end? } hoặc null khi không rõ ngày. ref: ngày viết ghi chú.
  function findDay(text, ref = new Date()) {
    const t = ' ' + String(text || '').normalize('NFC').toLowerCase() + ' ';
    const today = iso(ref);
    const range = (d1, m1, d2, m2, y) => {
      const end = y ? make(y, m2, d2) : nearest(m2, d2, today);
      if (!end) return null;
      const ey = parse(end).getFullYear();
      const due = make(m1 > m2 ? ey - 1 : ey, m1, d1);
      return due && due <= end ? (due === end ? { due } : { due, end }) : null;
    };
    // Dựng bằng chuỗi: iPhone đời cũ không hiểu (?<!…) thì chỉ mất tự nhận ngày, không hỏng cả trang
    const B = '(?<![\\d/.,\\-])', E = '(?![\\d/%]|[.,]\\d)';
    const TO = '\\s*(?:-|–|—|đến|tới|và|,)\\s*(?:ngày\\s*)?';
    let m;

    // 30/12-2/1 · 15/1 đến 16/1/2027
    if ((m = t.match(new RegExp(`${B}(\\d{1,2})/(\\d{1,2})(?:/20\\d{2})?\\s*(?:-|–|—|đến|tới)\\s*(?:ngày\\s*)?(\\d{1,2})/(\\d{1,2})(?:/(20\\d{2}|\\d{2}))?${E}`)))) {
      const r = range(+m[1], +m[2], +m[3], +m[4], year(m[5]));
      if (r) return r;
    }
    // 15-16/1 · 15 đến 16/1 · 15-16 tháng 1
    if ((m = t.match(new RegExp(`${B}(\\d{1,2})${TO}(\\d{1,2})(?:/|\\s*tháng\\s*)(\\d{1,2})(?:(?:/|\\s*năm\\s*)(20\\d{2}|\\d{2}))?${E}`)))) {
      const r = range(+m[1], +m[3], +m[2], +m[3], year(m[4]));
      if (r) return r;
    }
    // 15/1 · 15/1/2027 · 15-1-2027 · 15 tháng 1 năm 2027
    const one = new RegExp(`${B}(\\d{1,2})(?:/(\\d{1,2})(?:/(20\\d{2}|\\d{2}))?|-(\\d{1,2})-(20\\d{2})|\\s*tháng\\s*(\\d{1,2})(?:\\s*(?:năm|/)\\s*(20\\d{2}))?)${E}`, 'g');
    for (const x of t.matchAll(one)) {
      if (/^24\/7$/.test(x[0]) && !/ngày\s*$/.test(t.slice(0, x.index))) continue;   // "24/7" là cả ngày lẫn đêm
      if (/(tỷ lệ|tỉ lệ)\s*$/.test(t.slice(0, x.index))) continue;
      const mo = +(x[2] || x[4] || x[6]), y = year(x[3] || x[5] || x[7]);
      const due = y ? make(y, mo, +x[1]) : nearest(mo, +x[1], today);
      if (due) return { due };
      if (make(2024, mo, +x[1])) return null;   // có ghi ngày nhưng vừa qua: hỏi lại
    }
    if (/hôm nay|tối nay|chiều nay|sáng nay|trưa nay/.test(t)) return { due: today };
    if (/ngày mai|(sáng|trưa|chiều|tối) mai(?!\p{L})/u.test(t)) return { due: addDays(today, 1) };
    if (/ngày (kia|mốt)(?!\p{L})/u.test(t)) return { due: addDays(today, 2) };

    // thứ 6 · thứ sáu tuần sau · chủ nhật này
    if ((m = t.match(/(?:[^\p{L}]thứ\s*([2-7]|hai|ba|tư|năm|sáu|bảy)(?![\p{L}\d])|chủ nhật|[^\p{L}]cn(?!\p{L}))(\s*(?:tuần\s*)?(?:sau|tới))?/u))) {
      const dow = m[1] ? ({ hai: 2, ba: 3, 'tư': 4, 'năm': 5, 'sáu': 6, 'bảy': 7 }[m[1]] || +m[1]) - 1 : 7;   // thứ Hai = 1 … Chủ nhật = 7
      const now = ref.getDay() || 7;
      const next = m[2] && /tuần|sau/.test(m[2]);
      const gap = dow - now + (next ? 7 : dow < now ? 7 : 0);
      return { due: addDays(today, gap) };
    }
    // "ngày 15" không ghi tháng: ngày 15 gần nhất sắp tới
    if ((m = t.match(/ngày\s*(\d{1,2})(?![\d/.,-]|\s*tháng)/))) {
      const d = parse(today);
      for (let i = 0; i < 3; i++) {
        const due = make(d.getFullYear(), d.getMonth() + 1, +m[1]);
        if (due && due >= today) return { due };
        d.setDate(1); d.setMonth(d.getMonth() + 1);
      }
    }
    return null;
  }

  // Dòng ICS dài quá 75 byte phải gấp, không cắt giữa một chữ có dấu
  function fold(line) {
    const enc = new TextEncoder();
    let out = '', size = 0;
    for (const ch of line) {
      const n = enc.encode(ch).length;
      if (size + n > 74) { out += '\r\n '; size = 1; }
      out += ch; size += n;
    }
    return out;
  }
  const icsText = s => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');

  // ev: { id, text, due, end?, co }. Báo 9h sáng hôm trước và 9h sáng hôm đó.
  function ics(ev) {
    const alarm = trigger => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText(ev.text), 'TRIGGER:' + trigger, 'END:VALARM'];
    return [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DSS Sunny Tran//Nhac viec//VI', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${ev.id}@dss-sunnytran`,
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''),
      'DTSTART;VALUE=DATE:' + compact(ev.due),
      'DTEND;VALUE=DATE:' + compact(addDays(ev.end || ev.due, 1)),
      'SUMMARY:' + icsText(ev.text), 'DESCRIPTION:' + icsText(ev.co), 'TRANSP:TRANSPARENT',
      ...alarm('-PT15H'), ...alarm('PT9H'),
      'END:VEVENT', 'END:VCALENDAR',
    ].map(fold).join('\r\n') + '\r\n';
  }
  const icsUrl = ev => URL.createObjectURL(new Blob([ics(ev)], { type: 'text/calendar;charset=utf-8' }));

  // Link Google không đặt được giờ báo, chỉ dùng báo mặc định 30 phút trước giờ hẹn.
  // Nên đặt hẹn 9h30 (báo 9h); trên laptop lặp 2 ngày để có thêm lần báo hôm trước.
  function googleUrl(ev, twice, now = new Date()) {
    const eve = addDays(ev.due, -1);
    const both = twice && new Date(eve + 'T09:00:00') > now;
    const day = compact(both ? eve : ev.due);
    const [, m, d] = ev.due.split('-');
    const q = new URLSearchParams({
      action: 'TEMPLATE', text: `Nhắc: ${ev.text} (ngày ${+d}/${+m})`,
      dates: `${day}T093000/${day}T100000`, ctz: 'Asia/Ho_Chi_Minh', details: ev.co,
    });
    if (both) q.set('recur', 'RRULE:FREQ=DAILY;COUNT=2');
    return 'https://calendar.google.com/calendar/render?' + q;
  }

  // Nội dung nằm sau dấu # nên không gửi lên máy chủ nào
  const pageUrl = ev => new URL('lich.html', location.href.split('#')[0]).href + '#' + encodeURIComponent(JSON.stringify(ev));

  return { findDay, ics, icsUrl, googleUrl, pageUrl, addDays };
})();
if (typeof module !== 'undefined') module.exports = NhacViec;
