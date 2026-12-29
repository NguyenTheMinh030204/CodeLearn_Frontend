# CodeLearn Frontend

Ứng dụng web học tập, luyện tập lập trình trực tuyến, thi đấu Coding Contest và trợ lý AI của hệ thống **CodeLearn**.

> **Backend Repository:** [CodeLearn_Backend (.NET 10 Modular Monolith + Judge0 + pgvector RAG)](https://github.com/NguyenTheMinh030204/CodeLearn)

---

## Công nghệ sử dụng

- **Core**: React 19, TypeScript, Vite 8
- **Styling**: Tailwind CSS v4, hệ thống Design Tokens qua CSS Variables (`src/styles/tokens.css`, hỗ trợ Light/Dark mode và nhiều bảng màu giao diện)
- **Routing & Realtime**: React Router v7, `@microsoft/signalr` (kết quả chấm bài, bảng xếp hạng kỳ thi, thông báo & chat thời gian thực)
- **Editor & Visualization**: Monaco Editor (`@monaco-editor/react`), Recharts, Lucide Icons
- **Export & Markdown**: `react-markdown`, `remark-gfm`, `html-to-image`, `jspdf`
- **Linting**: Oxlint (`npm run lint`)

---

## Giao diện minh họa

### Trải nghiệm Học viên (Client)
| Trang chủ | Danh sách khóa học |
| :---: | :---: |
| ![Trang chủ](./docs/screenshots/home.png) | ![Khóa học](./docs/screenshots/courses.png) |

| Ngân hàng bài tập | Không gian lập trình IDE |
| :---: | :---: |
| ![Bài tập](./docs/screenshots/problems.png) | ![Coding IDE](./docs/screenshots/coding-ide.png) |

| Kỳ thi lập trình | Tổng quan học tập |
| :---: | :---: |
| ![Kỳ thi](./docs/screenshots/contests.png) | ![Dashboard](./docs/screenshots/dashboard.png) |

| Thành tích & Huy hiệu |
| :---: |
| ![Thành tích](./docs/screenshots/achievements.png) |

### Phân hệ Quản trị (Admin)
| Tổng quan hệ thống | Quản lý bài học |
| :---: | :---: |
| ![Admin Dashboard](./docs/screenshots/admin-dashboard.png) | ![Quản lý bài học](./docs/screenshots/admin-lessons.png) |

| Theo dõi AI & Đồng bộ RAG |
| :---: |
| ![AI Monitoring](./docs/screenshots/admin-ai-monitoring.png) |

---

## Các phân hệ chính

### Phân hệ Học viên (Client)
- **Khóa học & Tìm kiếm (`/app/courses`)**: Tìm kiếm không dấu, debounce + `AbortController`, lọc theo danh mục/trình độ/đánh giá/thời lượng, sắp xếp và gợi ý nhanh trên thanh điều hướng.
- **Lộ trình học tập (`/app/roadmap`)**: Hiển thị lộ trình học theo từng bước tuần tự, phân biệt 4 trạng thái (`Chưa bắt đầu`, `Đang học`, `Đã hoàn thành`, `Chưa mở khóa`) và thanh tiến độ thực tế.
- **Luyện tập & IDE chấm bài (`/app/problems`)**: Không gian lập trình tích hợp Monaco Editor, chạy thử với test mẫu / nộp bài chấm qua Judge0, xem chi tiết mã nguồn & từng test case (`SubmissionCodeViewer`, `SubmissionTestCasesPanel`).
- **Kỳ thi lập trình (`/app/contests`)**: Phân loại trạng thái (`Đang diễn ra`, `Sắp diễn ra`, `Đã kết thúc`), đồng hồ đếm ngược tự chuyển trạng thái, phòng thi và bảng xếp hạng ICPC cập nhật real-time qua SignalR.
- **Tổng quan, Thành tích & Hồ sơ công khai (`/app/dashboard`, `/app/achievements`, `/u/:userId`)**: Biểu đồ nhiệt hoạt động 365 ngày, hệ thống huy hiệu mở khóa có modal chi tiết, trang hồ sơ năng lực công khai và xuất thẻ chia sẻ thành tích.
- **Trợ lý AI & Thông báo**: Chatbot AI theo ngữ cảnh bài học/bài tập, thông báo real-time qua `/hubs/notifications`.

### Phân hệ Quản trị (Admin)
- **Dashboard & Audit Logs (`/admin/dashboard`, `/admin/audit-logs`)**: Thống kê tổng quan hệ thống và nhật ký thao tác quản trị.
- **Quản lý nội dung học tập**: Quản lý tài khoản, danh mục, khóa học, chương/bài học (hỗ trợ lọc theo khóa học & chương, Lesson Studio xem trước giao diện học viên), đánh giá và FAQ.
- **Quản lý Lộ trình, Ngôn ngữ & Bài tập**: Nạp danh mục ngôn ngữ trực tiếp từ Judge0 catalog, quản lý test case và phạm vi bài tập (`Practice` / `Lesson` / `Contest`).
- **Quản lý Kỳ thi (`/admin/contests`)**: Quản lý danh sách thí sinh (`ContestParticipantsModal`) và cơ chế bảo vệ dữ liệu đối với kỳ thi đã có bài nộp.
- **Theo dõi AI / RAG (`/admin/ai-monitoring`)**: Theo dõi trạng thái embedding của từng bài học và hỗ trợ đồng bộ hàng loạt (`Đồng bộ tất cả`).

---

## Hướng dẫn chạy môi trường phát triển

### 1. Cấu hình môi trường
Sao chép file `.env.example` thành `.env` và cấu hình URL API Backend (mặc định proxy/kết nối tới `http://localhost:5010`).

### 2. Cài đặt & chạy

```bash
npm install
npm run dev      # Chạy môi trường phát triển (http://localhost:5173)
npm run lint     # Kiểm tra lỗi bằng Oxlint
npm run build    # Kiểm tra TypeScript (tsc -b) & đóng gói production
npm run preview  # Xem trước bản build
```

---

## Liên kết hệ sinh thái CodeLearn
- **Frontend Web App (Repo hiện tại):** [NguyenTheMinh030204/CodeLearn_Frontend](https://github.com/NguyenTheMinh030204/CodeLearn_Frontend)
- **Backend API:** [NguyenTheMinh030204/CodeLearn](https://github.com/NguyenTheMinh030204/CodeLearn)
