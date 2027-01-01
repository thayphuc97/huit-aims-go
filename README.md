# HUIT-AIMS Go · Trường bắn cơ động (v2.1-READY)

Bản web app gọn nhẹ (46 tệp, 100% tĩnh) kế thừa trực tiếp lõi **Bia số 4-KT (`420 × 420 mm`)**, hình học **MEC / tản mát / ĐCTB (`cm`)**, quy tắc **`best3` (đồng điểm ưu tiên gần tâm)**, nghiệp vụ **Quy không** và **bộ âm thanh báo bia gốc** từ **`HUIT-AIMS-v4-LOCKED`**.

Không stream video liên tục — điện thoại ngoại vi (`bia.html`) tự dò chấm laser trên máy (hỗ trợ cả phát bắn `0` điểm ngoài mặt bia trong vùng `[-210, 630] mm`) và chỉ gửi tọa độ JSON (~100 byte/viên) về điện thoại nguồn (`dai.html`).

## Cấu trúc thư mục
- `index.html`: Trang chọn vai trò (`Máy Bia` / `Đài Chỉ Huy & Quy Không`)
- `bia.html`: Điện thoại #1 đặt trước bia (Camera, chấm 4 góc bia, chọn màu laser Đỏ/Xanh, dò xung laser, chụp kiểm tra theo yêu cầu)
- `dai.html`: Điện thoại #2 cầm tay giảng viên (`ĐÀI CHỈ HUY` + `QUY KHÔNG`, bản đồ Bia 4-KT phẳng, chế độ phóng to bia toàn màn hình khi `BẮN`, bảng tổng kết `KẾT QUẢ LƯỢT BẮN` + xuất ảnh PNG, âm thanh báo bia gốc + nút tắt tiếng)
- `lib/bia-core.js`: Lõi tọa độ, chấm điểm Bia 4-KT, homography 4 điểm, MEC, `best3`, xếp loại & nhận xét tự động
- `lib/audio-player.js`: Trình phát âm thanh đọc điểm gốc (`ak-shot-single.mp3`, `so-00/05..10.mp3`, `tong-00/05..30.mp3`)
- `lib/room-link.js`: Kết nối 2 điện thoại chung hoặc khác Wi-Fi/4G qua mã phòng 4 số hoặc QR (WebRTC DataChannel / PeerJS + `BroadcastChannel` khi test 2 tab)
- `assets/target-artwork.png` & `assets/audio/`: Tài nguyên gốc kế thừa từ `HUIT-AIMS-v4-LOCKED`
- `styles.css` & `manifest.webmanifest`: Giao diện tối nền xám than / vàng / xanh ngọc và cấu hình web app

## Đưa lên GitHub + Cloudflare Pages (công khai, không khóa mật khẩu)
Camera trên iPhone/Android bắt buộc chạy qua **`https://`**. Cloudflare Pages miễn phí, không bắt đăng nhập/mật khẩu khi mở link, tốc độ CDN tốt tại Việt Nam và dễ mở rộng về sau:
1. **Tạo kho GitHub (Repository):** Tạo 1 repo mới (ví dụ `huit-aims-go`), tải toàn bộ nội dung bên trong thư mục này (file `index.html` nằm ở thư mục gốc repo) lên GitHub.
2. **Kết nối Cloudflare Pages:** Đăng nhập [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → chọn repo `huit-aims-go`.
3. **Cấu hình build:** Để trống **Build command**, đặt **Build output directory** là `/` (hoặc để mặc định) → bấm **Save and Deploy**. Sau khoảng 1 phút bạn sẽ có link `https://<ten-du-an>.pages.dev` dùng ngay trên 2 điện thoại.

## Cách dùng trên thao trường
1. **Điện thoại #1 (Máy Bia):** mở link → chọn **Máy Bia (Camera)** → bấm **Mở Camera** → chấm **4 góc Bia 4-KT** theo thứ tự `Trên-Trái → Trên-Phải → Dưới-Phải → Dưới-Trái` → giữ cố định máy.
2. **Điện thoại #2 (Đài Chỉ Huy):** quét **mã QR** hiển thị trên Máy Bia (tự mở `dai.html?room=XXXX`) hoặc nhập **mã phòng 4 số** thủ công → bấm **Kết nối**.
3. Chọn màu laser (**Đỏ / Xanh lá**), bấm **Cấp đạn → Bắn**. Có thể chụm/mở **2 ngón tay** hoặc bấm **`+` / `-` / `↻`** để phóng to/thu nhỏ mặt bia. Khi cần kiểm tra bia từ xa, bấm **Chụp kiểm tra**.

## Các điểm đã rà soát và khắc phục ở bản `v2.1-READY`
- **Gỡ tệp thừa:** Xóa `config/physical-scoring-map-ES-BIA-04-KT.json` không còn được gọi (toàn bộ thông số chuẩn đã nằm gọn trong `lib/bia-core.js`).
- **Dọn tài nguyên chạy ngầm (`bia.html`):** Lưu và dừng toàn bộ camera track cũ trước khi mở lại (`stopCamera()`), tạm dừng xử lý vòng lặp `requestAnimationFrame` khi tab bị ẩn (`document.hidden`), và tự giải phóng camera, `Wake Lock` cùng kết nối WebRTC khi đóng/chuyển trang (`pagehide`, `beforeunload`).
- **Chống dò nhầm khung hình cũ (`bia.html`):** Xóa bộ đệm `prevFrame` mỗi khi đổi màu laser hoặc cấp lệnh mới.
- **Chống đọc tổng điểm 2 lần (`dai.html`):** Thêm chốt `totalAnnounced` để âm thanh tổng điểm `best3` không bị phát lặp lại giữa phát thứ 3 và nút `THÔI BẮN`.
- **Hoàn thiện thao tác & dọn dẹp (`dai.html`):** Bổ sung zoom **2 ngón tay (`pinch`)** trên cả màn hình chính và màn hình phóng to bắn, đồng thời tự dừng âm thanh và đóng kết nối khi rời trang.

## Ghi chú
- `HUIT-AIMS-v4-LOCKED.zip` và các bản ZIP cũ không bị thay đổi.
- Có thể test nhanh 2 tab trên cùng 1 máy tính (mở `bia.html` và `dai.html`, nhập cùng mã 4 số).
- Khi dùng ngoài trời nắng gắt, nên đặt bia trong bóng râm nhẹ hoặc che nắng trước mặt bia để tăng độ tương phản tia laser.
