import { requireAdmin } from "../../lib/admin-page.js";
import { parseQrPayload } from "../../lib/attendance-qr.js";

export async function onRequest({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.response) return auth.response;
  if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });

  const form = await request.formData();
  const parsed = parseQrPayload(String(form.get("token") || ""));
  const trainingId = Number(form.get("training_id")) || parsed.trainingId;
  const materialNumber = Number(form.get("material_number"));
  const attendanceDate = String(form.get("attendance_date") || "").trim();
  if (!Number.isSafeInteger(trainingId) || trainingId < 1 || !parsed.token ||
    !Number.isSafeInteger(materialNumber) || materialNumber < 1 || materialNumber > 22 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(attendanceDate)) {
    return Response.json({ ok: false, message: "Data scan presensi tidak lengkap." }, { status: 400 });
  }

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
  return Response.json({ ok: true, name: participant.full_name, message: `${participant.full_name} tercatat hadir.` });
}
