/**
 * Jake Classic CV Template
 * Adapted from: https://github.com/jakegut/resume (based on https://github.com/sb2nov/resume)
 * License: MIT License — Copyright (c) 2020 Jake Gutierrez
 */
import { CV_FONT_STACKS, hexWithAlpha } from '../theme';
import { cleanUrlDisplay, splitLines, type CvTemplateProps } from '../types';

export function JakeClassicTemplate({ data, theme }: CvTemplateProps) {
  const { personal, summary, education, experience, projects, skills, certificates, languages } = data;

  const contactItems = [
    personal.phone.trim(),
    personal.email.trim(),
    personal.location.trim(),
    personal.github.trim() ? cleanUrlDisplay(personal.github) : '',
    personal.website.trim() ? cleanUrlDisplay(personal.website) : '',
  ].filter(Boolean);

  const sectionHeadingStyle = {
    color: theme.primaryColor,
    borderBottom: `1px solid ${theme.primaryColor}`,
  };

  return (
    <div
      className="w-full min-h-[1123px] px-[44px] py-[40px] leading-[1.45]"
      style={{
        fontFamily: CV_FONT_STACKS.classicSerif,
        fontSize: '12.5px',
        backgroundColor: theme.pageBackground,
        color: theme.textColor,
      }}
    >
      {/* Centered Classic Header */}
      <header className="text-center mb-4">
        <h1
          className="text-[24px] font-bold tracking-[0.04em] uppercase leading-tight"
          style={{ color: theme.primaryColor }}
        >
          {personal.fullName.trim() || 'Họ và tên của bạn'}
        </h1>
        {personal.jobTitle.trim() && (
          <p className="text-[13px] italic mt-0.5" style={{ color: theme.secondaryTextColor }}>
            {personal.jobTitle.trim()}
          </p>
        )}
        {contactItems.length > 0 && (
          <p
            className="text-[11.5px] mt-1.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5"
            style={{ color: theme.secondaryTextColor }}
          >
            {contactItems.map((item, idx) => (
              <span key={`${item}-${idx}`} className="inline-flex items-center gap-2">
                {idx > 0 && (
                  <span style={{ color: hexWithAlpha(theme.secondaryTextColor, '99') }}>|</span>
                )}
                <span>{item}</span>
              </span>
            ))}
          </p>
        )}
      </header>

      {/* Summary */}
      {summary.trim() && (
        <section className="mb-3.5 break-inside-avoid">
          <h2
            className="text-[12.5px] font-bold uppercase tracking-[0.08em] pb-0.5 mb-1.5"
            style={sectionHeadingStyle}
          >
            Tóm tắt chuyên môn
          </h2>
          <p className="text-[12px] text-justify" style={{ color: theme.textColor }}>
            {summary.trim()}
          </p>
        </section>
      )}

      {/* Education */}
      {education.length > 0 && (
        <section className="mb-3.5">
          <h2
            className="text-[12.5px] font-bold uppercase tracking-[0.08em] pb-0.5 mb-2"
            style={sectionHeadingStyle}
          >
            Học vấn
          </h2>
          <div className="space-y-2">
            {education.map((edu) => (
              <div key={edu.id} className="break-inside-avoid">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-bold text-[12.5px]" style={{ color: theme.textColor }}>
                    {edu.school}
                  </span>
                  {edu.period.trim() && (
                    <span
                      className="text-[11.5px] shrink-0"
                      style={{ color: theme.secondaryTextColor }}
                    >
                      {edu.period}
                    </span>
                  )}
                </div>
                <div
                  className="flex items-baseline justify-between gap-4 italic text-[12px]"
                  style={{ color: theme.secondaryTextColor }}
                >
                  <span>{edu.degree}</span>
                  {edu.gpa.trim() && <span className="shrink-0">{edu.gpa}</span>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Work Experience */}
      {experience.length > 0 && (
        <section className="mb-3.5">
          <h2
            className="text-[12.5px] font-bold uppercase tracking-[0.08em] pb-0.5 mb-2"
            style={sectionHeadingStyle}
          >
            Kinh nghiệm làm việc
          </h2>
          <div className="space-y-2.5">
            {experience.map((exp) => {
              const bullets = splitLines(exp.description);
              return (
                <div key={exp.id} className="break-inside-avoid">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="font-bold text-[12.5px]" style={{ color: theme.textColor }}>
                      {exp.position}
                    </span>
                    {exp.period.trim() && (
                      <span
                        className="text-[11.5px] shrink-0"
                        style={{ color: theme.secondaryTextColor }}
                      >
                        {exp.period}
                      </span>
                    )}
                  </div>
                  <div
                    className="flex items-baseline justify-between gap-4 italic text-[12px]"
                    style={{ color: theme.secondaryTextColor }}
                  >
                    <span>{exp.company}</span>
                    {exp.location.trim() && <span className="shrink-0">{exp.location}</span>}
                  </div>
                  {bullets.length > 0 && (
                    <ul
                      className="list-disc pl-5 mt-1 space-y-0.5 text-[12px]"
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

      {/* Projects */}
      {projects.length > 0 && (
        <section className="mb-3.5">
          <h2
            className="text-[12.5px] font-bold uppercase tracking-[0.08em] pb-0.5 mb-2"
            style={sectionHeadingStyle}
          >
            Dự án nổi bật
          </h2>
          <div className="space-y-2.5">
            {projects.map((prj) => {
              const bullets = splitLines(prj.description);
              return (
                <div key={prj.id} className="break-inside-avoid">
                  <div className="flex items-baseline justify-between gap-4">
                    <div className="min-w-0">
                      <span className="font-bold text-[12.5px]" style={{ color: theme.textColor }}>
                        {prj.name}
                      </span>
                      {prj.techStack.trim() && (
                        <span
                          className="text-[11.5px] italic"
                          style={{ color: theme.secondaryTextColor }}
                        >
                          {' '}
                          | {prj.techStack.trim()}
                        </span>
                      )}
                    </div>
                    {prj.period.trim() && (
                      <span
                        className="text-[11.5px] shrink-0"
                        style={{ color: theme.secondaryTextColor }}
                      >
                        {prj.period}
                      </span>
                    )}
                  </div>
                  {(prj.role.trim() || prj.githubUrl.trim()) && (
                    <div
                      className="flex items-baseline justify-between gap-4 text-[11.5px] italic"
                      style={{ color: theme.secondaryTextColor }}
                    >
                      <span>{prj.role}</span>
                      {prj.githubUrl.trim() && (
                        <span
                          className="not-italic text-[10.5px] shrink-0"
                          style={{ fontFamily: CV_FONT_STACKS.mono }}
                        >
                          {cleanUrlDisplay(prj.githubUrl)}
                        </span>
                      )}
                    </div>
                  )}
                  {bullets.length > 0 && (
                    <ul
                      className="list-disc pl-5 mt-1 space-y-0.5 text-[12px]"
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

      {/* Technical Skills */}
      {skills.length > 0 && (
        <section className="mb-3.5 break-inside-avoid">
          <h2
            className="text-[12.5px] font-bold uppercase tracking-[0.08em] pb-0.5 mb-1.5"
            style={sectionHeadingStyle}
          >
            Kỹ năng kỹ thuật
          </h2>
          <div className="space-y-0.5 text-[12px]">
            {skills.map((group) => (
              <p key={group.id}>
                <strong style={{ color: theme.textColor }}>{group.category}:</strong>{' '}
                <span style={{ color: theme.textColor }}>{group.items}</span>
              </p>
            ))}
          </div>
        </section>
      )}

      {/* Certificates & Languages */}
      {(certificates.length > 0 || languages.length > 0) && (
        <div className="grid grid-cols-1 gap-3">
          {certificates.length > 0 && (
            <section className="break-inside-avoid">
              <h2
                className="text-[12.5px] font-bold uppercase tracking-[0.08em] pb-0.5 mb-1.5"
                style={sectionHeadingStyle}
              >
                Chứng chỉ
              </h2>
              <div className="space-y-1 text-[12px]">
                {certificates.map((cert) => (
                  <div key={cert.id} className="flex items-baseline justify-between gap-4">
                    <span>
                      <strong style={{ color: theme.textColor }}>{cert.name}</strong>
                      {cert.issuer.trim() && (
                        <span style={{ color: theme.secondaryTextColor }}> — {cert.issuer}</span>
                      )}
                    </span>
                    {cert.date.trim() && (
                      <span
                        className="text-[11.5px] shrink-0"
                        style={{ color: theme.secondaryTextColor }}
                      >
                        {cert.date}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {languages.length > 0 && (
            <section className="break-inside-avoid">
              <h2
                className="text-[12.5px] font-bold uppercase tracking-[0.08em] pb-0.5 mb-1.5"
                style={sectionHeadingStyle}
              >
                Ngoại ngữ
              </h2>
              <p className="text-[12px]" style={{ color: theme.textColor }}>
                {languages
                  .map((lang) =>
                    lang.proficiency.trim()
                      ? `${lang.language} (${lang.proficiency})`
                      : lang.language
                  )
                  .join(' • ')}
              </p>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
