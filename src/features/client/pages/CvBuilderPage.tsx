import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  Check,
  Download,
  FileText,
  FileUser,
  ImagePlus,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { analyticsService } from '@/services';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { useToast } from '@/shared/components/feedback/Toast';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Textarea } from '@/shared/components/ui/Textarea';
import { cn } from '@/shared/utils/cn';

type CvTemplateId =
  | 'harvard'
  | 'modern-2col'
  | 'silicon'
  | 'fresher'
  | 'enterprise-exec'
  | 'enterprise-clean';
type CvColorId = 'blue' | 'navy' | 'teal' | 'slate' | 'violet' | 'crimson';

const CV_COLORS: Array<{
  id: CvColorId;
  label: string;
  primary: string;
  darkBg: string;
  softBg: string;
  softBorder: string;
  lightText: string;
}> = [
  {
    id: 'blue',
    label: 'Xanh dương',
    primary: '#6D28D9',
    darkBg: '#0F172A',
    softBg: '#F5F3FF',
    softBorder: '#DDD6FE',
    lightText: '#93C5FD',
  },
  {
    id: 'navy',
    label: 'Xanh Navy',
    primary: '#1E3A8A',
    darkBg: '#172554',
    softBg: '#F5F3FF',
    softBorder: '#DDD6FE',
    lightText: '#DDD6FE',
  },
  {
    id: 'teal',
    label: 'Xanh ngọc',
    primary: '#0D9488',
    darkBg: '#134E4A',
    softBg: '#F0FDFA',
    softBorder: '#99F6E4',
    lightText: '#99F6E4',
  },
  {
    id: 'slate',
    label: 'Than tối giản',
    primary: '#334155',
    darkBg: '#0F172A',
    softBg: '#F1F5F9',
    softBorder: '#CBD5E1',
    lightText: '#CBD5E1',
  },
  {
    id: 'violet',
    label: 'Tím đậm',
    primary: '#6D28D9',
    darkBg: '#2E1065',
    softBg: '#F5F3FF',
    softBorder: '#DDD6FE',
    lightText: '#DDD6FE',
  },
  {
    id: 'crimson',
    label: 'Đỏ rượu',
    primary: '#9F1239',
    darkBg: '#4C0519',
    softBg: '#FFF1F2',
    softBorder: '#FECDD3',
    lightText: '#FECDD3',
  },
];

interface CvProjectItem {
  id: string;
  name: string;
  role: string;
  period: string;
  githubUrl: string;
  description: string;
}

const CV_TEMPLATES: Array<{
  id: CvTemplateId;
  name: string;
  tag: string;
  hasPhoto: boolean;
  desc: string;
}> = [
  {
    id: 'enterprise-exec',
    name: 'Corporate Executive',
    tag: 'Doanh nghiệp',
    hasPhoto: true,
    desc: 'Chuẩn tập đoàn/ngân hàng: ảnh góc phải, tiêu đề trang trọng, phân mục rõ ràng.',
  },
  {
    id: 'enterprise-clean',
    name: 'Enterprise 2-Column',
    tag: 'Chuyên nghiệp',
    hasPhoto: true,
    desc: '2 cột nền sáng thanh lịch cho vị trí Kỹ sư Phần mềm tại doanh nghiệp.',
  },
  {
    id: 'modern-2col',
    name: 'Modern Tech 2-Column',
    tag: 'Phổ biến nhất',
    hasPhoto: true,
    desc: 'Thanh trái nền tối nổi bật ảnh & kỹ năng; cột phải trình bày dự án.',
  },
  {
    id: 'harvard',
    name: 'Harvard ATS Classic',
    tag: 'Chuẩn quốc tế',
    hasPhoto: false,
    desc: '1 cột thanh lịch, tối ưu vượt qua hệ thống lọc CV tự động (ATS).',
  },
  {
    id: 'silicon',
    name: 'Minimalist Silicon',
    tag: 'Tinh gọn',
    hasPhoto: false,
    desc: 'Phong cách kỹ sư phần mềm hiện đại, đường nhấn xanh tinh tế.',
  },
  {
    id: 'fresher',
    name: 'Fresher / Thực tập',
    tag: 'Sinh viên IT',
    hasPhoto: true,
    desc: 'Đưa Học vấn, Dự án cá nhân và Thành tích CodeLearn lên trọng tâm.',
  },
];

function TemplateThumbnail({ id }: { id: CvTemplateId }) {
  if (id === 'enterprise-exec') {
    return (
      <div className="w-full h-24 rounded-[6px] border border-[#E2E8F0] bg-white p-2.5 space-y-1.5">
        <div className="flex items-start justify-between gap-2 border-b-2 border-[#1E3A8A] pb-1.5">
          <div className="space-y-1 flex-1">
            <div className="h-2 w-2/3 rounded bg-[#0F172A]" />
            <div className="h-1.5 w-1/2 rounded bg-[#6D28D9]" />
          </div>
          <div className="h-6 w-6 rounded-[4px] bg-[#CBD5E1] shrink-0" />
        </div>
        <div className="space-y-1 pt-0.5">
          <div className="h-1 w-full rounded bg-[#E2E8F0]" />
          <div className="h-1 w-5/6 rounded bg-[#E2E8F0]" />
        </div>
      </div>
    );
  }
  if (id === 'enterprise-clean') {
    return (
      <div className="w-full h-24 rounded-[6px] border border-[#E2E8F0] bg-white overflow-hidden grid grid-cols-12">
        <div className="col-span-4 bg-[#F1F5F9] border-r border-[#E2E8F0] p-2 space-y-1.5">
          <div className="h-5 w-5 rounded-[4px] bg-[#94A3B8]" />
          <div className="h-1.5 w-full rounded bg-[#CBD5E1]" />
          <div className="h-1 w-4/5 rounded bg-[#CBD5E1]" />
        </div>
        <div className="col-span-8 p-2 space-y-1.5">
          <div className="h-2 w-2/3 rounded bg-[#0F172A]" />
          <div className="h-1.5 w-1/2 rounded bg-[#6D28D9]" />
          <div className="h-1 w-full rounded bg-[#E2E8F0]" />
          <div className="h-1 w-5/6 rounded bg-[#E2E8F0]" />
        </div>
      </div>
    );
  }
  if (id === 'modern-2col') {
    return (
      <div className="w-full h-24 rounded-[6px] border border-[#E2E8F0] bg-white overflow-hidden grid grid-cols-12">
        <div className="col-span-4 bg-[#0F172A] p-2 space-y-1.5">
          <div className="h-4 w-4 rounded-full bg-[#7C3AED]" />
          <div className="h-1.5 w-full rounded bg-[#334155]" />
          <div className="h-1.5 w-3/4 rounded bg-[#334155]" />
          <div className="pt-1 space-y-1">
            <div className="h-1 w-full rounded bg-[#1E293B]" />
            <div className="h-1 w-4/5 rounded bg-[#1E293B]" />
          </div>
        </div>
        <div className="col-span-8 p-2 space-y-1.5">
          <div className="h-2 w-2/3 rounded bg-[#0F172A]" />
          <div className="h-1.5 w-1/2 rounded bg-[#6D28D9]" />
          <div className="pt-1 space-y-1">
            <div className="h-1 w-full rounded bg-[#E2E8F0]" />
            <div className="h-1 w-5/6 rounded bg-[#E2E8F0]" />
            <div className="h-1 w-full rounded bg-[#E2E8F0]" />
          </div>
        </div>
      </div>
    );
  }
  if (id === 'harvard') {
    return (
      <div className="w-full h-24 rounded-[6px] border border-[#E2E8F0] bg-white p-2.5 space-y-1.5">
        <div className="mx-auto h-2 w-1/2 rounded bg-[#0F172A]" />
        <div className="mx-auto h-1 w-2/3 rounded bg-[#94A3B8]" />
        <div className="border-b border-[#0F172A] pt-1" />
        <div className="space-y-1 pt-0.5">
          <div className="h-1.5 w-1/4 rounded bg-[#334155]" />
          <div className="h-1 w-full rounded bg-[#E2E8F0]" />
          <div className="h-1 w-5/6 rounded bg-[#E2E8F0]" />
        </div>
      </div>
    );
  }
  if (id === 'silicon') {
    return (
      <div className="w-full h-24 rounded-[6px] border border-[#E2E8F0] bg-white p-2.5 space-y-1.5">
        <div className="border-l-2 border-[#6D28D9] pl-2 space-y-1">
          <div className="h-2 w-1/2 rounded bg-[#0F172A]" />
          <div className="h-1.5 w-1/3 rounded bg-[#6D28D9]" />
        </div>
        <div className="flex gap-1 pt-1">
          <div className="h-2 w-8 rounded bg-[#F5F3FF]" />
          <div className="h-2 w-8 rounded bg-[#F5F3FF]" />
          <div className="h-2 w-8 rounded bg-[#F5F3FF]" />
        </div>
        <div className="space-y-1 pt-0.5">
          <div className="h-1 w-full rounded bg-[#E2E8F0]" />
          <div className="h-1 w-4/5 rounded bg-[#E2E8F0]" />
        </div>
      </div>
    );
  }
  return (
    <div className="w-full h-24 rounded-[6px] border border-[#E2E8F0] bg-white overflow-hidden">
      <div className="h-6 bg-[#1E3A8A] px-2.5 flex items-center justify-between">
        <div className="h-2 w-1/3 rounded bg-white" />
        <div className="h-1.5 w-1/5 rounded bg-[#93C5FD]" />
      </div>
      <div className="p-2.5 space-y-1.5">
        <div className="h-1.5 w-1/3 rounded bg-[#6D28D9]" />
        <div className="h-1 w-full rounded bg-[#E2E8F0]" />
        <div className="h-1 w-5/6 rounded bg-[#E2E8F0]" />
      </div>
    </div>
  );
}

export function CvBuilderPage() {
  const { user, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [template, setTemplate] = useState<CvTemplateId>('enterprise-exec');
  const [colorId, setColorId] = useState<CvColorId>('navy');
  const activeColor = CV_COLORS.find((c) => c.id === colorId) ?? CV_COLORS[0];
  const activeTemplateMeta = CV_TEMPLATES.find((t) => t.id === template) ?? CV_TEMPLATES[0];

  const [cvPhotoUrl, setCvPhotoUrl] = useState<string | null>(user?.avatarUrl ?? null);
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [jobTitle, setJobTitle] = useState('Fresher Software Developer (.NET / React)');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phoneNumber ?? '0912 345 678');
  const [location, setLocation] = useState('TP. Hồ Chí Minh');
  const [github, setGithub] = useState('github.com/codelearn-learner');
  const [summary, setSummary] = useState(
    user?.bio ||
      'Lập trình viên có nền tảng vững về cấu trúc dữ liệu, giải thuật và phát triển ứng dụng web với React, TypeScript, ASP.NET Core và PostgreSQL.'
  );
  const [skills, setSkills] = useState(
    'C#, ASP.NET Core, TypeScript, React, PostgreSQL, SQL, Git, Docker, Thuật toán & CTDL'
  );
  const [educationSchool, setEducationSchool] = useState(
    'Đại học Công nghệ Thông tin — Ngành Kỹ thuật Phần mềm'
  );
  const [educationPeriod, setEducationPeriod] = useState('2022 – 2026 • GPA: 3.4 / 4.0');
  const [projects, setProjects] = useState<CvProjectItem[]>([
    {
      id: 'prj-1',
      name: 'Nền tảng học tập & thực hành lập trình CodeLearn',
      role: 'Full-stack Developer',
      period: '08/2026 – Hiện tại',
      githubUrl: 'https://github.com/codelearn-learner/codelearn-platform',
      description:
        'Xây dựng giao diện học bài Markdown + Video, trình soạn thảo Monaco, chấm bài nhiều ngôn ngữ và thiết kế CSDL PostgreSQL chuẩn 3NF.',
    },
    {
      id: 'prj-2',
      name: 'Hệ thống quản lý thư viện & tra cứu sách',
      role: 'Backend Developer',
      period: '02/2026 – 06/2026',
      githubUrl: 'https://github.com/codelearn-learner/library-api-dotnet',
      description:
        'Phát triển RESTful API bằng ASP.NET Core, xác thực JWT và tối ưu truy vấn tìm kiếm trên PostgreSQL.',
    },
  ]);

  const [stats, setStats] = useState<{ solvedCount: number; totalPoints: number } | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    if (!user) return;
    analyticsService
      .getAchievements(user.id)
      .then((res) => setStats({ solvedCount: res.solvedCount, totalPoints: res.totalPoints }))
      .catch(() => {});
  }, [user?.id]);

  const handleResetFromProfile = () => {
    if (!user) {
      openAuthModal({
        mode: 'login',
        message: 'Vui lòng đăng nhập để đồng bộ thông tin từ hồ sơ CodeLearn.',
        redirectTo: ROUTES.CLIENT.CV_BUILDER,
      });
      return;
    }
    setFullName(user.fullName);
    setEmail(user.email);
    setPhone(user.phoneNumber ?? '');
    setSummary(user.bio ?? '');
    setCvPhotoUrl(user.avatarUrl ?? null);
    showToast('Đã đồng bộ thông tin từ hồ sơ CodeLearn.', 'success');
  };

  const handleCvPhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Vui lòng chọn tệp ảnh hợp lệ (PNG, JPG, WebP).', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('Dung lượng ảnh tối đa là 2MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCvPhotoUrl(reader.result);
        showToast('Đã cập nhật ảnh chân dung cho CV.', 'success');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const getSafeFileName = () => {
    const raw = (fullName || 'CodeLearn_CV')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9\s_-]/g, '')
      .trim()
      .replace(/\s+/g, '_');
    return `CV_${raw || 'CodeLearn'}`;
  };

  const handleDownloadPdf = async () => {
    const sheet = document.getElementById('cv-print-sheet');
    if (!sheet) return;
    setDownloadingPdf(true);
    try {
      const dataUrl = await toPng(sheet, {
        pixelRatio: 2,
        backgroundColor: '#FFFFFF',
      });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgProps = pdf.getImageProperties(dataUrl);
      const imgWidth = pageWidth;
      const imgHeight = (imgProps.height * imgWidth) / imgProps.width;

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(dataUrl, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 1) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(dataUrl, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      const fileName = `${getSafeFileName()}.pdf`;
      pdf.save(fileName);
      showToast(`Đã tải xuống ${fileName} về máy.`, 'success');
    } catch {
      showToast('Không thể tạo file PDF trực tiếp. Bạn có thể dùng nút In hoặc Tải file HTML.', 'error');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadHtml = () => {
    const sheet = document.getElementById('cv-print-sheet');
    if (!sheet) return;
    const htmlDoc = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>${getSafeFileName()}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>body{font-family:Inter,system-ui,sans-serif;background:#f8fafc;padding:24px;}#cv-wrap{max-width:820px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;}</style>
</head>
<body><div id="cv-wrap">${sheet.innerHTML}</div></body>
</html>`;
    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${getSafeFileName()}.html`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã tải xuống ${getSafeFileName()}.html về máy.`, 'success');
  };

  const handleAddProject = () => {
    setProjects((prev) => [
      ...prev,
      {
        id: `prj-${Date.now()}`,
        name: 'Tên dự án / Kinh nghiệm mới',
        role: 'Vai trò tham gia',
        period: 'Thời gian',
        githubUrl: 'https://github.com/username/project-repo',
        description: 'Mô tả ngắn công nghệ sử dụng và kết quả đạt được...',
      },
    ]);
  };

  const handleUpdateProject = (id: string, field: keyof CvProjectItem, value: string) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  const handleRemoveProject = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
  };

  const skillList = skills
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="print:hidden space-y-6">
        <PageHeader
          title="Tạo CV theo mẫu chuẩn hiện hành"
          description="Chọn 1 trong 6 mẫu CV chuẩn doanh nghiệp và kỹ sư phần mềm, điền thông tin và tải PDF trực tiếp."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={handleResetFromProfile}
              >
                Đồng bộ hồ sơ
              </Button>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Download className="h-4 w-4" />}
                onClick={handleDownloadHtml}
              >
                Tải file HTML
              </Button>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Printer className="h-4 w-4" />}
                onClick={() => window.print()}
              >
                In
              </Button>
              <Button
                size="sm"
                loading={downloadingPdf}
                leftIcon={<Download className="h-4 w-4" />}
                onClick={() => void handleDownloadPdf()}
              >
                Tải xuống PDF
              </Button>
            </div>
          }
        />

        {/* Visual Template Gallery */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3.5 rounded-[10px] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827]">
          <div className="flex items-center gap-2 text-[13px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
            <span>Màu chủ đạo CV:</span>
            <span className="text-[#64748B] font-normal">{activeColor.label}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {CV_COLORS.map((c) => {
              const selected = c.id === colorId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColorId(c.id)}
                  title={c.label}
                  aria-label={`Chọn màu ${c.label}`}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-[12px] font-medium transition-all',
                    selected
                      ? 'border-[#0F172A] dark:border-white bg-[#F1F5F9] dark:bg-[#1E293B] text-[#0F172A] dark:text-white'
                      : 'border-[#E2E8F0] dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1] hover:border-[#94A3B8]'
                  )}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full shrink-0 border border-black/10"
                    style={{ backgroundColor: c.primary }}
                  />
                  <span>{c.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-3 rounded-[8px] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#161E2E] flex items-center gap-2 text-[12.5px] text-[#475569] dark:text-[#CBD5E1]">
          <FileText className="h-4 w-4 text-[#6D28D9] shrink-0" />
          <span>
            Nhấn <strong>Tải xuống PDF</strong> để tải trực tiếp file <code>.pdf</code> chuẩn A4 về máy, hoặc dùng <strong>Tải file HTML</strong> / <strong>In</strong> theo nhu cầu.
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {CV_TEMPLATES.map((tpl) => {
            const active = template === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setTemplate(tpl.id)}
                className={cn(
                  'p-3.5 rounded-[10px] border text-left transition-all space-y-3 bg-white relative',
                  active
                    ? 'border-[#6D28D9] ring-2 ring-[#6D28D9]/20'
                    : 'border-[#E2E8F0] hover:border-[#94A3B8]'
                )}
              >
                <TemplateThumbnail id={tpl.id} />
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13.5px] font-semibold text-[#0F172A] truncate">{tpl.name}</p>
                    <Badge tone={active ? 'info' : 'neutral'}>{tpl.tag}</Badge>
                  </div>
                  <p className="text-[12px] text-[#64748B] line-clamp-2">{tpl.desc}</p>
                </div>
                {active && (
                  <span className="absolute top-2 right-2 h-5 w-5 rounded-full bg-[#6D28D9] text-white flex items-center justify-center shadow-xs">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Structured Form Left + Live A4 CV Preview Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card padding="lg" className="lg:col-span-5 space-y-4 print:hidden">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#0F172A] flex items-center gap-2">
              <FileUser className="h-4 w-4 text-[#6D28D9]" />
              <span>Điền thông tin vào mẫu</span>
            </h2>
            <Badge tone="info">Cập nhật trực tiếp</Badge>
          </div>

          {activeTemplateMeta.hasPhoto && (
            <div className="p-3.5 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar name={fullName || 'U'} src={cvPhotoUrl} size="md" />
                <div>
                  <p className="text-[13px] font-semibold text-[#0F172A]">Ảnh chân dung CV</p>
                  <p className="text-[11.5px] text-[#64748B]">PNG/JPG/WebP, tối đa 2MB</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleCvPhotoUpload}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  leftIcon={<ImagePlus className="h-3.5 w-3.5" />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Đẩy ảnh lên
                </Button>
                {cvPhotoUrl && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setCvPhotoUrl(null)}
                  >
                    Xóa
                  </Button>
                )}
              </div>
            </div>
          )}

          <FormField label="Họ và tên" htmlFor="cv-name">
            <Input id="cv-name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </FormField>
          <FormField label="Vị trí ứng tuyển" htmlFor="cv-role">
            <Input id="cv-role" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Email" htmlFor="cv-email">
              <Input id="cv-email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </FormField>
            <FormField label="Số điện thoại" htmlFor="cv-phone">
              <Input id="cv-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </FormField>
            <FormField label="Khu vực" htmlFor="cv-loc">
              <Input id="cv-loc" value={location} onChange={(e) => setLocation(e.target.value)} />
            </FormField>
            <FormField label="GitHub / Portfolio" htmlFor="cv-git">
              <Input id="cv-git" value={github} onChange={(e) => setGithub(e.target.value)} />
            </FormField>
          </div>

          <FormField label="Mục tiêu nghề nghiệp" htmlFor="cv-sum">
            <Textarea id="cv-sum" rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} />
          </FormField>

          <FormField label="Kỹ năng (ngăn cách bằng dấu phẩy)" htmlFor="cv-skills">
            <Textarea id="cv-skills" rows={2} value={skills} onChange={(e) => setSkills(e.target.value)} />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Trường / Ngành học" htmlFor="cv-edu-school">
              <Input
                id="cv-edu-school"
                value={educationSchool}
                onChange={(e) => setEducationSchool(e.target.value)}
              />
            </FormField>
            <FormField label="Niên khóa & GPA" htmlFor="cv-edu-period">
              <Input
                id="cv-edu-period"
                value={educationPeriod}
                onChange={(e) => setEducationPeriod(e.target.value)}
              />
            </FormField>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#E2E8F0]">
            <div className="flex items-center justify-between">
              <span className="text-[13.5px] font-semibold text-[#0F172A]">
                Dự án & Kinh nghiệm ({projects.length})
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={handleAddProject}
              >
                Thêm mục
              </Button>
            </div>
            <div className="space-y-3">
              {projects.map((p) => (
                <div
                  key={p.id}
                  className="p-3 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Input
                      value={p.name}
                      onChange={(e) => handleUpdateProject(p.id, 'name', e.target.value)}
                      placeholder="Tên dự án / công ty"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-[#DC2626] shrink-0"
                      onClick={() => handleRemoveProject(p.id)}
                      aria-label="Xóa mục"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      value={p.role}
                      onChange={(e) => handleUpdateProject(p.id, 'role', e.target.value)}
                      placeholder="Vai trò"
                    />
                    <Input
                      value={p.period}
                      onChange={(e) => handleUpdateProject(p.id, 'period', e.target.value)}
                      placeholder="Thời gian"
                    />
                  </div>
                  <Input
                    value={p.githubUrl}
                    onChange={(e) => handleUpdateProject(p.id, 'githubUrl', e.target.value)}
                    placeholder="Link GitHub / Demo (https://github.com/...)"
                  />
                  <Textarea
                    rows={2}
                    value={p.description}
                    onChange={(e) => handleUpdateProject(p.id, 'description', e.target.value)}
                    placeholder="Mô tả chi tiết..."
                  />
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Live CV Sheet (Always crisp white paper style for printing) */}
        <div className="lg:col-span-7 min-w-0">
          <div
            id="cv-print-sheet"
            className="rounded-[10px] border border-[#E2E8F0] bg-white text-[#0F172A] shadow-sm overflow-hidden"
            style={{ backgroundColor: '#FFFFFF', color: '#0F172A' }}
          >
            {/* TEMPLATE 1: MODERN 2-COLUMN */}
            {template === 'modern-2col' && (
              <div className="grid grid-cols-1 sm:grid-cols-12 min-h-[760px]">
                <div
                  className="sm:col-span-4 p-6 space-y-5 text-white"
                  style={{ backgroundColor: activeColor.darkBg, color: '#F8FAFC' }}
                >
                  <div className="space-y-3">
                    <Avatar name={fullName || 'U'} src={cvPhotoUrl} size="lg" />
                    <div>
                      <h2 className="text-[20px] font-bold leading-tight">{fullName || 'Họ và tên'}</h2>
                      <p className="text-[13px] font-medium mt-1" style={{ color: activeColor.lightText }}>
                        {jobTitle}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-[12px] text-[#CBD5E1] pt-3 border-t border-[#1E293B]">
                    <p className="font-semibold text-white uppercase tracking-wider text-[11px]">Liên hệ</p>
                    <p className="break-all">{email}</p>
                    <p>{phone}</p>
                    <p>{location}</p>
                    <p className="break-all">{github}</p>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-[#1E293B]">
                    <p className="font-semibold text-white uppercase tracking-wider text-[11px]">Kỹ năng</p>
                    <div className="flex flex-wrap gap-1.5">
                      {skillList.map((sk) => (
                        <span
                          key={sk}
                          className="px-2 py-0.5 rounded bg-[#1E293B] border border-[#334155] text-[11px] text-[#E2E8F0]"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>

                  {stats && (
                    <div className="pt-3 border-t border-[#1E293B] text-[12px] text-[#CBD5E1]">
                      <p className="font-semibold text-white uppercase tracking-wider text-[11px] mb-1">
                        CodeLearn
                      </p>
                      <p>Đã giải {stats.solvedCount} bài tập</p>
                      <p className="text-[#38BDF8] font-semibold">{stats.totalPoints} điểm tích lũy</p>
                    </div>
                  )}
                </div>

                <div className="sm:col-span-8 p-6 sm:p-8 space-y-6">
                  <section className="space-y-1.5">
                    <h3
                      className="text-[12.5px] font-bold uppercase tracking-wider border-b border-[#E2E8F0] pb-1"
                      style={{ color: activeColor.primary }}
                    >
                      Mục tiêu nghề nghiệp
                    </h3>
                    <p className="text-[13.5px] text-[#334155] leading-relaxed">{summary}</p>
                  </section>

                  <section className="space-y-3">
                    <h3
                      className="text-[12.5px] font-bold uppercase tracking-wider border-b border-[#E2E8F0] pb-1"
                      style={{ color: activeColor.primary }}
                    >
                      Dự án & Kinh nghiệm
                    </h3>
                    {projects.map((p) => (
                      <div key={p.id} className="space-y-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h4 className="text-[14px] font-semibold text-[#0F172A]">{p.name}</h4>
                          <span className="text-[11.5px] text-[#64748B]">{p.period}</span>
                        </div>
                        <p className="text-[12px] font-medium" style={{ color: activeColor.primary }}>
                          {p.role}
                        </p>
                        {p.githubUrl.trim() && (
                          <a
                            href={p.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11.5px] text-[#475569] underline underline-offset-2 break-all block"
                          >
                            GitHub: {p.githubUrl}
                          </a>
                        )}
                        <p className="text-[13px] text-[#475569] leading-relaxed">{p.description}</p>
                      </div>
                    ))}
                  </section>

                  <section className="space-y-1">
                    <h3
                      className="text-[12.5px] font-bold uppercase tracking-wider border-b border-[#E2E8F0] pb-1"
                      style={{ color: activeColor.primary }}
                    >
                      Học vấn
                    </h3>
                    <p className="text-[14px] font-semibold text-[#0F172A] pt-1">{educationSchool}</p>
                    <p className="text-[12.5px] text-[#475569]">{educationPeriod}</p>
                  </section>
                </div>
              </div>
            )}

            {/* TEMPLATE 2: HARVARD ATS CLASSIC */}
            {template === 'harvard' && (
              <div className="p-7 sm:p-10 space-y-5">
                <header className="text-center border-b-2 border-[#0F172A] pb-4 space-y-1">
                  <h2 className="text-[24px] font-bold tracking-tight text-[#0F172A] uppercase">
                    {fullName || 'Họ và tên'}
                  </h2>
                  <p className="text-[14px] font-medium text-[#334155]">{jobTitle}</p>
                  <p className="text-[12px] text-[#475569]">
                    {[email, phone, location, github].filter(Boolean).join('  |  ')}
                  </p>
                </header>

                <section className="space-y-1.5">
                  <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#0F172A] border-b border-[#CBD5E1] pb-0.5">
                    Tóm tắt chuyên môn
                  </h3>
                  <p className="text-[13.5px] text-[#334155] leading-relaxed">{summary}</p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#0F172A] border-b border-[#CBD5E1] pb-0.5">
                    Học vấn
                  </h3>
                  <div className="flex flex-wrap justify-between gap-2 text-[13.5px]">
                    <span className="font-semibold text-[#0F172A]">{educationSchool}</span>
                    <span className="text-[#475569]">{educationPeriod}</span>
                  </div>
                </section>

                <section className="space-y-2.5">
                  <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#0F172A] border-b border-[#CBD5E1] pb-0.5">
                    Dự án & Kinh nghiệm thực hiện
                  </h3>
                  {projects.map((p) => (
                    <div key={p.id} className="space-y-0.5">
                      <div className="flex flex-wrap justify-between gap-2">
                        <span className="text-[14px] font-semibold text-[#0F172A]">
                          {p.name} — <span className="font-normal italic">{p.role}</span>
                        </span>
                        <span className="text-[12px] text-[#475569]">{p.period}</span>
                      </div>
                      {p.githubUrl.trim() && (
                        <a
                          href={p.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11.5px] text-[#334155] underline underline-offset-2 break-all block"
                        >
                          {p.githubUrl}
                        </a>
                      )}
                      <p className="text-[13px] text-[#334155] leading-relaxed">{p.description}</p>
                    </div>
                  ))}
                </section>

                <section className="space-y-1.5">
                  <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#0F172A] border-b border-[#CBD5E1] pb-0.5">
                    Kỹ năng kỹ thuật & Thành tích
                  </h3>
                  <p className="text-[13px] text-[#334155]">
                    <strong>Công nghệ:</strong> {skillList.join(', ')}
                  </p>
                  {stats && (
                    <p className="text-[13px] text-[#334155]">
                      <strong>Thực hành lập trình (CodeLearn):</strong> Hoàn thành {stats.solvedCount} bài
                      tập thuật toán & SQL ({stats.totalPoints} điểm).
                    </p>
                  )}
                </section>
              </div>
            )}

            {/* TEMPLATE 3: MINIMALIST SILICON */}
            {template === 'silicon' && (
              <div className="p-7 sm:p-10 space-y-6">
                <header className="border-l-4 pl-4 space-y-1" style={{ borderColor: activeColor.primary }}>
                  <h2 className="text-[24px] font-bold text-[#0F172A]">{fullName || 'Họ và tên'}</h2>
                  <p className="text-[15px] font-medium" style={{ color: activeColor.primary }}>
                    {jobTitle}
                  </p>
                  <p className="text-[12.5px] text-[#64748B]">
                    {[email, phone, location, github].filter(Boolean).join('  •  ')}
                  </p>
                </header>

                <section className="space-y-1.5">
                  <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#64748B]">
                    Giới thiệu
                  </h3>
                  <p className="text-[13.5px] text-[#334155] leading-relaxed">{summary}</p>
                </section>

                <section className="space-y-2">
                  <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#64748B]">
                    Tech Stack
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {skillList.map((sk) => (
                      <span
                        key={sk}
                        className="px-2.5 py-0.5 rounded border text-[12px] font-medium"
                        style={{
                          backgroundColor: activeColor.softBg,
                          borderColor: activeColor.softBorder,
                          color: activeColor.primary,
                        }}
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </section>

                <section className="space-y-3">
                  <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#64748B]">
                    Dự án nổi bật
                  </h3>
                  {projects.map((p) => (
                    <div key={p.id} className="p-3.5 rounded-[8px] border border-[#E2E8F0] space-y-1">
                      <div className="flex flex-wrap justify-between gap-2">
                        <h4 className="text-[14px] font-semibold text-[#0F172A]">{p.name}</h4>
                        <span className="text-[12px] text-[#64748B]">{p.period}</span>
                      </div>
                      <p className="text-[12px] font-medium text-[#6D28D9]">{p.role}</p>
                      {p.githubUrl.trim() && (
                        <a
                          href={p.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11.5px] text-[#475569] underline underline-offset-2 break-all block"
                        >
                          GitHub: {p.githubUrl}
                        </a>
                      )}
                      <p className="text-[13px] text-[#475569] leading-relaxed">{p.description}</p>
                    </div>
                  ))}
                </section>

                <section className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0] text-[13px]">
                  <div>
                    <span className="font-semibold text-[#0F172A]">{educationSchool}</span>
                    <span className="text-[#64748B] ml-2">({educationPeriod})</span>
                  </div>
                  {stats && (
                    <span className="font-medium text-[#6D28D9]">
                      CodeLearn: {stats.solvedCount} bài • {stats.totalPoints} điểm
                    </span>
                  )}
                </section>
              </div>
            )}

            {/* TEMPLATE 4: FRESHER / INTERNSHIP */}
            {template === 'fresher' && (
              <div>
                <header
                  className="p-6 sm:p-8 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  style={{ backgroundColor: activeColor.primary, color: '#FFFFFF' }}
                >
                  <div className="flex items-center gap-4">
                    <Avatar name={fullName || 'U'} src={cvPhotoUrl} size="lg" />
                    <div>
                      <h2 className="text-[22px] font-bold">{fullName || 'Họ và tên'}</h2>
                      <p className="text-[14px]" style={{ color: activeColor.lightText }}>
                        {jobTitle}
                      </p>
                    </div>
                  </div>
                  <div className="text-[12px] text-[#E2E8F0] space-y-0.5 sm:text-right">
                    <p>{email}</p>
                    <p>{phone}</p>
                    <p>{location}</p>
                    <p>{github}</p>
                  </div>
                </header>

                <div className="p-6 sm:p-8 space-y-5">
                  <section className="space-y-1.5">
                    <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#1E3A8A]">
                      Học vấn & Thành tích
                    </h3>
                    <p className="text-[14px] font-semibold text-[#0F172A]">{educationSchool}</p>
                    <p className="text-[13px] text-[#475569]">{educationPeriod}</p>
                    {stats && (
                      <p className="text-[13px] text-[#6D28D9] font-medium">
                        • Thành tích CodeLearn: Đã giải {stats.solvedCount} bài tập, tích lũy {stats.totalPoints} điểm.
                      </p>
                    )}
                  </section>

                  <section className="space-y-1.5">
                    <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#1E3A8A]">
                      Mục tiêu nghề nghiệp
                    </h3>
                    <p className="text-[13.5px] text-[#334155] leading-relaxed">{summary}</p>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#1E3A8A]">
                      Kỹ năng chuyên môn
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {skillList.map((sk) => (
                        <span
                          key={sk}
                          className="px-2.5 py-0.5 rounded bg-[#F1F5F9] border border-[#E2E8F0] text-[12px] text-[#0F172A]"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </section>

                  <section className="space-y-3">
                    <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#1E3A8A]">
                      Dự án cá nhân / Học tập
                    </h3>
                    {projects.map((p) => (
                      <div key={p.id} className="space-y-0.5">
                        <div className="flex flex-wrap justify-between gap-2">
                          <h4 className="text-[14px] font-semibold text-[#0F172A]">{p.name}</h4>
                          <span className="text-[12px] text-[#64748B]">{p.period}</span>
                        </div>
                        <p className="text-[12px] font-medium text-[#6D28D9]">{p.role}</p>
                        {p.githubUrl.trim() && (
                          <a
                            href={p.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11.5px] text-[#475569] underline underline-offset-2 break-all block"
                          >
                            GitHub: {p.githubUrl}
                          </a>
                        )}
                        <p className="text-[13px] text-[#334155] leading-relaxed">{p.description}</p>
                      </div>
                    ))}
                  </section>
                </div>
              </div>
            )}

            {/* TEMPLATE 5: CORPORATE EXECUTIVE (ENTERPRISE) */}
            {template === 'enterprise-exec' && (
              <div className="p-7 sm:p-10 space-y-5">
                <header
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b-2"
                  style={{ borderColor: activeColor.primary }}
                >
                  <div className="space-y-1">
                    <h2 className="text-[25px] font-bold tracking-tight text-[#0F172A]">
                      {fullName || 'Họ và tên'}
                    </h2>
                    <p className="text-[15px] font-semibold" style={{ color: activeColor.primary }}>
                      {jobTitle}
                    </p>
                    <p className="text-[12.5px] text-[#475569] pt-1">
                      {[email, phone, location].filter(Boolean).join('  |  ')}
                    </p>
                    {github && <p className="text-[12px] text-[#64748B]">{github}</p>}
                  </div>
                  <div className="shrink-0">
                    {cvPhotoUrl ? (
                      <img
                        src={cvPhotoUrl}
                        alt={fullName || 'Ảnh chân dung'}
                        className="h-24 w-20 rounded-[6px] object-cover border border-[#CBD5E1]"
                      />
                    ) : (
                      <div
                        className="h-24 w-20 rounded-[6px] border border-[#CBD5E1] flex items-center justify-center text-[22px] font-bold"
                        style={{ backgroundColor: activeColor.softBg, color: activeColor.primary }}
                      >
                        {(fullName || 'U').charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                </header>

                <section className="space-y-1.5">
                  <h3
                    className="text-[12.5px] font-bold uppercase tracking-wider"
                    style={{ color: activeColor.primary }}
                  >
                    Tóm tắt năng lực
                  </h3>
                  <p className="text-[13.5px] text-[#334155] leading-relaxed">{summary}</p>
                </section>

                <section className="space-y-3">
                  <h3
                    className="text-[12.5px] font-bold uppercase tracking-wider border-b border-[#E2E8F0] pb-1"
                    style={{ color: activeColor.primary }}
                  >
                    Kinh nghiệm & Dự án triển khai
                  </h3>
                  {projects.map((p) => (
                    <div key={p.id} className="space-y-0.5">
                      <div className="flex flex-wrap justify-between gap-2">
                        <h4 className="text-[14px] font-semibold text-[#0F172A]">{p.name}</h4>
                        <span className="text-[12px] font-medium text-[#64748B]">{p.period}</span>
                      </div>
                      <p className="text-[12.5px] font-medium" style={{ color: activeColor.primary }}>
                        {p.role}
                      </p>
                      {p.githubUrl.trim() && (
                        <a
                          href={p.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11.5px] text-[#475569] underline underline-offset-2 break-all block"
                        >
                          {p.githubUrl}
                        </a>
                      )}
                      <p className="text-[13px] text-[#334155] leading-relaxed">{p.description}</p>
                    </div>
                  ))}
                </section>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-[#E2E8F0]">
                  <section className="space-y-1.5">
                    <h3
                      className="text-[12.5px] font-bold uppercase tracking-wider"
                      style={{ color: activeColor.primary }}
                    >
                      Kỹ năng chuyên môn
                    </h3>
                    <p className="text-[13px] text-[#334155] leading-relaxed">{skillList.join(' • ')}</p>
                  </section>
                  <section className="space-y-1">
                    <h3
                      className="text-[12.5px] font-bold uppercase tracking-wider"
                      style={{ color: activeColor.primary }}
                    >
                      Học vấn & Thành tích
                    </h3>
                    <p className="text-[13.5px] font-semibold text-[#0F172A]">{educationSchool}</p>
                    <p className="text-[12.5px] text-[#475569]">{educationPeriod}</p>
                    {stats && (
                      <p className="text-[12px] text-[#334155]">
                        CodeLearn: {stats.solvedCount} bài giải • {stats.totalPoints} điểm
                      </p>
                    )}
                  </section>
                </div>
              </div>
            )}

            {/* TEMPLATE 6: ENTERPRISE 2-COLUMN LIGHT */}
            {template === 'enterprise-clean' && (
              <div className="grid grid-cols-1 sm:grid-cols-12 min-h-[760px]">
                <div
                  className="sm:col-span-4 p-6 space-y-5 border-r border-[#E2E8F0]"
                  style={{ backgroundColor: '#F8FAFC' }}
                >
                  <div className="space-y-3">
                    {cvPhotoUrl ? (
                      <img
                        src={cvPhotoUrl}
                        alt={fullName || 'Ảnh chân dung'}
                        className="h-24 w-24 rounded-[8px] object-cover border border-[#CBD5E1]"
                      />
                    ) : (
                      <Avatar name={fullName || 'U'} src={null} size="lg" />
                    )}
                    <div>
                      <h2 className="text-[19px] font-bold text-[#0F172A] leading-tight">
                        {fullName || 'Họ và tên'}
                      </h2>
                      <p className="text-[13px] font-semibold mt-1" style={{ color: activeColor.primary }}>
                        {jobTitle}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-[12px] text-[#334155] pt-3 border-t border-[#E2E8F0]">
                    <p className="font-bold uppercase tracking-wider text-[11px] text-[#0F172A]">
                      Thông tin liên hệ
                    </p>
                    <p className="break-all">{email}</p>
                    <p>{phone}</p>
                    <p>{location}</p>
                    <p className="break-all">{github}</p>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-[#E2E8F0]">
                    <p className="font-bold uppercase tracking-wider text-[11px] text-[#0F172A]">
                      Năng lực kỹ thuật
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {skillList.map((sk) => (
                        <span
                          key={sk}
                          className="px-2 py-0.5 rounded bg-white border border-[#CBD5E1] text-[11px] text-[#1E293B]"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>

                  {stats && (
                    <div className="pt-3 border-t border-[#E2E8F0] text-[12px] text-[#334155]">
                      <p className="font-bold uppercase tracking-wider text-[11px] text-[#0F172A] mb-1">
                        Thành tích CodeLearn
                      </p>
                      <p>Đã giải {stats.solvedCount} bài tập</p>
                      <p className="font-semibold" style={{ color: activeColor.primary }}>
                        {stats.totalPoints} điểm tích lũy
                      </p>
                    </div>
                  )}
                </div>

                <div className="sm:col-span-8 p-6 sm:p-8 space-y-6">
                  <section className="space-y-1.5">
                    <h3
                      className="text-[12.5px] font-bold uppercase tracking-wider border-b border-[#E2E8F0] pb-1"
                      style={{ color: activeColor.primary }}
                    >
                      Định hướng nghề nghiệp
                    </h3>
                    <p className="text-[13.5px] text-[#334155] leading-relaxed">{summary}</p>
                  </section>

                  <section className="space-y-3">
                    <h3
                      className="text-[12.5px] font-bold uppercase tracking-wider border-b border-[#E2E8F0] pb-1"
                      style={{ color: activeColor.primary }}
                    >
                      Kinh nghiệm & Dự án
                    </h3>
                    {projects.map((p) => (
                      <div key={p.id} className="space-y-0.5">
                        <div className="flex flex-wrap justify-between gap-2">
                          <h4 className="text-[14px] font-semibold text-[#0F172A]">{p.name}</h4>
                          <span className="text-[11.5px] text-[#64748B]">{p.period}</span>
                        </div>
                        <p className="text-[12px] font-medium" style={{ color: activeColor.primary }}>
                          {p.role}
                        </p>
                        {p.githubUrl.trim() && (
                          <a
                            href={p.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11.5px] text-[#475569] underline underline-offset-2 break-all block"
                          >
                            {p.githubUrl}
                          </a>
                        )}
                        <p className="text-[13px] text-[#475569] leading-relaxed">{p.description}</p>
                      </div>
                    ))}
                  </section>

                  <section className="space-y-1">
                    <h3
                      className="text-[12.5px] font-bold uppercase tracking-wider border-b border-[#E2E8F0] pb-1"
                      style={{ color: activeColor.primary }}
                    >
                      Học vấn
                    </h3>
                    <p className="text-[14px] font-semibold text-[#0F172A] pt-1">{educationSchool}</p>
                    <p className="text-[12.5px] text-[#475569]">{educationPeriod}</p>
                  </section>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
