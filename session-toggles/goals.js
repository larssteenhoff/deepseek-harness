export function resumeActiveGoal(goals, agent, prior, boot, enabled) {
  if (!enabled || prior?.id !== agent.id || prior.boot === boot || !prior.armedGoal) return false
  const goal = goals.get(agent)
  if (goal?.phase !== 'active' || goal.id !== prior.armedGoal.id ||
      goal.revision !== prior.armedGoal.revision || goal.roundsStarted >= goal.maxGoalRounds) return false
  if (goal.activation !== 'armed') goals.resume(agent, goal)
  return true
}

export function changeGoal(goals, agent, request) {
  const goal = goals.get(agent)
  if ((goal?.id ?? null) !== request.id || (goal?.revision ?? null) !== request.revision)
    throw Error('The goal changed. Reopen the goal editor and try again.')
  if (request.action === 'pause' && goal?.phase === 'active') return goals.pause(agent, goal)
  const objective = request.objective?.trim()
  if (!objective) throw Error('Enter a goal prompt.')
  if (request.action === 'create' && (!goal || goal.phase === 'complete')) return goals.create(agent, {objective})
  if (!goal || goal.phase === 'complete') throw Error('There is no unfinished goal to update.')
  if (!['edit', 'resume'].includes(request.action)) throw Error('Unknown goal action.')
  if (request.action === 'resume' && goal.roundsStarted >= goal.maxGoalRounds) throw Error('The goal has reached its round limit.')
  const updated = objective === goal.objective ? goal : goals.edit(agent, goal, {objective})
  return request.action === 'resume' ? goals.resume(agent, updated) : updated
}
