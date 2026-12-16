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
 * The steps of the introduction for whoever is signed in. Their permissions decide which steps
 * there are and what a step says, so someone who only logs time and an admin each read about what
 * they can do themselves, and the welcome step spells out the difference.
 *
 * A step names the page it is about and the elements there to point at, by their `data-intro`
 * attribute: the first one on screen gets the highlight. Its title is `introduction.<id>.title`;
 * `paragraphs` and `list` are i18n keys, filled in with `params`.
 *
 * @param {{ can: (permission: string) => boolean, teamId?: string, entryLockDate?: import('moment').Moment }} user
 */
export function introductionSteps (user) {
  const extraRights = EXTRA_RIGHTS.filter(([permission]) => user.can(permission)).map(([, key]) => key)
  const lockDate = user.entryLockDate?.isValid() ? user.entryLockDate.format('D MMMM YYYY') : null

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
      targets: ['suggestions'],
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
      paragraphs: ['introduction.days.text', ...(lockDate ? ['introduction.days.locked'] : [])],
      params: { date: lockDate }
    },
    {
      id: 'budgets',
      page: { path: '/budgets/', label: 'budgets' },
      targets: ['create-budget', 'nav-budgets'],
      paragraphs: [
        'introduction.budgets.text',
        ...(user.can('budgets.create') ? ['introduction.budgets.create'] : []),
        ...(user.can('budgets.update') ? ['introduction.budgets.update'] : [])
      ]
    },
    overtimeStep(user),
    {
      id: 'entries',
      page: { path: '/entries/', label: 'entries' },
      targets: ['nav-entries'],
      paragraphs: [
        'introduction.entries.text',
        ...(user.can('entries.update_from_others') ? ['introduction.entries.fromOthers'] : [])
      ]
    },
    {
      id: 'customers',
      page: { path: '/customers/', label: 'customers' },
      targets: ['create-customer', 'nav-customers'],
      paragraphs: [
        'introduction.customers.text',
        ...(user.can('customers.create') ? ['introduction.customers.create'] : [])
      ]
    },
    {
      id: 'teamOverview',
      page: { path: '/team-statistics/', label: 'teamOverview' },
      targets: ['nav-team-overview'],
      paragraphs: ['introduction.teamOverview.text']
    },
    ...(user.can('users.update') || user.can('roles.update') ? [adminStep(user)] : []),
    {
      id: 'done',
      targets: ['user-menu'],
      paragraphs: ['introduction.done.text']
    }
  ]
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
    targets: ['nav-overtime'],
    paragraphs: ['introduction.overtime.text', canApprove ? 'introduction.overtime.approve' : 'introduction.overtime.team']
  }
}

function adminStep (user) {
  return {
    id: 'admin',
    page: { path: '/admin/users/', label: 'admin.title' },
    targets: ['nav-admin'],
    paragraphs: [
      ...(user.can('users.update') ? ['introduction.admin.users'] : []),
      ...(user.can('roles.update') ? ['introduction.admin.roles'] : [])
    ]
  }
}
