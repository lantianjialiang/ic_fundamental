import { Fragment, useState, type ReactElement } from 'react'
import { useLocale } from '../i18n/LocaleContext'
import { ui } from '../i18n/ui'
import { loc } from '../i18n/locale'
import { countDone, useProgress } from '../lab/progress'
import { completedLevels, LEVELS, type Progress } from '../fundamental-game/model'
import { TRACKS, type TrackId, type TrackPageKind, lessonCode } from '../tracks/catalog'
import { AppChrome } from './AppChrome'
import { HOME_EXTRA } from './text'

const OPEN_PAGE: Record<TrackPageKind, (typeof HOME_EXTRA)['openGlossary']> = {
  tools: HOME_EXTRA.openTools,
  glossary: HOME_EXTRA.openGlossary,
  faq: HOME_EXTRA.openFaq,
  changelog: HOME_EXTRA.openChangelog,
}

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
  'dc-quick': ui.progress.trackTag,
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

const GAME_STORAGE = `ic-monk-ate-v2-${import.meta.env.DEV ? 'practice' : 'course'}`

function readGameDone() {
  try {
    const raw = window.localStorage.getItem(GAME_STORAGE)
    if (!raw) return 0
    const data = JSON.parse(raw) as Partial<Progress>
    return data.items ? completedLevels(data as Progress) : 0
  } catch {
    return 0
  }
}

function GameCard() {
  const { t } = useLocale()
  const [done] = useState(readGameDone)
  return (
    <a className="home__card home__card--core home__card--hands-on" href="#/fundamental-game">
      <span className="home__card-top">
        <span className="home__card-title">
          <span className="home__prefix">A</span>
          <strong>{t(loc('ATE 实战闯关', 'ATE hands-on challenge'))}</strong>
        </span>
        <span className="home__badge is-ready">{t(ui.progress.trackTagHandsOn)}</span>
      </span>
      <p>
        {t(loc(
          '跟着一颗 74LS163A 从规格书走到分箱，练习 PE、Pattern、Function HW、DC 和 AC。9 关 18 张工单。',
          'Follow one 74LS163A from datasheet to binning through PE, pattern writing, Function HW, DC and AC. 9 stages, 18 work orders.',
        ))}
      </p>
      <span className="home__card-foot">
        {done > 0
          ? t(loc(`已完成 ${done}/${LEVELS.length} 关`, `Completed ${done}/${LEVELS.length} stages`))
          : t(loc('9 关 · 18 张工单', '9 stages · 18 work orders'))}
      </span>
      <span className="home__progress" aria-hidden="true">
        <span style={{ width: `${(done / LEVELS.length) * 100}%` }} />
      </span>
    </a>
  )
}

function PatternPracticeCard() {
  const { t } = useLocale()
  return (
    <a className="home__card home__card--core home__card--hands-on" href="#/fundamental-game/patternBuild">
      <span className="home__card-top">
        <span className="home__card-title">
          <strong>{t(loc('LS163A Pattern 练习', 'LS163A pattern practice'))}</strong>
        </span>
      </span>
      <p>{t(loc('填写清零、装载、计数与保持的测试向量，填完一行就能判断。', 'Write test vectors for clear, load, count and hold. Check each row as you complete it.'))}</p>
      <span className="home__card-foot">{t(loc('直接开始练习', 'Start practice'))}</span>
    </a>
  )
}

function DigitalTestingBookCard() {
  const { t } = useLocale()
  return (
    <a className="home__card is-ready home__card--core" href={`${import.meta.env.BASE_URL}courses/digital-testing-zh/index.html`}>
      <span className="home__card-top">
        <span className="home__card-title">
          <strong>{t(loc('数字半导体测试基础（中文版）', 'Fundamentals of Digital Semiconductor Testing (Chinese)'))}</strong>
        </span>
      </span>
      <p>{t(loc('按 Guy Perry 原书顺序阅读 16 章中文正文，配有练习与答案、术语表和 Datasheet。', 'Read the 16 chapters of Guy Perry’s book in Chinese, with exercises and answers, a glossary, and datasheets.'))}</p>
      <span className="home__card-foot">{t(loc('打开课程目录', 'Open course contents'))}</span>
    </a>
  )
}

export function HomePage() {
  const { t } = useLocale()
  const progress = useProgress()
  const byId = new Map(TRACKS.map((track) => [track.id, track]))
  const groups: Array<{
    title: typeof ui.progress.coreGroup
    kind: 'core' | 'elective' | 'reference'
    cards: Array<TrackId | ReactElement>
  }> = [
    {
      title: ui.progress.coreGroup,
      kind: 'core',
      cards: [
        'prep', 'mos', 'digital', 'fund', 'bench',
        <GameCard key="game" />,
        <PatternPracticeCard key="pattern" />,
        'dc-quick',
        <DigitalTestingBookCard key="digital-testing-book" />,
      ],
    },
    { title: ui.progress.electiveGroup, cards: ELECTIVE, kind: 'elective' },
    { title: ui.progress.referenceGroup, cards: REFERENCE, kind: 'reference' },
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
            {group.cards.map((card) => {
              if (typeof card !== 'string') return card
              const track = byId.get(card)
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
