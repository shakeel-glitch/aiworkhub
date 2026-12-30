/**
 * Return true when a worker already has an application for a project.
 * The same check is used for the worker and recruiter local application caches.
 */
export function hasApplicationForJob(applications, workerUid, projectId) {
  if (!Array.isArray(applications) || !workerUid || !projectId) return false
  return applications.some((application) =>
    application?.workerUid === workerUid && application?.projectId === projectId
  )
}
