/**
 * StackOverflow Technical CV Template
 * Adapted from: https://github.com/phoinixi/jsonresume-theme-stackoverflow
 * License: MIT License — Copyright (c) 2019-present Francesco Esposito
 */
import { CV_FONT_STACKS, hexWithAlpha } from '../theme';
import { cleanUrlDisplay, splitCommaItems, splitLines, type CvTemplateProps } from '../types';

export function StackOverflowTechTemplate({ data, theme }: CvTemplateProps) {
  const { personal, summary, education, experience, projects, skills, certificates, languages } = data;

  const sectionTitleStyle = {
    color: theme.textColor,
    borderLeft: `3px solid ${theme.primaryColor}`,
  };

  const pillStyle = {
    backgroundColor: hexWithAlpha(theme.primaryColor, '1A'),
    color: theme.primaryColor,
    border: `1px solid ${hexWithAlpha(theme.primaryColor, '33')}`,
  };

  const subtleDivider = hexWithAlpha(theme.secondaryTextColor, '30');

  return (
    <div
      className="w-full min-h-[1123px] leading-[1.5]"
      style={{
        fontFamily: CV_FONT_STACKS.technicalSans,
        fontSize: '13px',
        backgroundColor: theme.pageBackground,
        color: theme.textColor,
      }}
    >
      {/* Header Surface */}
      <header
        className="px-[40px] py-[28px]"
        style={{
          backgroundColor: theme.sectionBackground,
          borderBottom: `1px solid ${subtleDivider}`,
        }}
      >
        <h1
          className="text-[28px] font-bold leading-[1.18] tracking-tight"
          style={{ color: theme.textColor }}
        >
          {personal.fullName.trim() || 'Họ và tên của bạn'}
        </h1>
        {personal.jobTitle.trim() && (
          <p className="text-[15.5px] font-medium mt-1" style={{ color: theme.primaryColor }}>
            {personal.jobTitle.trim()}
          </p>
        )}

        <div
          className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]"
          style={{ color: theme.secondaryTextColor }}
        >
          {personal.email.trim() && <span>{personal.email.trim()}</span>}
          {personal.phone.trim() && <span>{personal.phone.trim()}</span>}
          {personal.location.trim() && <span>{personal.location.trim()}</span>}
          {personal.github.trim() && (
            <span className="font-medium" style={{ color: theme.primaryColor }}>
              {cleanUrlDisplay(personal.github)}
            </span>
          )}
          {personal.website.trim() && (
            <span className="font-medium" style={{ color: theme.primaryColor }}>
              {cleanUrlDisplay(personal.website)}
            </span>
          )}
        </div>
      </header>

      <div className="px-[40px] py-[28px] space-y-6">
        {/* Summary */}
        {summary.trim() && (
          <section className="break-inside-avoid">
            <h2
              className="text-[11.5px] font-bold uppercase tracking-[0.1em] pl-2.5 mb-2"
              style={sectionTitleStyle}
            >
              Giới thiệu
            </h2>
            <p className="text-[12.5px]" style={{ color: theme.textColor }}>
              {summary.trim()}
            </p>
          </section>
        )}

        {/* Technical Skills */}
        {skills.length > 0 && (
          <section className="break-inside-avoid">
            <h2
              className="text-[11.5px] font-bold uppercase tracking-[0.1em] pl-2.5 mb-2.5"
              style={sectionTitleStyle}
            >
              Kỹ năng kỹ thuật
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {skills.map((group) => {
                const tags = splitCommaItems(group.items);
                return (
                  <div
                    key={group.id}
                    className="rounded-[4px] px-3 py-2.5"
                    style={{
                      backgroundColor: theme.sectionBackground,
                      border: `1px solid ${subtleDivider}`,
                    }}
                  >
                    <p
                      className="text-[12px] font-semibold mb-1.5"
                      style={{ color: theme.textColor }}
                    >
                      {group.category}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {tags.map((tag, idx) => (
                        <span
                          key={`${tag}-${idx}`}
                          className="inline-block px-2 py-0.5 rounded-[3px] text-[11px] font-medium"
                          style={pillStyle}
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

        {/* Projects */}
        {projects.length > 0 && (
          <section>
            <h2
              className="text-[11.5px] font-bold uppercase tracking-[0.1em] pl-2.5 mb-3"
              style={sectionTitleStyle}
            >
              Dự án kỹ thuật
            </h2>
            <div className="space-y-4">
              {projects.map((prj, idx) => {
                const bullets = splitLines(prj.description);
                const techTags = splitCommaItems(prj.techStack);
                return (
                  <div
                    key={prj.id}
                    className="break-inside-avoid pb-3 last:pb-0"
                    style={{
                      borderBottom:
                        idx < projects.length - 1 ? `1px solid ${subtleDivider}` : 'none',
                    }}
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="min-w-0">
                        <span
                          className="text-[14px] font-semibold"
                          style={{ color: theme.textColor }}
                        >
                          {prj.name}
                        </span>
                        {prj.role.trim() && (
                          <span
                            className="text-[12.5px]"
                            style={{ color: theme.secondaryTextColor }}
                          >
                            {' '}
                            — {prj.role}
                          </span>
                        )}
                      </div>
                      {prj.period.trim() && (
                        <span
                          className="text-[12px] font-medium shrink-0"
                          style={{ color: theme.secondaryTextColor }}
                        >
                          {prj.period}
                        </span>
                      )}
                    </div>
                    {prj.githubUrl.trim() && (
                      <p
                        className="text-[11.5px] mt-0.5"
                        style={{ color: theme.primaryColor, fontFamily: CV_FONT_STACKS.mono }}
                      >
                        {cleanUrlDisplay(prj.githubUrl)}
                      </p>
                    )}
                    {techTags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {techTags.map((tag, i) => (
                          <span
                            key={`${tag}-${i}`}
                            className="inline-block px-1.5 py-0.5 rounded-[3px] text-[10.5px] font-medium"
                            style={pillStyle}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                    {bullets.length > 0 && (
                      <ul
                        className="list-disc pl-5 mt-1.5 space-y-0.5 text-[12.5px]"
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

        {/* Experience */}
        {experience.length > 0 && (
          <section>
            <h2
              className="text-[11.5px] font-bold uppercase tracking-[0.1em] pl-2.5 mb-3"
              style={sectionTitleStyle}
            >
              Kinh nghiệm làm việc
            </h2>
            <div className="space-y-4">
              {experience.map((exp) => {
                const bullets = splitLines(exp.description);
                return (
                  <div key={exp.id} className="break-inside-avoid">
                    <div className="flex items-baseline justify-between gap-3">
                      <span
                        className="text-[14px] font-semibold"
                        style={{ color: theme.textColor }}
                      >
                        {exp.position}
                      </span>
                      {exp.period.trim() && (
                        <span
                          className="text-[12px] font-medium shrink-0"
                          style={{ color: theme.secondaryTextColor }}
                        >
                          {exp.period}
                        </span>
                      )}
                    </div>
                    <p className="text-[12.5px]" style={{ color: theme.secondaryTextColor }}>
                      {exp.company}
                      {exp.location.trim() ? ` • ${exp.location}` : ''}
                    </p>
                    {bullets.length > 0 && (
                      <ul
                        className="list-disc pl-5 mt-1.5 space-y-0.5 text-[12.5px]"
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

        {/* Education */}
        {education.length > 0 && (
          <section className="break-inside-avoid">
            <h2
              className="text-[11.5px] font-bold uppercase tracking-[0.1em] pl-2.5 mb-2.5"
              style={sectionTitleStyle}
            >
              Học vấn
            </h2>
            <div className="space-y-2">
              {education.map((edu) => (
                <div key={edu.id} className="flex items-baseline justify-between gap-4">
                  <div>
                    <p className="text-[13.5px] font-semibold" style={{ color: theme.textColor }}>
                      {edu.school}
                    </p>
                    <p className="text-[12.5px]" style={{ color: theme.secondaryTextColor }}>
                      {edu.degree}
                      {edu.gpa.trim() ? ` • ${edu.gpa}` : ''}
                    </p>
                  </div>
                  {edu.period.trim() && (
                    <span
                      className="text-[12px] shrink-0"
                      style={{ color: theme.secondaryTextColor }}
                    >
                      {edu.period}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Certificates & Languages */}
        {(certificates.length > 0 || languages.length > 0) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
            {certificates.length > 0 && (
              <section className="break-inside-avoid">
                <h2
                  className="text-[11.5px] font-bold uppercase tracking-[0.1em] pl-2.5 mb-2"
                  style={sectionTitleStyle}
                >
                  Chứng chỉ
                </h2>
                <div className="space-y-1.5 text-[12px]">
                  {certificates.map((cert) => (
                    <div key={cert.id}>
                      <p className="font-semibold" style={{ color: theme.textColor }}>
                        {cert.name}
                      </p>
                      <p style={{ color: theme.secondaryTextColor }}>
                        {[cert.issuer, cert.date].filter(Boolean).join(' • ')}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {languages.length > 0 && (
              <section className="break-inside-avoid">
                <h2
                  className="text-[11.5px] font-bold uppercase tracking-[0.1em] pl-2.5 mb-2"
                  style={sectionTitleStyle}
                >
                  Ngoại ngữ
                </h2>
                <div className="space-y-1 text-[12px]">
                  {languages.map((lang) => (
                    <p key={lang.id}>
                      <strong style={{ color: theme.textColor }}>{lang.language}</strong>
                      {lang.proficiency.trim() && (
                        <span style={{ color: theme.secondaryTextColor }}>
                          {' '}
                          — {lang.proficiency}
                        </span>
                      )}
                    </p>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
