import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileCode2,
  Layers,
  MessageSquareText,
  PlayCircle,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { env } from '@/config/env';
import { CodeShowcase } from '@/features/client/shared/components/CodeShowcase';
import { CourseIllustration } from '@/features/client/shared/components/CourseIllustration';
import {
  judgeService,
  learningService,
  type CourseListItem,
  type ProblemListItem,
} from '@/services';
import { Badge } from '@/shared/components/ui/Badge';
import { BrandLogo } from '@/shared/components/ui/BrandLogo';
import { Button } from '@/shared/components/ui/Button';
import { ThemeToggle } from '@/shared/components/ui/ThemeToggle';
import type { Category } from '@/shared/types/learning.types';
import { getCategoryTheme } from '@/shared/utils/category-theme';

const LANDING_CODE = `public class Solution {
    public static int BinarySearch(int[] arr, int target) {
        int left = 0, right = arr.Length - 1;
        while (left <= right) {
            int mid = left + (right - left) / 2;
            if (arr[mid] == target) return mid;
            if (arr[mid] < target) left = mid + 1;
            else right = mid - 1;
        }
        return -1;
    }
}`;

const LEARNING_STEPS = [
  {
    step: '01',
    icon: <BookOpen className="h-5 w-5 text-[#1769D2]" />,
    bg: 'bg-[#EAF3FF]',
    title: 'Học bài giảng có chiều sâu',
    description:
      'Mỗi bài học kết hợp video hướng dẫn, giáo trình Markdown chi tiết, ví dụ code có output và bảng lỗi thường gặp.',
  },
  {
    step: '02',
    icon: <FileCode2 className="h-5 w-5 text-[#087F8C]" />,
    bg: 'bg-[#DFF7F5]',
    title: 'Thực hành ngay trên trình soạn thảo',
    description:
      'Chuyển từ bài học sang bài tập liên quan, chọn ngôn ngữ hợp lệ, Chạy thử với test mẫu và Nộp bài để chấm tự động.',
  },
  {
    step: '03',
    icon: <TrendingUp className="h-5 w-5 text-[#E87524]" />,
    bg: 'bg-[#FFF0E3]',
    title: 'Theo dõi tiến độ & hỏi đáp AI',
    description:
      'Ghi nhận từng bài hoàn thành, tích lũy điểm từ lần Accepted đầu tiên và sử dụng 6 chế độ trợ lý AI khi gặp vướng mắc.',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredCourses, setFeaturedCourses] = useState<CourseListItem[]>([]);
  const [sampleProblems, setSampleProblems] = useState<ProblemListItem[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      learningService.getCategories(),
      learningService.getCourses('guest'),
      judgeService.getProblems('guest'),
    ])
      .then(([cats, courses, problems]) => {
        if (!active) return;
        setCategories(cats);
        setFeaturedCourses(courses.slice(0, 4));
        setSampleProblems(problems.slice(0, 6));
      })
      .catch(() => {
        // Fallback gracefully if mock fails
      });
    return () => {
      active = false;
    };
  }, []);

  const dashboardRoute =
    user?.role === 'Admin' ? ROUTES.ADMIN.DASHBOARD : ROUTES.CLIENT.HOME;

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#17243A] flex flex-col">
      {/* Header */}
      <header className="h-16 border-b border-[#E3E9F2] bg-white sticky top-0 z-20 shadow-xs">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link to={ROUTES.HOME} className="inline-flex items-center text-[#0F172A] dark:text-[#F1F5F9]">
            <BrandLogo size="md" textClassName="text-[17px]" />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-[14px] font-medium text-[#475569]">
            <a href="#categories" className="hover:text-[#1769D2] transition-colors">
              Danh mục
            </a>
            <a href="#featured-courses" className="hover:text-[#1769D2] transition-colors">
              Khóa học nổi bật
            </a>
            <a href="#sample-problems" className="hover:text-[#1769D2] transition-colors">
              Bài tập mẫu
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle size="sm" />
            {env.useMock && (
              <Badge tone="teal" className="hidden sm:inline-flex">
                Bản Demo
              </Badge>
            )}
            {user ? (
              <Link to={dashboardRoute}>
                <Button size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Vào không gian học tập
                </Button>
              </Link>
            ) : (
              <>
                <Link to={ROUTES.LOGIN}>
                  <Button variant="outline" size="sm">
                    Đăng nhập
                  </Button>
                </Link>
                <Link to={ROUTES.REGISTER}>
                  <Button size="sm">Đăng ký học</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-[#E3E9F2] bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 min-w-0 space-y-5">
              <Badge tone="info" icon={<PlayCircle className="h-3.5 w-3.5" />}>
                Học tập • Thực hành Code • Trợ lý AI
              </Badge>
              <h1 className="text-[32px] sm:text-[42px] font-bold tracking-tight text-[#123B75] leading-[1.15]">
                Học lập trình bài bản từ nền tảng đến thực hành giải thuật.
              </h1>
              <p className="text-[16px] text-[#475569] leading-relaxed">
                CodeLearn cung cấp lộ trình 7 danh mục chuẩn kỹ sư phần mềm, bài giảng video kết hợp
                giáo trình tiếng Việt chi tiết và không gian luyện tập đa ngôn ngữ.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to={user ? ROUTES.CLIENT.COURSES : ROUTES.LOGIN}>
                  <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Khám phá khóa học
                  </Button>
                </Link>
                <Link to={user ? ROUTES.CLIENT.PROBLEMS : ROUTES.LOGIN}>
                  <Button variant="secondary" size="lg" leftIcon={<FileCode2 className="h-4 w-4" />}>
                    Xem bài tập
                  </Button>
                </Link>
                {!user && (
                  <Link to={ROUTES.REGISTER}>
                    <Button variant="outline" size="lg">
                      Đăng ký học
                    </Button>
                  </Link>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-5 pt-2 text-[13px] text-[#637189]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#16834A]" />7 danh mục chuẩn
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#16834A]" />
                  12 khóa học có lộ trình chương/bài
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#16834A]" />
                  30+ bài tập đa ngôn ngữ
                </span>
              </div>
            </div>

            <div className="lg:col-span-6 min-w-0">
              <CodeShowcase
                filename="BinarySearch.cs"
                language="C#"
                code={LANDING_CODE}
                caption="Thực hành thuật toán với trình soạn thảo mã nguồn trực tuyến"
              />
            </div>
          </div>
        </section>

        {/* 7 Categories Strip */}
        <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-[22px] font-bold text-[#123B75]">7 danh mục học tập cốt lõi</h2>
              <p className="text-[14px] text-[#637189] mt-1">
                Phân nhóm kiến thức rõ ràng từ tư duy nền tảng đến Frontend, Backend, CSDL và DevTools.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {categories.map((cat) => {
              const theme = getCategoryTheme(cat.id);
              return (
                <Link
                  key={cat.id}
                  to={user ? `${ROUTES.CLIENT.COURSES}?category=${cat.id}` : ROUTES.LOGIN}
                  className="p-4 rounded-[10px] border border-[#E3E9F2] bg-white hover:border-[#1769D2] transition-colors space-y-2 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {cat.thumbnailUrl && (
                        <img
                          src={cat.thumbnailUrl}
                          alt={cat.name}
                          className="h-6 w-6 rounded-[6px] object-cover border border-[#E3E9F2]"
                        />
                      )}
                      <Badge tone={theme.badgeTone}>{theme.shortLabel}</Badge>
                    </div>
                    <span className="text-[11px] font-mono text-[#637189]">{cat.code}</span>
                  </div>
                  <h3 className="text-[15px] font-semibold text-[#17243A]">{cat.name}</h3>
                  <p className="text-[13px] text-[#637189] line-clamp-2">{cat.description}</p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Featured Courses */}
        <section id="featured-courses" className="bg-white border-y border-[#E3E9F2] py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-[22px] font-bold text-[#123B75]">Khóa học nổi bật</h2>
                <p className="text-[14px] text-[#637189] mt-1">
                  Bắt đầu với các lộ trình trọng tâm có video bài giảng và bài tập thực hành gắn kèm.
                </p>
              </div>
              <Link to={user ? ROUTES.CLIENT.COURSES : ROUTES.LOGIN}>
                <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Xem tất cả khóa học
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {featuredCourses.map((course) => {
                const theme = getCategoryTheme(course.categoryId);
                return (
                  <Link
                    key={course.id}
                    to={user ? ROUTES.CLIENT.COURSE_DETAIL(course.id) : ROUTES.LOGIN}
                    className="rounded-[12px] border border-[#E3E9F2] bg-white overflow-hidden hover:border-[#1769D2] hover:shadow-sm transition-all flex flex-col"
                  >
                    <CourseIllustration
                      categoryCode={course.categoryCode}
                      thumbnailUrl={course.thumbnailUrl}
                      title={course.title}
                      compact
                    />
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <Badge tone={theme.badgeTone}>{course.categoryName}</Badge>
                        </div>
                        <h3 className="text-[15px] font-semibold text-[#17243A] line-clamp-2">
                          {course.title}
                        </h3>
                        <p className="text-[13px] text-[#637189] line-clamp-2">{course.description}</p>
                      </div>
                      <div className="pt-2 border-t border-[#EEF2F7] flex items-center justify-between text-[12px] text-[#637189]">
                        <span className="inline-flex items-center gap-1">
                          <Layers className="h-3.5 w-3.5" />
                          {course.chapterCount} chương • {course.lessonCount} bài
                        </span>
                        <span className="font-medium text-[#1769D2]">{course.level}</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works: Học - Thực hành - Theo dõi */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <div className="mb-8">
            <h2 className="text-[22px] font-bold text-[#123B75]">
              Quy trình Học – Thực hành – Theo dõi tiến độ
            </h2>
            <p className="text-[14px] text-[#637189] mt-1">
              Mọi thành phần được kết nối liên thông giúp người học không bị đứt quãng giữa lý thuyết và viết code.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {LEARNING_STEPS.map((item) => (
              <div
                key={item.step}
                className="p-6 rounded-[12px] border border-[#E3E9F2] bg-white space-y-3 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <div className={`h-10 w-10 rounded-[8px] ${item.bg} flex items-center justify-center`}>
                    {item.icon}
                  </div>
                  <span className="text-[12px] font-mono font-semibold text-[#94A3B8]">
                    BƯỚC {item.step}
                  </span>
                </div>
                <h3 className="text-[16px] font-semibold text-[#17243A]">{item.title}</h3>
                <p className="text-[14px] text-[#475569] leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Sample Problems */}
        <section id="sample-problems" className="bg-white border-t border-[#E3E9F2] py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-[22px] font-bold text-[#123B75]">Bài tập thực hành mẫu</h2>
                <p className="text-[14px] text-[#637189] mt-1">
                  Luyện tập từ bài cơ bản đến thuật toán nâng cao và truy vấn SQL.
                </p>
              </div>
              <Link to={user ? ROUTES.CLIENT.PROBLEMS : ROUTES.LOGIN}>
                <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Mở danh sách bài tập
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sampleProblems.map((prb) => (
                <Link
                  key={prb.id}
                  to={user ? ROUTES.CLIENT.PROBLEM_WORKSPACE(prb.id) : ROUTES.LOGIN}
                  className="p-4 rounded-[10px] border border-[#E3E9F2] bg-[#F7F9FC] hover:bg-white hover:border-[#1769D2] transition-all flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <span className="text-[11px] font-mono font-semibold text-[#637189]">{prb.code}</span>
                    <p className="text-[14px] font-semibold text-[#17243A] truncate">{prb.title}</p>
                    <p className="text-[12px] text-[#637189]">{prb.categoryName}</p>
                  </div>
                  <Badge
                    tone={
                      prb.difficulty === 'Easy'
                        ? 'success'
                        : prb.difficulty === 'Medium'
                          ? 'warning'
                          : 'error'
                    }
                  >
                    {prb.difficulty}
                  </Badge>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E3E9F2] bg-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-[#637189]">
          <div className="flex items-center gap-2">
            <MessageSquareText className="h-4 w-4 text-[#1769D2]" />
            <span>CodeLearn — Website hỗ trợ học tập và thực hành lập trình tích hợp AI</span>
          </div>
          <span>Phiên bản giao diện Demo (Client & Admin)</span>
        </div>
      </footer>
    </div>
  );
}
