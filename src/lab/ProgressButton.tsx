import { useLocale } from '../i18n/LocaleContext'
import { ui } from '../i18n/ui'
import { type ModuleId } from '../modules/catalog'
import { toggleDone, useProgress } from './progress'

/** 课尾「标为已掌握」按钮；测验全对也会自动标记。 */
export function ProgressButton({ moduleId }: { moduleId: ModuleId }) {
  const { t } = useLocale()
  const progress = useProgress()
  const done = Boolean(progress.done[moduleId])
  return (
    <button
      type="button"
      className={`lab__btn lab__btn--done${done ? ' is-done' : ''}`}
      title={t(done ? ui.progress.unmarkMastered : ui.progress.markMastered)}
      onClick={() => toggleDone(moduleId)}
    >
      {done ? `✓ ${t(ui.progress.mastered)}` : t(ui.progress.markMastered)}
    </button>
  )
}
