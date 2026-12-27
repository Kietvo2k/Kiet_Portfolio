# Trang portfolio của Võ Tuấn Kiệt

Mọi chữ trên trang nằm trong **một file**: [`NOI-DUNG.md`](NOI-DUNG.md). Bạn chỉ cần sửa file đó.

## Thêm dự án, giải thưởng, cuộc thi

1. Mở `NOI-DUNG.md` trên GitHub, bấm hình cây bút để sửa.
2. Tìm đúng phần (`## Giải thưởng` chẳng hạn), chép khối mẫu có sẵn, dán ngay dưới tên phần, điền vào.
3. Dòng nào không có thì xóa cả dòng. Bấm **Commit changes**. Khoảng một phút sau trang tự đổi.

Ví dụ:

```
### Tin học trẻ thành phố
Năm: 2027
Giải: Nhì
Ảnh: tin-hoc-tre.jpg
```

## Thêm ảnh bằng khen

1. Mở thư mục `anh`, bấm **Add file**, **Upload files**, kéo ảnh vào.
2. Ghi tên ảnh vào dòng `Ảnh:` của giải đó.

Ảnh chụp bằng điện thoại để nguyên cũng được, trang tự xoay và thu nhỏ.

## Trang tự sắp xếp thế nào

- **Dự án:** 5 dự án đầu, mỗi dự án là một biển quảng cáo trên đường. Từ dự án thứ 6 nằm trong danh sách gọn. Thứ tự trên trang là thứ tự trong file.
- **Hình trên biển:** lấy ảnh đầu tiên ở dòng `Ảnh:`. Không có ảnh mà có `Link:` thì trang tự chụp trang web đó. Không chụp được thì biển hiện tên dự án.
- **Giải thưởng:** 4 giải đầu lao ra từng cái một trong hầm đường, các giải sau nằm trong danh sách. Có dòng `Giải: Nhất` (Nhì, Ba...) thì hạng hiện thật to, mang màu vàng, bạc, đồng. Muốn giữ một giải cũ ở màn đó, thêm dòng `Nổi bật: có`.
- **Cảnh của dự án:** lần lượt là máy bay, tàu, đường ray, xe, metro. Muốn tự chọn thì thêm dòng `Cảnh:` với một trong các chữ đó.
- **Giữa các dự án** là cảnh thành phố nhìn từ nhiều góc, trang tự chèn vào.
- **Phần nào trống thì tự ẩn.**

## Lỡ viết sai thì sao

Trang vẫn chạy. Chỗ viết sai bị bỏ qua, và trang `/kiem-tra/` (thêm vào sau địa chỉ web) nói rõ sai dòng nào, sửa ra sao.

## Đưa lên mạng

Trang thật `votuankiet.io.vn` đang nằm trên Cloudflare (Worker `kietportfolio`). Mỗi lần nhánh `main` đổi, Cloudflare tự dựng lại và đưa lên. Muốn tự đưa lên từ máy thì chạy `npx wrangler deploy`.

Trang cũ còn nguyên ở nhánh `trang-cu`.

Cũng dùng được với Vercel và Netlify. Lệnh dựng là `npm run build`, thư mục kết quả là `dist`.

## Chạy trên máy (không bắt buộc)

```
npm install
npm run build
```

Rồi mở thư mục `dist` bằng một máy chủ nhỏ, ví dụ `python -m http.server 4173 -d dist`, và vào `http://localhost:4173`. Bấm đúp vào `index.html` thì phim không chạy, vì trình duyệt chặn.

Muốn tự kiểm tra cả trang: `npm test`.

## Trong thư mục có gì

- `NOI-DUNG.md`, `anh`: nội dung của bạn.
- `anh-web`: ảnh chụp các trang web dự án. Web đổi giao diện thì xóa ảnh cũ trong này rồi dựng lại trên máy có Chrome hoặc Edge, trang sẽ chụp ảnh mới.
- `giao-dien`: kiểu chữ, màu, chuyển động và phim nền.
- `may-dung`: phần đọc nội dung và ghép thành trang.  `mau-thu.md` là nội dung mẫu cho các bài kiểm tra, không hiện lên trang.

## Phim nền

Phim nằm trong `giao-dien/phim`. Mỗi cảnh có bốn file: `ten.mp4` và `ten.webp` cho màn hình ngang, `ten-doc.mp4` và `ten-doc.webp` cho điện thoại. Muốn đổi cảnh thì thay file cùng tên. Độ sáng và điểm giữ lại khi cắt hình chỉnh ở đầu file `may-dung/trang.mjs`.

Phim lấy từ Mixkit theo giấy phép Mixkit Stock Video Free License.

## Tiếng

Tiếng nền của từng cảnh nằm trong `giao-dien/tieng`, lấy từ Mixkit theo giấy phép Mixkit Sound Effects Free License. Cảnh nào dùng tiếng nào ghi ở đầu file `may-dung/trang.mjs`. Tiếng tự bật khi vào trang. Trình duyệt thường chặn cho tới lần bấm, chạm hay gõ phím đầu tiên, nên khi bị chặn thì tiếng lên ở đúng cú bấm đó. Icon loa để tắt hoặc bật; ai đã tắt thì lần sau vào vẫn tắt.

Nhạc nền cũng lấy từ Mixkit, theo giấy phép Mixkit Stock Music Free License (được dùng trên web, không được dùng trong game, đĩa CD, phát thanh hay truyền hình): “Need for speed” và “Arab Nights” của Arulo, “Vampires in the City” của Michael Ramir C. Muốn đổi thứ tự hay bỏ bớt bài thì sửa danh sách `NHAC` trong `may-dung/trang.mjs`; bài đầu là bài mặc định.

Chữ dùng Phudu và Mona Sans, đều miễn phí theo giấy phép SIL Open Font License.
