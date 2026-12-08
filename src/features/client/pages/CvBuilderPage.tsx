import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  Download,
  ImagePlus,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { CvColorCustomizer } from '@/features/client/cv/CvColorCustomizer';
import { CvTemplatePreviewCard } from '@/features/client/cv/CvTemplatePreviewCard';
import {
  getActiveCvTemplates,
  getCvTemplateById,
  SAMPLE_PREVIEW_CV_DATA,
  type CvTemplateDefinition,
} from '@/features/client/cv/registry';
import { CV_GOOGLE_FONTS_HREF } from '@/features/client/cv/theme';
import type {
  CvCertificateItem,
  CvDocumentData,
  CvEducationItem,
  CvExperienceItem,
  CvLanguageItem,
  CvProjectItem,
  CvSkillGroup,
  CvTemplateId,
  CvThemeColors,
} from '@/features/client/cv/types';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { useToast } from '@/shared/components/feedback/Toast';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { Tabs } from '@/shared/components/ui/Tabs';
import { Textarea } from '@/shared/components/ui/Textarea';

interface SavedCvPayload {
  templateId: CvTemplateId;
  themeByTemplate?: Partial<Record<CvTemplateId, CvThemeColors>>;
  data: CvDocumentData;
  savedAt: string;
}

type EditorTab = 'personal' | 'experience' | 'projects' | 'skills' | 'theme';

function getStorageKey(userId: string | undefined): string {
  return `codelearn_cv_v2_${userId ?? 'guest'}`;
}

function buildInitialCvData(user: {
  fullName?: string;
  email?: string;
  phoneNumber?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
} | null): CvDocumentData {
  if (!user) {
    return structuredClone(SAMPLE_PREVIEW_CV_DATA);
  }

  return {
    ...structuredClone(SAMPLE_PREVIEW_CV_DATA),
    personal: {
      ...SAMPLE_PREVIEW_CV_DATA.personal,
      fullName: user.fullName || SAMPLE_PREVIEW_CV_DATA.personal.fullName,
      email: user.email || SAMPLE_PREVIEW_CV_DATA.personal.email,
      phone: user.phoneNumber ?? '',
      photoUrl: user.avatarUrl ?? null,
    },
    summary: user.bio?.trim() ? user.bio : SAMPLE_PREVIEW_CV_DATA.summary,
  };
}

function loadSavedCv(userId: string | undefined): SavedCvPayload | null {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedCvPayload;
    if (!parsed || !parsed.data || !parsed.data.personal) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function CvBuilderPage() {
  const { user, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const templates = getActiveCvTemplates();

  const [templateId, setTemplateId] = useState<CvTemplateId>(() => {
    const saved = loadSavedCv(user?.id);
    return getCvTemplateById(saved?.templateId).id;
  });

  const [themeByTemplate, setThemeByTemplate] = useState<
    Partial<Record<CvTemplateId, CvThemeColors>>
  >(() => {
    const saved = loadSavedCv(user?.id);
    return saved?.themeByTemplate ?? {};
  });

  const [cvData, setCvData] = useState<CvDocumentData>(() => {
    const saved = loadSavedCv(user?.id);
    return saved?.data ?? buildInitialCvData(user);
  });

  const [lastSavedAt, setLastSavedAt] = useState<string | null>(() => {
    const saved = loadSavedCv(user?.id);
    return saved?.savedAt ?? null;
  });

  const [editorTab, setEditorTab] = useState<EditorTab>('personal');
  const [previewModalTemplate, setPreviewModalTemplate] = useState<CvTemplateDefinition | null>(
    null
  );
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    const saved = loadSavedCv(user?.id);
    if (saved) {
      setTemplateId(getCvTemplateById(saved.templateId).id);
      setThemeByTemplate(saved.themeByTemplate ?? {});
      setCvData(saved.data);
      setLastSavedAt(saved.savedAt);
    } else if (user) {
      setThemeByTemplate({});
      setCvData(buildInitialCvData(user));
      setLastSavedAt(null);
    }
  }, [user?.id]);

  const activeTemplate = getCvTemplateById(templateId);
  const ActiveTemplateComponent = activeTemplate.component;
  const activeTheme: CvThemeColors =
    themeByTemplate[activeTemplate.id] ?? activeTemplate.defaultTheme;

  const getTemplateTheme = (tpl: CvTemplateDefinition): CvThemeColors =>
    themeByTemplate[tpl.id] ?? tpl.defaultTheme;

  const handleThemeChange = (nextTheme: CvThemeColors) => {
    setThemeByTemplate((prev) => ({ ...prev, [activeTemplate.id]: nextTheme }));
  };

  const handleResetTheme = () => {
    setThemeByTemplate((prev) => {
      const next = { ...prev };
      delete next[activeTemplate.id];
      return next;
    });
    showToast('Đã khôi phục bảng màu mặc định của mẫu.', 'info');
  };

  const updatePersonal = <K extends keyof CvDocumentData['personal']>(
    field: K,
    value: CvDocumentData['personal'][K]
  ) => {
    setCvData((prev) => ({
      ...prev,
      personal: { ...prev.personal, [field]: value },
    }));
  };

  const handleSaveCv = () => {
    const payload: SavedCvPayload = {
      templateId,
      themeByTemplate,
      data: cvData,
      savedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(getStorageKey(user?.id), JSON.stringify(payload));
      setLastSavedAt(payload.savedAt);
      showToast('Đã lưu nội dung CV, mẫu và cấu hình màu sắc.', 'success');
    } catch {
      showToast('Không thể lưu CV vào bộ nhớ trình duyệt.', 'error');
    }
  };

  const handleSyncFromProfile = () => {
    if (!user) {
      openAuthModal({
        mode: 'login',
        message: 'Vui lòng đăng nhập để đồng bộ thông tin từ hồ sơ CodeLearn.',
        redirectTo: ROUTES.CLIENT.CV_BUILDER,
      });
      return;
    }
    setCvData((prev) => ({
      ...prev,
      personal: {
        ...prev.personal,
        fullName: user.fullName,
        email: user.email,
        phone: user.phoneNumber ?? '',
        photoUrl: user.avatarUrl ?? prev.personal.photoUrl,
      },
      summary: user.bio?.trim() ? user.bio : prev.summary,
    }));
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
        updatePersonal('photoUrl', reader.result);
        showToast('Đã cập nhật ảnh chân dung cho CV.', 'success');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const getSafeFileName = () => {
    const raw = (cvData.personal.fullName || 'CodeLearn_CV')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9\s_-]/g, '')
      .trim()
      .replace(/\s+/g, '_');
    return `CV_${raw || 'CodeLearn'}_${activeTemplate.id}`;
  };

  const handleDownloadPdf = async () => {
    const sheet = document.getElementById('cv-print-sheet');
    if (!sheet) return;
    setDownloadingPdf(true);
    try {
      // Ensure web fonts (Be Vietnam Pro, Inter, Noto Serif) finish loading before rasterizing to PDF.
      if ('fonts' in document) {
        await document.fonts.ready;
      }
      const dataUrl = await toPng(sheet, {
        pixelRatio: 2,
        width: sheet.offsetWidth,
        height: sheet.offsetHeight,
        backgroundColor: activeTheme.pageBackground,
        cacheBust: true,
        style: {
          margin: '0',
          boxShadow: 'none',
          border: 'none',
        },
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
      showToast(`Đã tải xuống ${fileName}.`, 'success');
    } catch {
      showToast('Không thể xuất PDF trực tiếp. Bạn có thể dùng nút In hoặc Tải HTML.', 'error');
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
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="${CV_GOOGLE_FONTS_HREF}" rel="stylesheet" />
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    @page { size: A4; margin: 0; }
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; background: ${activeTheme.pageBackground}; }
    #cv-a4-root { width: 210mm; min-height: 297mm; margin: 0 auto; background: ${activeTheme.pageBackground}; }
  </style>
</head>
<body><div id="cv-a4-root">${sheet.innerHTML}</div></body>
</html>`;
    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${getSafeFileName()}.html`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã tải xuống ${getSafeFileName()}.html.`, 'success');
  };

  // List item helpers
  const addEducation = () => {
    const item: CvEducationItem = {
      id: `edu-${Date.now()}`,
      school: '',
      degree: '',
      period: '',
      gpa: '',
    };
    setCvData((prev) => ({ ...prev, education: [...prev.education, item] }));
  };

  const updateEducation = (id: string, field: keyof CvEducationItem, value: string) => {
    setCvData((prev) => ({
      ...prev,
      education: prev.education.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    }));
  };

  const removeEducation = (id: string) => {
    setCvData((prev) => ({
      ...prev,
      education: prev.education.filter((item) => item.id !== id),
    }));
  };

  const addExperience = () => {
    const item: CvExperienceItem = {
      id: `exp-${Date.now()}`,
      company: '',
      position: '',
      period: '',
      location: '',
      description: '',
    };
    setCvData((prev) => ({ ...prev, experience: [...prev.experience, item] }));
  };

  const updateExperience = (id: string, field: keyof CvExperienceItem, value: string) => {
    setCvData((prev) => ({
      ...prev,
      experience: prev.experience.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    }));
  };

  const removeExperience = (id: string) => {
    setCvData((prev) => ({
      ...prev,
      experience: prev.experience.filter((item) => item.id !== id),
    }));
  };

  const addProject = () => {
    const item: CvProjectItem = {
      id: `prj-${Date.now()}`,
      name: '',
      role: '',
      period: '',
      techStack: '',
      githubUrl: '',
      description: '',
    };
    setCvData((prev) => ({ ...prev, projects: [...prev.projects, item] }));
  };

  const updateProject = (id: string, field: keyof CvProjectItem, value: string) => {
    setCvData((prev) => ({
      ...prev,
      projects: prev.projects.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    }));
  };

  const removeProject = (id: string) => {
    setCvData((prev) => ({
      ...prev,
      projects: prev.projects.filter((item) => item.id !== id),
    }));
  };

  const addSkillGroup = () => {
    const item: CvSkillGroup = { id: `sk-${Date.now()}`, category: '', items: '' };
    setCvData((prev) => ({ ...prev, skills: [...prev.skills, item] }));
  };

  const updateSkillGroup = (id: string, field: keyof CvSkillGroup, value: string) => {
    setCvData((prev) => ({
      ...prev,
      skills: prev.skills.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    }));
  };

  const removeSkillGroup = (id: string) => {
    setCvData((prev) => ({
      ...prev,
      skills: prev.skills.filter((item) => item.id !== id),
    }));
  };

  const addCertificate = () => {
    const item: CvCertificateItem = {
      id: `cert-${Date.now()}`,
      name: '',
      issuer: '',
      date: '',
    };
    setCvData((prev) => ({ ...prev, certificates: [...prev.certificates, item] }));
  };

  const updateCertificate = (id: string, field: keyof CvCertificateItem, value: string) => {
    setCvData((prev) => ({
      ...prev,
      certificates: prev.certificates.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    }));
  };

  const removeCertificate = (id: string) => {
    setCvData((prev) => ({
      ...prev,
      certificates: prev.certificates.filter((item) => item.id !== id),
    }));
  };

  const addLanguage = () => {
    const item: CvLanguageItem = { id: `lang-${Date.now()}`, language: '', proficiency: '' };
    setCvData((prev) => ({ ...prev, languages: [...prev.languages, item] }));
  };

  const updateLanguage = (id: string, field: keyof CvLanguageItem, value: string) => {
    setCvData((prev) => ({
      ...prev,
      languages: prev.languages.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    }));
  };

  const removeLanguage = (id: string) => {
    setCvData((prev) => ({
      ...prev,
      languages: prev.languages.filter((item) => item.id !== id),
    }));
  };

  const PreviewModalTemplateComponent = previewModalTemplate?.component;

  return (
    <div className="space-y-6">
      <div className="print:hidden space-y-6">
        <Breadcrumb
          items={[
            { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
            { label: 'Tạo CV' },
          ]}
        />

        <PageHeader
          title="Thư viện & Tạo CV chuẩn chuyên nghiệp"
          description="Chọn mẫu CV chuẩn mã nguồn mở (MIT), chỉnh sửa nội dung và xuất file A4 PDF."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={handleSyncFromProfile}
              >
                Đồng bộ hồ sơ
              </Button>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Save className="h-3.5 w-3.5" />}
                onClick={handleSaveCv}
              >
                Lưu CV
              </Button>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Download className="h-4 w-4" />}
                onClick={handleDownloadHtml}
              >
                Tải HTML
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
                Xuất PDF
              </Button>
            </div>
          }
        />

        {/* Template Library Selection */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-[#202033] dark:text-[#F1F5F9]">
                Chọn mẫu CV chuẩn A4
              </h2>
              <p className="text-[12.5px] text-[#777789] dark:text-[#94A3B8]">
                Mỗi mẫu giữ bố cục và font tiếng Việt chuẩn; bạn có thể tùy chỉnh bảng màu ở tab Màu sắc.
              </p>
            </div>
            {lastSavedAt && (
              <span className="text-[12px] text-[#777789] dark:text-[#94A3B8]">
                Lưu gần nhất: {new Date(lastSavedAt).toLocaleTimeString('vi-VN')}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {templates.map((tpl) => (
              <CvTemplatePreviewCard
                key={tpl.id}
                template={tpl}
                previewData={cvData}
                previewTheme={getTemplateTheme(tpl)}
                selected={tpl.id === templateId}
                onSelect={() => setTemplateId(tpl.id)}
                onQuickPreview={() => setPreviewModalTemplate(tpl)}
              />
            ))}
          </div>
        </section>
      </div>

      {/* Main Editor + Live A4 Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-[440px_minmax(0,1fr)] gap-6 items-start">
        {/* Content Editor (Fixed Design — Content Only) */}
        <Card padding="md" className="print:hidden space-y-4">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E8E7EF] dark:border-[#1E293B]">
            <h2 className="text-[15px] font-semibold text-[#202033] dark:text-[#F1F5F9]">
              Nội dung CV
            </h2>
            <Badge tone="brand">{activeTemplate.name}</Badge>
          </div>

          <Tabs
            activeKey={editorTab}
            onChange={(k) => setEditorTab(k as EditorTab)}
            items={[
              { key: 'personal', label: 'Cá nhân & Học vấn' },
              { key: 'experience', label: 'Kinh nghiệm' },
              { key: 'projects', label: 'Dự án' },
              { key: 'skills', label: 'Kỹ năng & Khác' },
              { key: 'theme', label: 'Màu sắc' },
            ]}
          />

          {/* Tab 1: Personal Info, Summary & Education */}
          {editorTab === 'personal' && (
            <div className="space-y-5">
              {activeTemplate.supportsPhoto && (
                <div className="flex items-center justify-between gap-3 p-3 rounded-[8px] border border-[#E8E7EF] dark:border-[#1E293B] bg-[#FAFAFD] dark:bg-[#0F172A]">
                  <div className="flex items-center gap-3 min-w-0">
                    {cvData.personal.photoUrl ? (
                      <img
                        src={cvData.personal.photoUrl}
                        alt="Ảnh CV"
                        className="h-11 w-11 rounded-full object-cover border border-[#E8E7EF]"
                      />
                    ) : (
                      <div className="h-11 w-11 rounded-full bg-[#E8E7EF] dark:bg-[#1E293B] flex items-center justify-center text-[12px] font-semibold text-[#777789]">
                        Ảnh
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[#202033] dark:text-[#F1F5F9]">
                        Ảnh chân dung CV
                      </p>
                      <p className="text-[11.5px] text-[#777789] dark:text-[#94A3B8]">
                        Hỗ trợ PNG, JPG, WebP tối đa 2MB.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={handleCvPhotoUpload}
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<ImagePlus className="h-3.5 w-3.5" />}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Chọn ảnh
                    </Button>
                    {cvData.personal.photoUrl && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => updatePersonal('photoUrl', null)}
                      >
                        Xóa
                      </Button>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <FormField label="Họ và tên" htmlFor="cv-fullname" required>
                  <Input
                    id="cv-fullname"
                    value={cvData.personal.fullName}
                    onChange={(e) => updatePersonal('fullName', e.target.value)}
                    placeholder="Nguyễn Minh Quân"
                  />
                </FormField>
                <FormField label="Vị trí ứng tuyển" htmlFor="cv-jobtitle">
                  <Input
                    id="cv-jobtitle"
                    value={cvData.personal.jobTitle}
                    onChange={(e) => updatePersonal('jobTitle', e.target.value)}
                    placeholder="Software Developer"
                  />
                </FormField>
                <FormField label="Email" htmlFor="cv-email">
                  <Input
                    id="cv-email"
                    type="email"
                    value={cvData.personal.email}
                    onChange={(e) => updatePersonal('email', e.target.value)}
                    placeholder="email@example.com"
                  />
                </FormField>
                <FormField label="Số điện thoại" htmlFor="cv-phone">
                  <Input
                    id="cv-phone"
                    value={cvData.personal.phone}
                    onChange={(e) => updatePersonal('phone', e.target.value)}
                    placeholder="0987654321"
                  />
                </FormField>
                <FormField label="Địa chỉ" htmlFor="cv-location">
                  <Input
                    id="cv-location"
                    value={cvData.personal.location}
                    onChange={(e) => updatePersonal('location', e.target.value)}
                    placeholder="TP. Hồ Chí Minh"
                  />
                </FormField>
                <FormField label="GitHub" htmlFor="cv-github">
                  <Input
                    id="cv-github"
                    value={cvData.personal.github}
                    onChange={(e) => updatePersonal('github', e.target.value)}
                    placeholder="github.com/username"
                  />
                </FormField>
              </div>

              <FormField label="Website / Portfolio" htmlFor="cv-website">
                <Input
                  id="cv-website"
                  value={cvData.personal.website}
                  onChange={(e) => updatePersonal('website', e.target.value)}
                  placeholder="https://portfolio.example.com"
                />
              </FormField>

              <FormField label="Tóm tắt chuyên môn" htmlFor="cv-summary">
                <Textarea
                  id="cv-summary"
                  rows={3}
                  value={cvData.summary}
                  onChange={(e) => setCvData((prev) => ({ ...prev, summary: e.target.value }))}
                  placeholder="Giới thiệu ngắn gọn về kinh nghiệm, thế mạnh và mục tiêu nghề nghiệp..."
                />
              </FormField>

              {/* Education */}
              <div className="pt-3 border-t border-[#E8E7EF] dark:border-[#1E293B] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13.5px] font-semibold text-[#202033] dark:text-[#F1F5F9]">
                    Học vấn ({cvData.education.length})
                  </h3>
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                    onClick={addEducation}
                  >
                    Thêm học vấn
                  </Button>
                </div>

                {cvData.education.map((edu, idx) => (
                  <div
                    key={edu.id}
                    className="p-3 rounded-[8px] border border-[#E8E7EF] dark:border-[#1E293B] space-y-2.5 bg-[#FAFAFD] dark:bg-[#0F172A]/50"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-medium text-[#777789]">
                        Học vấn #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeEducation(edu.id)}
                        className="text-[#777789] hover:text-[#DC4545] cursor-pointer"
                        aria-label="Xóa học vấn"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <Input
                      value={edu.school}
                      onChange={(e) => updateEducation(edu.id, 'school', e.target.value)}
                      placeholder="Tên trường đại học / học viện"
                    />
                    <Input
                      value={edu.degree}
                      onChange={(e) => updateEducation(edu.id, 'degree', e.target.value)}
                      placeholder="Chuyên ngành / Bằng cấp"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        value={edu.period}
                        onChange={(e) => updateEducation(edu.id, 'period', e.target.value)}
                        placeholder="2022 – 2026"
                      />
                      <Input
                        value={edu.gpa}
                        onChange={(e) => updateEducation(edu.id, 'gpa', e.target.value)}
                        placeholder="GPA: 3.5 / 4.0"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 2: Work Experience */}
          {editorTab === 'experience' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[12.5px] text-[#777789] dark:text-[#94A3B8]">
                  Mỗi dòng trong ô mô tả sẽ hiển thị thành 1 gạch đầu dòng.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={addExperience}
                >
                  Thêm kinh nghiệm
                </Button>
              </div>

              {cvData.experience.length === 0 ? (
                <p className="text-[13px] text-[#777789] py-6 text-center border border-dashed border-[#E8E7EF] rounded-[8px]">
                  Chưa có mục kinh nghiệm làm việc. Bấm &quot;Thêm kinh nghiệm&quot; để bổ sung.
                </p>
              ) : (
                cvData.experience.map((exp, idx) => (
                  <div
                    key={exp.id}
                    className="p-3 rounded-[8px] border border-[#E8E7EF] dark:border-[#1E293B] space-y-2.5 bg-[#FAFAFD] dark:bg-[#0F172A]/50"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-medium text-[#777789]">
                        Kinh nghiệm #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeExperience(exp.id)}
                        className="text-[#777789] hover:text-[#DC4545] cursor-pointer"
                        aria-label="Xóa kinh nghiệm"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <Input
                      value={exp.position}
                      onChange={(e) => updateExperience(exp.id, 'position', e.target.value)}
                      placeholder="Chức danh (VD: Backend Developer Intern)"
                    />
                    <Input
                      value={exp.company}
                      onChange={(e) => updateExperience(exp.id, 'company', e.target.value)}
                      placeholder="Tên công ty / tổ chức"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        value={exp.period}
                        onChange={(e) => updateExperience(exp.id, 'period', e.target.value)}
                        placeholder="05/2025 – 09/2025"
                      />
                      <Input
                        value={exp.location}
                        onChange={(e) => updateExperience(exp.id, 'location', e.target.value)}
                        placeholder="TP. Hồ Chí Minh"
                      />
                    </div>
                    <Textarea
                      rows={3}
                      value={exp.description}
                      onChange={(e) => updateExperience(exp.id, 'description', e.target.value)}
                      placeholder="Mỗi dòng là một trách nhiệm hoặc kết quả đạt được..."
                    />
                  </div>
                ))
              )}
            </div>
          )}

          {/* Tab 3: Projects */}
          {editorTab === 'projects' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[12.5px] text-[#777789] dark:text-[#94A3B8]">
                  Mỗi dòng trong ô mô tả sẽ hiển thị thành 1 gạch đầu dòng.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={addProject}
                >
                  Thêm dự án
                </Button>
              </div>

              {cvData.projects.map((prj, idx) => (
                <div
                  key={prj.id}
                  className="p-3 rounded-[8px] border border-[#E8E7EF] dark:border-[#1E293B] space-y-2.5 bg-[#FAFAFD] dark:bg-[#0F172A]/50"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-medium text-[#777789]">Dự án #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeProject(prj.id)}
                      className="text-[#777789] hover:text-[#DC4545] cursor-pointer"
                      aria-label="Xóa dự án"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <Input
                    value={prj.name}
                    onChange={(e) => updateProject(prj.id, 'name', e.target.value)}
                    placeholder="Tên dự án"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      value={prj.role}
                      onChange={(e) => updateProject(prj.id, 'role', e.target.value)}
                      placeholder="Vai trò (Full-stack Developer)"
                    />
                    <Input
                      value={prj.period}
                      onChange={(e) => updateProject(prj.id, 'period', e.target.value)}
                      placeholder="01/2026 – Hiện tại"
                    />
                  </div>
                  <Input
                    value={prj.techStack}
                    onChange={(e) => updateProject(prj.id, 'techStack', e.target.value)}
                    placeholder="Công nghệ (ASP.NET Core, React, PostgreSQL)"
                  />
                  <Input
                    value={prj.githubUrl}
                    onChange={(e) => updateProject(prj.id, 'githubUrl', e.target.value)}
                    placeholder="https://github.com/username/project"
                  />
                  <Textarea
                    rows={3}
                    value={prj.description}
                    onChange={(e) => updateProject(prj.id, 'description', e.target.value)}
                    placeholder="Mô tả tính năng chính và kết quả kỹ thuật..."
                  />
                </div>
              ))}
            </div>
          )}

          {/* Tab 4: Skills, Certificates, Languages */}
          {editorTab === 'skills' && (
            <div className="space-y-5">
              {/* Technical Skills */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13.5px] font-semibold text-[#202033] dark:text-[#F1F5F9]">
                    Nhóm kỹ năng kỹ thuật
                  </h3>
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                    onClick={addSkillGroup}
                  >
                    Thêm nhóm
                  </Button>
                </div>
                {cvData.skills.map((group) => (
                  <div
                    key={group.id}
                    className="p-3 rounded-[8px] border border-[#E8E7EF] dark:border-[#1E293B] space-y-2 bg-[#FAFAFD] dark:bg-[#0F172A]/50"
                  >
                    <div className="flex items-center gap-2">
                      <Input
                        value={group.category}
                        onChange={(e) => updateSkillGroup(group.id, 'category', e.target.value)}
                        placeholder="Tên nhóm (VD: Ngôn ngữ lập trình)"
                      />
                      <button
                        type="button"
                        onClick={() => removeSkillGroup(group.id)}
                        className="text-[#777789] hover:text-[#DC4545] cursor-pointer shrink-0"
                        aria-label="Xóa nhóm kỹ năng"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <Input
                      value={group.items}
                      onChange={(e) => updateSkillGroup(group.id, 'items', e.target.value)}
                      placeholder="Phân tách bằng dấu phẩy (C#, TypeScript, SQL)"
                    />
                  </div>
                ))}
              </div>

              {/* Certificates */}
              <div className="pt-3 border-t border-[#E8E7EF] dark:border-[#1E293B] space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13.5px] font-semibold text-[#202033] dark:text-[#F1F5F9]">
                    Chứng chỉ
                  </h3>
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                    onClick={addCertificate}
                  >
                    Thêm chứng chỉ
                  </Button>
                </div>
                {cvData.certificates.map((cert) => (
                  <div
                    key={cert.id}
                    className="p-3 rounded-[8px] border border-[#E8E7EF] dark:border-[#1E293B] space-y-2 bg-[#FAFAFD] dark:bg-[#0F172A]/50"
                  >
                    <div className="flex items-center gap-2">
                      <Input
                        value={cert.name}
                        onChange={(e) => updateCertificate(cert.id, 'name', e.target.value)}
                        placeholder="Tên chứng chỉ"
                      />
                      <button
                        type="button"
                        onClick={() => removeCertificate(cert.id)}
                        className="text-[#777789] hover:text-[#DC4545] cursor-pointer shrink-0"
                        aria-label="Xóa chứng chỉ"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        value={cert.issuer}
                        onChange={(e) => updateCertificate(cert.id, 'issuer', e.target.value)}
                        placeholder="Đơn vị cấp"
                      />
                      <Input
                        value={cert.date}
                        onChange={(e) => updateCertificate(cert.id, 'date', e.target.value)}
                        placeholder="Năm (2025)"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Languages */}
              <div className="pt-3 border-t border-[#E8E7EF] dark:border-[#1E293B] space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13.5px] font-semibold text-[#202033] dark:text-[#F1F5F9]">
                    Ngoại ngữ
                  </h3>
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                    onClick={addLanguage}
                  >
                    Thêm ngoại ngữ
                  </Button>
                </div>
                {cvData.languages.map((lang) => (
                  <div key={lang.id} className="flex items-center gap-2">
                    <Input
                      value={lang.language}
                      onChange={(e) => updateLanguage(lang.id, 'language', e.target.value)}
                      placeholder="Tiếng Anh"
                    />
                    <Input
                      value={lang.proficiency}
                      onChange={(e) => updateLanguage(lang.id, 'proficiency', e.target.value)}
                      placeholder="TOEIC 780 / Giao tiếp tốt"
                    />
                    <button
                      type="button"
                      onClick={() => removeLanguage(lang.id)}
                      className="text-[#777789] hover:text-[#DC4545] cursor-pointer shrink-0"
                      aria-label="Xóa ngoại ngữ"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {/* Tab 5: Color Theme Customizer */}
          {editorTab === 'theme' && (
            <CvColorCustomizer
              theme={activeTheme}
              defaultTheme={activeTemplate.defaultTheme}
              supportsSectionBackground={activeTemplate.supportsSectionBackground}
              onChange={handleThemeChange}
              onReset={handleResetTheme}
            />
          )}
        </Card>

        {/* Live A4 Preview Pane */}
        <div className="space-y-3 min-w-0">
          <div className="print:hidden flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[#777789] dark:text-[#94A3B8]">
            <span>
              Xem trước trực tiếp khổ A4 — <strong className="text-[#202033] dark:text-[#F1F5F9]">{activeTemplate.name}</strong> ({activeTemplate.categoryLabel})
            </span>
            <span>
              Nguồn: {activeTemplate.originalSource} ({activeTemplate.license})
            </span>
          </div>

          <div className="overflow-x-auto pb-2 print:overflow-visible print:pb-0">
            <div className="mx-auto w-[794px] border border-[#E8E7EF] shadow-sm print:border-0 print:shadow-none print:w-full">
              <div
                id="cv-print-sheet"
                className="w-full"
                style={{ backgroundColor: activeTheme.pageBackground }}
              >
                <ActiveTemplateComponent data={cvData} theme={activeTheme} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Template Preview Modal */}
      <Modal
        open={Boolean(previewModalTemplate)}
        onClose={() => setPreviewModalTemplate(null)}
        title={
          previewModalTemplate
            ? `Xem trước mẫu: ${previewModalTemplate.name}`
            : 'Xem trước mẫu CV'
        }
        size="lg"
      >
        {previewModalTemplate && PreviewModalTemplateComponent && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[#777789]">
              <span>
                {previewModalTemplate.categoryLabel} • {previewModalTemplate.originalSource} (
                {previewModalTemplate.license})
              </span>
              <Button
                size="sm"
                onClick={() => {
                  setTemplateId(previewModalTemplate.id);
                  setPreviewModalTemplate(null);
                  showToast(`Đã chọn mẫu ${previewModalTemplate.name}.`, 'success');
                }}
              >
                Sử dụng mẫu này
              </Button>
            </div>
            <div className="max-h-[68vh] overflow-auto rounded-[8px] border border-[#E8E7EF] bg-[#F8F8FC] p-4">
              <div
                className="mx-auto w-[794px] shadow-sm"
                style={{ backgroundColor: getTemplateTheme(previewModalTemplate).pageBackground }}
              >
                <PreviewModalTemplateComponent
                  data={cvData}
                  theme={getTemplateTheme(previewModalTemplate)}
                />
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
