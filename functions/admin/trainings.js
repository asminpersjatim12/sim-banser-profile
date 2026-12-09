import {
  adminPage,
  escape,
  htmlResponse,
  messageFromQuery,
  redirectAfterPost,
  requireAdmin,
  validateDate,
} from "../lib/admin-page.js";
import { createAttendanceToken } from "../lib/attendance-qr.js";

const screeningStatuses = [
  ["menunggu", "Menunggu screening"],
  ["lolos", "Lolos administrasi"],
  ["tidak_lolos", "Tidak lolos"],
];

function activityName(event) {
  return event.cohort_number !== null && event.cohort_number !== undefined
    ? `${event.program_name} Angkatan ke-${event.cohort_number}`
    : `${event.name} — ${event.program_name}`;
}

function trainingForm(programs) {
  return `<details class="panel training-create" id="new-training">
    <summary>+ Tambah kegiatan diklat</summary>
    ${programs.length ? `<form method="post" action="/admin/trainings">
      <input type="hidden" name="action" value="create_training">
      <div class="form-grid">
        <div class="field"><label for="program_code">Program *</label><select id="program_code" name="program_code" required>${programs.map((program) => `<option value="${escape(program.code)}">${escape(program.name)}</option>`).join("")}</select></div>
        <div class="field"><label for="cohort_number">Angkatan ke- *</label><input id="cohort_number" name="cohort_number" type="number" min="1" step="1" inputmode="numeric" required></div>
        <div class="field full"><label for="location">Lokasi</label><input id="location" name="location" maxlength="180"></div>
        <div class="field"><label for="starts_on">Tanggal mulai *</label><input id="starts_on" name="starts_on" type="date" required></div>
        <div class="field"><label for="ends_on">Tanggal selesai *</label><input id="ends_on" name="ends_on" type="date" required></div>
      </div>
      <div class="actions"><button class="button" type="submit">Simpan kegiatan</button></div>
    </form>` : `<div class="empty">Data program diklat belum tersedia. Terapkan migrasi katalog terlebih dahulu.</div>`}
  </details>`;
}

function participantScreeningForm(participant, index) {
  const qrLink = participant.screening_status === "lolos"
    ? `<a class="button button-outline" href="/admin/attendance/qr?training_id=${participant.training_id}&member_id=${participant.member_id}">Lihat QR</a>`
    : "";
  return `<tr>
    <td>${index + 1}</td>
    <td>${escape(participant.full_name)}</td>
    <td>${escape(participant.delegation || "—")}</td>
    <td>${escape(participant.special_unit_name || "—")}</td>
    <td>${escape(participant.whatsapp || "—")}</td>
    <td>${escape([participant.birth_place, participant.birth_date].filter(Boolean).join(", ") || "—")}</td>
    <td>${escape(participant.national_id || "—")}</td>
    <td>${escape(participant.address || "—")}</td>
    <td>${escape(participant.education || "—")}</td>
    <td>${escape(participant.occupation || "—")}</td>
    <td><div class="actions">${qrLink}<form method="post" action="/admin/trainings" class="screening-form">
      <input type="hidden" name="action" value="update_screening">
      <input type="hidden" name="participant_id" value="${participant.id}">
      <select name="screening_status" aria-label="Status screening untuk ${escape(participant.full_name)}">${screeningStatuses.map(([value, label]) => `<option value="${value}"${participant.screening_status === value ? " selected" : ""}>${label}</option>`).join("")}</select>
      <button class="button" type="submit">Simpan</button>
    </form></div></td>
  </tr>`;
}

function trainingCards(events, participantsByTraining) {
  if (!events.length) return `<div class="empty">Belum ada kegiatan diklat terdaftar. Tambahkan kegiatan untuk membuka pendaftaran peserta.</div>`;
  return `<div class="training-cards">${events.map((event) => {
    const participants = participantsByTraining.get(event.id) || [];
    const countByStatus = (status) => participants.filter((participant) => participant.screening_status === status).length;
    const today = new Date().toISOString().slice(0, 10);
    const status = event.starts_on > today ? "Terjadwal" : event.ends_on < today ? "Selesai" : "Berlangsung";
    const registrationUrl = `/pendaftaran?training_id=${event.id}`;
    const registrationLink = event.starts_on >= today
      ? `<a class="button button-outline" href="${registrationUrl}" target="_blank" rel="noopener">Buka portal pendaftaran</a>`
      : `<span class="muted">Pendaftaran ditutup</span>`;
    const roster = participants.length
      ? `<div class="table-wrap"><table>
          <thead><tr><th>NO</th><th>NAMA</th><th>UTUSAN</th><th>SATUAN KHUSUS</th><th>WA</th><th>TEMPAT, TGL LAHIR</th><th>NIK</th><th>ALAMAT</th><th>PENDIDIKAN</th><th>PEKERJAAN</th><th>SCREENING</th></tr></thead>
          <tbody>${participants.map(participantScreeningForm).join("")}</tbody>
        </table></div>`
      : `<div class="empty">Belum ada pendaftar untuk kegiatan ini. Peserta dapat mendaftar melalui portal.</div>`;
    return `<article class="panel training-card" id="training-${event.id}">
      <div class="training-card-heading">
        <div><p class="eyebrow">${escape(status)}</p><h2>${escape(activityName(event))}</h2></div>
        ${registrationLink}
      </div>
      <p class="training-meta">${escape(event.location || "Lokasi belum ditentukan")} · ${escape(event.starts_on)} – ${escape(event.ends_on)}</p>
      <div class="screening-counts" aria-label="Ringkasan peserta">
        <span>${participants.length} pendaftar</span><span>${countByStatus("menunggu")} menunggu</span><span>${countByStatus("lolos")} lolos</span><span>${countByStatus("tidak_lolos")} tidak lolos</span>
      </div>
      <details class="participant-roster">
        <summary>Periksa pendaftar (${participants.length})</summary>
        ${roster}
      </details>
    </article>`;
  }).join("")}</div>`;
}

async function createTraining(request, env, form) {
  const programCode = String(form.get("program_code") || "").trim();
  const cohortNumber = Number(form.get("cohort_number"));
  const location = String(form.get("location") || "").trim();
  const startsOn = String(form.get("starts_on") || "").trim();
  const endsOn = String(form.get("ends_on") || "").trim();
  const program = await env.DB.prepare(
    "SELECT code, name FROM training_programs WHERE code = ?"
  ).bind(programCode).first();
  if (!Number.isSafeInteger(cohortNumber) || cohortNumber < 1 || location.length > 180 || !program || !validateDate(startsOn) || !validateDate(endsOn) || startsOn > endsOn) {
    return redirectAfterPost(request, "/admin/trainings?error=Periksa%20kembali%20data%20kegiatan%20diklat.");
  }
  await env.DB.prepare(
    "INSERT INTO training_events (program_code, name, cohort_number, location, starts_on, ends_on, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).bind(programCode, program.name, cohortNumber, location, startsOn, endsOn, new Date().toISOString()).run();
  return redirectAfterPost(request, "/admin/trainings?saved=1");
}

async function updateScreening(request, env, form) {
  const participantId = Number(form.get("participant_id"));
  const screeningStatus = String(form.get("screening_status") || "");
  if (!Number.isSafeInteger(participantId) || participantId < 1 || !screeningStatuses.some(([value]) => value === screeningStatus)) {
    return redirectAfterPost(request, "/admin/trainings?error=Status%20screening%20tidak%20valid.");
  }
  const participant = await env.DB.prepare(
    "SELECT id, training_id, member_id FROM training_participants WHERE id = ?"
  ).bind(participantId).first();
  if (!participant) return redirectAfterPost(request, "/admin/trainings?error=Data%20peserta%20tidak%20ditemukan.");
  await env.DB.prepare(
    "UPDATE training_participants SET screening_status = ? WHERE id = ?"
  ).bind(screeningStatus, participantId).run();
  if (screeningStatus === "lolos") {
    await env.DB.prepare(
      "INSERT OR IGNORE INTO participant_qr_tokens (training_id, member_id, token, created_at) VALUES (?, ?, ?, ?)"
    ).bind(participant.training_id, participant.member_id, createAttendanceToken(), new Date().toISOString()).run();
  } else {
    await env.DB.prepare(
      "UPDATE participant_qr_tokens SET active = 0 WHERE training_id = ? AND member_id = ?"
    ).bind(participant.training_id, participant.member_id).run();
  }
  return redirectAfterPost(request, `/admin/trainings?screening_saved=1#training-${participant.training_id}`);
}

export async function onRequest(context) {
  const { request, env } = context;
  const auth = await requireAdmin(request, env);
  if (auth.response) return auth.response;

  if (request.method === "POST") {
    const form = await request.formData();
    const action = String(form.get("action") || "");
    if (action === "create_training") return createTraining(request, env, form);
    if (action === "update_screening") return updateScreening(request, env, form);
    return new Response("Bad Request", { status: 400 });
  }

  if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });
  const [{ results: programs }, { results: events }, { results: participants }] = await Promise.all([
    env.DB.prepare("SELECT code, name FROM training_programs ORDER BY sort_order").all(),
    env.DB.prepare(
      "SELECT e.id, e.name, e.cohort_number, e.location, e.starts_on, e.ends_on, p.name AS program_name FROM training_events e JOIN training_programs p ON p.code = e.program_code ORDER BY e.starts_on DESC, e.id DESC"
    ).all(),
    env.DB.prepare(
      "SELECT tp.id, tp.training_id, tp.member_id, tp.screening_status, tp.delegation, tp.whatsapp, tp.birth_place, tp.birth_date, tp.national_id, tp.address, tp.education, tp.occupation, m.full_name, su.name AS special_unit_name FROM training_participants tp JOIN members m ON m.id = tp.member_id LEFT JOIN special_units su ON su.code = tp.special_unit_code ORDER BY m.full_name COLLATE NOCASE"
    ).all(),
  ]);
  const participantsByTraining = new Map();
  participants.forEach((participant) => {
    if (!participantsByTraining.has(participant.training_id)) participantsByTraining.set(participant.training_id, []);
    participantsByTraining.get(participant.training_id).push(participant);
  });
  const url = new URL(request.url);
  const message = url.searchParams.has("saved")
    ? `<div class="notice success" role="status">Kegiatan diklat berhasil disimpan.</div>`
    : url.searchParams.has("screening_saved")
      ? `<div class="notice success" role="status">Status screening berhasil diperbarui.</div>`
      : messageFromQuery(url);
  const content = `<div class="page-heading"><div><p class="eyebrow">Agenda wilayah</p><h1>Kegiatan Diklat</h1><p class="muted">Setiap kegiatan memiliki portal pendaftaran dan daftar screening peserta tersendiri.</p></div></div>${message}${trainingForm(programs)}<section class="training-list"><h2>Kegiatan terdaftar</h2>${trainingCards(events, participantsByTraining)}</section>`;
  return htmlResponse(adminPage(auth.session.username, "trainings", "Kegiatan Diklat", content, auth.session.role));
}
