const HOME = { path: '/', label: 'activity' }

/**
 * What a role can do on top of logging its own time, in the order the welcome step lists it.
 */
const EXTRA_RIGHTS = [
  ['budgets.create', 'introduction.rights.budgets'],
  ['overtimes.approve', 'introduction.rights.overtime'],
  ['entries.update_from_others', 'introduction.rights.entries'],
  ['customers.create', 'introduction.rights.customers'],
  ['users.update', 'introduction.rights.users'],
  ['roles.update', 'introduction.rights.roles']
]

/**
 * The steps of the introduction for whoever is signed in. Wherever a page shows something only to
 * some roles, the step says so in the reader's terms: what they can do there, or which role does it
 * (named after the roles every installation starts with) and what they can do instead.
 *
 * A step names the page it is about and the elements there to point at, by their `data-intro`
 * attribute: the first one on the page is pointed at. A step without a page points at something
 * every page has. Its title is `introduction.<id>.title`; `paragraphs` and `list` are i18n keys,
 * filled in with `params`.
 *
 * @param {{ can: (permission: string) => boolean, teamId?: string, entryLockDate?: import('moment').Moment, hasAdminMenu: boolean }} user
 */
export function introductionSteps (user) {
  const extraRights = EXTRA_RIGHTS.filter(([permission]) => user.can(permission)).map(([, key]) => key)
  const lockDate = user.entryLockDate?.isValid() ? user.entryLockDate.format('D MMMM YYYY') : null

  /**
   * One of two texts, depending on whether the reader has the permission; null leaves it out.
   */
  const either = (permission, canKey, cannotKey = null) => user.can(permission) ? canKey : cannotKey

  return [
    {
      id: 'welcome',
      paragraphs: [
        'introduction.welcome.text',
        extraRights.length ? 'introduction.welcome.extraRights' : 'introduction.welcome.ownTime'
      ],
      list: extraRights
    },
    {
      id: 'suggestions',
      page: HOME,
      targets: ['suggestion-cards', 'suggestions'],
      paragraphs: ['introduction.suggestions.text']
    },
    {
      id: 'sources',
      page: HOME,
      targets: ['sources'],
      paragraphs: ['introduction.sources.text']
    },
    {
      id: 'addActivity',
      page: HOME,
      targets: ['add-activity'],
      paragraphs: ['introduction.addActivity.text', 'introduction.addActivity.tickets']
    },
    {
      id: 'days',
      page: HOME,
      targets: ['days'],
      paragraphs: ['introduction.days.text', lockDate ? 'introduction.days.locked' : null],
      params: { date: lockDate }
    },
    {
      id: 'budgets',
      page: { path: '/budgets/', label: 'budgets' },
      targets: ['create-budget', 'page-title'],
      paragraphs: [
        'introduction.budgets.text',
        either('budgets.create', 'introduction.budgets.canCreate', 'introduction.budgets.cannotCreate'),
        either('budgets.update', 'introduction.budgets.canUpdate')
      ]
    },
    overtimeStep(user),
    {
      id: 'entries',
      page: { path: '/entries/', label: 'entries' },
      targets: ['page-title'],
      paragraphs: [
        'introduction.entries.text',
        either('entries.update_from_others', 'introduction.entries.canUpdateFromOthers', 'introduction.entries.cannotUpdateFromOthers')
      ]
    },
    {
      id: 'customers',
      page: { path: '/customers/', label: 'customers' },
      targets: ['create-customer', 'page-title'],
      paragraphs: [
        'introduction.customers.text',
        either('customers.create', 'introduction.customers.canCreate', 'introduction.customers.cannotCreate'),
        either('customers.update', 'introduction.customers.canUpdate')
      ]
    },
    {
      id: 'teamOverview',
      page: { path: '/team-statistics/', label: 'teamOverview' },
      targets: ['team-selector'],
      paragraphs: ['introduction.teamOverview.text']
    },
    ...(user.hasAdminMenu ? [adminStep(either)] : []),
    {
      id: 'done',
      targets: ['user-menu'],
      paragraphs: ['introduction.done.text']
    }
  ].map(step => ({ ...step, paragraphs: step.paragraphs.filter(Boolean) }))
}

/**
 * Whoever accepts overtime reviews it per team; everyone else sees their own team's, the same page
 * the Overtime link in the app bar leads to.
 */
function overtimeStep (user) {
  const canApprove = user.can('overtimes.approve')
  const path = canApprove ? '/overtime/' : (user.teamId ? `/overtime/${user.teamId}/` : null)

  return {
    id: 'overtime',
    page: path ? { path, label: 'overtime' } : null,
    targets: path ? ['page-title'] : [],
    paragraphs: ['introduction.overtime.text', canApprove ? 'introduction.overtime.canApprove' : 'introduction.overtime.cannotApprove']
  }
}

function adminStep (either) {
  return {
    id: 'admin',
    targets: ['nav-admin'],
    paragraphs: [
      'introduction.admin.text',
      either('users.update', 'introduction.admin.users'),
      either('roles.update', 'introduction.admin.roles')
    ]
  }
}
