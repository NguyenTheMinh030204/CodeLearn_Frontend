import type { Chapter } from '@/shared/types/learning.types';
import { MOCK_COURSES } from './courses.mock';

const CHAPTER_TEMPLATES: Record<string, [string, string, string]> = {
  'crs-01': ['Cài đặt môi trường và cú pháp cơ bản', 'Điều khiển luồng và vòng lặp', 'Phương thức và xử lý dữ liệu'],
  'crs-02': ['Phân tích bài toán và sơ đồ khối', 'Kỹ thuật chia nhỏ và xử lý biên', 'Tối ưu giải pháp từng bước'],
  'crs-03': ['Mảng động và danh sách liên kết', 'Ngăn xếp (Stack) và Hàng đợi (Queue)', 'Bảng băm và ứng dụng thực tế'],
  'crs-04': ['Độ phức tạp thuật toán Big-O', 'Thuật toán tìm kiếm tuyến tính và nhị phân', 'Các thuật toán sắp xếp phổ biến'],
  'crs-05': ['Lớp, đối tượng và tính đóng gói', 'Kế thừa và tính đa hình', 'Interface và xử lý ngoại lệ'],
  'crs-06': ['Biến, hàm và Scope trong JavaScript', 'Làm việc với Mảng và Object', 'Bất đồng bộ với Promise và Async/Await'],
  'crs-07': ['Cấu trúc HTML ngữ nghĩa', 'Bố cục với Flexbox và CSS Grid', 'Thiết kế Responsive cho đa thiết bị'],
  'crs-08': ['Thành phần React và Props', 'Quản lý State và Hooks cơ bản', 'TypeScript trong dự án React thực tế'],
  'crs-09': ['Khởi tạo Web API và Routing', 'Dependency Injection và Validation', 'Bảo mật JWT và xử lý lỗi tập trung'],
  'crs-10': ['Mô hình quan hệ và chuẩn hóa 3NF', 'Truy vấn JOIN và tổng hợp dữ liệu', 'Chỉ mục (Index) và tối ưu truy vấn'],
  'crs-11': ['Khởi tạo kho mã nguồn và Commit', 'Làm việc với Branch và Merge', 'Pull Request và quy trình nhóm'],
  'crs-12': ['Kiến thức nền tảng về Container', 'Viết Dockerfile cho ứng dụng', 'Điều phối đa dịch vụ với Docker Compose'],
};

export const MOCK_CHAPTERS: Chapter[] = MOCK_COURSES.flatMap((course) => {
  const titles = CHAPTER_TEMPLATES[course.id] ?? [
    'Kiến thức nền tảng',
    'Thực hành trọng tâm',
    'Tổng hợp và mở rộng',
  ];

  return titles.map((title, idx) => ({
    id: `ch-${course.id.replace('crs-', '')}-${idx + 1}`,
    courseId: course.id,
    title: `Chương ${idx + 1}: ${title}`,
    description: `Nội dung ${title.toLowerCase()} thuộc khóa học ${course.title}.`,
    orderIndex: idx + 1,
    createdAt: course.createdAt,
    updatedAt: course.updatedAt,
  }));
});
