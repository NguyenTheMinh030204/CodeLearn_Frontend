/**
 * Even Modern CV Template
 * Adapted from: https://github.com/rbardini/jsonresume-theme-even
 * License: MIT License — Copyright (c) 2018 Rafael Bardini
 */
import { CV_FONT_STACKS, hexWithAlpha } from '../theme';
import { cleanUrlDisplay, splitCommaItems, splitLines, type CvTemplateProps } from '../types';

export function EvenModernTemplate({ data, theme }: CvTemplateProps) {
  const { personal, summary, education, experience, projects, skills, certificates, languages } = data;

  const subtleBorder = hexWithAlpha(theme.secondaryTextColor, '30');

  return (
    <div
      className="w-full min-h-[1123px] leading-[1.52]"
      style={{
        fontFamily: CV_FONT_STACKS.modernSans,
        fontSize: '12.5px',
        backgroundColor: theme.pageBackground,
        color: theme.textColor,
      }}
    >
      {/* Dimmed Header Band */}
      <header
        className="px-[44px] py-[32px]"
        style={{ backgroundColor: theme.sectionBackground }}
      >
        <div className="grid grid-cols-[148px_minmax(0,1fr)] gap-6 items-start">
          <div>
            {personal.photoUrl ? (
              <img
                src={personal.photoUrl}
                alt={personal.fullName || 'Avatar'}
                className="h-20 w-20 rounded-full object-cover"
                style={{ border: `1px solid ${subtleBorder}` }}
              />
            ) : (
              <span
                className="text-[11px] uppercase tracking-[0.12em] font-semibold"
                style={{ color: theme.primaryColor }}
              >
                Hồ sơ ứng tuyển
              </span>
            )}
          </div>
          <div className="min-w-0">
            <h1
              className="text-[28px] font-semibold leading-[1.18]"
              style={{ color: theme.textColor }}
            >
              {personal.fullName.trim() || 'Họ và tên của bạn'}
            </h1>
            {personal.jobTitle.trim() && (
              <p className="text-[16px] font-normal mt-1" style={{ color: theme.primaryColor }}>
                {personal.jobTitle.trim()}
              </p>
            )}

            <div
              className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-[12px]"
              style={{ color: theme.textColor }}
            >
              {personal.email.trim() && (
                <p>
                  <span style={{ color: theme.secondaryTextColor }}>Email: </span>
                  <span style={{ color: theme.primaryColor }}>{personal.email.trim()}</span>
                </p>
              )}
              {personal.phone.trim() && (
                <p>
                  <span style={{ color: theme.secondaryTextColor }}>Điện thoại: </span>
                  <span>{personal.phone.trim()}</span>
                </p>
              )}
              {personal.location.trim() && (
                <p>
                  <span style={{ color: theme.secondaryTextColor }}>Địa chỉ: </span>
                  <span>{personal.location.trim()}</span>
                </p>
              )}
              {personal.github.trim() && (
                <p>
                  <span style={{ color: theme.secondaryTextColor }}>GitHub: </span>
                  <span style={{ color: theme.primaryColor }}>
                    {cleanUrlDisplay(personal.github)}
                  </span>
                </p>
              )}
              {personal.website.trim() && (
                <p>
                  <span style={{ color: theme.secondaryTextColor }}>Website: </span>
                  <span style={{ color: theme.primaryColor }}>
                    {cleanUrlDisplay(personal.website)}
                  </span>
                </p>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Even Two-Track CSS Grid Body */}
      <div className="px-[44px] py-[30px] space-y-6">
        {summary.trim() && (
          <section className="grid grid-cols-[148px_minmax(0,1fr)] gap-6 break-inside-avoid">
            <h2
              className="text-[15px] font-medium leading-[1.25]"
              style={{ color: theme.primaryColor }}
            >
              Giới thiệu
            </h2>
            <p className="text-[12.5px]" style={{ color: theme.textColor }}>
              {summary.trim()}
            </p>
          </section>
        )}

        {experience.length > 0 && (
          <section className="grid grid-cols-[148px_minmax(0,1fr)] gap-6">
            <h2
              className="text-[15px] font-medium leading-[1.25]"
              style={{ color: theme.primaryColor }}
            >
              Kinh nghiệm
            </h2>
            <div className="space-y-4">
              {experience.map((exp) => {
                const bullets = splitLines(exp.description);
                return (
                  <div key={exp.id} className="break-inside-avoid">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="text-[14px] font-semibold" style={{ color: theme.textColor }}>
                        {exp.position}
                      </h3>
                      {exp.period.trim() && (
                        <span
                          className="text-[11.5px] shrink-0"
                          style={{ color: theme.secondaryTextColor }}
                        >
                          {exp.period}
                        </span>
                      )}
                    </div>
                    <p className="text-[12.5px] font-medium" style={{ color: theme.primaryColor }}>
                      {exp.company}
                      {exp.location.trim() ? ` • ${exp.location}` : ''}
                    </p>
                    {bullets.length > 0 && (
                      <ul
                        className="list-disc pl-4 mt-1.5 space-y-0.5 text-[12.5px]"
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
          <section className="grid grid-cols-[148px_minmax(0,1fr)] gap-6">
            <h2
              className="text-[15px] font-medium leading-[1.25]"
              style={{ color: theme.primaryColor }}
            >
              Dự án
            </h2>
            <div className="space-y-4">
              {projects.map((prj) => {
                const bullets = splitLines(prj.description);
                const tags = splitCommaItems(prj.techStack);
                return (
                  <div key={prj.id} className="break-inside-avoid">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="text-[14px] font-semibold" style={{ color: theme.textColor }}>
                        {prj.name}
                      </h3>
                      {prj.period.trim() && (
                        <span
                          className="text-[11.5px] shrink-0"
                          style={{ color: theme.secondaryTextColor }}
                        >
                          {prj.period}
                        </span>
                      )}
                    </div>
                    <div
                      className="flex flex-wrap items-center gap-x-2 text-[12px]"
                      style={{ color: theme.primaryColor }}
                    >
                      {prj.role.trim() && <span>{prj.role}</span>}
                      {prj.role.trim() && prj.githubUrl.trim() && (
                        <span style={{ color: theme.secondaryTextColor }}>•</span>
                      )}
                      {prj.githubUrl.trim() && <span>{cleanUrlDisplay(prj.githubUrl)}</span>}
                    </div>
                    {bullets.length > 0 && (
                      <ul
                        className="list-disc pl-4 mt-1.5 space-y-0.5 text-[12.5px]"
                        style={{ color: theme.textColor }}
                      >
                        {bullets.map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    )}
                    {tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {tags.map((tag, i) => (
                          <span
                            key={`${tag}-${i}`}
                            className="px-2 py-0.5 rounded-[3px] text-[11px]"
                            style={{
                              backgroundColor: theme.sectionBackground,
                              color: theme.textColor,
                            }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {education.length > 0 && (
          <section className="grid grid-cols-[148px_minmax(0,1fr)] gap-6 break-inside-avoid">
            <h2
              className="text-[15px] font-medium leading-[1.25]"
              style={{ color: theme.primaryColor }}
            >
              Học vấn
            </h2>
            <div className="space-y-3">
              {education.map((edu) => (
                <div key={edu.id}>
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-[14px] font-semibold" style={{ color: theme.textColor }}>
                      {edu.school}
                    </h3>
                    {edu.period.trim() && (
                      <span
                        className="text-[11.5px] shrink-0"
                        style={{ color: theme.secondaryTextColor }}
                      >
                        {edu.period}
                      </span>
                    )}
                  </div>
                  <p className="text-[12.5px]" style={{ color: theme.secondaryTextColor }}>
                    {edu.degree}
                    {edu.gpa.trim() ? ` • ${edu.gpa}` : ''}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {skills.length > 0 && (
          <section className="grid grid-cols-[148px_minmax(0,1fr)] gap-6 break-inside-avoid">
            <h2
              className="text-[15px] font-medium leading-[1.25]"
              style={{ color: theme.primaryColor }}
            >
              Kỹ năng
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {skills.map((group) => {
                const tags = splitCommaItems(group.items);
                return (
                  <div key={group.id}>
                    <h3
                      className="text-[12.5px] font-semibold mb-1.5"
                      style={{ color: theme.textColor }}
                    >
                      {group.category}
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {tags.map((tag, idx) => (
                        <span
                          key={`${tag}-${idx}`}
                          className="px-2 py-0.5 rounded-[3px] text-[11px]"
                          style={{
                            backgroundColor: theme.sectionBackground,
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

        {certificates.length > 0 && (
          <section className="grid grid-cols-[148px_minmax(0,1fr)] gap-6 break-inside-avoid">
            <h2
              className="text-[15px] font-medium leading-[1.25]"
              style={{ color: theme.primaryColor }}
            >
              Chứng chỉ
            </h2>
            <div className="space-y-1.5 text-[12.5px]">
              {certificates.map((cert) => (
                <div key={cert.id} className="flex items-baseline justify-between gap-3">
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
          <section className="grid grid-cols-[148px_minmax(0,1fr)] gap-6 break-inside-avoid">
            <h2
              className="text-[15px] font-medium leading-[1.25]"
              style={{ color: theme.primaryColor }}
            >
              Ngoại ngữ
            </h2>
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-[12.5px]">
              {languages.map((lang) => (
                <span key={lang.id}>
                  <strong style={{ color: theme.textColor }}>{lang.language}</strong>
                  {lang.proficiency.trim() && (
                    <span style={{ color: theme.secondaryTextColor }}> ({lang.proficiency})</span>
                  )}
                </span>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
