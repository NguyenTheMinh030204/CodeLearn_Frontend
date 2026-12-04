/**
 * Frontend View-Model Metadata cho video và mục tiêu bài học (V2 Section 28.3).
 * Lưu ý: Đây là dữ liệu trình bày bổ sung ở frontend, KHÔNG phải cột bổ sung trong CSDL PostgreSQL.
 */
export interface LessonVideoMeta {
  title: string;
  channel: string;
  durationLabel: string;
  watchUrl: string;
  summary: string;
}

export interface LessonEditorMeta {
  objectives: string[];
  prerequisites: string[];
  summary: string;
}

export const LESSON_VIDEO_METADATA: Record<string, LessonVideoMeta> = {
  'les-02-1-1': {
    title: 'Tư duy lập trình và phân rã bài toán từ con số 0',
    channel: 'freeCodeCamp.org',
    durationLabel: '4:26:52',
    watchUrl: 'https://www.youtube.com/watch?v=kLZgQWjnUz0',
    summary: 'Hiểu cách đọc đề bài, xác định Input/Output, chia nhỏ vấn đề và biểu diễn thuật toán bằng mã giả.',
  },
  'les-01-1-1': {
    title: 'C# Tutorial - Full Course for Beginners (Biến & Kiểu dữ liệu)',
    channel: 'freeCodeCamp.org',
    durationLabel: '4:31:18',
    watchUrl: 'https://www.youtube.com/watch?v=GhQdlIFylQ8',
    summary: 'Làm chủ khai báo biến, kiểu dữ liệu nguyên thủy (int, double, bool, string) và ép kiểu an toàn trong C#.',
  },
  'les-01-2-1': {
    title: 'C# Tutorial - Điều khiển luồng với if/else, switch và vòng lặp',
    channel: 'freeCodeCamp.org',
    durationLabel: '4:31:18',
    watchUrl: 'https://www.youtube.com/watch?v=GhQdlIFylQ8&t=3900s',
    summary: 'Xây dựng logic rẽ nhánh và vòng lặp for/while/foreach để xử lý dữ liệu lặp lại.',
  },
  'les-01-3-1': {
    title: 'C# Tutorial - Phương thức, tham số và giá trị trả về',
    channel: 'freeCodeCamp.org',
    durationLabel: '4:31:18',
    watchUrl: 'https://www.youtube.com/watch?v=GhQdlIFylQ8&t=6120s',
    summary: 'Tách chương trình thành các hàm nhỏ có trách nhiệm rõ ràng, hiểu tham trị và tham chiếu.',
  },
  'les-03-1-1': {
    title: 'Lập trình và cấu trúc dữ liệu mảng, danh sách động',
    channel: 'freeCodeCamp.org',
    durationLabel: '4:26:52',
    watchUrl: 'https://www.youtube.com/watch?v=kLZgQWjnUz0&t=4200s',
    summary: 'Nắm vững cách lưu trữ liên tiếp trong bộ nhớ, thao tác truy cập O(1) và duyệt mảng hai con trỏ.',
  },
  'les-04-1-1': {
    title: 'Phân tích độ phức tạp thuật toán Big-O',
    channel: 'freeCodeCamp.org',
    durationLabel: '4:26:52',
    watchUrl: 'https://www.youtube.com/watch?v=kLZgQWjnUz0&t=7200s',
    summary: 'Đánh giá thời gian chạy O(1), O(log n), O(n), O(n log n), O(n^2) để tránh lỗi TLE khi nộp bài.',
  },
  'les-07-1-1': {
    title: 'HTML Semantic và cấu trúc chuẩn của trang web hiện đại',
    channel: 'freeCodeCamp.org',
    durationLabel: '7:15:00',
    watchUrl: 'https://www.youtube.com/watch?v=LzMnsfqjzkA',
    summary: 'Sử dụng đúng thẻ header, nav, main, article, section, footer giúp tăng khả năng truy cập và SEO.',
  },
  'les-07-2-1': {
    title: 'CSS Flexbox, CSS Grid và thiết kế Responsive đa thiết bị',
    channel: 'freeCodeCamp.org',
    durationLabel: '7:15:00',
    watchUrl: 'https://www.youtube.com/watch?v=LzMnsfqjzkA&t=5400s',
    summary: 'Xây dựng bố cục 1 chiều với Flexbox, 2 chiều với Grid và media queries cho mobile/tablet/desktop.',
  },
  'les-06-1-1': {
    title: 'JavaScript DOM và xử lý sự kiện tương tác người dùng',
    channel: 'freeCodeCamp.org',
    durationLabel: '7:15:00',
    watchUrl: 'https://www.youtube.com/watch?v=LzMnsfqjzkA&t=10800s',
    summary: 'Truy vấn phần tử DOM, lắng nghe sự kiện click/submit/input và cập nhật giao diện an toàn.',
  },
  'les-08-1-1': {
    title: 'React & TypeScript - Course for Beginners',
    channel: 'freeCodeCamp.org',
    durationLabel: '1:58:00',
    watchUrl: 'https://www.youtube.com/watch?v=FJDVKeh7RJI',
    summary: 'Thiết kế Component tái sử dụng, truyền Props có kiểu dữ liệu chặt chẽ và quản lý State với Hooks.',
  },
  'les-09-2-1': {
    title: 'ASP.NET Core Web API & Dependency Injection',
    channel: 'freeCodeCamp.org',
    durationLabel: '3:12:00',
    watchUrl: 'https://www.youtube.com/watch?v=YbRe4iIVYJk',
    summary: 'Hiểu IoC Container, vòng đời Transient/Scoped/Singleton và cách tổ chức Controller/Service sạch sẽ.',
  },
  'les-10-2-1': {
    title: 'PostgreSQL Tutorial for Beginners - SELECT, JOIN & GROUP BY',
    channel: 'freeCodeCamp.org',
    durationLabel: '4:19:00',
    watchUrl: 'https://www.youtube.com/watch?v=qw--VYLpxG4',
    summary: 'Truy vấn kết nối nhiều bảng với INNER/LEFT JOIN và tổng hợp dữ liệu bằng GROUP BY/HAVING.',
  },
};

export const LESSON_EDITOR_METADATA: Record<string, LessonEditorMeta> = {
  'les-02-1-1': {
    objectives: [
      'Phân tích đề bài thành Input, Output và Ràng buộc trước khi viết code.',
      'Áp dụng kỹ thuật chia bài toán lớn thành các bước con rõ ràng.',
      'Viết mã giả (Pseudocode) và tự kiểm thử bằng tay với các trường hợp biên.',
    ],
    prerequisites: ['Chưa yêu cầu kiến thức lập trình trước đó.'],
    summary: 'Bài học nền tảng giúp người mới hình thành tư duy giải quyết vấn đề có hệ thống trước khi chạm vào cú pháp.',
  },
  'les-01-1-1': {
    objectives: [
      'Phân biệt các kiểu dữ liệu cơ bản trong C#: int, long, double, decimal, bool, string.',
      'Khai báo biến, hằng số và thực hiện phép toán số học/logic chính xác.',
      'Tránh lỗi tràn số nguyên và mất độ chính xác khi chia hai số nguyên.',
    ],
    prerequisites: ['Đã hoàn thành bài Tư duy lập trình và cách phân rã bài toán.'],
    summary: 'Làm quen với cách máy tính lưu trữ dữ liệu qua biến và kiểu dữ liệu trong ngôn ngữ C#.',
  },
  'les-08-1-1': {
    objectives: [
      'Phân biệt vai trò của Props (dữ liệu truyền từ cha) và State (trạng thái nội bộ).',
      'Định nghĩa interface Props trong TypeScript cho React Component.',
      'Cập nhật State bất biến (immutable) đúng cách với useState.',
    ],
    prerequisites: ['Nắm vững JavaScript ES6+ và cú pháp TypeScript cơ bản.'],
    summary: 'Nền tảng xây dựng giao diện tương tác theo tư duy hướng thành phần với React và TypeScript.',
  },
  'les-10-2-1': {
    objectives: [
      'Viết truy vấn SELECT kết hợp INNER JOIN và LEFT JOIN trên mô hình quan hệ 3NF.',
      'Phân biệt WHERE (lọc trước khi gom nhóm) và HAVING (lọc sau khi gom nhóm).',
      'Đọc hiểu kết quả tổng hợp COUNT, SUM, AVG theo từng nhóm.',
    ],
    prerequisites: ['Hiểu khóa chính, khóa ngoại và câu lệnh SELECT cơ bản.'],
    summary: 'Thực hành truy vấn dữ liệu đa bảng và thống kê báo cáo thực tế trên PostgreSQL.',
  },
};
