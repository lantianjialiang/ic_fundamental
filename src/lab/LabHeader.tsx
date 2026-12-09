import type { ReactNode } from 'react'
import { useLocale } from '../i18n/LocaleContext'
import { ui } from '../i18n/ui'
import { useTheme } from '../theme'

type LabHeaderProps = {
  title: string
  goal: string
  nav?: ReactNode
  /** 首页：显示大号站点图标和名称 */
  brand?: boolean
  /** 课程页：顶栏可收起，收起后只留一条窄条，正文让出空间 */
  collapsible?: boolean
  collapsed?: boolean
  onToggle?: () => void
  /** 收起态窄条里，标题右侧的附加信息（如进度） */
  compact?: ReactNode
}

const LOGO = `${import.meta.env.BASE_URL}favicon.svg`

function Chevron({ up }: { up?: boolean }) {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 10 10"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ transform: up ? 'rotate(180deg)' : undefined }}
    >
      <path d="M2 3.5 5 6.5 8 3.5" />
    </svg>
  )
}

export function LabHeader({ title, goal, nav, brand, collapsible, collapsed, onToggle, compact }: LabHeaderProps) {
  const { locale, setLocale, t } = useLocale()
  const { theme, setTheme } = useTheme()

  // 收起态：一行窄条，只留「在哪一课」和展开入口
  if (collapsible && collapsed) {
    return (
      <header className="lab__header lab__header--collapsed">
        <a className="lab__eyebrow" href="#/">
          <img src={LOGO} alt="" width="16" height="16" />
          {t(ui.labName)}
        </a>
        <span className="lab__compact-title" title={title}>
          {title}
        </span>
        {compact}
        <button
          type="button"
          className="lab__header-toggle"
          onClick={onToggle}
          aria-expanded={false}
          title={t(ui.headerShowHint)}
        >
          {t(ui.headerShow)}
          <Chevron />
        </button>
      </header>
    )
  }

  return (
    <header className={`lab__header${brand ? ' lab__header--home' : ''}`}>
      <div className="lab__head-row">
        {brand ? (
          <a className="lab__brand" href="#/">
            <img src={LOGO} alt="" width="40" height="40" />
            <b>{t(ui.labName)}</b>
          </a>
        ) : (
          <a className="lab__eyebrow" href="#/">
            <img src={LOGO} alt="" width="16" height="16" />
            {t(ui.labName)}
          </a>
        )}
        <div className="lab__switches">
          <div className="lab__lang" role="group" aria-label={t(ui.themeAria)}>
            <button
              type="button"
              className={`lab__lang-btn${theme === 'dark' ? ' is-active' : ''}`}
              onClick={() => setTheme('dark')}
            >
              {t(ui.themeDark)}
            </button>
            <button
              type="button"
              className={`lab__lang-btn${theme === 'light' ? ' is-active' : ''}`}
              onClick={() => setTheme('light')}
            >
              {t(ui.themeLight)}
            </button>
          </div>
          <div className="lab__lang" role="group" aria-label={t(ui.langAria)}>
            <button
              type="button"
              className={`lab__lang-btn${locale === 'zh' ? ' is-active' : ''}`}
              onClick={() => setLocale('zh')}
            >
              {t(ui.langZh)}
            </button>
            <button
              type="button"
              className={`lab__lang-btn${locale === 'en' ? ' is-active' : ''}`}
              onClick={() => setLocale('en')}
            >
              {t(ui.langEn)}
            </button>
          </div>
          {collapsible ? (
            <button
              type="button"
              className="lab__header-toggle"
              onClick={onToggle}
              aria-expanded
              title={t(ui.headerHideHint)}
            >
              {t(ui.headerHide)}
              <Chevron up />
            </button>
          ) : null}
        </div>
      </div>
      {brand ? <p className="lab__tagline">{t(ui.labTagline)}</p> : <h1>{title}</h1>}
      {!brand ? <p className="lab__goal">{goal}</p> : null}
      <nav className="lab__nav" aria-label={t(ui.navAria)}>
        {nav}
      </nav>
    </header>
  )
}
