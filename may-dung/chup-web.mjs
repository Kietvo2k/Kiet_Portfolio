// Dự án có link mà không có ảnh thì tự chụp trang web đó để đưa lên biển. Ảnh chụp được giữ trong thư mục anh-web.
// Muốn chụp lại (web đã đổi giao diện) thì xóa file tương ứng trong anh-web rồi dựng lại. Máy không có Chrome hay Edge thì trang tự vẽ biển chữ.
import { existsSync, mkdirSync, mkdtempSync, rmSync, copyFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

const MAY = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const RONG = 1280, CAO = 3000;

export async function chupWeb(ds, goc, ra, bao) {
  if (!ds.length) return;
  let sharp; try { sharp = (await import('sharp')).default; } catch { return; }
  const kho = path.join(goc, 'anh-web'), may = MAY.find(m => m && existsSync(m));
  for (const d of ds) {
    const f = path.join(kho, `${d.id}.webp`);
    if (!existsSync(f) && may && !process.env.KHONG_CHUP) {
      const tam = mkdtempSync(path.join(tmpdir(), 'chup-')), png = path.join(tam, 'a.png');
      try {
        await new Promise((xong, loi) => execFile(may, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio', `--user-data-dir=${path.join(tam, 'ho-so')}`, `--window-size=${RONG},${CAO}`, '--virtual-time-budget=9000', `--screenshot=${png}`, d.link], { timeout: 45000, windowsHide: true }, e => existsSync(png) ? xong() : loi(e)));
        mkdirSync(kho, { recursive: true }); await sharp(png).webp({ quality: 80 }).toFile(f);
      } catch { bao.nhac(d.o, 'chưa chụp được trang web nên biển của dự án này chỉ có chữ', 'Thêm dòng “Ảnh:” với một ảnh chụp màn hình cho đẹp hơn.'); }
      try { rmSync(tam, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* trình duyệt chưa kịp thả thư mục tạm */ }
    }
    if (!existsSync(f)) continue;
    const m = await sharp(f).metadata(); mkdirSync(path.join(ra, 'anh-web'), { recursive: true });
    copyFileSync(f, path.join(ra, 'anh-web', `${d.id}.webp`)); d.anhWeb = { duong: `anh-web/${d.id}.webp`, w: m.width, h: m.height };
  }
}
