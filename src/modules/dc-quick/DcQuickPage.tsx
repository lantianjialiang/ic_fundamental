import { useState, type FormEvent } from 'react'
import { useLocale } from '../../i18n/LocaleContext'
import { loc } from '../../i18n/locale'
import { LessonFrame, Section } from '../../lab/LessonFrame'
import type { ModuleId } from '../catalog'
import { Callout, Seg } from '../fund/parts'
import content from './content.json'
import { DC_QUICK_LESSONS, DC_QUICK_META, isDcQuickLesson } from './meta'
import { labs, readLogic } from './model.mjs'
import { OutputCircuitPair, OutputDriveLab } from './OutputDrive'
import './dcQuick.css'

type Topic = (typeof content.dqResources.topics)[number]
type Control = Topic['controls'][number]
type Run = { setup: string; result: string }

function VoltageSweep({ bias, strobe }: { bias: number; strobe: number }) {
  const { t } = useLocale()
  const times = [3, 6, 10]
  return (
    <div className="dc-quick__table">
      <table>
        <caption>{t(loc('输入电压 × Strobe 扫描，选中格为本次设置', 'Input voltage × strobe sweep with the current run highlighted'))}</caption>
        <thead><tr><th scope="col">{t(loc('输入', 'Input'))}</th>{times.map((time) => <th scope="col" key={time}>{time} ns</th>)}</tr></thead>
        <tbody>
          {[0.8, 1.2, 1.6, 2].map((voltage) => (
            <tr key={voltage}>
              <th scope="row">{voltage.toFixed(2)} V</th>
              {times.map((time) => {
                const value = readLogic(voltage, time)
                const isSelected = voltage === bias && time === strobe
                return <td key={time} className={isSelected ? 'dc-quick__selected' : undefined}>
                  {isSelected ? <strong>{value} · {t(loc('本次', 'Current run'))}</strong> : value}
                </td>
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function TestLab({ topic }: { topic: Topic }) {
  const { t } = useLocale()
  const [settings, setSettings] = useState(() => Object.fromEntries(
    topic.controls.map(({ name, options }) => [name, options[0].value]),
  ))
  const [runs, setRuns] = useState<Run[]>([])
  const [sweep, setSweep] = useState<{ bias: number; strobe: number }>()
  const [changed, setChanged] = useState(false)
  const setupLabel = (control: Control) => control.options.find(({ value }) => value === settings[control.name])?.label
  const runSimulation = (event: FormEvent) => {
    event.preventDefault()
    const run = {
      setup: topic.controls.map((control) => setupLabel(control)).join(' / '),
      result: labs[topic.id](settings),
    }
    setRuns((previous) => [run, ...previous].slice(0, 4))
    setChanged(false)
    if (topic.id === 'thresholds') {
      setSweep({ bias: Number(settings.bias), strobe: Number(settings.strobe) })
    }
  }

  return (
    <div className="dc-quick__lab">
      <p>{topic.lab}</p>
      <form onSubmit={runSimulation}>
        <div className="dc-quick__controls">
          {topic.controls.map((control) => (
            <fieldset key={control.name}>
              <legend>{control.label}</legend>
              <Seg
                options={control.options.map(({ value, label }) => ({ id: value, label }))}
                value={settings[control.name]}
                onChange={(value) => {
                  setSettings((previous) => ({ ...previous, [control.name]: value }))
                  setChanged(true)
                }}
              />
            </fieldset>
          ))}
        </div>
        <button className="lab__btn lab__btn--primary" type="submit">{t(loc('运行测试', 'Run test'))}</button>
      </form>
      <p role="status" className="dc-quick__result">
        {changed ? t(loc('设置已变更。运行后可与上次读数对比。', 'Settings changed. Run the test to compare with the previous result.'))
          : runs[0]?.result ?? t(loc('配置测试条件后运行，读数会显示在这里。', 'Configure and run the test to see the readout.'))}
      </p>
      {sweep && !changed ? <VoltageSweep {...sweep} /> : null}
      {runs.length > 0 ? (
        <div className="dc-quick__table">
          <table>
            <caption>{t(loc('Datalog · 最近四次运行', 'Datalog · Last four runs'))}</caption>
            <thead><tr><th scope="col">{t(loc('设置', 'Settings'))}</th><th scope="col">{t(loc('读数与判定', 'Readout and verdict'))}</th></tr></thead>
            <tbody>{runs.map(({ setup, result }, index) => <tr key={index}><td>{setup}</td><td>{result}</td></tr>)}</tbody>
          </table>
        </div>
      ) : null}
    </div>
  )
}

function TestIllustrations({ figures }: { figures: Topic['figures'] }) {
  return (
    <div className="dc-quick__figures">
      {figures.map(({ file, title, guide }) => (
        <figure className="dc-quick__figure" key={file}>
          <img src={`${import.meta.env.BASE_URL}courses/digital-testing-zh/assets/figures/${file}`} alt={title} />
          <figcaption><strong>{title}</strong><p>{guide}</p></figcaption>
        </figure>
      ))}
    </div>
  )
}

function TopicTeaching({ topic, output }: { topic: Topic; output?: 'voh' | 'vol' }) {
  const { t } = useLocale()
  return (
    <>
      <Section id={topic.id} title={topic.title}>
        <p className="dc-quick__opening">{topic.opening}</p>
        {output ? <OutputCircuitPair state={output} /> : (
          <div className="dc-quick__observations">
            {topic.visuals.map(({ label, path, reading, meaning }) => (
              <figure className="dc-quick__observation" key={label}>
                <figcaption>{label}</figcaption>
                <ol className="dc-quick__path">
                  {path.map((point) => <li key={point}>{point}</li>)}
                </ol>
                <strong className="dc-quick__reading">{reading}</strong>
                <p>{meaning}</p>
              </figure>
            ))}
          </div>
        )}
        <details className="dc-quick__reference-figures">
          <summary>{t(loc('查看完整接线图', 'View detailed diagrams'))}</summary>
          <TestIllustrations figures={topic.figures} />
        </details>
      </Section>
      <Section title={t(loc('顺着图理解怎么测', 'Follow the diagram through the test'))}>
        <ol className="dc-quick__explanation">
          {topic.steps.map(({ title, text }) => <li key={title}><strong>{title}</strong><p>{text}</p></li>)}
        </ol>
        <p><strong>{t(loc('在 ATE 上怎么做', 'ATE setup'))}</strong>{' '}{topic.setup}</p>
        <Callout>
          <strong>{t(loc('算一笔，验证直觉', 'Check your intuition with one calculation'))}</strong>
          {topic.worked.map((step) => <p key={step}>{step}</p>)}
        </Callout>
      </Section>
    </>
  )
}

function TopicQuestions({ topic, showTopic = false }: { topic: Topic; showTopic?: boolean }) {
  const { t } = useLocale()
  const title = t(loc('课后思考', 'Review questions'))
  return (
    <Section title={showTopic ? `${topic.id.toUpperCase()} · ${title}` : title} note={t(loc('每题给出独立的条件。先写出判据或验证思路，再展开参考答案。', 'Each question gives its own conditions. Write your reasoning before opening the solution.'))}>
      <ol className="quiz dc-quick__questions">
        {topic.questions.map(({ prompt, reasoning }) => (
          <li className="quiz__card" key={prompt}>
            <p className="quiz__prompt">{prompt}</p>
            <details>
              <summary>{t(loc('展开参考答案', 'Reveal solution'))}</summary>
              <p>{reasoning}</p>
            </details>
          </li>
        ))}
      </ol>
    </Section>
  )
}

function TestTopic({ topic }: { topic: Topic }) {
  const { t } = useLocale()
  return (
    <div className="dc-quick__topic" lang="zh-CN">
      <TopicTeaching topic={topic} />
      <Section title={t(loc('虚拟 ATE 实验', 'Virtual ATE lab'))}>
        <TestLab topic={topic} />
        <Callout tone="warn"><strong>{t(loc('故障分析', 'Debug'))}</strong><p>{topic.debug}</p></Callout>
        {topic.id === 'flow' ? (
          <Callout>
            <strong>{t(loc('独立开发 DC 测试程序', 'Write a DC test flow'))}</strong>
            <p>{t(loc(
              '用同一个假想 DUT 串起前七课。每项写下 DUT 状态、仪器与模式、Force / Measure、等待时间、限值和失败分支。然后用正常、开路、弱输出三次模拟的 Datalog 走读自己写的流程。',
              'Write a flow for one example DUT using the previous lessons. For each test, specify DUT state, instrument and mode, force/measure, settling time, limits, and fail branch. Walk your flow using the normal, open, and weak-output lab results.',
            ))}</p>
          </Callout>
        ) : null}
      </Section>
      <TopicQuestions topic={topic} />
    </div>
  )
}

function DriveTopics({ voh, vol }: { voh: Topic; vol: Topic }) {
  const { t } = useLocale()
  return (
    <div className="dc-quick__topic" lang="zh-CN">
      <TopicTeaching topic={voh} output="voh" />
      <TopicTeaching topic={vol} output="vol" />
      <Section id="drive-lab" title={t(loc('交互实验 · 观察同一波形的高位与低位', 'Interactive lab · Compare high and low levels on one waveform'))}>
        <OutputDriveLab />
        <Callout tone="warn">
          <strong>{t(loc('读数超限时先查什么', 'What to check when a level crosses its limit'))}</strong>
          <p><strong>VOH</strong>{' '}{voh.debug}</p>
          <p><strong>VOL</strong>{' '}{vol.debug}</p>
        </Callout>
      </Section>
      <TopicQuestions topic={voh} showTopic />
      <TopicQuestions topic={vol} showTopic />
    </div>
  )
}

export function DcQuickPage({ moduleId, onModuleChange }: { moduleId: ModuleId; onModuleChange: (id: ModuleId) => void }) {
  const { t } = useLocale()
  if (!isDcQuickLesson(moduleId)) return null
  const lesson = content[moduleId]
  const next = DC_QUICK_LESSONS[DC_QUICK_LESSONS.indexOf(moduleId) + 1]
  return (
    <LessonFrame
      moduleId={moduleId}
      onModuleChange={onModuleChange}
      title={t(DC_QUICK_META[moduleId])}
      goal={lesson.summary}
      kicker={t(loc('本课路径', 'Lesson sequence'))}
      asideTitle={t(loc('看图 → 原理 → 实验 → 思考', 'Diagram → Principle → Lab → Review'))}
      asideText={t(loc('先沿图找信号或电流路径，再用读数解释测试结果。', 'Trace the signal or current path first, then use the readout to explain the result.'))}
      asideLater={t(loc('图中与实验中的数值属于各自的示例，以各自的条件和限值判定。', 'Diagrams and simulations use their own example conditions and limits.'))}
      extra={
        <nav className="dc-quick__navigation" aria-label={t(loc('课程目录与本课主题', 'Course and lesson navigation'))}>
          <a href="#/dc-quick">{t(loc('返回课程总览', 'Back to course overview'))}</a>
          {lesson.topics.length > 1 ? lesson.topics.map(({ id, title }) => (
            <button key={id} type="button" className="lab__btn" onClick={() => document.getElementById(id)?.scrollIntoView({ block: 'start' })}>
              {title}
            </button>
          )) : null}
          {moduleId === 'dqOutputDrive' ? (
            <button type="button" className="lab__btn" onClick={() => document.getElementById('drive-lab')?.scrollIntoView({ block: 'start' })}>
              {t(loc('VOH / VOL 交互实验', 'VOH / VOL lab'))}
            </button>
          ) : null}
        </nav>
      }
      nextId={next}
      nextLabel={next ? t(DC_QUICK_META[next]) : undefined}
    >
      {moduleId === 'dqOutputDrive' ? (
        <>
          <DriveTopics voh={content.dqOutputDrive.topics[0]} vol={content.dqOutputDrive.topics[1]} />
          <TestTopic topic={content.dqOutputDrive.topics[2]} />
        </>
      ) : lesson.topics.map((topic) => <TestTopic key={topic.id} topic={topic} />)}
    </LessonFrame>
  )
}
