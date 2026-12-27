// Tự kiểm tra phần đọc NOI-DUNG.md: viết đúng mẫu, viết ẩu, viết sai, xóa gần hết. Chạy: node may-dung/thu-doc.mjs
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { docNoiDung } from './doc-noi-dung.mjs';
const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), GOC_CHU = readFileSync(path.join(GOC, 'may-dung/mau-thu.md'), 'utf8');
const tam = mkdtempSync(path.join(tmpdir(), 'thu-doc-')); let dat = 0, hong = 0, so = 0;
const kt = (ten, dung, them) => { dung ? dat++ : hong++; console.log(`${dung ? '  đạt ' : '  HỎNG'}  ${ten}${dung ? '' : '   → ' + JSON.stringify(them)}`); };
function doc(chu, anh = []) {
  const d = path.join(tam, String(++so)); mkdirSync(path.join(d, 'anh'), { recursive: true }); if (chu !== null) writeFileSync(path.join(d, 'NOI-DUNG.md'), chu); for (const a of anh) writeFileSync(path.join(d, 'anh', a), 'x');
  const ds = [], them = m => (file, gi, sua) => ds.push({ m, file, gi, sua }); const k = docNoiDung(d, { loi: them('loi'), nhac: them('nhac') }); return { ...k, ds, chuoi: ds.map(x => `${x.file} ${x.gi} ${x.sua}`).join('\n') };
}
const chen = (sau, khoi) => GOC_CHU.replace(sau, m => m + khoi);
const ten = k => k.map(x => x.ten);

console.log('\n1. File gốc'); let k = doc(GOC_CHU);
kt('4 dự án, 3 giải, 3 nhóm kỹ năng, 5 liên hệ, không có lời nhắc nào', k.duAn.length === 4 && k.giai.length === 3 && k.kyNang.length === 3 && k.lienHe === undefined && k.tt.lienHe.length === 5 && !k.ds.length, [ten(k.duAn), ten(k.giai), k.kyNang, k.ds]);
kt('chữ mẫu không lọt lên trang', ![...k.duAn, ...k.giai, ...k.thi, ...k.viec].some(x => /^Tên /.test(x.ten)), ten(k.giai));

console.log('\n2. Chép mẫu và điền đúng'); k = doc(chen('## Giải thưởng\n', '\n### Tin học trẻ\nNăm: 2027\nGiải: Nhì\nẢnh: tin-hoc-tre.jpg\n'), ['tin-hoc-tre.jpg']);
kt('giải mới lên đầu, đủ năm, giải, ảnh', k.giai[0].ten === 'Tin học trẻ' && k.giai[0].giai === 'Nhì' && k.giai[0].ngay.chu === '2027' && k.giai[0].anhFile.length === 1 && !k.ds.length, [k.giai[0], k.ds]);
k = doc(GOC_CHU.replace('## Cuộc thi\n', '## Cuộc thi\n\n### Hackathon học sinh\nNăm: 2027\nKết quả: Vào vòng chung kết\n').replace('## Dự án\n', '## Dự án\n### Robot tưới cây\nMô tả: Robot nhỏ tự tưới cây.\nCông nghệ: Arduino\nLink: https://vi-du.com\n'));
kt('dự án và cuộc thi mới', k.duAn[0].ten === 'Robot tưới cây' && k.duAn[0].link === 'https://vi-du.com/' && k.thi[0].giai === 'Vào vòng chung kết', [k.duAn[0], k.thi]);

console.log('\n3. Viết ẩu');
k = doc(chen('## Giải thưởng\n', '\nTin học trẻ\nNăm: 2027\nGiải: Nhì\n')); kt('quên dấu ### vẫn nhận, có nhắc', ten(k.giai).includes('Tin học trẻ') && k.giai[0].giai === 'Nhì' && k.chuoi.includes('thiếu dấu ###'), [ten(k.giai), k.ds]);
k = doc(chen('## Giải thưởng\n', '###Tin học trẻ\nnam : 2027\nGiai:Nhì\nanh: Tin Học Trẻ.JPG\n'), ['tin-hoc-tre.jpg']); kt('không dấu, thiếu cách, sai chữ hoa vẫn hiểu', k.giai[0].ten === 'Tin học trẻ' && k.giai[0].giai === 'Nhì' && k.giai[0].anhFile.length === 1, [k.giai[0], k.ds]);
k = doc(GOC_CHU.replace('### Tên giải thưởng\nNăm: 2027', '### Tin học trẻ\nNăm: 2027')); kt('điền thẳng vào khối mẫu vẫn hiện', k.giai[0].ten === 'Tin học trẻ' && k.chuoi.includes('khối mẫu'), [ten(k.giai), k.ds]);
k = doc(chen('## Giải thưởng\n', '\n### Tên giải thưởng\nNăm: 2027\nGiải: Nhì\nẢnh: ten-anh.jpg\n')); kt('dán mẫu mà chưa sửa thì không lên trang, có nhắc', k.giai.length === 3 && k.chuoi.includes('nguyên chữ mẫu'), [ten(k.giai), k.ds]);
k = doc(chen('## Giải thưởng\n', '\n## Tin học trẻ\nNăm: 2027\n\n#### Olympic Tin\nNăm: 2028\n')); kt('dùng ## hay #### thay vì ### vẫn được', k.giai[0].ten === 'Olympic Tin' && k.giai[1].ten === 'Tin học trẻ' && k.giai.length === 5, ten(k.giai));
k = doc(chen('## Giải thưởng\n', '\n- Tin học trẻ, 2027\n- Olympic Tin 2028\n')); kt('viết kiểu gạch đầu dòng vẫn hiện', ten(k.giai).some(t => t.includes('Tin học trẻ')) && k.giai.length === 5, [ten(k.giai), k.ds]);
k = doc(chen('## Giải thưởng\n', '\nNăm: 2027\nGiải: Nhì\n')); kt('có năm mà không có tên: không vỡ, báo đúng dòng', k.giai.length === 3 && /dòng \d+/.test(k.chuoi) && k.chuoi.includes('chưa có tên mục'), [ten(k.giai), k.ds]);
k = doc(chen('## Giải thưởng\n', '\nTên: Tin học trẻ\nNăm: 2027\n\nTên: Olympic Tin\nNăm: 2028\n')); kt('dùng dòng “Tên:” thay cho ###', k.giai.length === 5 && k.giai[0].ten === 'Olympic Tin', ten(k.giai));
k = doc(chen('## Giải thưởng\n', '\n### 2027 - Tin học trẻ\nGiải: Nhì\n### Tin học trẻ\nNăm: 31/2/2027\nLink: khong co\nGiải: Ba\n')); kt('ngày không có thật và link sai được báo lại', k.chuoi.includes('31/2/2027') && k.chuoi.includes('khong co') && k.giai.filter(x => x.ten === 'Tin học trẻ').length === 2 && k.giai.every(x => !x.link), [k.giai, k.ds]);

console.log('\n4. Ảnh');
k = doc(chen('## Giải thưởng\n', '\n### Tin học trẻ\nNăm: 2027\nẢnh: khong-co.jpg\n'), ['IMG_1234.jpg']); kt('ghi tên ảnh không có thật: giải vẫn hiện, có báo', k.giai[0].ten === 'Tin học trẻ' && k.chuoi.includes('khong-co.jpg') && k.chuoi.includes('IMG_1234.jpg'), k.ds);
k = doc(chen('## Giải thưởng\n', '\n### Tin học trẻ\nNăm: 2027\nẢnh: tin-hoc-tr.jpg, anh2\n'), ['tin-hoc-tre.png', 'anh2.heic']); kt('tên ảnh sai một chữ, thiếu đuôi vẫn tìm ra', k.giai[0].anhFile.length === 2 && k.chuoi.includes('gần giống'), [k.giai[0].anhFile, k.ds]);
k = doc(chen('## Giải thưởng\n', '\n### Tin học trẻ\nNăm: 2027\nẢnh: ![x](anh/tin.jpg)\n'), ['tin.jpg']); kt('dán ảnh kiểu Markdown vẫn hiểu', k.giai[0].anhFile.length === 1, [k.giai[0], k.ds]);
k = doc(chen('## Giải thưởng\n', '\n### Tin học trẻ\nNăm: 2027\n'), ['Tin học trẻ.jpg']); kt('ảnh đặt trùng tên giải thì tự ghép', k.giai[0].anhFile.length === 1, k.giai[0]);

console.log('\n5. Lỡ tay xóa');
k = doc(GOC_CHU.replace(/```\n\n### AI Young Guru/, '\n### AI Young Guru')); kt('xóa mất một dòng ``` thì các giải vẫn còn', k.giai.length === 3 && k.duAn.length === 4, [ten(k.giai), k.ds]);
k = doc(GOC_CHU.replace('## Giải thưởng', '## Giai thuong')); kt('tên phần viết không dấu', k.giai.length === 3, ten(k.giai));
k = doc(GOC_CHU.replace('## Giải thưởng', '## Giải thửơng')); kt('tên phần gõ nhầm', k.giai.length === 3, ten(k.giai));
k = doc(GOC_CHU.replace('## Giải thưởng', '**Giải thưởng**')); kt('tên phần viết đậm thay vì ##', k.giai.length === 3, ten(k.giai));
k = doc(GOC_CHU.replace(/## Giải thưởng[\s\S]*?(?=## Cuộc thi)/, '')); kt('xóa cả phần Giải thưởng: các phần khác còn nguyên, có nhắc', k.duAn.length === 4 && !k.giai.length && k.kyNang.length === 3 && k.chuoi.includes('Giải thưởng'), k.ds);
k = doc(''); kt('file trống vẫn có tên', k.tt.ten === 'Võ Tuấn Kiệt' && !k.duAn.length, k.tt); k = doc(null); kt('mất luôn file: không vỡ, có báo', k.tt.ten === 'Võ Tuấn Kiệt' && k.chuoi.includes('không thấy file'), k.ds);
k = doc(Buffer.from([0xff, 0xfe, ...Buffer.from(GOC_CHU.replace(/\n/g, '\r\n'), 'utf16le')])); kt('file lưu bằng Notepad cũ', k.duAn.length === 4 && k.giai.length === 3, [ten(k.duAn), k.ds]);

console.log('\n6. Rất nhiều mục'); k = doc(chen('## Giải thưởng\n', Array.from({ length: 40 }, (_, i) => `\n### Giải số ${i + 1}\nNăm: ${2000 + i % 27}\n`).join(''))); kt('43 giải, mới nhất lên trước', k.giai.length === 43 && k.giai[0].ngay.nam >= k.giai.at(-1).ngay.nam, k.giai.length);
console.log(`\n${dat} đạt, ${hong} hỏng.`); rmSync(tam, { recursive: true, force: true }); process.exit(hong ? 1 : 0);
