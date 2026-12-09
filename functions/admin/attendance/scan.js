import { requireAdmin } from "../../lib/admin-page.js";
import { parseQrPayload } from "../../lib/attendance-qr.js";
import { closeAttendanceSession, getOpenAttendanceSession } from "../../lib/attendance-session.js";

export async function onRequest({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.response) return auth.response;
  if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });

  const form = await request.formData();
  const parsed = parseQrPayload(String(form.get("token") || ""));
  const trainingId = Number(form.get("training_id")) || parsed.trainingId;
  const requestedDate = String(form.get("attendance_date") || "").trim();
  if (!Number.isSafeInteger(trainingId) || trainingId < 1 || !parsed.token || !/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) {
    return Response.json({ ok: false, message: "Data scan presensi tidak lengkap." }, { status: 400 });
  }
  const session = await getOpenAttendanceSession(env, trainingId, requestedDate);
  if (!session) return Response.json({ ok: false, message: "Sesi presensi sudah ditutup atau belum dimulai." }, { status: 409 });
  const materialNumber = session.material_number;
  const attendanceDate = session.attendance_date;

  const participant = await env.DB.prepare(
    "SELECT t.member_id, m.full_name FROM participant_qr_tokens t JOIN training_participants p ON p.training_id = t.training_id AND p.member_id = t.member_id JOIN members m ON m.id = t.member_id WHERE t.training_id = ? AND t.token = ? AND t.active = 1 AND p.screening_status = 'lolos'"
  ).bind(trainingId, parsed.token).first();
  if (!participant) return Response.json({ ok: false, message: "QR tidak valid untuk kegiatan ini." }, { status: 404 });

  const existing = await env.DB.prepare(
    "SELECT attendance_date FROM training_material_attendance WHERE training_id = ? AND member_id = ? AND material_number = ?"
  ).bind(trainingId, participant.member_id, materialNumber).first();
  if (existing) {
    return Response.json({
      ok: true,
      duplicate: true,
      name: participant.full_name,
      message: `${participant.full_name} sudah presensi untuk materi ini.`,
    });
  }

  const now = new Date().toISOString();
  await env.DB.prepare(
    "INSERT INTO training_material_attendance (training_id, member_id, material_number, attendance_date, status, notes, created_at) VALUES (?, ?, ?, ?, 'hadir', 'QR scanner', ?)"
  ).bind(trainingId, participant.member_id, materialNumber, attendanceDate, now).run();
  const counts = await env.DB.prepare(
    "SELECT (SELECT COUNT(*) FROM training_participants WHERE training_id = ? AND screening_status = 'lolos') AS total, (SELECT COUNT(DISTINCT a.member_id) FROM training_material_attendance a JOIN training_participants p ON p.training_id = a.training_id AND p.member_id = a.member_id WHERE a.training_id = ? AND a.material_number = ? AND a.attendance_date = ? AND a.status = 'hadir' AND p.screening_status = 'lolos') AS attended"
  ).bind(trainingId, trainingId, materialNumber, attendanceDate).first();
  const completed = Number(counts?.total) > 0 && Number(counts.attended) >= Number(counts.total);
  if (completed) await closeAttendanceSession(env, session.id);
  return Response.json({
    ok: true,
    closed: completed,
    name: participant.full_name,
    message: completed
      ? `${participant.full_name} tercatat hadir. Semua peserta sudah presensi, sesi ditutup otomatis.`
      : `${participant.full_name} tercatat hadir.`,
  });
}
