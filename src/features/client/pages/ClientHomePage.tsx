import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  Compass,
  FileCode2,
  Layers,
  MessageSquareText,
  Terminal,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { CodeShowcase } from '@/features/client/components/CodeShowcase';
import { CourseIllustration } from '@/features/client/components/CourseIllustration';
import { LearningPath, type LearningPathStage } from '@/features/client/components/LearningPath';
import { judgeService, learningService, type CourseListItem, type ProblemListItem } from '@/services';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import type { Category } from '@/shared/types/learning.types';
import { getCategoryTheme } from '@/shared/utils/category-theme';

const HERO_SNIPPET = `#include <iostream>
#include <unordered_map>
#include <vector>
using namespace std;

pair<int, int> twoSum(const vector<int>& a, int target) {
    unordered_map<int, int> seen;
    for (int i = 0; i < (int)a.size(); ++i) {
        int need = target - a[i];
        if (seen.count(need)) return {seen[need], i};
        seen[a[i]] = i;
    }
    return {-1, -1};
}`;

const PLATFORM_INTRO = [
  {
    icon: BookOpen,
    iconBg: 'bg-[#F1F5F9] text-[#7C3AED] border-[#E5E1EF] dark:bg-[#1E293B] dark:text-[#A855F7] dark:border-[#334155]',
    title: 'Bài học Video & Markdown chuyên sâu',
    description:
      'Kết hợp video bài giảng, giáo trình tiếng Việt có cấu trúc, code block sao chép nhanh, tài liệu đính kèm và bài tập gắn liền.',
  },
  {
    icon: Code2,
    iconBg: 'bg-[#F1F5F9] text-[#0D9488] border-[#E5E1EF] dark:bg-[#1E293B] dark:text-[#2DD4BF] dark:border-[#334155]',
    title: 'Chấm bài & lưu vết minh bạch',
    description:
      'Tách biệt Chạy thử và Nộp bài, lưu toàn bộ lịch sử nộp, thời gian thực thi, bộ nhớ sử dụng và mã nguồn đã gửi.',
  },
  {
    icon: MessageSquareText,
    iconBg: 'bg-[#F1F5F9] text-[#6D28D9] border-[#E5E1EF] dark:bg-[#1E293B] dark:text-[#A855F7] dark:border-[#334155]',
    title: 'Trợ lý học tập theo ngữ cảnh',
    description:
      'Hỗ trợ 6 chế độ: gia sư, giải thích mã, gợi ý từng bước, gỡ lỗi, đánh giá mã nguồn và hỏi đáp bám sát nội dung bài học.',
  },
];

export function ClientHomePage() {
  const { user, openAuthModal } = useAuth();
  const [courses, setCourses] = useState<CourseListItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [problems, setProblems] = useState<ProblemListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userId = user?.id ?? '';
    let active = true;
    Promise.all([
      learningService.getCourses(userId),
      learningService.getCategories(),
      judgeService.getProblems(userId),
    ])
      .then(([crs, cats, prbs]) => {
        if (!active) return;
        setCourses(crs);
        setCategories(cats);
        setProblems(prbs);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  if (loading) return <PageSkeleton />;

  const featuredCourses = courses.slice(0, 3);
  const popularProblems = problems.slice(0, 5);

  const learningStages: LearningPathStage[] = [
    {
      step: 1,
      title: 'Nền tảng lập trình',
      description: 'Làm quen biến, điều kiện, vòng lặp và tư duy giải quyết vấn đề.',
      to: `${ROUTES.CLIENT.COURSES}?category=cat-programming`,
      status: 'completed',
      meta: 'C / C++ / C#',
    },
    {
      step: 2,
      title: 'Cấu trúc dữ liệu & Giải thuật',
      description: 'Mảng, ngăn xếp, hàng đợi, tìm kiếm nhị phân và tối ưu độ phức tạp.',
      to: `${ROUTES.CLIENT.COURSES}?category=cat-dsa`,
      status: 'in_progress',
      meta: 'Big-O & Thực hành',
    },
    {
      step: 3,
      title: 'Phát triển Web & API',
      description: 'Xây dựng giao diện React TypeScript và dịch vụ ASP.NET Core.',
      to: `${ROUTES.CLIENT.COURSES}?category=cat-frontend`,
      status: 'upcoming',
      meta: 'Frontend & Backend',
    },
    {
      step: 4,
      title: 'CSDL & Công cụ kỹ sư',
      description: 'Thiết kế PostgreSQL chuẩn 3NF, Git và đóng gói môi trường Docker.',
      to: `${ROUTES.CLIENT.COURSES}?category=cat-database`,
      status: 'upcoming',
      meta: 'SQL & DevTools',
    },
  ];

  return (
    <div className="space-y-14">
      {/* 1. Hero Section */}
      <section className="rounded-[14px] border border-[#E5E1EF] bg-white p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-xs">
        <div className="lg:col-span-6 min-w-0 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#DDD6FE] bg-[#F3E8FF] text-[12px] font-medium text-[#171329]">
            <span className="h-2 w-2 rounded-full bg-[#6D28D9]" />
            <span>Nền tảng học tập và thực hành lập trình CodeLearn</span>
          </div>

          <h1 className="text-[30px] sm:text-[38px] font-bold tracking-tight text-[#171329] leading-[1.16]">
            Học bản chất kỹ thuật, viết mã mỗi ngày và kiểm chứng ngay trên trình duyệt.
          </h1>

          <p className="text-[15px] sm:text-[16px] text-[#475569] leading-relaxed">
            CodeLearn kết hợp bài giảng có hệ thống theo 7 danh mục chuẩn, không gian luyện tập
            đa ngôn ngữ và trợ lý học tập bám sát nội dung bài học.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link to={ROUTES.CLIENT.COURSES}>
              <Button size="lg" leftIcon={<Compass className="h-4 w-4" />}>
                Khám phá khóa học
              </Button>
            </Link>
            <Link to={ROUTES.CLIENT.PROBLEMS}>
              <Button variant="secondary" size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Bắt đầu luyện tập
              </Button>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 min-w-0">
          <CodeShowcase
            filename="two_sum.cpp"
            language="C++ 17"
            code={HERO_SNIPPET}
            caption="Bài tập CL-012 • Độ phức tạp thời gian O(n) với bảng băm"
          />
        </div>
      </section>

      {/* 2. Giới thiệu về nền tảng CodeLearn */}
      <section className="space-y-5">
        <div>
          <span className="text-[12px] font-mono font-semibold uppercase tracking-wider text-[#087F8C]">
            Giới thiệu nền tảng
          </span>
          <h2 className="text-[22px] font-bold tracking-tight text-[#171329] mt-1">
            CodeLearn hỗ trợ người học như thế nào?
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PLATFORM_INTRO.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-5 rounded-[10px] border border-[#E5E1EF] bg-white space-y-3"
              >
                <div className={`h-9 w-9 rounded-[8px] border flex items-center justify-center ${item.iconBg}`}>
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <h3 className="text-[16px] font-semibold text-[#17243A]">{item.title}</h3>
                <p className="text-[13.5px] text-[#475569] leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Khóa học nổi bật */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-[22px] font-bold tracking-tight text-[#171329]">
              Khóa học nổi bật
            </h2>
            <p className="text-[14px] text-[#637189] mt-1">
              Lựa chọn lộ trình phù hợp để bắt đầu hoặc tiếp tục tiến độ hiện tại của bạn.
            </p>
          </div>
          <Link
            to={ROUTES.CLIENT.COURSES}
            className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#6D28D9] hover:text-[#171329]"
          >
            <span>Xem toàn bộ {courses.length} khóa học</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {featuredCourses.map((course) => {
            const theme = getCategoryTheme(course.categoryId);
            return (
              <Link
                key={course.id}
                to={ROUTES.CLIENT.COURSE_DETAIL(course.id)}
                className="group rounded-[12px] border border-[#E5E1EF] bg-white overflow-hidden hover:border-[#6D28D9] hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <CourseIllustration
                    categoryCode={course.categoryCode}
                    thumbnailUrl={course.thumbnailUrl}
                    title={course.title}
                  />
                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={theme.badgeTone}>{course.categoryName}</Badge>
                      <span className="text-[12px] font-medium text-[#6D28D9]">{course.level}</span>
                    </div>
                    <h3 className="text-[16px] font-semibold text-[#17243A] group-hover:text-[#6D28D9] transition-colors">
                      {course.title}
                    </h3>
                    <p className="text-[13px] text-[#637189] line-clamp-2 leading-relaxed">
                      {course.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-[#EEF2F7] space-y-2.5">
                  {course.isEnrolled ? (
                    <ProgressBar
                      value={course.completedLessonsCount}
                      max={course.lessonCount}
                      label={`Đã học ${course.completedLessonsCount}/${course.lessonCount} bài`}
                      showPercent
                      size="sm"
                    />
                  ) : (
                    <div className="flex items-center justify-between text-[12px] text-[#637189]">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5 text-[#6D28D9]" />
                        {course.chapterCount} chương • {course.lessonCount} bài học
                      </span>
                      <span className="font-medium text-[#6D28D9]">Xem chi tiết →</span>
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. Danh mục kiến thức lập trình */}
      <section className="rounded-[14px] border border-[#E5E1EF] bg-white p-6 sm:p-8 space-y-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-[22px] font-bold tracking-tight text-[#171329]">
              Danh mục kiến thức lập trình
            </h2>
            <p className="text-[14px] text-[#637189] mt-1">
              7 lĩnh vực cốt lõi được tổ chức nhất quán giữa lý thuyết và ngôn ngữ thực hành.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {categories.map((cat) => {
            const theme = getCategoryTheme(cat.id);
            return (
              <Link
                key={cat.id}
                to={`${ROUTES.CLIENT.COURSES}?category=${cat.id}`}
                className="p-4 rounded-[10px] border border-[#E5E1EF] bg-[#F8FAFC] hover:bg-white hover:border-[#6D28D9] hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {cat.thumbnailUrl && (
                        <img
                          src={cat.thumbnailUrl}
                          alt={cat.name}
                          className="h-6 w-6 rounded-[6px] object-cover border border-[#E5E1EF]"
                        />
                      )}
                      <Badge tone={theme.badgeTone}>{theme.shortLabel}</Badge>
                    </div>
                    <span className="font-mono text-[11px] text-[#637189]">{cat.code}</span>
                  </div>
                  <h3 className="text-[14.5px] font-semibold text-[#17243A]">{cat.name}</h3>
                </div>
                <p className="text-[12.5px] text-[#637189] line-clamp-2">{cat.description}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 5. Lộ trình học tập đề xuất */}
      <section className="space-y-5">
        <div>
          <h2 className="text-[22px] font-bold tracking-tight text-[#171329]">
            Lộ trình học tập đề xuất
          </h2>
          <p className="text-[14px] text-[#637189] mt-1">
            Đi từ tư duy nền tảng đến cấu trúc dữ liệu, phát triển ứng dụng và cơ sở dữ liệu.
          </p>
        </div>
        <LearningPath stages={learningStages} />
      </section>

      {/* 6. Bài tập lập trình tiêu biểu & Môi trường thực hành */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 min-w-0 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[22px] font-bold tracking-tight text-[#171329]">
                Bài tập lập trình tiêu biểu
              </h2>
              <p className="text-[14px] text-[#637189] mt-0.5">
                Rèn luyện kỹ năng giải thuật, SQL và xử lý chuỗi với bộ kiểm thử tự động.
              </p>
            </div>
            <Link
              to={ROUTES.CLIENT.PROBLEMS}
              className="text-[13px] font-medium text-[#6D28D9] hover:underline"
            >
              Tất cả bài tập →
            </Link>
          </div>

          <div className="border border-[#E5E1EF] rounded-[12px] divide-y divide-[#EEF2F7] bg-white shadow-xs overflow-hidden">
            {popularProblems.map((p) => (
              <Link
                key={p.id}
                to={ROUTES.CLIENT.PROBLEM_WORKSPACE(p.id)}
                onClick={(e) => {
                  if (!user) {
                    e.preventDefault();
                    openAuthModal({
                      mode: 'login',
                      message: 'Vui lòng đăng nhập hoặc đăng ký để vào làm bài tập.',
                      redirectTo: ROUTES.CLIENT.PROBLEM_WORKSPACE(p.id),
                    });
                  }
                }}
                className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F8FAFC] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {p.isSolved ? (
                    <CheckCircle2 className="h-4 w-4 text-[#16834A] shrink-0" />
                  ) : (
                    <FileCode2 className="h-4 w-4 text-[#6D28D9] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-[#17243A] truncate">
                      <span className="font-mono text-[#637189] mr-2">{p.code}</span>
                      {p.title}
                    </p>
                    <p className="text-[12px] text-[#637189]">{p.categoryName}</p>
                  </div>
                </div>
                <Badge
                  tone={
                    p.difficulty === 'Easy'
                      ? 'success'
                      : p.difficulty === 'Medium'
                        ? 'warning'
                        : 'error'
                  }
                >
                  {p.difficulty}
                </Badge>
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 min-w-0 rounded-[10px] border border-[#1E293B] bg-[#0F172A] text-white p-6 space-y-5">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#1E293B] text-[#38BDF8] text-[12px] font-mono uppercase tracking-wider border border-[#334155]">
            <Terminal className="h-3.5 w-3.5" />
            <span>Môi trường thực hành Code</span>
          </div>
          <h3 className="text-[20px] font-semibold leading-snug text-white">
            Viết mã với Monaco Editor, chạy thử tức thì và theo dõi kết quả từng test mẫu.
          </h3>
          <ul className="space-y-2.5 text-[13.5px] text-[#94A3B8]">
            <li>• Hỗ trợ C, C++, Python, Java, C#, JavaScript, TypeScript, SQL và Bash.</li>
            <li>• Tự động nạp danh sách ngôn ngữ hợp lệ theo từng danh mục bài tập.</li>
            <li>• Tách biệt rõ Chạy thử (Run) và Nộp bài chính thức (Submit).</li>
          </ul>
          <Link to={ROUTES.CLIENT.PROBLEMS} className="inline-block pt-1">
            <Button variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Mở không gian luyện code
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
