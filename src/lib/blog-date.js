const relativeTime = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

const timeUnits = [
  ['year', 60 * 60 * 24 * 365],
  ['month', 60 * 60 * 24 * 30],
  ['week', 60 * 60 * 24 * 7],
  ['day', 60 * 60 * 24],
  ['hour', 60 * 60],
  ['minute', 60],
]

export const formatRelativeTime = (date) => {
  const timestamp = new Date(date).getTime()
  if (!Number.isFinite(timestamp)) return 'Recently'

  const seconds = Math.round((timestamp - Date.now()) / 1000)
  const unit = timeUnits.find(([, duration]) => Math.abs(seconds) >= duration)
  if (!unit) return relativeTime.format(seconds, 'second')

  const [name, duration] = unit
  return relativeTime.format(Math.round(seconds / duration), name)
}
