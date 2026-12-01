import type { ReactNode } from 'react'
import { LabShell } from './LabShell'
import { PageFeedback } from './Feedback'
import { LessonChips } from '../home/LessonRefText'
import { type ModuleId } from '../modules/catalog'
import { lessonCode, SIBLING_LABEL, SIBLING_LESSONS } from '../tracks/catalog'
import { ProgressButton } from './ProgressButton'

type LessonFrameProps = {
  moduleId: ModuleId
  onModuleChange: (id: ModuleId) => void
  title: string
  goal: string
  kicker: string
  asideTitle: string
  asideText: string
  asideLater?: string
  nextId?: ModuleId
  nextLabel?: string
  extra?: ReactNode
  children: ReactNode
}

export function LessonFrame({
  moduleId,
  onModuleChange,
  title,
  goal,
  kicker,
  asideTitle,
  asideText,
  asideLater,
  nextId,
  nextLabel,
  extra,
  children,
}: LessonFrameProps) {
  const siblings = SIBLING_LESSONS[moduleId] ?? []
  return (
    <LabShell moduleId={moduleId} onModuleChange={onModuleChange} title={title} goal={goal} scroll>
      <div className="lab__body intro">
        <main className="intro__main">
          {children}
          {siblings.length > 0 ? <LessonChips label={SIBLING_LABEL} lessons={siblings} onOpenLesson={onModuleChange} /> : null}
        </main>
        <aside className="legend intro__aside">
          <h2>{kicker}</h2>
          <p className="legend__path-title">{asideTitle}</p>
          <p className="legend__hint">{asideText}</p>
          {asideLater ? <p className="legend__hint">{asideLater}</p> : null}
          {extra}
          <ProgressButton moduleId={moduleId} />
          {nextId && nextLabel ? (
            <button
              type="button"
              className="lab__btn lab__btn--primary"
              onClick={() => onModuleChange(nextId)}
            >
              {nextLabel}
            </button>
          ) : null}
          <PageFeedback page={`${lessonCode(moduleId)} · ${title}`} />
        </aside>
      </div>
    </LabShell>
  )
}

export function Section({
  id,
  title,
  note,
  children,
}: {
  id?: string
  title: string
  note?: string
  children: ReactNode
}) {
  return (
    <section id={id} className="intro__section">
      <h2>{title}</h2>
      {note ? <p className="intro__note">{note}</p> : null}
      {children}
    </section>
  )
}
