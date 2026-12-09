import { adminPage, escape, htmlResponse, requireAdmin } from "../../lib/admin-page.js";
import { createAttendanceToken, qrPayload } from "../../lib/attendance-qr.js";

function activityName(event) {
  return event.cohort_number !== null && event.cohort_number !== undefined
    ? `${event.program_name} Angkatan ke-${event.cohort_number}`
    : event.name;
}

export async function onRequest({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.response) return auth.response;
  if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });

  const url = new URL(request.url);
  const trainingId = Number(url.searchParams.get("training_id"));
  const memberId = Number(url.searchParams.get("member_id")) || 0;
  const training = await env.DB.prepare(
    "SELECT e.id, e.name, e.cohort_number, p.name AS program_name FROM training_events e JOIN training_programs p ON p.code = e.program_code WHERE e.id = ?"
  ).bind(trainingId).first();
  if (!training) return new Response("Kegiatan tidak ditemukan.", { status: 404 });

  const { results: participants } = await env.DB.prepare(
    "SELECT tp.member_id, m.full_name, q.token FROM training_participants tp JOIN members m ON m.id = tp.member_id LEFT JOIN participant_qr_tokens q ON q.training_id = tp.training_id AND q.member_id = tp.member_id AND q.active = 1 WHERE tp.training_id = ? AND tp.screening_status = 'lolos' AND (? = 0 OR tp.member_id = ?) ORDER BY m.full_name COLLATE NOCASE"
  ).bind(trainingId, memberId, memberId).all();
  for (const participant of participants) {
    if (!participant.token) {
      const token = createAttendanceToken();
      await env.DB.prepare(
        "INSERT INTO participant_qr_tokens (training_id, member_id, token, created_at) VALUES (?, ?, ?, ?)"
      ).bind(trainingId, participant.member_id, token, new Date().toISOString()).run();
      participant.token = token;
    }
  }

  const cards = participants.map((participant, index) => `<article class="qr-card"><div><strong>${index + 1}. ${escape(participant.full_name)}</strong><small>Peserta ${escape(activityName(training))}</small></div><div class="participant-qr" data-payload="${escape(qrPayload(training.id, participant.token))}" aria-label="QR ${escape(participant.full_name)}"></div></article>`).join("");
  const content = `<div class="page-heading"><div><p class="eyebrow">Identitas peserta</p><h1>QR Peserta</h1></div><a class="button secondary" href="/admin/attendance?training_id=${training.id}">Kembali ke presensi</a></div>
    <section class="panel"><h2>${escape(activityName(training))}</h2><p class="muted">Cetak halaman ini atau bagikan QR masing-masing peserta. QR tidak memuat NIK atau data pribadi.</p><div class="qr-grid">${cards || `<div class="empty">Belum ada peserta yang lolos screening.</div>`}</div></section>
    <script src="/assets/qrcode.min.js"></script>
    <script>document.querySelectorAll(".participant-qr").forEach((container) => new QRCode(container, { text: container.dataset.payload, width: 180, height: 180, correctLevel: QRCode.CorrectLevel.M }));</script>
    <style>.qr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:1rem}.qr-card{display:flex;align-items:center;gap:1rem;padding:1rem;border:1px solid #dfe8e2;border-radius:1rem;background:#fff}.participant-qr{width:120px;height:120px}.participant-qr img,.participant-qr canvas{display:block;width:120px!important;height:120px!important}.qr-card small{display:block;color:#68776e;margin-top:.35rem}</style>`;
  return htmlResponse(adminPage(auth.session.username, "attendance", "QR Peserta", content, auth.session.role));
}
