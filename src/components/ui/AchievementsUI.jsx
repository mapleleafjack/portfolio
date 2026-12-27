import { Link } from 'react-router-dom';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_COMPANIES,
  ACHIEVEMENT_COMPANY_BY_NAME,
  ACHIEVEMENT_GROUPS,
  ACHIEVEMENT_SKILLS,
} from '../../data/achievements';
import '../../styles/achievements.css';

// Overlay shown while the Achievements mode is active. The 3D stage lives in
// ThreeBackground; this layer carries controls, the hint and the detail card.
const VIEWS = [
  { id: 'graph', label: 'Graph' },
  { id: 'constellations', label: 'Constellations' },
];

function CompanyMark({ company, large = false }) {
  return (
    <span
      className={`achievements-ui__company-mark${large ? ' achievements-ui__company-mark--lg' : ''}`}
      aria-hidden="true"
    >
      {company.logo ? (
        <img src={company.logo} alt="" referrerPolicy="no-referrer" />
      ) : (
        company.name[0]
      )}
    </span>
  );
}

export default function AchievementsUI({
  themeId = null,
  companyId = null,
  selectedId = null,
  view = 'graph',
  onViewChange,
  onBackToGalaxy,
  onBackToThemes,
  onAchievementSelect,
  onClearSelection,
}) {
  const theme = ACHIEVEMENT_GROUPS.find((group) => group.id === themeId) || null;
  const company = companyId
    ? ACHIEVEMENT_COMPANIES.find((item) => item.id === companyId) || null
    : null;
  const achievement = selectedId
    ? ACHIEVEMENTS.find((item) => item.id === selectedId) || null
    : null;
  const achievementCompanyMeta = achievement
    ? ACHIEVEMENT_COMPANY_BY_NAME.get(achievement.company) || null
    : null;
  const detail = achievement?.detail || null;
  const companyAchievements = company
    ? company.achievements
      .map((id) => ACHIEVEMENTS.find((item) => item.id === id))
      .filter(Boolean)
    : [];
  const companyThemeNames = company
    ? company.themes
      .map((id) => ACHIEVEMENT_GROUPS.find((group) => group.id === id)?.name || id)
    : [];

  return (
    <div className="achievements-ui">
      <div className="achievements-ui__top">
        {theme ? (
          <button type="button" className="achievements-ui__back" onClick={onBackToThemes}>
            ← Themes
          </button>
        ) : company ? (
          <button type="button" className="achievements-ui__back" onClick={onBackToThemes}>
            ← Achievements
          </button>
        ) : (
          <button type="button" className="achievements-ui__back" onClick={onBackToGalaxy}>
            ← Back to Galaxy
          </button>
        )}

        <div className="achievements-ui__title">
          {theme ? (
            <>
              <h1>{theme.name}</h1>
              <p>
                {theme.achievements.length} achievement{theme.achievements.length === 1 ? '' : 's'} · {theme.tagline}
              </p>
            </>
          ) : company ? (
            <>
              <h1>
                <CompanyMark company={company} />
                {company.name}
              </h1>
              <p>
                {company.count} achievement{company.count === 1 ? '' : 's'}
                {company.period ? ` · ${company.period}` : ''}
              </p>
            </>
          ) : (
            <>
              <h1>Achievements</h1>
              <p>
                {ACHIEVEMENT_GROUPS.length} themes · {ACHIEVEMENT_COMPANIES.length} companies · {ACHIEVEMENTS.length} outcomes · {ACHIEVEMENT_SKILLS.length} skills &amp; notions
              </p>
            </>
          )}
        </div>

        <div className="achievements-ui__views" role="group" aria-label="Layout">
          {VIEWS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`achievements-ui__view-btn${view === item.id ? ' is-active' : ''}`}
              aria-pressed={view === item.id}
              onClick={() => onViewChange?.(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="achievements-ui__hint">
        {theme || company ? (
          <>
            <span className="hint-desktop">Drag to rotate · Scroll to zoom · Hover a node · Click for details · Esc to step back</span>
            <span className="hint-touch">Drag to rotate · Pinch to zoom · Tap a node for details</span>
          </>
        ) : (
          <>
            <span className="hint-desktop">Drag to rotate · Scroll to zoom · Hover to trace links · Click a theme, company or star</span>
            <span className="hint-touch">Drag to rotate · Pinch to zoom · Tap a theme, company or star</span>
          </>
        )}
      </div>

      {company && !achievement && (
        <aside
          className="achievements-ui__card achievements-ui__card--company"
          role="dialog"
          aria-label={company.name}
        >
          <button
            type="button"
            className="achievements-ui__card-close"
            onClick={onBackToThemes}
            aria-label="Close company"
          >
            ×
          </button>

          <div className="achievements-ui__company-head">
            <CompanyMark company={company} large />
            <div>
              <h2>{company.name}</h2>
              <p className="achievements-ui__meta">
                {[company.period, company.roles.length === 1 ? company.roles[0] : null]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          </div>

          <p className="achievements-ui__summary">
            {company.count} outcome{company.count === 1 ? '' : 's'} across {company.themes.length} theme{company.themes.length === 1 ? '' : 's'}: {companyThemeNames.join(', ')}.
          </p>

          <section className="achievements-ui__section">
            <h3>Outcomes</h3>
            <ul className="achievements-ui__outcome-list">
              {companyAchievements.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="achievements-ui__outcome-btn"
                    onClick={() => onAchievementSelect?.(item.id)}
                  >
                    <span className="achievements-ui__outcome-title">{item.title}</span>
                    <span className="achievements-ui__outcome-metric">{item.metric}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {company.url && (
            <div className="achievements-ui__footer">
              <a
                href={company.url}
                target="_blank"
                rel="noopener noreferrer"
                className="achievements-ui__link link-underline"
              >
                Visit {company.name} ↗
              </a>
            </div>
          )}
        </aside>
      )}

      {achievement && (
        <aside className="achievements-ui__card" role="dialog" aria-label={achievement.title}>
          <button
            type="button"
            className="achievements-ui__card-close"
            onClick={onClearSelection}
            aria-label="Close details"
          >
            ×
          </button>

          <div className="achievements-ui__eyebrow">
            <span className="achievements-ui__company">
              {achievementCompanyMeta && <CompanyMark company={achievementCompanyMeta} />}
              {achievement.company}
            </span>
            <span className="impact-badge">{achievement.metric}</span>
          </div>
          <h2>{achievement.title}</h2>
          <p className="achievements-ui__meta">
            {[achievement.role, achievement.period].filter(Boolean).join(' · ')}
          </p>
          <p className="achievements-ui__summary">{achievement.summary}</p>

          {achievement.tech?.length > 0 && (
            <div className="achievements-ui__tech">
              {achievement.tech.map((tech) => (
                <span key={tech} className="tech-pill">{tech}</span>
              ))}
            </div>
          )}

          {detail?.overview && (
            <p className="achievements-ui__overview">{detail.overview}</p>
          )}

          {detail?.sections?.map((section) => (
            <section key={section.title} className="achievements-ui__section">
              <h3>{section.title}</h3>
              {section.content && <p>{section.content}</p>}
              {section.items?.length > 0 && (
                <ul>
                  {section.items.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          {(detail?.liveUrl || (achievement.projectPage && achievement.slug)) && (
            <div className="achievements-ui__footer">
              {detail?.liveUrl && (
                <a
                  href={detail.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="achievements-ui__link link-underline"
                >
                  Live project ↗
                </a>
              )}
              {achievement.projectPage && achievement.slug && (
                <Link to={`/work/${achievement.slug}`} className="achievements-ui__link link-underline">
                  Read full project →
                </Link>
              )}
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
