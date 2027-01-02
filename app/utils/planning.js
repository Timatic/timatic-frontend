import moment from 'moment'

const MAX_DAYS_TO_SEARCH = 366

export const DATE_FORMAT = 'YYYY-MM-DD'

export function addDays (date, days) {
  return moment(date).add(days, 'days').format(DATE_FORMAT)
}

export function daysBetween (from, until) {
  return moment(until).diff(moment(from), 'days')
}

export function hours (minutes) {
  return Math.round(minutes / 6) / 10
}

export function plannedDays (plan, employmentMinutesOn) {
  return Array.from({ length: daysBetween(plan.startsOn, plan.endsOn) + 1 }, (_, index) => addDays(plan.startsOn, index))
    .map(date => ({ date, minutes: Math.min(plan.minutesPerDay, employmentMinutesOn(plan.userId, date)) }))
    .filter(day => day.minutes > 0)
}

/**
 * Moves a plan while it keeps its number of working days, so a move over a weekend costs no hours.
 */
export function movePlan (plan, days, employmentMinutesOn) {
  let workingDaysLeft = plannedDays(plan, employmentMinutesOn).length
  let startsOn = null
  let date = addDays(plan.startsOn, days)

  for (let searched = 0; workingDaysLeft > 0; searched++, date = addDays(date, 1)) {
    if (searched > MAX_DAYS_TO_SEARCH + daysBetween(plan.startsOn, plan.endsOn)) {
      return plan
    }
    if (employmentMinutesOn(plan.userId, date) > 0) {
      startsOn ??= date
      workingDaysLeft--
    }
  }

  return startsOn ? { ...plan, startsOn, endsOn: addDays(date, -1) } : plan
}

export function resizePlan (plan, days) {
  const endsOn = addDays(plan.endsOn, days)
  return { ...plan, endsOn: endsOn < plan.startsOn ? plan.startsOn : endsOn }
}
