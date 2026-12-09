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
  const companyNumber = Number(form.get("company_number") || 1);
  const platoonNumber = Number(form.get("platoon_number") || 1);
  if (!Number.isSafeInteger(trainingId) || trainingId < 1 || !validateDate(attendanceDate)) {
    return redirectAfterPost(request, "/admin/attendance?error=Data%20sesi%20presensi%20tidak%20valid.");
  }

  if (action === "close") {
    const session = await getOpenAttendanceSession(env, trainingId, attendanceDate, companyNumber, platoonNumber);
    if (session) await closeAttendanceSession(env, session.id);
    return redirectAfterPost(request, `/admin/attendance?training_id=${trainingId}&attendance_date=${encodeURIComponent(attendanceDate)}&company_number=${companyNumber}&platoon_number=${platoonNumber}&session_closed=1`);
  }

  if (action !== "start") return redirectAfterPost(request, "/admin/attendance?error=Aksi%20sesi%20presensi%20tidak%20valid.");
  const materialNumber = Number(form.get("material_number"));
  if (!Number.isSafeInteger(materialNumber) || materialNumber < 1 || materialNumber > 22 || !Number.isSafeInteger(companyNumber) || companyNumber < 1 || companyNumber > 3 || !Number.isSafeInteger(platoonNumber) || platoonNumber < 1 || platoonNumber > 3) {
    return redirectAfterPost(request, "/admin/attendance?error=Pilih%20materi%20yang%20akan%20dipakai.");
  }
  const training = await env.DB.prepare("SELECT id FROM training_events WHERE id = ?").bind(trainingId).first();
  if (!training) return redirectAfterPost(request, "/admin/attendance?error=Kegiatan%20diklat%20tidak%20ditemukan.");
  const existing = await getOpenAttendanceSession(env, trainingId, attendanceDate, companyNumber, platoonNumber);
  if (existing) return redirectAfterPost(request, `/admin/attendance?training_id=${trainingId}&attendance_date=${encodeURIComponent(attendanceDate)}&company_number=${companyNumber}&platoon_number=${platoonNumber}&error=Sesi%20presensi%20masih%20aktif.`);
  const group = await env.DB.prepare(
    `WITH ranked AS (
      SELECT ((ROW_NUMBER() OVER (ORDER BY tp.id) - 1) / 150) + 1 AS company_number,
        (((ROW_NUMBER() OVER (ORDER BY tp.id) - 1) % 150) / 50) + 1 AS platoon_number
      FROM training_participants tp WHERE tp.training_id = ? AND tp.screening_status = 'lolos'
    )
    SELECT COUNT(*) AS total FROM ranked WHERE company_number = ? AND platoon_number = ?`
  ).bind(trainingId, companyNumber, platoonNumber).first();
  if (!Number(group?.total)) return redirectAfterPost(request, "/admin/attendance?error=Pleton%20ini%20belum%20memiliki%20peserta%20lolos%20screening.");

  const openedAt = new Date();
  const expiresAt = new Date(openedAt.getTime() + 30 * 60 * 1000);
  await env.DB.prepare(
    "INSERT INTO attendance_sessions (training_id, material_number, attendance_date, company_number, platoon_number, status, opened_at, expires_at) VALUES (?, ?, ?, ?, ?, 'open', ?, ?)"
  ).bind(trainingId, materialNumber, attendanceDate, companyNumber, platoonNumber, openedAt.toISOString(), expiresAt.toISOString()).run();
  return redirectAfterPost(request, `/admin/attendance?training_id=${trainingId}&attendance_date=${encodeURIComponent(attendanceDate)}&company_number=${companyNumber}&platoon_number=${platoonNumber}&session_started=1`);
}
