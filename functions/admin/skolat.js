import {
  adminPage,
  escape,
  htmlResponse,
  messageFromQuery,
  redirectAfterPost,
  requireAdmin,
  validateDate,
} from "../lib/admin-page.js";

function letterForm(events) {
  return `<section class="panel">
    <h2>Buat surat tugas SKOLAT</h2>
    ${events.length ? `<form method="post" action="/admin/skolat">
      <div class="form-grid">
        <div class="field"><label for="training_id">Kegiatan diklat *</label><select id="training_id" name="training_id" required>${events.map((event) => `<option value="${event.id}">${escape(event.cohort_number ? `${event.program_name} Angkatan ke-${event.cohort_number}` : `${event.name} — ${event.program_name}`)}</option>`).join("")}</select></div>
        <div class="field"><label for="letter_number">Nomor surat *</label><input id="letter_number" name="letter_number" maxlength="100" required></div>
        <div class="field"><label for="issued_on">Tanggal surat *</label><input id="issued_on" name="issued_on" type="date" required></div>
        <div class="field"><label for="subject">Perihal *</label><input id="subject" name="subject" maxlength="180" value="Surat Tugas Struktur Komando Latihan" required></div>
        <div class="field full"><label for="skolat_structure">Susunan SKOLAT *</label><textarea id="skolat_structure" name="skolat_structure" maxlength="10000" placeholder="Komandan Latihan — Nama&#10;Wakil Komandan — Nama&#10;Sekretaris — Nama" required></textarea><span class="hint">Tuliskan jabatan dan nama personel, satu orang per baris.</span></div>
        <div class="field full"><label for="document_url">Tautan dokumen surat (opsional)</label><input id="document_url" name="document_url" type="url" maxlength="1000" placeholder="https://..."></div>
      </div>
      <div class="actions"><button class="button" type="submit">Simpan surat tugas</button></div>
    </form>` : `<div class="empty">Buat kegiatan diklat terlebih dahulu sebelum menambahkan surat tugas SKOLAT.</div>`}
  </section>`;
}

function letterList(letters) {
  if (!letters.length) return `<div class="empty">Belum ada surat tugas SKOLAT.</div>`;
  return `<div class="panel"><h2>Surat tugas terdaftar</h2><table>
    <thead><tr><th>Nomor surat</th><th>Kegiatan</th><th>Tanggal</th><th>Susunan</th><th>Dokumen</th></tr></thead>
    <tbody>${letters.map((letter) => `<tr>
      <td>${escape(letter.letter_number)}<br><span class="muted">${escape(letter.subject)}</span></td>
      <td>${escape(letter.training_name)}</td><td>${escape(letter.issued_on)}</td>
      <td><details><summary>Lihat susunan</summary><pre>${escape(letter.skolat_structure)}</pre></details></td>
      <td>${letter.document_url ? `<a href="${escape(letter.document_url)}" target="_blank" rel="noopener noreferrer">Buka dokumen</a>` : "—"}</td>
    </tr>`).join("")}</tbody>
  </table></div>`;
}

export async function onRequest(context) {
  const { request, env } = context;
  const auth = await requireAdmin(request, env);
  if (auth.response) return auth.response;

  if (request.method === "POST") {
    const form = await request.formData();
    const trainingId = Number(form.get("training_id"));
    const letterNumber = String(form.get("letter_number") || "").trim();
    const issuedOn = String(form.get("issued_on") || "").trim();
    const subject = String(form.get("subject") || "").trim();
    const structure = String(form.get("skolat_structure") || "").trim();
    const documentUrl = String(form.get("document_url") || "").trim();
    const training = Number.isSafeInteger(trainingId) && trainingId > 0
      ? await env.DB.prepare("SELECT id FROM training_events WHERE id = ?").bind(trainingId).first()
      : null;
    let validDocumentUrl = !documentUrl;
    if (documentUrl && documentUrl.length <= 1000) {
      try {
        const parsedUrl = new URL(documentUrl);
        validDocumentUrl = parsedUrl.protocol === "https:" || parsedUrl.protocol === "http:";
      } catch {
        validDocumentUrl = false;
      }
    }
    if (!training || !letterNumber || letterNumber.length > 100 || !validateDate(issuedOn) || !subject || subject.length > 180 || !structure || structure.length > 10000 || !validDocumentUrl) {
      return redirectAfterPost(request, "/admin/skolat?error=Periksa%20kembali%20data%20surat%20tugas.");
    }
    const existing = await env.DB.prepare(
      "SELECT id FROM skolat_letters WHERE letter_number = ?"
    ).bind(letterNumber).first();
    if (existing) return redirectAfterPost(request, "/admin/skolat?error=Nomor%20surat%20sudah%20digunakan.");
    await env.DB.prepare(
      "INSERT INTO skolat_letters (training_id, letter_number, issued_on, subject, skolat_structure, document_url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).bind(trainingId, letterNumber, issuedOn, subject, structure, documentUrl || null, new Date().toISOString()).run();
    return redirectAfterPost(request, "/admin/skolat?saved=1");
  }

  if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });
  const [{ results: events }, { results: letters }] = await Promise.all([
    env.DB.prepare(
      "SELECT e.id, e.name, e.cohort_number, p.name AS program_name FROM training_events e JOIN training_programs p ON p.code = e.program_code ORDER BY e.starts_on DESC"
    ).all(),
    env.DB.prepare(
      "SELECT l.letter_number, l.issued_on, l.subject, l.skolat_structure, l.document_url, CASE WHEN e.cohort_number IS NOT NULL THEN p.name || ' Angkatan ke-' || e.cohort_number ELSE e.name END AS training_name FROM skolat_letters l JOIN training_events e ON e.id = l.training_id JOIN training_programs p ON p.code = e.program_code ORDER BY l.issued_on DESC, l.id DESC"
    ).all(),
  ]);
  const url = new URL(request.url);
  const message = url.searchParams.has("saved")
    ? `<div class="notice success" role="status">Surat tugas SKOLAT berhasil disimpan.</div>`
    : messageFromQuery(url);
  const content = `<div class="page-heading"><div><p class="eyebrow">Struktur komando latihan</p><h1>Surat Tugas SKOLAT</h1></div></div>${message}${letterForm(events)}${letterList(letters)}`;
  return htmlResponse(adminPage(auth.session.username, "skolat", "Surat Tugas SKOLAT", content, auth.session.role));
}
