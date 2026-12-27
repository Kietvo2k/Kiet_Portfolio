// Tự kiểm tra cả trang: thêm nhiều, viết sai, xóa gần hết... rồi xem trang dựng ra có đúng không. Chạy: npm test
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), G = readFileSync(path.join(GOC, 'may-dung/mau-thu.md'), 'utf8');
const giu = process.argv[2]; const tam = giu ? path.resolve(giu) : mkdtempSync(path.join(tmpdir(), 'thu-trang-')); let dat = 0, hong = 0;
const kt = (ten, dung, them = '') => { dung ? dat++ : hong++; console.log(`${dung ? '  đạt ' : '  HỎNG'}  ${ten}${dung ? '' : '   → ' + String(them).slice(0, 300)}`); };
const anh = (w, h, mau) => sharp({ create: { width: w, height: h, channels: 3, background: mau } }).composite([{ input: Buffer.from(`<svg width="${w}" height="${h}"><rect x="${w * .05}" y="${w * .05}" width="${w * .9}" height="${h - w * .1}" fill="none" stroke="#a8742b" stroke-width="${w * .012}"/><text x="50%" y="46%" text-anchor="middle" font-size="${w * .07}" font-family="serif" fill="#6b1d1d">GIẤY CHỨNG NHẬN</text><text x="50%" y="58%" text-anchor="middle" font-size="${w * .035}" font-family="serif" fill="#333">ảnh thử</text></svg>`) }]).jpeg().toBuffer();
async function dung(ten, chu, ds = {}) {
  const d = path.join(tam, ten), ra = path.join(d, 'dist'); mkdirSync(path.join(d, 'anh'), { recursive: true }); if (chu !== null) writeFileSync(path.join(d, 'NOI-DUNG.md'), chu);
  for (const [f, b] of Object.entries(ds)) writeFileSync(path.join(d, 'anh', f), b);
  let out = '', ma = 0; try { out = execFileSync(process.execPath, [path.join(GOC, 'may-dung/dung.mjs')], { env: { ...process.env, NOI_DUNG: d, RA: ra, GITHUB_ACTIONS: '', KHONG_CHUP: '1' }, encoding: 'utf8', stdio: 'pipe' }); } catch (e) { ma = e.status; out = e.stdout + e.stderr; }
  const h = existsSync(path.join(ra, 'index.html')) ? readFileSync(path.join(ra, 'index.html'), 'utf8') : ''; return { ma, out, h, ra, canh: [...h.matchAll(/data-phim="([^"]+)"/g)].map(x => x[1]), sua: existsSync(path.join(ra, 'kiem-tra/index.html')) ? readFileSync(path.join(ra, 'kiem-tra/index.html'), 'utf8') : '' };
}
const chen = (sau, khoi, g = G) => g.replace(sau, m => m + khoi), da = (n, ten, them = '') => Array.from({ length: n }, (_, i) => `\n### ${ten} ${i + 1}\nNăm: ${2027 + i}\nMô tả: Mô tả ngắn thứ ${i + 1}.\n${them}`).join('');
// mọi ảnh, css, js mà trang gọi tới phải có thật
const thieu = k => [...k.h.matchAll(/(?:src|href|srcset|data-lon)="([^"]+)"/g)].flatMap(m => m[1].split(',').map(x => x.trim().split(' ')[0].split('?')[0])).filter(u => u && !/^(https?:|mailto:|tel:|#)/.test(u) && !existsSync(path.join(k.ra, u)));

console.log('\n1. Nội dung hiện tại'); let k = await dung('goc', G);
kt('dựng xong, không có lỗi', k.ma === 0 && /Không có lỗi nào/.test(k.out), k.out);
kt('mỗi dự án một cảnh, đúng cảnh', k.canh.join() === 'thanh-pho,nguoc-len,may-bay,nga-tu,tau,mat-kinh,duong-ray,dai-lo,xe,ham,cao-oc,ga,binh-minh', k.canh);
kt('mỗi cảnh đủ phim và ảnh cho cả màn ngang và màn dọc', k.canh.every(c => ['.webp', '-doc.webp', ...(c === 'binh-minh' ? [] : ['.mp4', '-doc.mp4'])].every(d => existsSync(path.join(k.ra, 'phim', c + d)))));
kt('không thiếu file nào', thieu(k).length === 0, thieu(k));
kt('có số điện thoại và Zalo bấm được', /href="tel:0819814173"/.test(k.h) && /href="https:\/\/zalo\.me\/0819814173"/.test(k.h));
kt('cảnh chưa dùng thì không chép theo', !existsSync(path.join(k.ra, 'phim/metro.mp4')));

console.log('\n2. Thêm nhiều'); k = await dung('bay-du-an', chen('Link: https://a6-hbt.vercel.app/\n', da(3, 'Dự án mới', 'Link: https://vi-du.com\n')));
kt('dự án thứ 5 có cảnh riêng, thứ 6 và 7 vào danh sách', k.canh.join() === 'thanh-pho,nguoc-len,may-bay,nga-tu,tau,mat-kinh,duong-ray,dai-lo,xe,metro,ham,cao-oc,ga,giai,binh-minh' && /<h2>Dự án khác<\/h2><ul><li[^>]*id="du-an-moi-2"/.test(k.h) && thieu(k).length === 0, k.canh);
k = await dung('muoi-giai', chen('## Giải thưởng\n', da(7, 'Giải thử')));
kt('10 giải: 4 giải mới nhất có màn riêng, 6 giải sau vào danh sách', ['4', '5', '6', '7'].every(i => k.h.match(/id="giai-thuong"[\s\S]*?<\/section>/)[0].includes(`Giải thử ${i}</h3>`)) && (k.h.match(/id="giai-khac"[\s\S]*?<\/section>/)[0].match(/<li/g) || []).length === 6, k.canh);
k = await dung('noi-bat', chen('## Giải thưởng\n', da(4, 'Giải thử'), G.replace('### AI Young Guru\n', '### AI Young Guru\nNổi bật: có\n')));
kt('ghi “Nổi bật: có” thì giải cũ vẫn có màn riêng', /AI Young Guru/.test(k.h.match(/id="giai-thuong"[\s\S]*?<\/section>/)[0]) && !/không hiểu/.test(k.sua), k.sua);
const A = { 'ai-young-guru.jpg': await anh(1600, 1130, '#fbf4e2'), 'sang-kien.jpg': await anh(1130, 1600, '#f6efe0'), 'hsg.jpg': await anh(1500, 1060, '#fffaf0'), 'du-an.png': await anh(1600, 900, '#dfe8d8') };
k = await dung('co-anh', G.replace('### AI Young Guru\nNăm: 2026', '### AI Young Guru\nNăm: 2026\nẢnh: ai-young-guru.jpg').replace('hòa nhập\nNăm: 2026', 'hòa nhập\nNăm: 2026\nGiải: Nhì\nẢnh: sang-kien.jpg').replace('cấp trường\nNăm: 2026', 'cấp trường\nNăm: 2026\nẢnh: hsg.jpg').replace('Trạng thái: Xong bản đầu', 'Trạng thái: Xong bản đầu\nẢnh: du-an.png'), A);
kt('ảnh bằng khen và ảnh dự án lên trang', (k.h.match(/class="xem"/g) || []).length === 3 && /class="bien"[^>]*><img src="anh\//.test(k.h) && thieu(k).length === 0 && /Không có lỗi nào/.test(k.out), k.out);
k = await dung('mot-anh', G.replace('### AI Young Guru\nNăm: 2026', '### AI Young Guru\nNăm: 2026\nẢnh: ai-young-guru.jpg'), A);
kt('chỉ một giải có ảnh cũng được', (k.h.match(/class="xem"/g) || []).length === 1 && thieu(k).length === 0);
k = await dung('du-phan', chen('## Kinh nghiệm\n', '\n### Câu lạc bộ tin học\nNăm: 2027\nMô tả: Dạy các bạn mới viết web.\n', chen('## Cuộc thi\n', '\n### Hackathon học sinh\nNăm: 2027\nKết quả: Vào vòng chung kết\nMô tả: Làm bản thử trong 24 giờ.\n')));
kt('cuộc thi và kinh nghiệm tự hiện khi có', /<h2>Cuộc thi<\/h2>/.test(k.h) && /<h2>Kinh nghiệm<\/h2>/.test(k.h));

console.log('\n3. Viết sai'); k = await dung('viet-sai', chen('## Giải thưởng\n', '\n### Giải thiếu ảnh\nNăm: 2027\nẢnh: khong-co.jpg\n', G.replace('https://a6-hbt.vercel.app/', 'a6 hbt chấm vercel').replace('Một câu: AI giúp', 'Cảnh: sao hỏa\nMột câu: AI giúp')), { 'hong.jpg': Buffer.from('không phải ảnh') });
kt('trang vẫn dựng xong', k.ma === 0 && k.canh.length === 13, k.canh);
kt('trang kiểm tra chỉ đúng chỗ sai', /khong-co/.test(k.sua) && /a6 hbt chấm vercel/.test(k.sua) && /sao hỏa/.test(k.sua) && /chỗ cần sửa/.test(k.sua), k.sua);
kt('link sai thì ẩn nút, không để link hỏng', !/a6 hbt chấm/.test(k.h));
k = await dung('ten-la', chen('## Giải thưởng\n', '\n### Giải Nhất cuộc thi sáng tạo thanh thiếu niên nhi đồng toàn thành phố lần thứ mười lăm năm học mới\nNăm: 2027\n', chen('## Dự án\n', '\n### <script>alert(1)</script> "Tên" & lạ\nMột câu: Thử <b>chữ</b>\n', G)));
kt('tên rất dài và ký tự lạ không phá trang', k.ma === 0 && !/<script>alert/.test(k.h) && !/<b>chữ/.test(k.h) && /&lt;script&gt;/.test(k.h));
k = await dung('mot-du-an', G.replace(/### Smart Career[\s\S]*?(?=## Giải thưởng)/, ''));
kt('một dự án thì chỉ có một chuyến, phim chuyến khác không chép theo', k.canh.join() === 'thanh-pho,nguoc-len,may-bay,ham,cao-oc,ga,binh-minh' && thieu(k).length === 0 && !existsSync(path.join(k.ra, 'phim/tau.mp4')) && !existsSync(path.join(k.ra, 'phim/xe.mp4')), k.canh);
k = await dung('trong', '# Nội dung trang web\n'); kt('xóa gần hết vẫn ra trang có tên', k.ma === 0 && /<h1/.test(k.h) && thieu(k).length === 0, k.out);
k = await dung('mat-file', null); kt('mất luôn file nội dung vẫn ra trang, có báo', k.ma === 0 && /<h1/.test(k.h) && /chỗ cần sửa/.test(k.sua), k.out);
k = await dung('doi-ten', G.replace('Tên: Võ Tuấn Kiệt', 'Tên: Nguyễn Minh An')); kt('đổi tên thì chữ lớn ở màn đầu đổi theo', /class="khoet chu-thuong" data-chu="An"/.test(k.h.match(/id="dau"[\s\S]*?<\/section>/)[0]));

if (!giu) rmSync(tam, { recursive: true, force: true });
console.log(`\n${dat} đạt, ${hong} hỏng.`); process.exit(hong ? 1 : 0);
