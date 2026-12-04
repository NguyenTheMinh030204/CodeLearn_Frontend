import type { Category } from '@/shared/types/learning.types';

export const MOCK_CATEGORIES: Category[] = [
  {
    id: 'cat-programming',
    code: 'PROGRAMMING',
    name: 'Lập trình cơ bản và nền tảng',
    description: 'Tư duy thuật toán, biến, vòng lặp, hàm và kỹ năng giải quyết vấn đề nền tảng.',
    displayOrder: 1,
  },
  {
    id: 'cat-dsa',
    code: 'DSA',
    name: 'Cấu trúc dữ liệu và giải thuật',
    description: 'Mảng, danh sách liên kết, ngăn xếp, hàng đợi, cây, đồ thị và thuật toán sắp xếp/tìm kiếm.',
    displayOrder: 2,
  },
  {
    id: 'cat-languages',
    code: 'LANGUAGES',
    name: 'Ngôn ngữ lập trình',
    description: 'Làm chủ cú pháp và mô hình lập trình của C#, Java, Python, C++ và JavaScript.',
    displayOrder: 3,
  },
  {
    id: 'cat-frontend',
    code: 'FRONTEND',
    name: 'Phát triển Frontend',
    description: 'HTML, CSS, JavaScript hiện đại, TypeScript và xây dựng giao diện với React.',
    displayOrder: 4,
  },
  {
    id: 'cat-backend',
    code: 'BACKEND',
    name: 'Phát triển Backend',
    description: 'Thiết kế Web API, kiến trúc dịch vụ, xác thực và xử lý dữ liệu phía máy chủ.',
    displayOrder: 5,
  },
  {
    id: 'cat-database',
    code: 'DATABASE',
    name: 'Cơ sở dữ liệu',
    description: 'Thiết kế CSDL quan hệ chuẩn 3NF, truy vấn SQL, tối ưu chỉ mục và PostgreSQL.',
    displayOrder: 6,
  },
  {
    id: 'cat-devtools',
    code: 'DEVTOOLS',
    name: 'Công cụ và môi trường phát triển',
    description: 'Git, GitHub, Docker, dòng lệnh Bash và quy trình làm việc kỹ sư phần mềm.',
    displayOrder: 7,
  },
];
