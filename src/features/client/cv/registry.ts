import type { ComponentType } from 'react';
import { CaffeineSidebarTemplate } from './templates/CaffeineSidebarTemplate';
import { EvenModernTemplate } from './templates/EvenModernTemplate';
import { JakeClassicTemplate } from './templates/JakeClassicTemplate';
import { StackOverflowTechTemplate } from './templates/StackOverflowTechTemplate';
import type {
  CvDocumentData,
  CvTemplateCategory,
  CvTemplateId,
  CvTemplateProps,
  CvThemeColors,
} from './types';

export interface CvTemplateDefinition {
  id: CvTemplateId;
  name: string;
  category: CvTemplateCategory;
  categoryLabel: string;
  description: string;
  supportsPhoto: boolean;
  supportsSectionBackground: boolean;
  defaultTheme: CvThemeColors;
  originalSource: string;
  repositoryUrl: string;
  license: string;
  attribution: string;
  isActive: boolean;
  component: ComponentType<CvTemplateProps>;
}

export const CV_TEMPLATE_REGISTRY: CvTemplateDefinition[] = [
  {
    id: 'jake-classic',
    name: 'Jake Classic',
    category: 'Classic',
    categoryLabel: 'Cổ điển • ATS',
    description:
      'Bố cục 1 cột đen trắng chuẩn quốc tế, font serif tiếng Việt chuẩn, tối ưu hệ thống lọc CV (ATS).',
    supportsPhoto: false,
    supportsSectionBackground: false,
    defaultTheme: {
      primaryColor: '#111111',
      textColor: '#1A1A1A',
      secondaryTextColor: '#4B5563',
      pageBackground: '#FFFFFF',
      sectionBackground: '#F8FAFC',
    },
    originalSource: "Jake's Resume",
    repositoryUrl: 'https://github.com/jakegut/resume',
    license: 'MIT',
    attribution: 'Copyright (c) 2020 Jake Gutierrez',
    isActive: true,
    component: JakeClassicTemplate,
  },
  {
    id: 'stackoverflow-tech',
    name: 'StackOverflow Tech',
    category: 'Technical',
    categoryLabel: 'Kỹ thuật • Developer',
    description:
      'Thiết kế dành riêng cho lập trình viên, làm nổi bật nhóm kỹ năng công nghệ và dự án kỹ thuật.',
    supportsPhoto: false,
    supportsSectionBackground: true,
    defaultTheme: {
      primaryColor: '#D9531E',
      textColor: '#202931',
      secondaryTextColor: '#5B6770',
      pageBackground: '#FFFFFF',
      sectionBackground: '#F1F8FF',
    },
    originalSource: 'JSON Resume Theme StackOverflow',
    repositoryUrl: 'https://github.com/phoinixi/jsonresume-theme-stackoverflow',
    license: 'MIT',
    attribution: 'Copyright (c) 2019-present Francesco Esposito',
    isActive: true,
    component: StackOverflowTechTemplate,
  },
  {
    id: 'even-modern',
    name: 'Even Modern',
    category: 'Modern',
    categoryLabel: 'Hiện đại',
    description:
      'Bố cục lưới 2 nhịp gọn gàng với khoảng trắng cân đối và sắc nhấn xanh xám tiết chế.',
    supportsPhoto: true,
    supportsSectionBackground: true,
    defaultTheme: {
      primaryColor: '#476A6A',
      textColor: '#111827',
      secondaryTextColor: '#6B7280',
      pageBackground: '#FFFFFF',
      sectionBackground: '#F3F4F6',
    },
    originalSource: 'JSON Resume Theme Even',
    repositoryUrl: 'https://github.com/rbardini/jsonresume-theme-even',
    license: 'MIT',
    attribution: 'Copyright (c) 2018 Rafael Bardini',
    isActive: true,
    component: EvenModernTemplate,
  },
  {
    id: 'caffeine-sidebar',
    name: 'Caffeine Sidebar',
    category: 'Two-Column',
    categoryLabel: 'Hai cột • Sidebar',
    description:
      'Cột trái gọn cho liên hệ, kỹ năng & chứng chỉ; cột phải rộng trình bày kinh nghiệm và dự án.',
    supportsPhoto: true,
    supportsSectionBackground: true,
    defaultTheme: {
      primaryColor: '#56817A',
      textColor: '#2D3748',
      secondaryTextColor: '#64748B',
      pageBackground: '#FFFFFF',
      sectionBackground: '#F7FAF9',
    },
    originalSource: 'JSON Resume Theme Caffeine',
    repositoryUrl: 'https://github.com/kelyvin/jsonresume-theme-caffeine',
    license: 'MIT',
    attribution: 'Copyright (c) 2015 Kelvin Nguyen',
    isActive: true,
    component: CaffeineSidebarTemplate,
  },
];

export function getActiveCvTemplates(): CvTemplateDefinition[] {
  return CV_TEMPLATE_REGISTRY.filter((tpl) => tpl.isActive);
}

export function getCvTemplateById(id: string | null | undefined): CvTemplateDefinition {
  return (
    CV_TEMPLATE_REGISTRY.find((tpl) => tpl.id === id && tpl.isActive) ?? CV_TEMPLATE_REGISTRY[0]
  );
}

export const SAMPLE_PREVIEW_CV_DATA: CvDocumentData = {
  personal: {
    fullName: 'Nguyễn Minh Quân',
    jobTitle: 'Software Developer (.NET / React)',
    email: 'minhquan.dev@example.com',
    phone: '0987654321',
    location: 'TP. Hồ Chí Minh',
    github: 'github.com/minhquan-dev',
    website: '',
    photoUrl: null,
  },
  summary:
    'Kỹ sư phần mềm có nền tảng vững về cấu trúc dữ liệu, giải thuật và phát triển ứng dụng web với ASP.NET Core, TypeScript, React và PostgreSQL.',
  education: [
    {
      id: 'sample-edu-1',
      school: 'Đại học Công nghệ Thông tin — ĐHQG TP.HCM',
      degree: 'Cử nhân Kỹ thuật Phần mềm',
      period: '2022 – 2026',
      gpa: 'GPA: 3.45 / 4.0',
    },
  ],
  experience: [
    {
      id: 'sample-exp-1',
      company: 'TechViet Solutions',
      position: 'Software Engineer Intern',
      period: '05/2025 – 09/2025',
      location: 'TP. Hồ Chí Minh',
      description:
        'Phát triển RESTful API với ASP.NET Core và EF Core cho hệ thống quản lý đào tạo nội bộ.\nTối ưu truy vấn PostgreSQL giúp giảm 35% thời gian phản hồi trang danh sách.',
    },
  ],
  projects: [
    {
      id: 'sample-prj-1',
      name: 'Nền tảng học tập & thực hành lập trình CodeLearn',
      role: 'Full-stack Developer',
      period: '01/2026 – Hiện tại',
      techStack: 'ASP.NET Core, React, TypeScript, PostgreSQL, Redis',
      githubUrl: 'https://github.com/minhquan-dev/codelearn',
      description:
        'Xây dựng hệ thống bài học Markdown/Video, trình soạn thảo Monaco và chấm bài tự động nhiều ngôn ngữ.\nThiết kế CSDL chuẩn 3NF và cơ chế xác thực JWT kèm Refresh Token.',
    },
  ],
  skills: [
    {
      id: 'sample-sk-1',
      category: 'Ngôn ngữ lập trình',
      items: 'C#, TypeScript, JavaScript, SQL',
    },
    {
      id: 'sample-sk-2',
      category: 'Frameworks & Công cụ',
      items: 'ASP.NET Core, React, PostgreSQL, Docker, Git',
    },
  ],
  certificates: [
    {
      id: 'sample-cert-1',
      name: 'Microsoft Certified: Azure Fundamentals',
      issuer: 'Microsoft',
      date: '2025',
    },
  ],
  languages: [
    { id: 'sample-lang-1', language: 'Tiếng Việt', proficiency: 'Bản ngữ' },
    { id: 'sample-lang-2', language: 'Tiếng Anh', proficiency: 'Đọc hiểu tài liệu kỹ thuật (TOEIC 780)' },
  ],
};
