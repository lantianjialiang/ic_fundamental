import { Fragment } from 'react'
import { useLocale } from '../i18n/LocaleContext'
import { ui } from '../i18n/ui'
import { countDone, useProgress } from '../lab/progress'
import { TRACKS, type TrackId, type TrackPageKind, lessonCode } from '../tracks/catalog'
import { AppChrome } from './AppChrome'
import { HOME_EXTRA } from './text'

const OPEN_PAGE: Record<TrackPageKind, (typeof HOME_EXTRA)['openGlossary']> = {
  tools: HOME_EXTRA.openTools,
  glossary: HOME_EXTRA.openGlossary,
  faq: HOME_EXTRA.openFaq,
  changelog: HOME_EXTRA.openChangelog,
}

/** 首页按「主线 → 选修 → 工具」分组，而不是把 20 张卡片平铺。 */
const CORE: TrackId[] = ['prep', 'mos', 'digital', 'fund', 'bench']
const ELECTIVE: TrackId[] = [
  'pcb',
  'mfg',
  'analog',
  'memory',
  'hs',
  'rf',
  'power',
  'sensor',
  'qual',
  'cpo',
  'apk',
]
const REFERENCE: TrackId[] = ['tools', 'glossary', 'faq', 'changelog']

const TAGS: Partial<Record<TrackId, typeof ui.progress.trackTag>> = {
  prep: ui.progress.trackTagStarter,
  mos: ui.progress.trackTagStarter,
  digital: ui.progress.trackTag,
  fund: ui.progress.trackTag,
  bench: ui.progress.trackTagHandsOn,
}

const PAGE_PREFIX: Record<TrackPageKind, string> = {
  tools: 'U',
  glossary: 'G',
  faq: '?',
  changelog: '↻',
}

const STEPS: Array<{ text: typeof ui.progress.step1; href: string }> = [
  { text: ui.progress.step1, href: '#/prep/pIndustry' },
  { text: ui.progress.step2, href: '#/digital/intro' },
  { text: ui.progress.step3, href: '#/fund/fBasics' },
  { text: ui.progress.step4, href: '#/bench/vate' },
]

export function HomePage() {
  const { t } = useLocale()
  const progress = useProgress()
  const byId = new Map(TRACKS.map((track) => [track.id, track]))
  const groups = [
    { title: ui.progress.coreGroup, ids: CORE, kind: 'core' as const },
    { title: ui.progress.electiveGroup, ids: ELECTIVE, kind: 'elective' as const },
    { title: ui.progress.referenceGroup, ids: REFERENCE, kind: 'reference' as const },
  ]

  return (
    <AppChrome title={t(ui.home.title)} goal={t(ui.home.goal)} brand>
      <section className="intro__section home__lead">
        <h2>{t(ui.home.title)}</h2>
        <p className="home__goal">{t(ui.home.goal)}</p>
        <h3 className="home__intro-head">{t(ui.progress.onboardingTitle)}</h3>
        <p>{t(ui.progress.onboardingBody)}</p>
        <nav className="home__spine home__spine--steps" aria-label={t(ui.progress.onboardingTitle)}>
          {STEPS.map((step, index) => (
            <Fragment key={step.href}>
              {index > 0 ? <i>→</i> : null}
              <a href={step.href} className="home__step">{t(step.text)}</a>
            </Fragment>
          ))}
        </nav>
      </section>

      {groups.map((group) => (
        <section key={group.title.zh} className="intro__section">
          <p className="home__group">{t(group.title)}</p>
          <div className="home__grid">
            {group.ids.map((id) => {
              const track = byId.get(id)
              if (!track) return null
              const done = countDone(progress, track.lessons)
              const prefix = track.page
                ? PAGE_PREFIX[track.page]
                : track.lessons.length > 0
                  ? lessonCode(track.lessons[0]).replace(/\d+$/, '')
                  : '•'
              const tag = track.page ? ui.progress.trackTagReference : (TAGS[track.id] ?? ui.progress.trackTagElective)
              return (
                <a
                  key={track.id}
                  className={`home__card${track.ready ? ' is-ready' : ''} home__card--${group.kind}${track.id === 'bench' ? ' home__card--hands-on' : ''}`}
                  href={'#/' + track.id}
                >
                  <span className="home__card-top">
                    <span className="home__card-title">
                      <span className="home__prefix">{prefix}</span>
                      <strong>{t(track.title)}</strong>
                    </span>
                    <span className={`home__badge${track.ready ? ' is-ready' : ''}`}>
                      {t(tag)}
                    </span>
                  </span>
                  <p>{t(track.blurb)}</p>
                  <span className="home__card-foot">
                    {track.page ? (
                      t(OPEN_PAGE[track.page])
                    ) : done > 0 ? (
                      t(ui.progress.learned).replace('{done}', String(done)).replace('{total}', String(track.lessons.length))
                    ) : (
                      `${track.lessons.length} ${t(ui.home.lessonCount)}`
                    )}
                  </span>
                  {!track.page && track.lessons.length > 0 ? (
                    <span className="home__progress" aria-hidden="true">
                      <span style={{ width: `${(done / track.lessons.length) * 100}%` }} />
                    </span>
                  ) : null}
                </a>
              )
            })}
          </div>
        </section>
      ))}
    </AppChrome>
  )
}
