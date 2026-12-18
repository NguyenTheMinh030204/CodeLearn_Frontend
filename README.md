# CodeLearn Frontend

Ứng dụng web học tập, luyện tập lập trình trực tuyến, thi đấu Coding Contest và trợ lý AI của hệ thống **CodeLearn**.

## Công nghệ sử dụng

- **Core**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS (hỗ trợ Light/Dark mode)
- **Routing & Realtime**: React Router, `@microsoft/signalr` (kết quả chấm bài, bảng xếp hạng kỳ thi, thông báo thời gian thực)
- **Editor & Charts**: Monaco Editor, Recharts, Lucide Icons
- **Linting**: Oxlint (`npm run lint`)

## Các phân hệ chính

### Phân hệ Học viên (Client)
- **Khóa học & Tìm kiếm**: Trang danh sách khóa học (`/courses`) hỗ trợ tìm kiếm không dấu, debounce + `AbortController`, lọc theo danh mục/trình độ/đánh giá/thời lượng, sắp xếp theo độ liên quan và gợi ý nhanh (autocomplete) trên thanh điều hướng.
- **Lộ trình học tập (`/roadmap`)**: Hiển thị các lộ trình học dạng timeline dọc theo trình tự bước học, phân biệt 4 trạng thái (`Chưa bắt đầu`, `Đang học`, `Đã hoàn thành`, `Chưa mở khóa`) và thanh tiến độ thực tế.
- **Luyện tập & Chấm bài tự động (`/problems`)**: Không gian lập trình với Monaco Editor, chạy thử / nộp bài qua Judge0, xem chi tiết bài nộp (`SubmissionCodeViewer`, `SubmissionTestCasesPanel`), hiển thị tiếng Việt đồng bộ cho độ khó (`Dễ` / `Trung bình` / `Khó`) và trạng thái chấm bài.
- **Kỳ thi lập trình (`/contests`)**: Danh sách kỳ thi theo trạng thái (`Đang diễn ra`, `Sắp diễn ra`, `Đã kết thúc`), đếm ngược thời gian thực tự chuyển trạng thái, tách bạch trạng thái kỳ thi & trạng thái đăng ký, phòng thi và bảng xếp hạng ICPC cập nhật real-time qua SignalR.
- **Thông báo (`/notifications`)**: Nhận thông báo thời gian thực qua `/hubs/notifications`, đánh dấu đã đọc/chưa đọc, lọc theo nhóm.
- **Bảng điều khiển, Thành tích, Bảng xếp hạng & Trợ lý AI**.

### Phân hệ Quản trị (Admin)
- Quản lý tài khoản, danh mục, khóa học (kèm modal học viên đăng ký), chương/bài học, đánh giá, FAQ.
- Quản lý **Lộ trình học tập** (`/admin/roadmaps`).
- Quản lý **Ngôn ngữ lập trình** (`/admin/languages`) nạp trực tiếp danh mục ngôn ngữ từ máy chủ Judge0 (`/api/v1/admin/languages/judge0-catalog`).
- Quản lý **Bài tập & Test case** (`/admin/problems`) nạp danh mục loại bài tập từ API (`/api/v1/problem-types`).
- Quản lý **Kỳ thi lập trình** (`/admin/contests`) kèm modal **Quản lý danh sách thí sinh** (`ContestParticipantsModal`) và cơ chế chặn xóa kỳ thi đã có thí sinh/bài nộp.
- Quản lý **Thông báo** (`/admin/notifications` — tra cứu & phát sóng), **Huy hiệu** và **Nhật ký kiểm toán**.

## Lệnh phát triển

```bash
npm install
npm run dev      # Chạy môi trường phát triển
npm run lint     # Kiểm tra lỗi bằng Oxlint
npm run build    # Kiểm tra TypeScript & đóng gói production
npm run preview  # Xem trước bản build
```
