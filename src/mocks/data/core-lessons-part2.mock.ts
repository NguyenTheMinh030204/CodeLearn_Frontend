import type { CoreLessonContent } from './core-lessons-part1.mock';

export const CORE_LESSONS_PART_2: Record<string, CoreLessonContent> = {
  'les-07-1-1': {
    title: 'Bài 1: HTML semantic và cấu trúc trang web',
    videoUrl: 'https://www.youtube.com/embed/LzMnsfqjzkA',
    durationMinutes: 25,
    contentMarkdown: `# HTML semantic và cấu trúc trang web

## 1. Mục tiêu bài học

- Hiểu rõ khái niệm **Semantic HTML (HTML ngữ nghĩa)** và lợi ích đối với khả năng truy cập (Accessibility) và SEO.
- Sử dụng đúng các thẻ cấu trúc: \`<header>\`, \`<nav>\`, \`<main>\`, \`<article>\`, \`<section>\`, \`<aside>\`, \`<footer>\`.
- Tránh lạm dụng thẻ \`<div>\` tràn lan ("div soup") cho mọi thành phần trên trang.

---

## 2. Mở đầu có ngữ cảnh

Nếu bạn chỉ dùng \`<div>\` cho mọi thứ, trình duyệt vẫn hiển thị được trang web về mặt thị giác. Tuy nhiên, **trình đọc màn hình (Screen Reader)** của người khiếm thị và các công cụ tìm kiếm sẽ không biết đâu là thanh điều hướng, đâu là nội dung bài học chính, đâu là phần chân trang. Semantic HTML giúp mã nguồn tự nói lên ý nghĩa của chính nó.

---

## 3. Bảng đối chiếu thẻ Semantic thông dụng

| Thẻ HTML | Ý nghĩa ngữ nghĩa | Ví dụ trong CodeLearn |
| :--- | :--- | :--- |
| \`<header>\` | Phần đầu trang hoặc đầu bài viết | Thanh điều hướng trên cùng chứa logo, tìm kiếm |
| \`<nav>\` | Nhóm liên kết điều hướng chính | Menu Khóa học, Luyện tập, Bảng xếp hạng |
| \`<main>\` | Nội dung chính duy nhất của trang | Vùng đọc bài học hoặc không gian làm bài |
| \`<article>\` | Nội dung độc lập có thể phân phối riêng | Toàn bộ nội dung một bài học Markdown |
| \`<aside>\` | Nội dung phụ trợ liên quan | Sidebar mục lục bài học hoặc tài nguyên đính kèm |
| \`<footer>\` | Thông tin chân trang hoặc cuối bài | Nút Bài trước / Bài tiếp theo, bản quyền |

---

## 4. Code minh họa

\`\`\`html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>Bài học CodeLearn</title>
</head>
<body>
  <header>
    <nav aria-label="Điều hướng chính">
      <a href="/app/courses">Khóa học</a>
      <a href="/app/problems">Luyện tập</a>
    </nav>
  </header>

  <main>
    <article>
      <h1>HTML Semantic</h1>
      <p>Sử dụng đúng thẻ giúp giao diện rõ ràng và dễ tiếp cận hơn.</p>
    </article>
    <aside aria-label="Tài nguyên bài học">
      <h2>Tài liệu đính kèm</h2>
    </aside>
  </main>

  <footer>
    <p>CodeLearn — Nền tảng học lập trình</p>
  </footer>
</body>
</html>
\`\`\`

---

## 5. Lỗi thường gặp

1. **Dùng nhiều thẻ \`<h1>\` không có thứ bậc:** Mỗi trang chỉ nên có một \`<h1>\` chính cho tiêu đề trang, sau đó mới đến \`<h2>\`, \`<h3>\`.
2. **Dùng \`<div>\` có \`onClick\` thay cho \`<button>\`:** Khiến người dùng bàn phím không thể bấm \`Tab\` hoặc \`Enter\` để kích hoạt nút.

---

## 6. Kiến thức cần ghi nhớ

- Chọn thẻ HTML dựa trên **ý nghĩa nội dung**, không phải dựa trên kích thước chữ mặc định.
- Luôn đặt \`<button>\` cho hành động và \`<a href="...">\` cho điều hướng trang.
`,
  },

  'les-07-2-1': {
    title: 'Bài 1: CSS Flexbox/Grid và responsive',
    videoUrl: 'https://www.youtube.com/embed/LzMnsfqjzkA?start=5400',
    durationMinutes: 35,
    contentMarkdown: `# CSS Flexbox, CSS Grid và thiết kế Responsive

## 1. Mục tiêu bài học

- Phân biệt khi nào dùng **Flexbox** (bố cục 1 chiều) và **CSS Grid** (bố cục 2 chiều).
- Sử dụng \`gap\`, \`justify-content\`, \`align-items\`, \`grid-template-columns\` chuẩn xác.
- Thiết kế giao diện thích ứng đa màn hình (Mobile, Tablet, Desktop) theo hướng **Mobile-first**.

---

## 2. So sánh Flexbox và CSS Grid

| Tiêu chí | Flexbox (\`display: flex\`) | CSS Grid (\`display: grid\`) |
| :--- | :--- | :--- |
| Số chiều | 1 chiều (hoặc hàng, hoặc cột) | 2 chiều (đồng thời cả hàng và cột) |
| Phù hợp cho | Thanh header, nhóm nút, thẻ badge | Lưới danh sách khóa học, bố cục 3 cột trang học |
| Căn chỉnh | Theo trục chính & trục phụ | Theo vùng lưới (\`fr\`, \`minmax\`) |

---

## 3. Code minh họa: Lưới khóa học Responsive không cần Media Query phức tạp

\`\`\`css
.course-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}

.header-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
\`\`\`

---

## 4. Lỗi thường gặp

1. **Đặt chiều rộng cố định \`width: 1200px\`:** Gây thanh cuộn ngang khó chịu trên màn hình điện thoại \`375px\`. Thay vào đó hãy dùng \`max-width: 1200px; width: 100%;\`.
2. **Dùng \`margin\` thủ công thay cho \`gap\`:** Khi item xuống dòng trên màn hình nhỏ, \`margin-right\` thừa ở phần tử cuối làm lệch căn lề.

---

## 5. Kiến thức cần ghi nhớ

- **Flexbox cho thành phần, Grid cho bố cục trang.**
- Luôn kiểm tra giao diện ở chiều rộng \`375px\`, \`768px\` và \`1280px\`.
`,
  },

  'les-06-1-1': {
    title: 'Bài 1: JavaScript DOM và xử lý sự kiện',
    videoUrl: 'https://www.youtube.com/embed/LzMnsfqjzkA?start=10800',
    durationMinutes: 28,
    contentMarkdown: `# JavaScript DOM và xử lý sự kiện

## 1. Mục tiêu bài học

- Hiểu cây **DOM (Document Object Model)** là cầu nối giữa HTML và JavaScript.
- Truy vấn phần tử bằng \`querySelector\` và \`querySelectorAll\`.
- Lắng nghe sự kiện người dùng (\`click\`, \`input\`, \`submit\`) và ngăn chặn hành vi mặc định khi cần.

---

## 2. Giải thích khái niệm

Khi trình duyệt tải một trang HTML, nó phân tích các thẻ thành một cấu trúc hình cây trong bộ nhớ gọi là **DOM**. JavaScript có thể đọc, thay đổi nội dung văn bản, thêm/xóa lớp CSS hoặc lắng nghe tương tác trên bất kỳ nút nào của cây DOM đó.

---

## 3. Code minh họa: Bộ lọc tìm kiếm trực tiếp

\`\`\`javascript
const searchInput = document.querySelector('#course-search');
const resultCount = document.querySelector('#result-count');

searchInput.addEventListener('input', (event) => {
  const keyword = event.target.value.trim().toLowerCase();
  const cards = document.querySelectorAll('.course-card');
  let visible = 0;

  cards.forEach((card) => {
    const title = card.textContent.toLowerCase();
    const matched = title.includes(keyword);
    card.hidden = !matched;
    if (matched) visible++;
  });

  resultCount.textContent = \`Tìm thấy \${visible} khóa học\`;
});
\`\`\`

---

## 4. Lỗi thường gặp

1. **Dùng \`innerHTML\` với dữ liệu người dùng nhập:** Dễ gây lỗ hổng bảo mật **XSS (Cross-Site Scripting)**. Luôn ưu tiên \`textContent\` khi hiển thị chuỗi văn bản thuần.
2. **Quên \`event.preventDefault()\` trong sự kiện \`submit\`:** Khiến trình duyệt tải lại toàn bộ trang trước khi JavaScript kịp xử lý form.

---

## 5. Kiến thức cần ghi nhớ

- Dùng \`textContent\` thay cho \`innerHTML\` để an toàn trước XSS.
- Tận dụng **Event Delegation** khi có danh sách dài cần gắn sự kiện.
`,
  },

  'les-08-1-1': {
    title: 'Bài 1: React component, props và state',
    videoUrl: 'https://www.youtube.com/embed/FJDVKeh7RJI',
    durationMinutes: 35,
    contentMarkdown: `# React Component, Props và State với TypeScript

## 1. Mục tiêu bài học

- Hiểu tư duy chia giao diện thành các **Component** độc lập, tái sử dụng được.
- Phân biệt rõ **Props** (dữ liệu truyền từ cha xuống, chỉ đọc) và **State** (trạng thái nội bộ có thể thay đổi).
- Sử dụng TypeScript \`interface\` để kiểm tra kiểu dữ liệu Props ngay lúc viết code.

---

## 2. So sánh Props và State

| Đặc điểm | Props | State (\`useState\`) |
| :--- | :--- | :--- |
| Nguồn gốc | Component cha truyền vào | Khởi tạo và quản lý bên trong Component |
| Có thể sửa trực tiếp? | Không (Read-only) | Không sửa trực tiếp, phải gọi hàm \`setState\` |
| Khi thay đổi | Component tự render lại | Component tự render lại |

---

## 3. Code minh họa: Component thẻ bài tập có kiểu TypeScript

\`\`\`tsx
import { useState } from 'react';

interface ProblemCardProps {
  code: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
}

export function ProblemCard({ code, title, difficulty }: ProblemCardProps) {
  const [bookmarked, setBookmarked] = useState(false);

  return (
    <div className="p-4 rounded-lg border bg-white flex items-center justify-between">
      <div>
        <span className="text-xs font-mono text-slate-500">{code}</span>
        <h3 className="font-semibold text-slate-900">{title}</h3>
        <span className="text-xs">{difficulty}</span>
      </div>
      <button
        type="button"
        onClick={() => setBookmarked((prev) => !prev)}
        className="px-3 py-1 rounded border text-sm"
      >
        {bookmarked ? 'Đã lưu' : 'Lưu bài'}
      </button>
    </div>
  );
}
\`\`\`

---

## 4. Lỗi thường gặp

1. **Thay đổi trực tiếp mảng/object trong State:** Viết \`items.push(newItem); setItems(items);\` khiến React không nhận ra tham chiếu thay đổi nên giao diện không cập nhật. Hãy luôn tạo bản sao mới: \`setItems([...items, newItem])\`.
2. **Gọi \`setState\` vô điều kiện trong thân Component:** Gây vòng lặp render vô hạn (*Too many re-renders*).

---

## 5. Kiến thức cần ghi nhớ

- Luôn cập nhật State theo nguyên tắc **bất biến (Immutability)**.
- Dùng dạng callback \`setCount(prev => prev + 1)\` khi giá trị mới phụ thuộc vào giá trị cũ.
`,
  },

  'les-09-2-1': {
    title: 'Bài 1: ASP.NET Core Web API và Dependency Injection',
    videoUrl: 'https://www.youtube.com/embed/YbRe4iIVYJk',
    durationMinutes: 38,
    contentMarkdown: `# ASP.NET Core Web API và Dependency Injection

## 1. Mục tiêu bài học

- Hiểu nguyên lý **Inversion of Control (IoC)** và **Dependency Injection (DI)** trong .NET.
- Phân biệt 3 vòng đời dịch vụ: \`Transient\`, \`Scoped\`, \`Singleton\`.
- Tổ chức lớp Controller, Service và Repository tách biệt rõ ràng trong ASP.NET Core Web API.

---

## 2. Mở đầu có ngữ cảnh

Trong kiến trúc Backend chuẩn, Controller không nên tự \`new CourseService()\` hay tự viết câu truy vấn SQL bên trong. Nếu làm vậy, Controller bị gắn chặt vào một cài đặt cụ thể, rất khó viết Unit Test và khó thay thế khi mở rộng. **Dependency Injection** cho phép Controller chỉ khai báo *nó cần interface nào*, còn hệ thống IoC Container của ASP.NET Core sẽ tự khởi tạo và tiêm vào.

---

## 3. So sánh 3 vòng đời Service Lifetime

| Vòng đời | Thời điểm tạo mới | Dùng cho trường hợp nào? |
| :--- | :--- | :--- |
| \`AddTransient\` | Mỗi lần được yêu cầu (inject) | Các dịch vụ nhẹ, không giữ trạng thái (stateless) |
| \`AddScoped\` | Một lần cho mỗi HTTP Request | DbContext, Repository, Service nghiệp vụ gắn với request |
| \`AddSingleton\` | Một lần duy nhất suốt vòng đời ứng dụng | Cấu hình tĩnh, MemoryCache, Logger |

---

## 4. Code minh họa

\`\`\`csharp
// 1. Định nghĩa hợp đồng (Interface)
public interface ICourseService
{
    Task<IReadOnlyList<CourseDto>> GetPublishedAsync(CancellationToken ct);
}

// 2. Đăng ký trong Program.cs
builder.Services.AddScoped<ICourseService, CourseService>();

// 3. Tiêm qua Constructor của Controller
[ApiController]
[Route("api/courses")]
public sealed class CoursesController(ICourseService courseService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<CourseDto>>> GetAll(CancellationToken ct)
    {
        var courses = await courseService.GetPublishedAsync(ct);
        return Ok(courses);
    }
}
\`\`\`

---

## 5. Lỗi thường gặp

1. **Captive Dependency:** Tiêm một service \`Scoped\` (như \`AppDbContext\`) vào bên trong một service \`Singleton\`. Điều này làm \`DbContext\` bị giữ sống mãi và gây lỗi truy cập đồng thời.
2. **Đặt logic nghiệp vụ nặng vào Controller:** Khiến Controller phình to và không tái sử dụng được logic từ các dịch vụ nền (Background Worker).

---

## 6. Kiến thức cần ghi nhớ

- Luôn phụ thuộc vào **Interface** thay vì lớp cài đặt cụ thể.
- Dịch vụ làm việc với cơ sở dữ liệu (\`DbContext\`, Repository) luôn đăng ký là **Scoped**.
`,
  },

  'les-10-2-1': {
    title: 'Bài 1: PostgreSQL SELECT, JOIN và GROUP BY',
    videoUrl: 'https://www.youtube.com/embed/qw--VYLpxG4',
    durationMinutes: 36,
    contentMarkdown: `# PostgreSQL: SELECT, JOIN và GROUP BY

## 1. Mục tiêu bài học

- Kết nối dữ liệu từ nhiều bảng chuẩn 3NF bằng \`INNER JOIN\` và \`LEFT JOIN\`.
- Tổng hợp số liệu thống kê với \`COUNT\`, \`SUM\`, \`AVG\` kết hợp \`GROUP BY\`.
- Phân biệt chính xác điều kiện lọc \`WHERE\` (trước khi gom nhóm) và \`HAVING\` (sau khi gom nhóm).

---

## 2. Mở đầu có ngữ cảnh

Trong CSDL CodeLearn chuẩn 3NF, thông tin người dùng nằm ở bảng \`users\`, còn lịch sử nộp bài nằm ở \`submissions\`. Để lập **Bảng xếp hạng học viên** hiển thị tên học viên và số bài \`Accepted\`, ta bắt buộc phải ghép dữ liệu giữa hai bảng này bằng câu lệnh \`JOIN\` và gom nhóm bằng \`GROUP BY\`.

---

## 3. So sánh INNER JOIN và LEFT JOIN

| Loại JOIN | Hành vi khi không có dòng khớp ở bảng phải | Khi nào dùng? |
| :--- | :--- | :--- |
| \`INNER JOIN\` | Loại bỏ dòng đó khỏi kết quả | Chỉ lấy học viên *đã từng* nộp bài |
| \`LEFT JOIN\` | Giữ nguyên dòng bảng trái, cột bảng phải là \`NULL\` | Lấy *tất cả* học viên, kể cả người chưa nộp bài nào (\`0\` bài) |

---

## 4. Code minh họa: Thống kê số bài đã giải theo từng học viên

\`\`\`sql
SELECT
    u.id,
    u.full_name,
    COUNT(usp.problem_id) AS solved_count
FROM users u
LEFT JOIN user_solved_problems usp
    ON usp.user_id = u.id
WHERE u.role = 'Client'
  AND u.is_locked = FALSE
GROUP BY u.id, u.full_name
HAVING COUNT(usp.problem_id) >= 1
ORDER BY solved_count DESC, u.full_name ASC;
\`\`\`

**Kết quả minh họa:**

| full_name | solved_count |
| :--- | :--- |
| Võ Thu Hà | 6 |
| Nguyễn Thế Minh | 5 |
| Trần Ngọc Lan | 4 |

---

## 5. Lỗi thường gặp

1. **Thiếu cột trong \`GROUP BY\`:** Trong PostgreSQL, mọi cột xuất hiện trong \`SELECT\` mà không nằm trong hàm tổng hợp (\`COUNT\`, \`SUM\`...) đều phải được liệt kê trong \`GROUP BY\`.
2. **Đưa điều kiện bảng phải vào \`WHERE\` khi đang dùng \`LEFT JOIN\`:** Viết \`WHERE s.status = 'Accepted'\` sau \`LEFT JOIN submissions s\` sẽ vô tình biến \`LEFT JOIN\` thành \`INNER JOIN\`. Hãy đặt điều kiện đó vào mệnh đề \`ON\`.

---

## 6. Kiến thức cần ghi nhớ

- Thứ tự thực thi logic của SQL: \`FROM/JOIN\` → \`WHERE\` → \`GROUP BY\` → \`HAVING\` → \`SELECT\` → \`ORDER BY\`.
- Luôn dùng \`LEFT JOIN\` khi muốn giữ lại các bản ghi có số lượng đếm bằng \`0\`.
`,
  },
};
