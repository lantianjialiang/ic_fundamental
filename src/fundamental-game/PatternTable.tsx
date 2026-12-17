import { useLocale } from '../i18n/LocaleContext'
import { loc } from '../i18n/locale'
import type { Task } from './content'
import type { Draft } from './model'
import { DRIVE_PINS, EMPTY_VECTOR, PATTERN_PINS, VECTOR_SIZE } from './patternBuild'

export function PatternTable({ task, draft, locked, change }: {
  task: Task
  draft: Draft
  locked: boolean
  change: (id: string, update: (value: string) => string) => void
}) {
  const { t } = useLocale()
  const cycleLabel = t(loc('拍', 'Cycle'))

  return (
    <div className="fg-pattern-scroll" tabIndex={0} role="region" aria-label={t(task.title)}>
      <table className="fg-pattern-table">
        <caption>{t(loc('AllPins 向量表', 'AllPins vector table'))}</caption>
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">{t(loc('功能', 'Function'))}</th>
            {PATTERN_PINS.map((pin, index) => (
              <th scope="col" className={index === DRIVE_PINS ? 'fg-pattern-divider' : undefined} key={pin}>{pin}</th>
            ))}
            <th scope="col" className="fg-pattern-divider">{t(loc('时序', 'Timing'))}</th>
          </tr>
        </thead>
        <tbody>
          {task.fields.map((field, cycle) => {
            const vector = (draft[field.id] ?? EMPTY_VECTOR).padEnd(VECTOR_SIZE, '.')
            return (
              <tr key={field.id}>
                <td>{cycle + 1}</td>
                <th scope="row">{t(field.label)}</th>
                {[...PATTERN_PINS, 'Timing Set'].map((pin, index) => {
                  const timing = index === VECTOR_SIZE - 1
                  const symbols = timing ? ['1', '2'] : index < DRIVE_PINS ? ['0', '1'] : ['L', 'H', 'X']
                  return (
                    <td className={index === DRIVE_PINS || timing ? 'fg-pattern-divider' : undefined} key={pin}>
                      <select
                        aria-label={`${cycleLabel} ${cycle + 1} · ${pin}`}
                        value={vector[index]}
                        disabled={locked}
                        onChange={(event) => {
                          const symbol = event.target.value
                          change(field.id, (value) => {
                            const previous = value.padEnd(VECTOR_SIZE, '.')
                            return previous.slice(0, index) + symbol + previous.slice(index + 1)
                          })
                        }}
                      >
                        <option value=".">–</option>
                        {symbols.map((symbol) => <option key={symbol} value={symbol}>{timing ? `TS${symbol}` : symbol}</option>)}
                      </select>
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
