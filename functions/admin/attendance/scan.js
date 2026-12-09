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
  const companyNumber = Number(form.get("company_number") || 1);
  const platoonNumber = Number(form.get("platoon_number") || 1);
  if (!Number.isSafeInteger(trainingId) || trainingId < 1 || !parsed.token || !/^\d{4}-\d{2}-\d{2}$/.test(requestedDate) || !Number.isSafeInteger(companyNumber) || companyNumber < 1 || !Number.isSafeInteger(platoonNumber) || platoonNumber < 1 || platoonNumber > 3) {
    return Response.json({ ok: false, message: "Data scan presensi tidak lengkap." }, { status: 400 });
  }
  const session = await getOpenAttendanceSession(env, trainingId, requestedDate, companyNumber, platoonNumber);
  if (!session) return Response.json({ ok: false, message: "Sesi presensi sudah ditutup atau belum dimulai." }, { status: 409 });
  const materialNumber = session.material_number;
  const attendanceDate = session.attendance_date;

  const participant = await env.DB.prepare(
    `WITH ranked AS (
      SELECT tp.training_id, tp.member_id, tp.attendance_owner,
        ((ROW_NUMBER() OVER (ORDER BY tp.id) - 1) / 150) + 1 AS company_number,
        (((ROW_NUMBER() OVER (ORDER BY tp.id) - 1) % 150) / 50) + 1 AS platoon_number
      FROM training_participants tp
      WHERE tp.training_id = ? AND tp.screening_status = 'lolos'
    )
    SELECT t.member_id, m.full_name, r.attendance_owner
    FROM participant_qr_tokens t
    JOIN ranked r ON r.training_id = t.training_id AND r.member_id = t.member_id
    JOIN members m ON m.id = t.member_id
    WHERE t.training_id = ? AND t.token = ? AND t.active = 1
      AND r.company_number = ? AND r.platoon_number = ?`
  ).bind(trainingId, trainingId, parsed.token, session.company_number, session.platoon_number).first();
  if (!participant) return Response.json({ ok: false, message: "QR tidak valid untuk kegiatan ini." }, { status: 404 });
  const operatorUsername = auth.session.username;
  if (participant.attendance_owner && participant.attendance_owner !== operatorUsername) {
    return Response.json({
      ok: false,
      message: `Peserta ini sudah ditugaskan kepada danton ${participant.attendance_owner}. Hanya danton tersebut yang dapat melakukan presensi.`,
    }, { status: 409 });
  }
  if (!participant.attendance_owner && materialNumber !== 1) {
    return Response.json({
    ok: false,
    message: "Peserta harus pertama kali dipindai pada Materi 1 agar danton penanggung jawab dapat ditetapkan.",
    }, { status: 409 });
  }
  if (!participant.attendance_owner) {
    await env.DB.prepare(
      "UPDATE training_participants SET attendance_owner = ? WHERE training_id = ? AND member_id = ? AND attendance_owner IS NULL"
    ).bind(operatorUsername, trainingId, participant.member_id).run();
    const assigned = await env.DB.prepare(
      "SELECT attendance_owner FROM training_participants WHERE training_id = ? AND member_id = ?"
    ).bind(trainingId, participant.member_id).first();
    if (assigned?.attendance_owner !== operatorUsername) {
      return Response.json({
        ok: false,
        message: `Peserta ini sudah ditugaskan kepada danton ${assigned?.attendance_owner || "lain"}.`,
      }, { status: 409 });
    }
  }

  const existing = await env.DB.prepare(
    "SELECT attendance_date FROM training_material_attendance WHERE training_id = ? AND member_id = ? AND material_number = ?"
  ).bind(trainingId, participant.member_id, materialNumber).first();
  if (existing) {
    return Response.json({
      ok: true,
      duplicate: true,
      name: participant.full_name,
      message: `${participant.full_name} sudah presensi untuk materi ini. Danton penanggung jawab: ${operatorUsername}.`,
    });
  }

  const now = new Date().toISOString();
  await env.DB.prepare(
    "INSERT INTO training_material_attendance (training_id, member_id, material_number, attendance_date, status, notes, created_at) VALUES (?, ?, ?, ?, 'hadir', 'QR scanner', ?)"
  ).bind(trainingId, participant.member_id, materialNumber, attendanceDate, now).run();
  const counts = await env.DB.prepare(
    `WITH ranked AS (
      SELECT tp.member_id,
        ((ROW_NUMBER() OVER (ORDER BY tp.id) - 1) / 150) + 1 AS company_number,
        (((ROW_NUMBER() OVER (ORDER BY tp.id) - 1) % 150) / 50) + 1 AS platoon_number
      FROM training_participants tp
      WHERE tp.training_id = ? AND tp.screening_status = 'lolos'
    )
    SELECT
      (SELECT COUNT(*) FROM ranked WHERE company_number = ? AND platoon_number = ?) AS total,
      (SELECT COUNT(DISTINCT a.member_id)
       FROM training_material_attendance a
       JOIN ranked r ON r.member_id = a.member_id
       WHERE a.training_id = ? AND a.material_number = ? AND a.attendance_date = ?
         AND a.status = 'hadir' AND r.company_number = ? AND r.platoon_number = ?) AS attended`
  ).bind(trainingId, session.company_number, session.platoon_number, trainingId, materialNumber, attendanceDate, session.company_number, session.platoon_number).first();
  const completed = Number(counts?.total) > 0 && Number(counts.attended) >= Number(counts.total);
  if (completed) await closeAttendanceSession(env, session.id);
  return Response.json({
    ok: true,
    closed: completed,
    name: participant.full_name,
    message: completed
      ? `${participant.full_name} tercatat hadir. Danton ${operatorUsername} ditetapkan sebagai penanggung jawab. Semua peserta sudah presensi, sesi ditutup otomatis.`
      : `${participant.full_name} tercatat hadir. Danton ${operatorUsername} ditetapkan sebagai penanggung jawab.`,
  });
}
