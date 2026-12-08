/**
 * Caffeine Sidebar CV Template
 * Adapted from: https://github.com/kelyvin/jsonresume-theme-caffeine
 * License: MIT License — Copyright (c) 2015 Kelvin Nguyen
 */
import { CV_FONT_STACKS, hexWithAlpha } from '../theme';
import { cleanUrlDisplay, splitCommaItems, splitLines, type CvTemplateProps } from '../types';

export function CaffeineSidebarTemplate({ data, theme }: CvTemplateProps) {
  const { personal, summary, education, experience, projects, skills, certificates, languages } = data;

  const subtleDivider = hexWithAlpha(theme.secondaryTextColor, '30');

  const sectionHeadingStyle = {
    color: theme.primaryColor,
    borderBottom: `1px solid ${subtleDivider}`,
  };

  return (
    <div
      className="w-full min-h-[1123px] leading-[1.5]"
      style={{
        fontFamily: CV_FONT_STACKS.modernSans,
        fontSize: '12.5px',
        backgroundColor: theme.pageBackground,
        color: theme.textColor,
        borderTop: `10px solid ${theme.primaryColor}`,
      }}
    >
      {/* Top Identity Header */}
      <header
        className="flex items-center justify-between gap-4 px-[34px] py-[24px]"
        style={{ borderBottom: `1px solid ${subtleDivider}` }}
      >
        <div className="min-w-0">
          <h1
            className="text-[25px] font-bold tracking-[0.02em] uppercase leading-tight"
            style={{ color: theme.textColor }}
          >
            {personal.fullName.trim() || 'Họ và tên của bạn'}
          </h1>
          {personal.jobTitle.trim() && (
            <p className="text-[14px] font-medium mt-1" style={{ color: theme.primaryColor }}>
              {personal.jobTitle.trim()}
            </p>
          )}
        </div>
        {personal.photoUrl && (
          <img
            src={personal.photoUrl}
            alt={personal.fullName || 'Avatar'}
            className="h-16 w-16 rounded-full object-cover shrink-0"
            style={{ border: `2px solid ${subtleDivider}` }}
          />
        )}
      </header>

      {/* Proportional Two-Column Body (Sidebar ~30% / Main ~70%) */}
      <div className="grid grid-cols-[236px_minmax(0,1fr)] min-h-[990px] items-stretch">
        {/* Left Sidebar with Section Background */}
        <aside
          className="space-y-6 px-[26px] py-[24px]"
          style={{
            backgroundColor: theme.sectionBackground,
            borderRight: `1px solid ${subtleDivider}`,
          }}
        >
          {/* Contact */}
          <section className="break-inside-avoid">
            <h2
              className="text-[11px] font-bold uppercase tracking-[0.12em] pb-1 mb-2.5"
              style={sectionHeadingStyle}
            >
              Liên hệ
            </h2>
            <div className="space-y-2 text-[11.5px] break-words">
              {personal.email.trim() && (
                <div>
                  <span
                    className="block text-[10px] uppercase tracking-wider"
                    style={{ color: theme.secondaryTextColor }}
                  >
                    Email
                  </span>
                  <span style={{ color: theme.textColor }}>{personal.email.trim()}</span>
                </div>
              )}
              {personal.phone.trim() && (
                <div>
                  <span
                    className="block text-[10px] uppercase tracking-wider"
                    style={{ color: theme.secondaryTextColor }}
                  >
                    Điện thoại
                  </span>
                  <span style={{ color: theme.textColor }}>{personal.phone.trim()}</span>
                </div>
              )}
              {personal.location.trim() && (
                <div>
                  <span
                    className="block text-[10px] uppercase tracking-wider"
                    style={{ color: theme.secondaryTextColor }}
                  >
                    Địa chỉ
                  </span>
                  <span style={{ color: theme.textColor }}>{personal.location.trim()}</span>
                </div>
              )}
              {personal.github.trim() && (
                <div>
                  <span
                    className="block text-[10px] uppercase tracking-wider"
                    style={{ color: theme.secondaryTextColor }}
                  >
                    GitHub
                  </span>
                  <span style={{ color: theme.primaryColor }}>
                    {cleanUrlDisplay(personal.github)}
                  </span>
                </div>
              )}
              {personal.website.trim() && (
                <div>
                  <span
                    className="block text-[10px] uppercase tracking-wider"
                    style={{ color: theme.secondaryTextColor }}
                  >
                    Website
                  </span>
                  <span style={{ color: theme.primaryColor }}>
                    {cleanUrlDisplay(personal.website)}
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* Skills */}
          {skills.length > 0 && (
            <section className="break-inside-avoid">
              <h2
                className="text-[11px] font-bold uppercase tracking-[0.12em] pb-1 mb-2.5"
                style={sectionHeadingStyle}
              >
                Kỹ năng
              </h2>
              <div className="space-y-3">
                {skills.map((group) => {
                  const tags = splitCommaItems(group.items);
                  return (
                    <div key={group.id}>
                      <p
                        className="text-[11.5px] font-semibold mb-1"
                        style={{ color: theme.textColor }}
                      >
                        {group.category}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {tags.map((tag, idx) => (
                          <span
                            key={`${tag}-${idx}`}
                            className="inline-block px-2 py-0.5 rounded-[3px] text-[10.5px]"
                            style={{
                              backgroundColor: theme.pageBackground,
                              border: `1px solid ${subtleDivider}`,
                              color: theme.textColor,
                            }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Languages */}
          {languages.length > 0 && (
            <section className="break-inside-avoid">
              <h2
                className="text-[11px] font-bold uppercase tracking-[0.12em] pb-1 mb-2.5"
                style={sectionHeadingStyle}
              >
                Ngoại ngữ
              </h2>
              <div className="space-y-1.5 text-[11.5px]">
                {languages.map((lang) => (
                  <div key={lang.id}>
                    <p className="font-semibold" style={{ color: theme.textColor }}>
                      {lang.language}
                    </p>
                    {lang.proficiency.trim() && (
                      <p className="text-[11px]" style={{ color: theme.secondaryTextColor }}>
                        {lang.proficiency}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Certificates */}
          {certificates.length > 0 && (
            <section className="break-inside-avoid">
              <h2
                className="text-[11px] font-bold uppercase tracking-[0.12em] pb-1 mb-2.5"
                style={sectionHeadingStyle}
              >
                Chứng chỉ
              </h2>
              <div className="space-y-2 text-[11.5px]">
                {certificates.map((cert) => (
                  <div key={cert.id}>
                    <p className="font-semibold leading-snug" style={{ color: theme.textColor }}>
                      {cert.name}
                    </p>
                    <p className="text-[11px]" style={{ color: theme.secondaryTextColor }}>
                      {[cert.issuer, cert.date].filter(Boolean).join(' • ')}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </aside>

        {/* Right Main Column */}
        <main className="space-y-5 px-[30px] py-[24px] min-w-0">
          {summary.trim() && (
            <section className="break-inside-avoid">
              <h2
                className="text-[11px] font-bold uppercase tracking-[0.12em] pb-1 mb-2"
                style={sectionHeadingStyle}
              >
                Mục tiêu & Tóm tắt
              </h2>
              <p className="text-[12px]" style={{ color: theme.textColor }}>
                {summary.trim()}
              </p>
            </section>
          )}

          {experience.length > 0 && (
            <section>
              <h2
                className="text-[11px] font-bold uppercase tracking-[0.12em] pb-1 mb-2.5"
                style={sectionHeadingStyle}
              >
                Kinh nghiệm làm việc
              </h2>
              <div className="space-y-4">
                {experience.map((exp) => {
                  const bullets = splitLines(exp.description);
                  return (
                    <div key={exp.id} className="break-inside-avoid">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="text-[13.5px] font-bold" style={{ color: theme.textColor }}>
                          {exp.position}
                        </h3>
                        {exp.period.trim() && (
                          <span
                            className="text-[11px] shrink-0"
                            style={{ color: theme.secondaryTextColor }}
                          >
                            {exp.period}
                          </span>
                        )}
                      </div>
                      <p className="text-[12px] font-medium" style={{ color: theme.primaryColor }}>
                        {exp.company}
                        {exp.location.trim() ? ` • ${exp.location}` : ''}
                      </p>
                      {bullets.length > 0 && (
                        <ul
                          className="list-disc pl-4 mt-1.5 space-y-0.5 text-[12px]"
                          style={{ color: theme.textColor }}
                        >
                          {bullets.map((line, i) => (
                            <li key={i}>{line}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {projects.length > 0 && (
            <section>
              <h2
                className="text-[11px] font-bold uppercase tracking-[0.12em] pb-1 mb-2.5"
                style={sectionHeadingStyle}
              >
                Dự án nổi bật
              </h2>
              <div className="space-y-4">
                {projects.map((prj) => {
                  const bullets = splitLines(prj.description);
                  return (
                    <div key={prj.id} className="break-inside-avoid">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="text-[13.5px] font-bold" style={{ color: theme.textColor }}>
                          {prj.name}
                        </h3>
                        {prj.period.trim() && (
                          <span
                            className="text-[11px] shrink-0"
                            style={{ color: theme.secondaryTextColor }}
                          >
                            {prj.period}
                          </span>
                        )}
                      </div>
                      <div
                        className="flex flex-wrap items-center gap-x-2 text-[11.5px]"
                        style={{ color: theme.secondaryTextColor }}
                      >
                        {prj.role.trim() && (
                          <span className="font-medium" style={{ color: theme.primaryColor }}>
                            {prj.role}
                          </span>
                        )}
                        {prj.techStack.trim() && <span>• {prj.techStack}</span>}
                      </div>
                      {prj.githubUrl.trim() && (
                        <p
                          className="text-[11px] mt-0.5"
                          style={{ color: theme.primaryColor, fontFamily: CV_FONT_STACKS.mono }}
                        >
                          {cleanUrlDisplay(prj.githubUrl)}
                        </p>
                      )}
                      {bullets.length > 0 && (
                        <ul
                          className="list-disc pl-4 mt-1.5 space-y-0.5 text-[12px]"
                          style={{ color: theme.textColor }}
                        >
                          {bullets.map((line, i) => (
                            <li key={i}>{line}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {education.length > 0 && (
            <section className="break-inside-avoid">
              <h2
                className="text-[11px] font-bold uppercase tracking-[0.12em] pb-1 mb-2.5"
                style={sectionHeadingStyle}
              >
                Học vấn
              </h2>
              <div className="space-y-2.5">
                {education.map((edu) => (
                  <div key={edu.id}>
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="text-[13px] font-bold" style={{ color: theme.textColor }}>
                        {edu.school}
                      </h3>
                      {edu.period.trim() && (
                        <span
                          className="text-[11px] shrink-0"
                          style={{ color: theme.secondaryTextColor }}
                        >
                          {edu.period}
                        </span>
                      )}
                    </div>
                    <p className="text-[12px]" style={{ color: theme.secondaryTextColor }}>
                      {edu.degree}
                      {edu.gpa.trim() ? ` • ${edu.gpa}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
