// Ghép dữ liệu thành trang HTML.
import { gon } from './doc-chu.mjs';
import { xep } from './chu-to.mjs';
import { chuKiet } from './chu-kiet.mjs';

export const E = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cat = (s, n) => s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, '') + '…';
const doan = s => s ? s.split('\n').map(x => `<p>${E(x)}</p>`).join('') : '';
const NGOAI = ' target="_blank" rel="noopener"';

/* ---------- Phim quay thật ----------
   Mỗi đoạn có bản ngang và bản dọc trong giao-dien/phim. x, y: điểm giữ lại khi màn hình cắt bớt hình (0 tới 1). y2: cuộn tới đâu thì khung nhìn nghiêng dần từ y sang y2. sang, dam: độ sáng, độ đậm màu. phong: phóng sẵn bao nhiêu. tieng: tiếng nền trong giao-dien/tieng, bao: tiếng báo kêu một lần lúc tới. loa: nhạc nghe bị nghẹt lại (số càng nhỏ càng nghẹt), như đang ngồi trong khoang. */
export const PHIM = {
  'thanh-pho': { tieng: 'pho-dem', sang: 1.95, dam: 1.1 },
  'may-bay': { tieng: 'may-bay', loa: 1500, bao: 'bing', x: .3, y: .5, sang: 1, dam: 1.1, phong: 1.2 },
  'tau': { tieng: 'tau', y: .5, sang: .82, dam: .9 },
  'duong-ray': { tieng: 'ray', x: .5, y: .58, sang: 1.3, dam: .6, phong: 1.12 },
  'xe': { tieng: 'xe', sang: 1.5, dam: .95 },
  'metro': { tieng: 'metro', sang: .8, dam: .95 },
  'ham': { tieng: 'xe-may', loa: 5200, x: .5, y: .45, sang: 1.12, dam: 1 },
  'ga': { tieng: 'ga', x: .3, y: .5, sang: 1.35, dam: .9 },
  'giai': { tieng: 'pho-dem', sang: 1.3, dam: 1 },
  'binh-minh': { tieng: 'chim', x: .6, y: .5, sang: 1.05, dam: 1.05, tinh: 1 },
  // Thành phố nhiều góc, nằm giữa các trạm
  'nguoc-len': { tieng: 'pho', x: .5, y: .5, sang: .54, dam: .85 }, // đứng dưới phố ngước lên cao ốc
  'nga-tu': { tieng: 'pho', y: .16, y2: .62, sang: 1.7, dam: 1.05 }, // từ trên cao nhìn xuống ngã tư
  'mat-kinh': { tieng: 'pho-dem', sang: 1.55, dam: 1 }, // bay ngang sát mặt kính tòa nhà
  'dai-lo': { tieng: 'pho', y: .72, y2: .3, sang: 2, dam: 1.05 }, // nhìn thẳng xuống dòng xe
  'cao-oc': { tieng: 'pho-dem', y: .8, y2: .34, sang: 1.25, dam: 1.05 }, // từ ngoài bay vào, ngẩng dần lên đỉnh tháp
};
/* Chuyến đi của từng dự án, theo thứ tự. vao: máy quay đi từ đoạn trước sang thế nào (lao: lao tới, ngang: lia ngang, roi: chúc xuống, nguoc: ngẩng lên, vom: đi xuyên vòm hầm, cua: chui qua ô cửa máy bay).
   di: biển và tên đi tới kiểu gì (bay: trồi lên từ dưới, ngang: chạy ngang theo tàu, toi: lao tới theo đường). goi: những cách gọi hiểu được ở dòng "Cảnh:". */
export const CHANG = [
  { phim: 'may-bay', vao: 'cua', di: 'bay', goi: 'maybay baytroi bautroi' },
  { phim: 'tau', vao: 'ngang', di: 'ngang', goi: 'tau taudien xelua' },
  { phim: 'duong-ray', vao: 'vom', di: 'toi', goi: 'duongray ray buonglai' },
  { phim: 'xe', vao: 'lao', di: 'toi', goi: 'xe xeco oto duongpho xemay' },
  { phim: 'metro', vao: 'ngang', di: 'ngang', goi: 'metro taungam' },
];
// Cảnh thành phố bay qua ngay trước dự án thứ 1, 2, 3, 4. vao: đi vào cảnh này, ra: đi từ cảnh này tới trạm sau.
const QUA = [
  { phim: 'nguoc-len', vao: 'lao', ra: 'nguoc' },
  { phim: 'nga-tu', vao: 'roi', ra: 'roi' },
  { phim: 'mat-kinh', vao: 'ngang', ra: 'vom' },
  { phim: 'dai-lo', vao: 'nguoc', ra: 'lao' },
];
/* Nhạc nền, bài đầu là bài mặc định. file: tên trong giao-dien/tieng. dau, cuoi (giây): vòng lặp, "dau" là chỗ bass rơi. */
const NHAC = [
  { ten: 'Need for Speed', file: 'nhac-1', dau: 3.4286, cuoi: 58.2858 },
  { ten: 'Vampires in the City', file: 'nhac-2', dau: 8, cuoi: 59.2 },
  { ten: 'Arab Nights', file: 'nhac-3', dau: 6, cuoi: 69.9999 },
];
const QUA_GIAI = { phim: 'cao-oc', vao: 'vom', ra: 'ngang' }; // ra khỏi hầm giải thưởng, trước nhà ga
const nen = p => `<picture class="nen"><source media="(max-aspect-ratio:1/1)" srcset="phim/${p}-doc.webp"><img src="phim/${p}.webp" alt="" loading="lazy" decoding="async"></picture>`;
const caoDong = s => /[\u00c0-\u1ef9]/.test(s.normalize('NFC')) ? ';--lh:1.12' : ''; // chữ có dấu cần dòng thưa hơn để dấu không chạm nhau
// Tên lớn: trang vẽ lại bằng WebGL, đã ngắt dòng sẵn cho màn ngang (data-n) và màn dọc (data-d)
const toLon = (ten, the, n, d, kn = 4.6, kd = 1.3) => { const N = xep(ten, kn, n), D = xep(ten, kd, d, true); return `<${the} class="tieu" data-n="${E(N.dong.join('|'))}" data-d="${E(D.dong.join('|'))}" style="--rn:${xep(ten, 9, 1).rong}${caoDong(ten)}">${E(ten)}</${the}>`; };

// Tên vẽ riêng cho chữ Kiệt; tên khác thì dùng chữ thường của trang
const NG = { x: [100, 640, 712, 890, 960, 1370, 1442, 1985], y0: 470, y1: 1040, s: 176, n: 128, mu: [318, 436, 112], cham: [1156, 1118, 50], hop: [100, 318, 1885, 850] };
const DO = { x: [98, 350, 380, 474, 504, 722, 752, 1004], y0: 560, y1: 1560, s: 94, n: 90, mu: [430, 522, 74], cham: [611, 1650, 38], hop: [98, 430, 906, 1258] };
function chuKhoet(tt) {
  const cuoi = tt.ten.trim().split(/\s+/).at(-1); if (gon(cuoi) !== 'kiet') return `<p class="khoet chu-thuong" data-chu="${E(cuoi)}" aria-hidden="true" style="--rn:${xep(cuoi, 9, 1).rong}">${E(cuoi)}</p>`;
  const ve = (b, cls) => { const c = chuKiet(b), [x, y, w, h] = b.hop, p = ['K', 'I', 'E', 'T'].map(k => c[k] + (k === 'E' ? c.M : '')).join(''), o = b.cham, tron = `M${o[0] - o[2]} ${o[1]}a${o[2]} ${o[2]} 0 1 0 ${2 * o[2]} 0a${o[2]} ${o[2]} 0 1 0 ${-2 * o[2]} 0Z`;
    return `<svg class="khoet ${cls}" viewBox="${b.hop.join(' ')}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-i="${b.x[2]},${b.y0},${b.x[3]},${b.y1}"><clipPath id="k-${cls}"><path d="${p}${tron}"/></clipPath><image href="phim/thanh-pho${cls === 'doc' ? '-doc' : ''}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#k-${cls})"/></svg>`; };
  return ve(NG, 'ngang') + ve(DO, 'doc');
}
const chang = (loai, id, phim, vao, dai, trong, them = '') => `<section class="chang ${loai}" id="${id}" data-phim="${phim}" data-vao="${vao}" style="--dai:${dai}"${them}>${loai === 'dau' ? '' : nen(phim)}<div class="san">${trong}</div></section>`;
const manQua = q => chang('qua', `qua-${q.phim}`, q.phim, q.vao, 1.3, '', ' aria-hidden="true"');
const manDau = tt => chang('dau', 'dau', 'thanh-pho', '', 2.1, `<h1 class="an">${E(tt.ten)}</h1>${chuKhoet(tt)}<p class="loi">${E(tt.gioiThieu).replace(/\n/g, '<br>')}</p>`);

function motDong(d) {
  if (d.motcau) return d.motcau;
  const s = (d.mota || '').split('\n')[0]; if (!s) return '';
  const c = s.split(/(?<=[.!?])\s/)[0]; return cat(c, 90);
}

// Biển quảng cáo của dự án: ảnh trong dòng "Ảnh:", không có thì ảnh chụp trang web, không có nữa thì trang tự vẽ biển chữ
function manDuAn(d, i) {
  const c = CHANG.find(x => x.phim === d.canh), b = d.anh?.[0] || d.anhWeb;
  const hinh = b ? `<img src="${b.duong || `anh/${b.ban.at(-1).ten}`}" width="${b.w}" height="${b.h}" alt="" loading="lazy" decoding="async">` : '';
  const bien = d.link ? `<a class="bien" href="${E(d.link)}"${NGOAI} tabindex="-1" aria-hidden="true">${hinh}</a>` : `<div class="bien" aria-hidden="true">${hinh}</div>`;
  return (QUA[i] ? manQua(QUA[i]) + '\n' : '') + chang('du-an', d.id, c.phim, c.phim === 'may-bay' ? 'cua' : QUA[i]?.ra || c.vao, 1.95, `${i ? '' : '<i class="neo" id="du-an"></i>'}${toLon(d.tenNgan || d.ten, 'h2', 2, 3)}${bien}<div class="ghi"><p>${E(motDong(d))}</p><div class="hang">${d.link ? `<a class="nut" href="${E(d.link)}"${NGOAI} aria-label="Mở web ${E(d.ten)}">Mở web</a>` : ''}<button type="button" class="nut phu can-js" data-mo="ct-${d.id}" aria-label="Chi tiết về ${E(d.ten)}">Chi tiết</button></div></div>`, ` data-di="${c.di}" data-ben="${i % 2 ? 'phai' : 'trai'}"`);
}

function chiTiet(d) {
  const h = [['Mình làm', d.vaitro], ['Dùng', d.congnghe], ['Năm', d.ngay?.chu], ['Tình trạng', d.trangthai]].filter(x => x[1]);
  const nut = [d.link && `<a class="nut" href="${E(d.link)}"${NGOAI}>Mở web</a>`, d.ma && `<a class="nut phu" href="${E(d.ma)}"${NGOAI}>Mã nguồn</a>`].filter(Boolean).join('');
  return `<dialog class="to-ro" id="ct-${d.id}" aria-label="${E(d.ten)}"><button type="button" class="dong-lai">Đóng</button><h3>${E(d.ten)}</h3>${doan(d.mota)}${h.length ? `<dl>${h.map(([a, b]) => `<dt>${a}</dt><dd>${E(b).replace(/\n/g, '<br>')}</dd>`).join('')}</dl>` : ''}${nut ? `<div class="hang">${nut}</div>` : ''}${d.anh?.length ? `<div class="anh">${d.anh.map((a, i) => anh(a, '560px', `Ảnh ${i + 1} của ${d.ten}`)).join('')}</div>` : ''}</dialog>`;
}
const anh = (a, sizes, alt) => `<img src="anh/${a.ban[Math.min(1, a.ban.length - 1)].ten}" srcset="${a.ban.map(b => `anh/${b.ten} ${b.w}w`).join(', ')}" sizes="${sizes}" width="${a.w}" height="${a.h}" alt="${E(alt)}" loading="lazy" decoding="async">`;
const nutAnh = (g, a, sizes) => `<button type="button" class="xem" data-lon="anh/${a.ban.at(-1).ten}" data-ten="${E(g.ten)}" data-i="${g.i}" aria-label="Phóng to ảnh ${E(g.ten)}">${anh(a, sizes, `Chứng nhận ${g.ten}`)}</button>`;
const tenGiai = s => /^(nhất|nhì|ba|tư|khuyến khích|đặc biệt|triển vọng)$/i.test(s.trim()) ? `Giải ${s.trim().toLowerCase()}` : s;
const hangGiai = g => g.giai && gon(g.giai) !== gon(g.ten) ? tenGiai(g.giai.trim()) : '';
// Hạng nhất, nhì, ba mang màu vàng, bạc, đồng
const kim = s => { const g = gon(s); return /nhat|vang|quanquan|dacbiet|vodich|top1$/.test(g) ? 'vang' : /nhi$|nhi[^e]|bac|aquan|top2$/.test(g) ? 'bac' : /giaiba|dong|top3$|^ba$/.test(g) ? 'dong' : 'sang'; };

function manGiai(giai) {
  const chinh = giai.filter(g => g.chinh), n = chinh.length; if (!n) return '';
  const namChung = new Set(chinh.map(g => g.ngay?.chu || '')).size === 1 ? chinh[0].ngay?.chu : ''; // cùng một năm thì chỉ ghi năm một lần
  const ghiChu = g => [g.donvi, !namChung && g.ngay?.chu].filter(Boolean).join(', ');
  return chang('giai', 'giai-thuong', 'ham', 'vom', +(n * .95 + .75).toFixed(2), `<h2 class="nhan">Giải thưởng${namChung ? ` <span>${E(namChung)}</span>` : ''}</h2>${n > 1 ? `<div class="cham-giai" aria-hidden="true">${'<i></i>'.repeat(n)}</div>` : ''}<ul>${chinh.map((g, i) => { g.i = i; return `<li id="${g.id}">${hangGiai(g) ? `<p class="bac" data-kim="${kim(hangGiai(g))}">${E(hangGiai(g))}</p>${toLon(g.ten, 'h3', 3, 4, g.anh?.length ? 2.6 : 5.4, 1.9)}` : toLon(g.ten, 'h3', 3, 5, 2.6, .95)}${ghiChu(g) ? `<p>${E(ghiChu(g))}</p>` : ''}${g.anh?.length ? nutAnh(g, g.anh[0], '(max-aspect-ratio:1/1) 80vw, 42vw') : ''}</li>`; }).join('')}</ul>`);
}
const hangDs = x => `<li class="dong" id="${x.id}"><p class="to">${x.anh?.length ? `<button type="button" class="xem" data-lon="anh/${x.anh[0].ban.at(-1).ten}" data-ten="${E(x.ten)}">${E(x.ten)}</button>` : x.link ? `<a href="${E(x.link)}"${NGOAI}>${E(x.ten)}</a>` : E(x.ten)}</p><p class="nam">${E([x.giai && tenGiai(x.giai), x.ngay?.chu].filter(Boolean).join(', '))}</p>${x.moTaNgan ? `<p class="them">${E(x.moTaNgan)}</p>` : ''}</li>`;
// Dự án trong danh sách: bấm vào tên hay ảnh thì mở chi tiết
const hangDuAn = d => `<li class="dong du" id="${d.id}"><p class="to"><button type="button" class="can-js" data-mo="ct-${d.id}">${E(d.ten)}</button><noscript>${E(d.ten)}</noscript></p>${d.anh?.length ? `<button type="button" class="nho can-js" data-mo="ct-${d.id}" tabindex="-1" aria-hidden="true">${anh(d.anh[0], '260px', '')}</button>` : ''}${d.moTaNgan ? `<p class="them">${E(d.moTaNgan)}</p>` : ''}</li>`;
// Bảng lật như ở nhà ga: mỗi chữ một ô. Người dùng trình đọc màn hình nghe chữ thường, không nghe từng ô.
function bangGa(ds) {
  const o = v => `<li><span class="an">${E(v)}</span><span class="la" aria-hidden="true" style="--n:${[...v].length}">${v.split(' ').map(t => `<span>${[...t].map(c => `<i>${E(c)}</i>`).join('')}</span>`).join('')}</span></li>`;
  return `<div class="ga">${ds.map(k => `<div><h3>${E(k.ten)}</h3><ul>${k.gi.map(v => o(v.normalize('NFC'))).join('')}</ul></div>`).join('')}</div>`;
}
const phan = (id, ten, trong) => trong ? `<section class="phan" id="${id}"><h2>${ten}</h2>${trong}</section>` : '';

export function dungTrang({ tt, duAn, giai, thi, viec, kyNang, phienBan }) {
  const lon = duAn.filter(d => d.canh), nho = duAn.filter(d => !d.canh), phu = giai.filter(g => !g.chinh);
  const menu = [duAn.length && ['du-an', 'Dự án'], giai.length && ['giai-thuong', 'Giải thưởng'], kyNang.length && ['ky-nang', 'Kỹ năng', 1], tt.lienHe.length && ['lien-he', 'Liên hệ']].filter(Boolean);
  const moTa = cat(`${tt.ten}. ${tt.gioiThieu.replace(/\n/g, ' ')}${duAn.length ? ` Dự án: ${duAn.slice(0, 5).map(d => d.tenNgan || d.ten).join(', ')}.` : ''}`, 200);
  const goc = tt.tenmien, thu = tt.lienHe.find(l => l.ten === 'Email'), so = tt.lienHe.find(l => l.ten === 'Điện thoại'), zalo = tt.lienHe.find(l => l.ten === 'Zalo'), khac = tt.lienHe.filter(l => ![thu, so, zalo].includes(l));
  const sau = [
    phan(lon.length ? 'du-an-khac' : 'du-an', lon.length ? 'Dự án khác' : 'Dự án', nho.length && `<ul>${nho.map(hangDuAn).join('')}</ul>`),
    phan('giai-khac', 'Giải khác', phu.length && `<ul>${phu.map(hangDs).join('')}</ul>`),
    phan('cuoc-thi', 'Cuộc thi', thi.length && `<ul>${thi.map(hangDs).join('')}</ul>`),
    phan('kinh-nghiem', 'Kinh nghiệm', viec.length && `<ul>${viec.map(hangDs).join('')}</ul>`),
  ].join('');
  const man = [
    manDau(tt), ...lon.map(manDuAn), manGiai(giai),
    giai.some(g => g.chinh) && kyNang.length && manQua(QUA_GIAI),
    kyNang.length ? chang('ky-nang', 'ky-nang', 'ga', giai.some(g => g.chinh) ? QUA_GIAI.ra : 'lao', 1.8, `<h2 class="an">Kỹ năng</h2>${bangGa(kyNang)}`) : '',
    sau && chang('khac', 'khac', 'giai', 'roi', 1, sau),
    chang('cuoi', 'lien-he', 'binh-minh', 'nguoc', 1.7, `<h2 class="an">Liên hệ</h2><div class="lien">${thu ? `<a class="thu" href="${E(thu.url)}" style="--rn:${xep(thu.chu, 9, 1).rong}">${E(thu.chu)}</a>` : `<p class="thu" style="--rn:${xep(tt.ten, 9, 1).rong}">${E(tt.ten)}</p>`}${so ? `<a class="so" href="${E(so.url)}" aria-label="Gọi ${E(so.chu)}">${E(so.chu)}</a>` : ''}${zalo || khac.length ? `<p class="noi">${zalo ? `<a class="nut" href="${E(zalo.url)}"${NGOAI}>Nhắn Zalo</a>` : ''}${khac.map(l => `<a href="${E(l.url)}"${NGOAI}>${E(l.ten)}</a>`).join('')}</p>` : ''}</div>`),
  ].filter(Boolean).join('\n');
  const dung = Object.fromEntries(Object.entries(PHIM).filter(([k]) => man.includes(`data-phim="${k}"`)));
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<title>${E(tt.ten)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="${E(moTa)}">
<meta name="theme-color" content="#ff5b35">
<meta property="og:title" content="${E(tt.ten)}">
<meta property="og:description" content="${E(moTa)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="vi_VN">
<meta property="og:image" content="${goc ? goc + '/' : ''}canh/chia-se.jpg">
<meta name="twitter:card" content="summary_large_image">
${goc ? `<link rel="canonical" href="${E(goc)}/">` : ''}
<link rel="icon" href="canh/bieu-tuong.png" type="image/png">
<link rel="preload" href="chu/phudu-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="kieu.css?v=${phienBan}">
<script>document.documentElement.className='js'+(matchMedia('(prefers-reduced-motion:reduce)').matches?'':' cuon')</script>
</head>
<body>
<a class="nhay" href="#${menu[0]?.[0] || 'dau'}">Tới phần chính</a>
<canvas id="man-phim" aria-hidden="true"></canvas>
<nav class="menu" aria-label="Các phần của trang"><a href="#dau">${E(tt.ten)}</a><ul>${menu.map(([id, chu, an]) => `<li${an ? ' class="an-nho"' : ''}><a href="#${id}">${chu}</a></li>`).join('')}</ul></nav>
<main>
${man}
</main>
<div class="lai"><button type="button" class="doi" hidden>Đổi bài</button><button type="button" class="tieng" aria-label="Bật tiếng" title="Bật tiếng"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="loa" d="M3.5 9.4v5.2h3.7l5.1 4.2V5.2L7.2 9.4z"/><path class="song" d="M15.6 9.2a4 4 0 0 1 0 5.6M18.3 6.6a7.7 7.7 0 0 1 0 10.8"/><path class="tat" d="m16 9.6 4.8 4.8m0-4.8L16 14.4"/></svg></button><button type="button" class="chan-ga" aria-label="Giữ để chạy tới"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle class="di" cx="50" cy="50" r="46" pathLength="1"/></svg><span>Giữ ga</span></button></div>
${duAn.map(chiTiet).join('\n')}
<dialog class="xem-anh" aria-label="Xem ảnh"><img alt=""><p></p><button type="button" class="dong-lai">Đóng</button></dialog>
<script type="application/json" id="ds-phim">${JSON.stringify(dung)}</script><script type="application/json" id="ds-nhac">${JSON.stringify(NHAC)}</script>
<script src="trang.js?v=${phienBan}" defer></script>
</body>
</html>
`;
}

export function trangKiemTra(ds, dem, luc) {
  const hang = x => `<li><p class="f">${E(x.file)}</p><p><b>${E(x.gi[0].toUpperCase() + x.gi.slice(1))}.</b></p><p>${E(x.sua)}</p></li>`;
  const loi = ds.filter(x => x.muc === 'loi'), nhac = ds.filter(x => x.muc !== 'loi');
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>Kiểm tra nội dung</title><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><link rel="stylesheet" href="../kieu.css"></head><body class="kiem">
<main><h1>${loi.length ? `Có ${loi.length} chỗ cần sửa` : 'Mọi thứ ổn'}</h1>
<p>Trang vẫn chạy bình thường${loi.length ? ', chỉ những mục dưới đây chưa hiện đúng' : ''}. Đang có ${E(dem)}. Dựng lúc ${E(luc)}.</p>
${loi.length ? `<ol>${loi.map(hang).join('')}</ol>` : ''}${nhac.length ? `<h2>Xem lại nếu rảnh</h2><ol>${nhac.map(hang).join('')}</ol>` : ''}
<p><a href="../">Về trang chính</a></p></main></body></html>`;
}
