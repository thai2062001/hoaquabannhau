# Hoa Quả Bắn Nhau — Sakura Garden Defense

Game thủ thành **2.5D phong cách anime Nhật Bản** lấy cảm hứng từ *Plants vs. Zombies*, xây dựng bằng **PixiJS v8 + WebGL2 + Vite + TypeScript**.

## Tính năng
- **3 màn chơi với thời tiết riêng:**
  - 🌸 **Xuân Hoa Anh Đào** — ánh nắng sáng, cánh hoa anh đào rơi.
  - 🍁 **Thu Lá Đỏ Momiji** — hoàng hôn vàng cam, lá phong đỏ xoay rơi.
  - 🌙 **Đêm Trăng Đom Đóm** — ánh trăng xanh dịu, đom đóm lập lòe (bắt đầu 175 nắng).
- **5 hệ Hoa Quả:** Hướng Dương, Đậu Matcha, Yuzu Băng (làm chậm), Hạt Dẻ Khiên, Ớt Rồng Nổ (nổ 3×3).
- **3 loại Yokai:** Slime Oni, Bọ Giáp Samurai, Boss Bí Ngô Oni.
- **Đèn Thần Torii** cuối mỗi làn (kiểu máy cắt cỏ PvZ) quét sạch quái nếu lọt tới hiên nhà.
- **Âm thanh Web Audio API** tự tổng hợp, tốc độ `1x/2x`, tạm dừng (tự tạm dừng khi ẩn tab).

## Điều khiển
- **Nhấp chuột / chạm** để thu thập ☀ Ánh Nắng và đặt cây lên ô cỏ **5×9**.
- Phím **`1`–`5`**: chọn nhanh cây.
- Phím **`X`**: bật/tắt xẻng nhổ cây.
- Phím **`P` / `Esc`**: tạm dừng.

## Chạy trên máy cá nhân (có link LAN cho điện thoại)
```bash
npm install
npm run dev
```
Sau đó mở URL `Network:` mà Vite in ra trên điện thoại cùng Wi-Fi để chơi thử.
