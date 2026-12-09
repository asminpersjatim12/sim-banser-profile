export async function getOpenAttendanceSession(env, trainingId, attendanceDate) {
  const session = await env.DB.prepare(
    "SELECT id, training_id, material_number, attendance_date, status, opened_at, expires_at FROM attendance_sessions WHERE training_id = ? AND attendance_date = ? AND status = 'open' ORDER BY id DESC LIMIT 1"
  ).bind(trainingId, attendanceDate).first();
  if (!session) return null;
  if (Date.parse(session.expires_at) <= Date.now()) {
    await closeAttendanceSession(env, session.id);
    return null;
  }
  return session;
}

export async function closeAttendanceSession(env, sessionId) {
  await env.DB.prepare(
    "UPDATE attendance_sessions SET status = 'closed', closed_at = ? WHERE id = ? AND status = 'open'"
  ).bind(new Date().toISOString(), sessionId).run();
}
