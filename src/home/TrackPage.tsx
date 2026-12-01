import { useLocale } from '../i18n/LocaleContext'
import { ui } from '../i18n/ui'
import { countDone, useProgress } from '../lab/progress'
import { type ModuleId } from '../modules/catalog'
import { LESSON_TITLE } from '../modules/titles'
import { type TrackId, lessonCode, trackById } from '../tracks/catalog'
import { AppChrome } from './AppChrome'
import { LessonRefText } from './LessonRefText'

type TrackPageProps = {
  trackId: TrackId
  onHome: () => void
  onOpenLesson: (id: ModuleId) => void
}

export function TrackPage({ trackId, onHome, onOpenLesson }: TrackPageProps) {
  const { t } = useLocale()
  const progress = useProgress()
  const track = trackById(trackId)
  if (!track) return null
  const done = countDone(progress, track.lessons)

  return (
    <AppChrome title={t(track.title)} goal={t(track.blurb)} onHome={onHome}>
      <div className="track-split">
        <section className="intro__section">
          <h2>{t(ui.home.knowledgeTitle)}</h2>
          <div className="home__know">
            {track.knowledge.map((item) => (
              <article key={item.title.zh} className="home__know-item">
                <strong>{t(item.title)}</strong>
                <p><LessonRefText text={item.text} onOpenLesson={onOpenLesson} /></p>
              </article>
            ))}
          </div>
        </section>

        {track.lessons.length > 0 ? (
          <section className="intro__section">
            <h2>
              {t(ui.home.lessonsTitle)}
              {done > 0 ? (
                <span className="track__progress">
                  {t(ui.progress.learned).replace('{done}', String(done)).replace('{total}', String(track.lessons.length))}
                </span>
              ) : null}
            </h2>
            <div className="home__lessons">
              {track.lessons.map((id) => (
                <a
                  key={id}
                  className={`home__lesson${progress.done[id] ? ' is-done' : ''}`}
                  href={"#/" + trackId + "/" + id}
                >
                  <span>{lessonCode(id)}{progress.done[id] ? ' ✓' : ''}</span>
                  <strong>{t(LESSON_TITLE[id])}</strong>
                </a>
              ))}
            </div>
          </section>
        ) : (
          <section className="intro__section">
            <h2>{t(ui.home.lessonsTitle)}</h2>
            <p className="home__pending">{t(ui.home.pending)}</p>
          </section>
        )}
      </div>
    </AppChrome>
  )
}
