import { redirectAfterPost, requireAdmin, validateDate } from "../../lib/admin-page.js";
import { closeAttendanceSession, getOpenAttendanceSession } from "../../lib/attendance-session.js";

export async function onRequest({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.response) return auth.response;
  if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });

  const form = await request.formData();
  const action = String(form.get("action") || "");
  const trainingId = Number(form.get("training_id"));
  const attendanceDate = String(form.get("attendance_date") || "").trim();
  if (!Number.isSafeInteger(trainingId) || trainingId < 1 || !validateDate(attendanceDate)) {
    return redirectAfterPost(request, "/admin/attendance?error=Data%20sesi%20presensi%20tidak%20valid.");
  }

  if (action === "close") {
    const session = await getOpenAttendanceSession(env, trainingId, attendanceDate);
    if (session) await closeAttendanceSession(env, session.id);
    return redirectAfterPost(request, `/admin/attendance?training_id=${trainingId}&attendance_date=${encodeURIComponent(attendanceDate)}&session_closed=1`);
  }

  if (action !== "start") return redirectAfterPost(request, "/admin/attendance?error=Aksi%20sesi%20presensi%20tidak%20valid.");
  const materialNumber = Number(form.get("material_number"));
  if (!Number.isSafeInteger(materialNumber) || materialNumber < 1 || materialNumber > 22) {
    return redirectAfterPost(request, "/admin/attendance?error=Pilih%20materi%20yang%20akan%20dipakai.");
  }
  const training = await env.DB.prepare("SELECT id FROM training_events WHERE id = ?").bind(trainingId).first();
  if (!training) return redirectAfterPost(request, "/admin/attendance?error=Kegiatan%20diklat%20tidak%20ditemukan.");
  const existing = await getOpenAttendanceSession(env, trainingId, attendanceDate);
  if (existing) return redirectAfterPost(request, `/admin/attendance?training_id=${trainingId}&attendance_date=${encodeURIComponent(attendanceDate)}&error=Sesi%20presensi%20masih%20aktif.`);

  const openedAt = new Date();
  const expiresAt = new Date(openedAt.getTime() + 30 * 60 * 1000);
  await env.DB.prepare(
    "INSERT INTO attendance_sessions (training_id, material_number, attendance_date, status, opened_at, expires_at) VALUES (?, ?, ?, 'open', ?, ?)"
  ).bind(trainingId, materialNumber, attendanceDate, openedAt.toISOString(), expiresAt.toISOString()).run();
  return redirectAfterPost(request, `/admin/attendance?training_id=${trainingId}&attendance_date=${encodeURIComponent(attendanceDate)}&session_started=1`);
}
