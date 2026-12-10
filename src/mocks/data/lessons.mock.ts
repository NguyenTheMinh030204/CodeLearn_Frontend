import type { EmbeddingStatus, Lesson } from '@/shared/types/learning.types';
import { slugify } from '@/shared/utils/format';
import { MOCK_CHAPTERS } from './chapters.mock';
import { CORE_LESSONS_PART_1 } from './core-lessons-part1.mock';
import { CORE_LESSONS_PART_2 } from './core-lessons-part2.mock';
import { MOCK_COURSES } from './courses.mock';

const CORE_LESSONS_MAP = {
  ...CORE_LESSONS_PART_1,
  ...CORE_LESSONS_PART_2,
};

const LESSON_SUBTOPICS = [
  'Khái niệm cốt lõi và nguyên lý hoạt động',
  'Cú pháp chuẩn và ví dụ minh họa',
  'Thực hành áp dụng và lỗi thường gặp',
];

function buildSupplementalLessonMarkdown(
  courseTitle: string,
  chapterTitle: string,
  lessonTitle: string,
  categoryId: string,
  lessonNum: number
): string {
  const cleanChapter = chapterTitle.replace(/^Chương \d+:\s*/, '');
  const codeLang =
    categoryId === 'cat-database'
      ? 'sql'
      : categoryId === 'cat-frontend'
        ? 'typescript'
        : categoryId === 'cat-devtools'
          ? 'bash'
          : categoryId === 'cat-backend'
            ? 'csharp'
            : 'cpp';

  const codeSnippet =
    codeLang === 'sql'
      ? `-- Truy vấn minh họa cho chủ đề: ${cleanChapter}\nSELECT c.title, COUNT(ch.id) AS chapter_count\nFROM courses c\nLEFT JOIN chapters ch ON ch.course_id = c.id\nWHERE c.is_published = TRUE\nGROUP BY c.id, c.title\nORDER BY chapter_count DESC;`
      : codeLang === 'typescript'
        ? `// Minh họa ${cleanChapter}\nexport interface LearningItem {\n  id: string;\n  title: string;\n  completed: boolean;\n}\n\nexport function getCompletionRate(items: LearningItem[]): number {\n  if (items.length === 0) return 0;\n  const done = items.filter((item) => item.completed).length;\n  return Math.round((done / items.length) * 100);\n}`
        : codeLang === 'bash'
          ? `# Quy trình thao tác: ${cleanChapter}\ngit status --short\ngit checkout -b feat/lesson-${lessonNum}\ndocker compose ps`
          : codeLang === 'csharp'
            ? `// Ví dụ ${cleanChapter}\npublic sealed record LessonSummaryDto(string Id, string Title, int DurationMinutes);\n\npublic static int EstimateTotalMinutes(IEnumerable<LessonSummaryDto> items)\n    => items.Sum(x => x.DurationMinutes);`
            : `// Ví dụ ${cleanChapter}\n#include <iostream>\n#include <vector>\nusing namespace std;\n\nint countPositive(const vector<int>& arr) {\n    int count = 0;\n    for (int x : arr) if (x > 0) count++;\n    return count;\n}`;

  return `# ${lessonTitle}

Bài học thuộc **${chapterTitle}** trong khóa học **${courseTitle}** *(bài học tóm lược bổ trợ — các bài học trọng tâm đầu chương có video và hướng dẫn chuyên sâu đầy đủ)*.

## 1. Mục tiêu cần đạt

- Nắm vững trọng tâm của phần **${cleanChapter}** ở mức độ thực hành được.
- Đọc hiểu đoạn mã minh họa bên dưới và xác định được đầu vào, đầu ra mong đợi.
- Nhận diện và tránh các lỗi thường gặp khi áp dụng vào bài tập lập trình.

## 2. Nội dung hướng dẫn

Trong chủ đề **${cleanChapter}**, người học cần đi từ việc hiểu bản chất dữ liệu đến cách tổ chức khối lệnh rõ ràng. Trước khi viết mã, hãy xác định điều kiện biên (dữ liệu rỗng, giá trị bằng 0 hoặc vượt ngưỡng) để chương trình hoạt động ổn định.

\`\`\`${codeLang}
${codeSnippet}
\`\`\`

## 3. Bảng kiểm tra nhanh trước khi chuyển bài

| Tiêu chí | Yêu cầu cần kiểm tra | Ghi chú thực hành |
| :--- | :--- | :--- |
| Tính đúng đắn | Đáp ứng đủ các trường hợp biên | Kiểm tra giá trị rỗng hoặc bằng 0 |
| Độ rõ ràng | Tên biến, hàm có ý nghĩa | Tránh viết khối lệnh quá dài khó đọc |
| Hiệu năng | Tránh thao tác lặp thừa | Ước lượng độ phức tạp trước khi nộp |

> **Gợi ý học tập:** Bạn có thể mở tab **Hỏi đáp AI** ở khung bên cạnh để yêu cầu giải thích từng dòng code hoặc tạo thêm ví dụ tương tự cho chủ đề *${cleanChapter}*.
`;
}

export const MOCK_LESSONS: Lesson[] = MOCK_CHAPTERS.flatMap((chapter, chIdx) => {
  const course = MOCK_COURSES.find((c) => c.id === chapter.courseId);
  const courseTitle = course?.title ?? 'Khóa học CodeLearn';
  const categoryId = course?.categoryId ?? 'cat-programming';

  return LESSON_SUBTOPICS.map((subtopic, lIdx) => {
    const lessonNum = lIdx + 1;
    const id = `les-${chapter.id.replace('ch-', '')}-${lessonNum}`;
    const core = CORE_LESSONS_MAP[id];
    const title = core?.title ?? `Bài ${lessonNum}: ${subtopic} — ${chapter.title.replace(/^Chương \d+:\s*/, '')}`;
    const statusRoll = (chIdx * 3 + lIdx) % 18;
    const embeddingStatus: EmbeddingStatus =
      statusRoll === 16 ? 'Failed' : statusRoll === 15 ? 'Processing' : statusRoll === 14 ? 'Pending' : 'Synced';

    return {
      id,
      chapterId: chapter.id,
      title,
      slug: slugify(title) || id,
      contentMarkdown:
        core?.contentMarkdown ??
        buildSupplementalLessonMarkdown(courseTitle, chapter.title, title, categoryId, lessonNum),
      videoUrl: core?.videoUrl ?? null,
      durationMinutes: core?.durationMinutes ?? 12 + ((chIdx + lIdx) % 4) * 5,
      orderIndex: lessonNum,
      isPublished: true,
      embeddingStatus,
      lastEmbeddedAt: embeddingStatus === 'Synced' ? '2026-11-28T10:00:00Z' : null,
      createdAt: chapter.createdAt,
      updatedAt: chapter.updatedAt,
    };
  });
});
