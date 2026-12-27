// Xử lý ảnh: xoay đúng chiều, thu nhỏ, bỏ thông tin riêng (vị trí chụp...), xuất ra file nhẹ.
import { readFileSync, mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

let sharp = null;
try { sharp = (await import('sharp')).default; sharp.cache(false); } catch { /* không có sharp thì chép ảnh gốc */ }

export const DUOI_ANH = /\.(jpe?g|jfif|png|webp|gif|avif|tiff?|heic|heif|bmp|svg)$/i;
export const DUOI_CHUA_DOC = /\.(pdf|docx?|pptx?|xlsx?|zip|rar|7z|mp4|mov|psd|ai)$/i;

const laHeic = b => b.length > 12 && b.toString('latin1', 4, 8) === 'ftyp' && /hei|hev|mif1|msf1/.test(b.toString('latin1', 8, 24));

export async function xuLyAnh(file, thuMucRa, tenRa) {
  let buf = readFileSync(file);
  if (!buf.length) return { loi: 'file ảnh rỗng (0 KB), có thể tải lên chưa xong' };
  if (buf.toString('latin1', 0, 5) === '%PDF-') return { loi: 'đây là file PDF đổi đuôi thành ảnh' };
  if (laHeic(buf)) {
    try {
      const doi = (await import('heic-convert')).default;
      buf = Buffer.from(await doi({ buffer: buf, format: 'JPEG', quality: 0.92 }));
    } catch { return { loi: 'ảnh kiểu HEIC của iPhone chưa đọc được, hãy lưu lại thành .jpg' }; }
  }
  const ma = createHash('sha1').update(buf).digest('hex').slice(0, 8);
  mkdirSync(thuMucRa, { recursive: true });
  if (!sharp) {
    const ten = `${tenRa}-${ma}${path.extname(file).toLowerCase()}`;
    writeFileSync(path.join(thuMucRa, ten), buf);
    return { w: 1200, h: 900, ban: [{ ten, w: 1200 }] };
  }
  try {
    const goc = sharp(buf, { limitInputPixels: 5e8, failOn: 'none', animated: false });
    const m = await goc.metadata();
    let [w, h] = [m.width, m.height];
    if (m.orientation >= 5) [w, h] = [h, w];
    if (!w || !h) return { loi: 'không đọc được kích thước ảnh' };
    if (Math.max(w, h) < 48) return { loi: `ảnh quá nhỏ (${w}×${h})` };
    const nho = await goc.rotate().resize({ width: 2000, height: 2400, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' }).toColourspace('srgb').png({ compressionLevel: 1 }).toBuffer({ resolveWithObject: true });
    [w, h] = [nho.info.width, nho.info.height];
    const ban = [];
    for (const rong of [...new Set([480, 960, w].filter(x => x <= w))]) {
      const ten = `${tenRa}-${ma}-${rong}.webp`;
      await sharp(nho.data).resize({ width: rong }).webp({ quality: rong === w ? 84 : 80 }).toFile(path.join(thuMucRa, ten));
      ban.push({ ten, w: rong });
    }
    return { w, h, ban, tile: w / h };
  } catch (e) {
    return { loi: 'file ảnh bị hỏng hoặc không phải ảnh' };
  }
}
