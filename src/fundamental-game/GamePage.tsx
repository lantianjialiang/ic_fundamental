import { useEffect, useState } from 'react'
import { Copyright } from '../lab/Copyright'
import { LabHeader } from '../lab/LabHeader'
import { useLocale } from '../i18n/LocaleContext'
import { ui } from '../i18n/ui'
import { loc } from '../i18n/locale'
import { COURSE_NAME, DATASHEET_URL, LESSONS, type Run, type Task } from './content'
import { createCertificate, downloadCertificate, downloadText } from './award'
import {
  LEVELS,
  MAX_SCORE,
  POINTS,
  TASKS_PER_LEVEL,
  VARIANTS,
  cleanName,
  completedLevels,
  courseScore,
  emptyItem,
  isLevel,
  itemKey,
  itemScore,
  levelDone,
  levelScore,
  levelUnlocked,
  newProgress,
  parseProgress,
  revealItem,
  solveItem,
  updateDraft,
  variantOf,
  type LevelId,
  type Progress,
} from './model'
import { BenchPanel, BusRow, DataRows, GaugeView, ShmooView, Waveform } from './visuals'
import { Primer } from './primer'
import { EXPLAIN, type TaskExplain } from './explain'
import { PatternTable } from './PatternTable'
import { isPatternVector } from './patternBuild'
import './game.css'

const practice = import.meta.env.DEV
const STORAGE_KEY = `ic-monk-ate-v2-${practice ? 'practice' : 'course'}`
const href = (level?: LevelId) => `#/fundamental-game${level ? `/${level}` : ''}`

/** 和课程页一致：进入游戏默认收起顶栏，本次访问内保持用户的选择。 */
let headerCollapsed = true

const COURSE_GOAL = loc(
  '从 74LS163A 规格书到可解释的测试程序：Function、DC、AC 与分箱。',
  'From the 74LS163A datasheet to an explainable test program: function, DC, AC and bins.',
)
const COURSE_INTRO = loc(
  '九关、十八张工单。你会亲手接 PE、制作 Pattern、跑 Function HW、量 VOH / VOL、搜时序裕量，最后把结果分进正确的 Bin。',
  'Nine stages, eighteen work orders. Wire pin electronics, build a pattern, run Function HW, measure VOH/VOL, search timing margin, and bin the results.',
)
const COURSE_RULES = loc(
  '题目按存档种子固定在四套变体之一，刷新不会换题；做完可以用另一套变体练习，但不覆盖正式成绩。',
  'The saved seed locks each stage to one of four variants, so a refresh never changes the question. After completion you can practise another variant without touching the scored run.',
)

type Update = (change: (progress: Progress) => Progress) => void

function openProgress() {
  const fallback = newProgress(crypto.getRandomValues(new Uint32Array(1))[0]!)
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return { progress: fallback, warning: '' }
    const restored = parseProgress(raw, fallback)
    return restored ? { progress: restored, warning: '' } : { progress: fallback, warning: 'invalid' }
  } catch {
    return { progress: fallback, warning: 'storage' }
  }
}

/* ---------- 小部件 ---------- */

function ScoreRing({ done, score }: { done: number; score: number }) {
  const { t } = useLocale()
  const radius = 40
  const circumference = 2 * Math.PI * radius
  const filled = (circumference * done) / LEVELS.length
  return (
    <div className="fg-ring" aria-label={`${done}/${LEVELS.length}`}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle className="fg-ring__track" cx="50" cy="50" r={radius} />
        <circle
          className="fg-ring__value"
          cx="50"
          cy="50"
          r={radius}
          strokeDasharray={`${filled} ${circumference}`}
        />
      </svg>
      <b>
        {done}
        <span>/{LEVELS.length}</span>
      </b>
      <small>
        {score}/{MAX_SCORE} {t(loc('分', 'pts'))}
      </small>
    </div>
  )
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
}) {
  return (
    <label className="fg-switch">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="fg-switch__track" aria-hidden="true" />
      <span>{label}</span>
    </label>
  )
}

function Alert({ children, tone = 'warn' }: { children: string; tone?: 'warn' | 'info' }) {
  return (
    <p className={`fg-alert fg-alert--${tone}`} role="status">
      {children}
    </p>
  )
}

/* ---------- 课程地图 ---------- */

function CourseMap({
  progress,
  requested,
  requestedOpen,
  update,
}: {
  progress: Progress
  requested: LevelId | null
  requestedOpen: boolean
  update: Update
}) {
  const { t } = useLocale()
  const done = completedLevels(progress)
  const score = courseScore(progress)
  const complete = done === LEVELS.length

  return (
    <>
      <section className="fg-hero">
        <div className="fg-hero__text">
          <p className="fg-kicker">IC MONK · ATE LAB</p>
          <h1>{t(COURSE_NAME)}</h1>
          <p className="fg-hero__lead">{t(COURSE_INTRO)}</p>
          <div className="fg-hero__tags">
            <span>{t(loc('9 关 · 18 张工单', '9 stages · 18 work orders'))}</span>
            <span>{t(loc(`分值 0–${MAX_SCORE}`, `Score 0–${MAX_SCORE}`))}</span>
            <span>{t(loc('教学仿真，非原厂测试程序', 'Teaching simulation, not production ATE code'))}</span>
          </div>
        </div>
        <ScoreRing done={done} score={score} />
      </section>

      <div className="fg-toolbar">
        <Toggle
          checked={progress.explain}
          onChange={(next) => update((current) => ({ ...current, explain: next }))}
          label={t(loc('允许查看答案与解析', 'Allow answers and explanations'))}
        />
        <span className="fg-toolbar__hint">
          {t(loc('打开开关不扣分；做对前确认查看，本题最高 5/10。', 'Enabling is free; revealing before solving caps the work order at 5/10.'))}
        </span>
        <span className={`fg-mode${practice ? ' is-practice' : ''}`}>
          {practice ? t(loc('本地练习 · 全关开放', 'Local practice · all stages open')) : t(loc('正式课程 · 按序解锁', 'Course · unlock in sequence'))}
        </span>
      </div>

      {requested && !requestedOpen && (
        <Alert>{t(loc('这一关还没有解锁。先完成前面的关卡，再回来。', 'This stage is locked. Finish the earlier stages first.'))}</Alert>
      )}

      <nav className="fg-map" aria-label={t(loc('课程地图', 'Course map'))}>
        {LEVELS.map((id) => {
          const open = levelUnlocked(progress, id, practice)
          const finished = levelDone(progress, id)
          const contents = (
            <>
              <span className="fg-card__top">
                <span className="fg-card__no">{LESSONS[id].no}</span>
                <span className={`fg-card__state${finished ? ' is-done' : open ? ' is-open' : ' is-locked'}`}>
                  {t(finished ? loc('已完成', 'Done') : id === 'patternBuild' ? loc('可直接练习', 'Open practice') : open ? loc('可进入', 'Open') : loc('未解锁', 'Locked'))}
                </span>
              </span>
              <h2>{t(LESSONS[id].title)}</h2>
              <p>{t(LESSONS[id].goal)}</p>
              <span className="fg-card__foot">
                <span className="fg-card__bar" aria-hidden="true">
                  {Array.from({ length: TASKS_PER_LEVEL }, (_, index) => (
                    <i key={index} className={progress.items[itemKey(id, index)]?.solved ? 'is-on' : ''} />
                  ))}
                </span>
                <span>
                  {levelScore(progress, id)}/{TASKS_PER_LEVEL * POINTS} {t(loc('分', 'pts'))}
                </span>
              </span>
            </>
          )
          return open ? (
            <a
              key={id}
              className={`fg-card${finished ? ' is-done' : ''}${requested === id ? ' is-current' : ''}`}
              href={href(id)}
              aria-current={requested === id ? 'step' : undefined}
            >
              {contents}
            </a>
          ) : (
            <div key={id} className="fg-card is-locked" aria-disabled="true">
              {contents}
            </div>
          )
        })}
      </nav>

      <section className="fg-about">
        <h2>{t(loc('规则与边界', 'Rules and boundaries'))}</h2>
        <p>{t(COURSE_RULES)}</p>
        <p>{t(loc('读数为教学仿真；标注为原厂的限值来自 SN74LS163A 规格表，其余为教学筛选值。', 'Readings are teaching simulations. Values marked as datasheet limits come from the SN74LS163A tables; the rest are teaching screens.'))}</p>
      </section>

      {(practice || complete) && <Completion progress={progress} update={update} />}

      <footer className="fg-colophon">
        <a href={DATASHEET_URL} target="_blank" rel="noreferrer">
          {t(loc('规格对照：TI SN74LS163A', 'Datasheet reference: TI SN74LS163A'))}
        </a>
        <p>
          {t(loc('进度与姓名只保存在当前浏览器，没有后端，也不上传。奖状是学习纪念，不能在线验真。', 'Progress and names stay in this browser. There is no backend and no upload. The award is a keepsake, not an online-verifiable credential.'))}
        </p>
      </footer>
    </>
  )
}

/* ---------- 关卡 ---------- */

function StageView({
  level,
  progress,
  update,
  replay,
  onReplay,
  onExitReplay,
  replayProgress,
  updateReplay,
}: {
  level: LevelId
  progress: Progress
  update: Update
  replay: { level: LevelId; variant: number } | null
  onReplay: () => void
  onExitReplay: () => void
  replayProgress: Progress
  updateReplay: Update
}) {
  const { t } = useLocale()
  const lesson = LESSONS[level]
  const variant = replay?.level === level ? replay.variant : variantOf(progress.seed, level)
  const tasks = lesson.tasks(variant)
  const done = levelDone(progress, level)
  const shadow = replay?.level === level
  const shadowProgress: Progress = shadow ? { ...replayProgress, explain: progress.explain } : progress
  const shadowUpdate: Update = shadow
    ? (change) => updateReplay((current) => change({ ...current, explain: progress.explain }))
    : update
  const next = LEVELS[LEVELS.indexOf(level) + 1]

  return (
    <div className="fg-stage">
      <nav className="fg-rail" aria-label={t(loc('关卡导航', 'Stage navigation'))}>
        <a className="fg-rail__back" href={href()}>
          ← {t(loc('课程地图', 'Course map'))}
        </a>
        <ol>
          {LEVELS.map((id) => {
            const open = levelUnlocked(progress, id, practice)
            const finished = levelDone(progress, id)
            const body = (
              <>
                <span>{LESSONS[id].no}</span>
                <b>{t(LESSONS[id].title)}</b>
                <i aria-hidden="true">{finished ? '✓' : ''}</i>
              </>
            )
            return (
              <li key={id}>
                {open ? (
                  <a href={href(id)} aria-current={id === level ? 'step' : undefined} className={finished ? 'is-done' : ''}>
                    {body}
                  </a>
                ) : (
                  <div className="is-locked" aria-disabled="true">
                    {body}
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </nav>

      <main className="fg-stage__main">
        <header className="fg-stage__head">
          <div>
            <p className="fg-kicker">
              STAGE {lesson.no} / {String(LEVELS.length).padStart(2, '0')}
            </p>
            <h1>{t(lesson.title)}</h1>
            <p className="fg-stage__lead">{t(lesson.brief)}</p>
            <ul className="fg-bullets">
              {lesson.bullets.map((item) => (
                <li key={item.zh}>{t(item)}</li>
              ))}
            </ul>
          </div>
          <div className="fg-stage__aside">
            <span className="fg-stage__score">
              {levelScore(progress, level)}/{TASKS_PER_LEVEL * POINTS}
            </span>
            <small>{t(loc('本关得分', 'Stage score'))}</small>
            {done && (
              <button type="button" className="fg-btn fg-btn--ghost" onClick={shadow ? onExitReplay : onReplay}>
                {shadow ? t(loc('退出练习', 'Exit practice')) : t(loc('换一套工单练习', 'Practise another variant'))}
              </button>
            )}
          </div>
        </header>

        {shadow && (
          <Alert tone="info">
            {t(loc('复习模式：换了一套变体，不计分，也不覆盖原来的成绩。', 'Review mode: another variant, unscored, and the original result is untouched.'))}
          </Alert>
        )}

        <Primer level={level} />

        <div className="fg-works">
          {tasks.map((task, index) => (
            <WorkOrder
              key={`${itemKey(level, index)}:${shadow ? `replay-${variant}` : 'course'}`}
              task={task}
              level={level}
              index={index}
              progress={shadowProgress}
              update={shadowUpdate}
              shadow={shadow}
            />
          ))}
        </div>

        <footer className="fg-stage__foot">
          <a href={href()}>← {t(loc('课程地图', 'Course map'))}</a>
          {done && !shadow && (!next || levelUnlocked(progress, next, practice)) ? (
            <a className="fg-btn fg-btn--primary" href={href(next)}>
              {next ? t(loc('进入下一关', 'Next stage')) : t(loc('查看结业记录', 'View completion'))}
            </a>
          ) : null}
        </footer>
      </main>
    </div>
  )
}

/* ---------- 工单 ---------- */

function optionLabel(field: Task['fields'][number], value: string) {
  const option = field.options.find((item) => item.value === value)
  return option?.label ?? value
}

function WorkOrder({
  task,
  level,
  index,
  progress,
  update,
  shadow,
}: {
  task: Task
  level: LevelId
  index: number
  progress: Progress
  update: Update
  shadow: boolean
}) {
  const { t } = useLocale()
  const key = itemKey(level, index)
  const item = progress.items[key] ?? emptyItem()
  const explain = EXPLAIN[key]
  const [run, setRun] = useState<Run | null>(() => (item.solved ? task.run(item.draft) : null))
  const [open, setOpen] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const solved = item.solved
  const canSee = solved || item.revealed
  const ready = task.patternEditor
    ? task.fields.some((field) => isPatternVector(item.draft[field.id]))
    : task.fields.every((field) => Boolean(item.draft[field.id]))
  const score = itemScore(item)

  function change(fieldId: string, value: string | ((previous: string) => string)) {
    update((current) => {
      const previous = current.items[key]?.draft[fieldId] ?? ''
      return updateDraft(current, key, fieldId, typeof value === 'string' ? value : value(previous))
    })
    setRun(null)
    setConfirm(false)
  }

  function execute() {
    const outcome = task.run(item.draft)
    setRun(outcome)
    if (outcome.solved) update((current) => solveItem(current, key))
  }

  function confirmReveal() {
    update((current) => revealItem(current, key))
    setConfirm(false)
    setOpen(true)
  }

  const result = run ? (
    <div className="fg-result">
      <div className={`fg-result__head${solved ? ' is-ok' : ''}`}>
        <span>{t(solved ? loc('工单通过', 'Work order passed')
          : task.patternEditor ? loc('逐拍判断结果', 'Cycle results') : loc('测试已运行', 'Test complete'))}</span>
        {!shadow && <b>{solved ? `${score}/10` : '—'}</b>}
        {shadow && solved ? <b>{t(loc('练习', 'practice'))}</b> : null}
      </div>
      {run.note ? <p className="fg-result__note">{t(run.note)}</p> : null}
      <DataRows readings={run.readings} />
      {run.gauge ? <GaugeView gauge={run.gauge} /> : null}
      {run.traces ? (
        <Waveform traces={run.traces} span={run.span} cursor={run.cursor} marks={run.marks} />
      ) : null}
      {solved && run.shmoo ? <ShmooView shmoo={run.shmoo} /> : null}
      {solved && run.bus ? <BusRow bus={run.bus} /> : null}
      {run.program ? (
        <details className="fg-program">
          <summary>{t(loc('测试程序（生成）', 'Generated test program'))}</summary>
          <pre>{run.program.join('\n')}</pre>
        </details>
      ) : null}
    </div>
  ) : null

  return (
    <article className={task.patternEditor ? 'fg-work fg-work--pattern' : 'fg-work'}>
      <div className="fg-work__main">
        <p className="fg-kicker">
          {t(loc('工单', 'Work order'))} {task.code}
        </p>
        <h2>{t(task.title)}</h2>
        <p className="fg-scene">{t(task.scene)}</p>

        <section className="fg-spec" aria-label={t(loc('规格摘录', 'Spec excerpt'))}>
          <header>
            <span>{t(loc('规格摘录', 'Spec excerpt'))}</span>
            <small>{t(task.spec.title)}</small>
          </header>
          <dl>
            {task.spec.rows.map((row) => (
              <div key={`${typeof row.k === 'string' ? row.k : row.k.zh}-${row.v}`}>
                <dt>{t(row.k)}</dt>
                <dd>{row.v}</dd>
              </div>
            ))}
          </dl>
          {task.spec.note ? <p>{t(task.spec.note)}</p> : null}
        </section>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (ready && !solved) execute()
          }}
        >
          {task.patternEditor ? (
            <PatternTable task={task} draft={item.draft} locked={solved} change={change} />
          ) : <div className="fg-fields">
            {task.fields.map((field) => (
              <fieldset className="fg-field" key={field.id} disabled={solved}>
                <legend>{t(field.label)}</legend>
                <div className="fg-opts">
                  {field.options.map((option) => {
                    const on = item.draft[field.id] === option.value
                    return (
                      <label className={`fg-opt${on ? ' is-on' : ''}`} key={option.value}>
                        <input
                          type="radio"
                          name={`${key}-${field.id}`}
                          value={option.value}
                          checked={on}
                          onChange={() => change(field.id, option.value)}
                        />
                        <span>{t(option.label)}</span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            ))}
          </div>}

          <div className="fg-actions">
            {!solved && (
              <button type="submit" className="fg-btn fg-btn--primary" disabled={!ready}>
                {t(task.patternEditor ? loc('判断已填写的行', 'Check completed rows') : loc('运行测试', 'Run test'))}
              </button>
            )}
            {!solved && (
              <span className="fg-actions__hint">
                {t(task.patternEditor
                  ? loc('填完一行即可判断，全部行通过后工单计分。', 'Complete one row to check it. The work order earns points when all rows pass.')
                  : loc('运行不扣分；没通过时会指出哪一类条件没成立，完整解析在通过后给出。', 'Running is free. When it does not pass you get a pointer to which kind of condition is unmet; the full reasoning appears once the work order is complete.'))}
              </span>
            )}
            {solved && (
              <span className="fg-solved">
                ✓ {t(loc('已完成', 'Complete'))}
                {!shadow && <b>{score}/10</b>}
                {item.capped && !shadow ? <em>{t(loc('查看过答案', 'answer viewed'))}</em> : null}
              </span>
            )}
          </div>
        </form>

        {run && !solved ? <Diagnosis task={task} draft={item.draft} explain={explain} /> : null}

        {progress.explain && (
          <div className="fg-explain-block">
            <button
              type="button"
              className="fg-btn fg-btn--ghost"
              aria-expanded={open && canSee}
              onClick={() => {
                if (canSee) setOpen((value) => !value)
                else setConfirm((value) => !value)
              }}
            >
              {open && canSee
                ? t(loc('收起解析', 'Hide reasoning'))
                : canSee
                  ? t(loc('查看解析', 'Show reasoning'))
                  : t(loc('查看答案与解析', 'Show answer and reasoning'))}
            </button>

            {confirm && !canSee && (
              <div className="fg-confirm" role="group" aria-label={t(loc('确认查看', 'Confirm reveal'))}>
                <p>{t(loc('现在查看会把本题上限降到 5/10；仍需要完成工单。', 'Revealing now caps this work order at 5/10. You still need to complete it.'))}</p>
                <div>
                  <button type="button" className="fg-btn fg-btn--primary" onClick={confirmReveal}>
                    {t(loc('确认查看', 'Reveal'))}
                  </button>
                  <button type="button" className="fg-btn" onClick={() => setConfirm(false)}>
                    {t(loc('继续自己做', 'Keep working'))}
                  </button>
                </div>
              </div>
            )}

            {open && canSee && <Explanation task={task} explain={explain} />}
          </div>
        )}
      </div>

      {task.patternEditor ? result : (
        <BenchPanel
          path={run?.path ?? []}
          idle={t(loc('选好设置并运行，波形、读数与程序会出现在这里。', 'Choose the settings and run; waveforms, readings and program lines appear here.'))}
        >
          {result}
        </BenchPanel>
      )}
    </article>
  )
}

function Diagnosis({
  task,
  draft,
  explain,
}: {
  task: Task
  draft: Record<string, string>
  explain?: TaskExplain
}) {
  const { t } = useLocale()
  if (!explain) return null
  const rows = task.fields
    .filter((field) => (draft[field.id] ?? '') !== (task.answer[field.id] ?? ''))
    .map((field) => ({ field, text: explain.fields[field.id]?.nudge }))
    .filter((row): row is { field: Task['fields'][number]; text: NonNullable<TaskExplain['fields'][string]>['nudge'] } => Boolean(row.text))
  if (rows.length === 0) return null

  return (
    <section className="fg-diag" aria-label={t(loc('未通过的条件', 'Unmet conditions'))}>
      <h4>{t(loc('还差这几项条件', 'These conditions are not met yet'))}</h4>
      <ul>
        {rows.map((row) => (
          <li key={row.field.id}>
            <b>{t(row.field.label)}</b>
            <span>{t(row.text)}</span>
          </li>
        ))}
      </ul>
      <p className="fg-diag__hint">
        {t(
          loc(
            '这里只告诉你哪一类条件没成立、为什么必须成立，不给答案；完整解析在工单通过后给出。',
            'This only says which kind of condition is unmet and why it must hold; it never gives the answer. The full reasoning appears once the work order passes.',
          ),
        )}
      </p>
    </section>
  )
}

function Explanation({ task, explain }: { task: Task; explain?: TaskExplain }) {
  const { t } = useLocale()
  return (
    <section className="fg-explain">
      <h4>{t(loc('答案与逐步解析', 'Answer and reasoning'))}</h4>
      <p>{t(task.explanation)}</p>
      {task.patternEditor ? <pre className="fg-pattern-example">{task.program.join('\n')}</pre> : <dl>
        {task.fields.map((field) => (
          <div key={field.id}>
            <dt>{t(field.label)}</dt>
            <dd>{t(optionLabel(field, task.answer[field.id] ?? ''))}</dd>
          </div>
        ))}
      </dl>}
      {explain ? (
        <>
          <h5>{t(loc('每个空为什么这么选', 'Why each answer is what it is'))}</h5>
          <ul className="fg-why">
            {task.fields.map((field) => {
              const note = explain.fields[field.id]
              return note ? (
                <li key={field.id}>
                  <b>{t(field.label)}</b>
                  <span>{t(note.why)}</span>
                </li>
              ) : null
            })}
          </ul>
          <h5>{t(loc('常见错法', 'Common mistakes'))}</h5>
          <ul className="fg-pitfalls">
            {explain.pitfalls.map((item) => (
              <li key={item.zh}>{t(item)}</li>
            ))}
          </ul>
        </>
      ) : null}
      <p className="fg-source">{task.source}</p>
    </section>
  )
}

/* ---------- 结业 ---------- */

function Completion({ progress, update }: { progress: Progress; update: Update }) {
  const { locale, t } = useLocale()
  const [name, setName] = useState('')
  const [preview, setPreview] = useState('')
  const [error, setError] = useState(false)
  const certificate = progress.certificate
  const score = courseScore(progress)
  const complete = completedLevels(progress) === LEVELS.length

  function issue() {
    const next = createCertificate(preview, progress)
    update((current) => (current.certificate ? current : { ...current, certificate: next }))
  }

  function download() {
    if (!certificate) return
    setError(false)
    void downloadCertificate(certificate, practice, MAX_SCORE, locale === 'zh').catch(() => setError(true))
  }

  function exportPlan() {
    const lines = LEVELS.flatMap((level) => {
      const tasks = LESSONS[level].tasks(variantOf(progress.seed, level))
      return tasks.flatMap((task) => [
        `[${LESSONS[level].no} ${task.code}] ${t(task.title)}`,
        `SOURCE ${task.source}`,
        ...task.program,
        '',
      ])
    })
    downloadText('ic-monk-ls163a-test-plan.txt', [
      'IC MONK / LS163A',
      'Teaching pseudocode; not deployable ATE code. Simulated values are not datasheet limits.',
      '',
      ...lines,
    ].join('\n'))
  }

  return (
    <section className="fg-complete" aria-labelledby="fg-complete-title">
      <header>
        <p className="fg-kicker">{t(complete ? loc('全部通关', 'Course complete') : loc('本地预览', 'Local preview'))}</p>
        <h2 id="fg-complete-title">{t(complete ? loc('结业记录', 'Completion record') : loc('奖状预览', 'Award preview'))}</h2>
        <p>
          {t(
            complete
              ? loc('九关全部完成。成绩和实名奖状只保存在这个浏览器。', 'All nine stages are complete. The score and named award live only in this browser.')
              : loc('本地练习模式：不必通关也能先生成、下载奖状，用来检查版式。正式部署只在全部通关后出现。', 'Local practice: generate and download the award before finishing to check the layout. The deployed course only shows it after all stages.'),
          )}
        </p>
      </header>

      <div className="fg-complete__grid">
        <div>
          <ol className="fg-tally">
            {LEVELS.map((level) => (
              <li key={level}>
                <span>
                  {LESSONS[level].no} · {t(LESSONS[level].title)}
                </span>
                <b>
                  {levelScore(progress, level)}/{TASKS_PER_LEVEL * POINTS}
                </b>
              </li>
            ))}
          </ol>
          <p className="fg-complete__total">
            {t(loc('总分', 'Total'))} <b>{score}</b>/{MAX_SCORE}
          </p>
          <button type="button" className="fg-btn" onClick={exportPlan}>
            {t(loc('导出教学测试计划', 'Export the teaching test plan'))}
          </button>
        </div>

        <div className="fg-cert">
          <p className="fg-kicker">IC MONK · ATE LAB</p>
          <h3>{certificate ? certificate.name : preview || t(loc('你的名字', 'Your name'))}</h3>
          <p>{t(loc('完成《LS163A 测试程序实战》九关 · 十八张工单', 'Completed the LS163A test-program lab: 9 stages, 18 work orders'))}</p>
          <p className="fg-cert__score">
            {certificate ? certificate.score : score} / {MAX_SCORE}
          </p>
          {certificate ? (
            <>
              <p className="fg-cert__id">
                {certificate.id} · {certificate.check} · {certificate.issuedAt.slice(0, 10)}
              </p>
              <button type="button" className="fg-btn fg-btn--primary" onClick={download}>
                {t(loc('下载 PNG 奖状', 'Download PNG award'))}
              </button>
              {error ? <p role="alert">{t(loc('这个浏览器没有生成 PNG，请重试。', 'This browser could not render the PNG. Please try again.'))}</p> : null}
            </>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault()
                setPreview(cleanName(name))
              }}
            >
              <label>
                {t(loc('奖状姓名', 'Name on the award'))}
                <input
                  value={name}
                  maxLength={40}
                  autoComplete="off"
                  placeholder={t(loc('输入你的名字', 'Type your name'))}
                  onChange={(event) => {
                    setName(event.target.value)
                    setPreview('')
                  }}
                />
              </label>
              <div className="fg-actions">
                <button type="submit" className="fg-btn" disabled={!cleanName(name)}>
                  {t(loc('预览姓名', 'Preview name'))}
                </button>
                {preview ? (
                  <button type="button" className="fg-btn fg-btn--primary" onClick={issue}>
                    {t(loc('确认生成（姓名锁定）', 'Issue award (locks the name)'))}
                  </button>
                ) : null}
              </div>
              {preview ? (
                <p className="fg-cert__hint" role="status">
                  {t(loc('确认后姓名会写进证书并锁定。', 'Once issued, the name is written into the certificate and locked.'))}
                </p>
              ) : null}
            </form>
          )}
          {practice ? <p className="fg-cert__practice">{t(loc('练习版', 'PRACTICE'))}</p> : null}
        </div>
      </div>
    </section>
  )
}

/* ---------- 页面 ---------- */

export function GamePage({ level, onHome }: { level?: string; onHome: () => void }) {
  const { t } = useLocale()
  const [loaded] = useState(openProgress)
  const [progress, setProgress] = useState(loaded.progress)
  const [unsaved, setUnsaved] = useState(false)
  const [collapsed, setCollapsed] = useState(headerCollapsed)
  const [replay, setReplay] = useState<{ level: LevelId; variant: number } | null>(null)
  const [replayProgress, setReplayProgress] = useState<Progress>(() => newProgress(0))

  const update: Update = (change) => setProgress(change)
  const updateReplay: Update = (change) => setReplayProgress(change)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
      setUnsaved(false)
    } catch {
      setUnsaved(true)
    }
  }, [progress])

  useEffect(() => {
    setReplay(null)
  }, [level])

  const toggleHeader = () => {
    const next = !collapsed
    headerCollapsed = next
    setCollapsed(next)
  }

  const requested = level && isLevel(level) ? level : null
  const requestedOpen = requested ? levelUnlocked(progress, requested, practice) : false
  const active = requested && requestedOpen ? requested : null
  const done = completedLevels(progress)
  const score = courseScore(progress)

  const title = active ? `${LESSONS[active].no} · ${t(LESSONS[active].title)}` : t(COURSE_NAME)
  const nav = (
    <>
      <button type="button" className="lab__nav-item" onClick={onHome}>
        {t(ui.home.home)}
      </button>
      <span className="lab__nav-sep" aria-hidden="true" />
      {LEVELS.map((id) => (
        <a
          key={id}
          href={href(id)}
          className={`lab__nav-item${active === id ? ' is-active' : ''}`}
          aria-current={active === id ? 'page' : undefined}
        >
          {LESSONS[id].no}
        </a>
      ))}
    </>
  )

  function startReplay() {
    if (!active) return
    const current = variantOf(progress.seed, active)
    const offset = 1 + (crypto.getRandomValues(new Uint32Array(1))[0]! % (VARIANTS - 1))
    setReplay({ level: active, variant: (current + offset) % VARIANTS })
    setReplayProgress(newProgress(0))
  }

  return (
    <div className="lab lab--scroll fg-lab">
      <LabHeader
        title={title}
        goal={t(COURSE_GOAL)}
        nav={nav}
        collapsible
        collapsed={collapsed}
        onToggle={toggleHeader}
        compact={
          <span className="fg-hdr-stat">
            {done}/{LEVELS.length} · <b>{score}</b>/{MAX_SCORE}
          </span>
        }
      />
      <div className="fg-scroll">
        <div className="fg-page">
        {unsaved ? (
          <Alert>{t(loc('浏览器存储不可用；刷新或离开会丢失进度。', 'Browser storage is unavailable; reloading or leaving loses progress.'))}</Alert>
        ) : null}
        {loaded.warning === 'invalid' ? (
          <Alert>{t(loc('存档损坏或版本不匹配，已开始新进度。', 'The saved data was invalid or incompatible. A new run has started.'))}</Alert>
        ) : null}
        {level && !requested ? (
          <Alert>{t(loc('这个关卡不存在，已回到课程地图。', 'That stage does not exist; back to the course map.'))}</Alert>
        ) : null}

        {active ? (
          <StageView
            level={active}
            progress={progress}
            update={update}
            replay={replay}
            onReplay={startReplay}
            onExitReplay={() => setReplay(null)}
            replayProgress={replayProgress}
            updateReplay={updateReplay}
          />
        ) : (
          <CourseMap progress={progress} requested={requested} requestedOpen={requestedOpen} update={update} />
        )}
        </div>
      </div>
      <Copyright page={t(COURSE_NAME)} />
    </div>
  )
}
