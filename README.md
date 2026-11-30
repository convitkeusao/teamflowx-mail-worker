# TeamflowX mail worker

Worker gửi OTP, thư mời, thư chào mừng và email tổng hợp qua Mailjet Send API v3.1. Worker đọc dữ liệu gửi từ PostgreSQL và xử lý hàng đợi bằng BullMQ trên Redis. Repo này có thể build từ checkout riêng.

## Build và chạy

Dùng Node.js 24.15 trở lên trong nhánh 24.

```sh
npm ci
npm run build
npm start
```

Chép `.env.example` thành `.env` khi chạy local, hoặc cấu hình các biến bên dưới trong môi trường deploy. Với `NODE_ENV=development`, worker dùng transport ghi log. Chỉ dùng chế độ này với database và Redis phát triển vì nó vẫn xử lý và cập nhật trạng thái các job.

## Cấu hình production

| Biến | Giá trị |
| --- | --- |
| `DATABASE_URL` hoặc `DATABASE_URL_POOLED` | PostgreSQL của backend. |
| `REDIS_URL` | Redis dùng cho hàng đợi mail. Khi chuyển worker, dùng cùng Redis với worker cũ. |
| `MAIL_QUEUE_PREFIX` | Mặc định `teamflowx`. Giữ nguyên prefix của worker cũ khi chuyển đổi. |
| `TOTP_ENCRYPTION_KEY` | Cùng khóa với API để giải mã OTP và dữ liệu outbox đang chờ. |
| `MAILJET_API_KEY`, `MAILJET_SECRET_KEY` | Cặp khóa lấy từ [Mailjet API Key Management](https://app.mailjet.com/account/apikeys). |
| `MAIL_SENDER` | Địa chỉ gửi đã được xác minh trong Mailjet. |
| `MAIL_FROM_NAME` | Tên hiển thị. Mặc định là `Teamflow`. |

Railway có thể build trực tiếp từ Dockerfile ở root. Đây là background worker và không cần public domain. Nếu API đang chạy `npm run start:all`, chuyển API sang `npm start` hoặc dừng worker cũ nếu đã deploy riêng. Khởi động worker mới với cùng database và Redis, rồi thử một lượt đăng nhập OTP.

## Tương thích với backend

Backend sở hữu các migration PostgreSQL. Schema Prisma ở đây chỉ chứa các model worker cần để tạo client. Đồng bộ những cột worker đọc hoặc ghi và các giá trị OTP trong `src/common/mail/mail.constants.ts` khi backend thay đổi contract. Các truy vấn digest còn đọc bảng `board_activities`, `boards` và `memberships`.

Worker giữ cơ chế khóa và kiểm tra trạng thái trong PostgreSQL. `CustomID` của Mailjet dùng để đối soát. Nếu Mailjet nhận mail rồi mà worker mất kết nối trước khi ghi trạng thái, một lần retry vẫn có thể gửi trùng.
