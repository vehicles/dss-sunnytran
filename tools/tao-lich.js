// Tạo sẵn file lịch cho iPhone: node tools/tao-lich.js 2028-12-31
// iPhone chỉ mở chắc chắn file .ics có địa chỉ https thật. Web không có máy chủ để tạo file
// theo từng ghi chú, nên mỗi ngày có sẵn một file, chỉ ghi "Việc cần nhớ" chứ không chứa nội dung ghi chú.
// Đổi ngày cuối thì sửa cả ICS_LAST trong index.html.
const fs = require('fs'), path = require('path');
const last = process.argv[2] || '2028-12-31';
const dir = path.join(__dirname, '..', 'lich');
const names = { dss: 'DSS Miền Nam', tam: 'Thiên Ân Marcom' };
for (const d = new Date('2026-12-29T02:00:00Z'); d.toISOString().slice(0, 10) <= last; d.setUTCDate(d.getUTCDate() + 1)) {
  const day = d.toISOString().slice(0, 10), ymd = day.replace(/-/g, '');
  const vn = `${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
  for (const [id, name] of Object.entries(names)) {
    const alarm = t => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Việc cần nhớ', 'TRIGGER:' + t, 'END:VALARM'];
    fs.writeFileSync(path.join(dir, `${id}-${day}.ics`), [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sunny Tran//Nhac viec//VI', 'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT', `UID:${id}-${ymd}@dss-sunnytran`, 'DTSTAMP:20261229T000000Z',
      `DTSTART:${ymd}T020000Z`, `DTEND:${ymd}T023000Z`,   // 9h00 đến 9h30 giờ Việt Nam
      `SUMMARY:Việc cần nhớ ngày ${vn} - ${name}`,
      'DESCRIPTION:Mở web để xem ghi chú.', 'URL:https://vehicles.github.io/dss-sunnytran/',
      ...alarm('-P1D'), ...alarm('PT0S'),
      'END:VEVENT', 'END:VCALENDAR', '',
    ].join('\r\n'));
  }
}
