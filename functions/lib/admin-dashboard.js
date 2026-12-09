import { adminPage, escape, htmlResponse, requireAdmin } from "./admin-page.js";

function moduleCard(title, description, href, label) {
  return `<a class="module-card" href="${href}">
    <div><h2>${title}</h2><p>${description}</p></div>
    <span class="module-link">${label} →</span>
  </a>`;
}

function eventList(events) {
  if (!events.length) return `<div class="empty">Belum ada kegiatan diklat yang dijadwalkan. Tambahkan kegiatan untuk mulai mengelola agenda wilayah.</div>`;
  return `<table>
    <thead><tr><th>Kegiatan</th><th>Angkatan</th><th>Lokasi</th><th>Jadwal</th></tr></thead>
    <tbody>${events.map((event) => `<tr><td>${escape(event.cohort_number ? event.program_name : event.name)}</td><td>${event.cohort_number ? `Angkatan ke-${escape(event.cohort_number)}` : "—"}</td><td>${escape(event.location || "—")}</td><td>${escape(event.starts_on)} – ${escape(event.ends_on)}</td></tr>`).join("")}</tbody>
  </table>`;
}

export async function adminDashboard(context) {
  const { request, env } = context;
  const auth = await requireAdmin(request, env);
  if (auth.response) return auth.response;

  const today = new Date().toISOString().slice(0, 10);
  const [members, events, letters, attendance, upcoming] = await Promise.all([
    env.DB.prepare("SELECT COUNT(DISTINCT member_id) AS total FROM training_participants WHERE screening_status = 'lolos'").first(),
    env.DB.prepare("SELECT COUNT(*) AS total FROM training_events WHERE starts_on <= ? AND ends_on >= ?").bind(today, today).first(),
    env.DB.prepare("SELECT COUNT(*) AS total FROM skolat_letters").first(),
    env.DB.prepare("SELECT COUNT(*) AS total FROM attendance_records WHERE attendance_date = ?").bind(today).first(),
    env.DB.prepare(
      "SELECT e.name, e.cohort_number, e.location, e.starts_on, e.ends_on, p.name AS program_name FROM training_events e JOIN training_programs p ON p.code = e.program_code WHERE e.ends_on >= ? ORDER BY e.starts_on LIMIT 6"
    ).bind(today).all(),
  ]);
  const stats = `<div class="stats">
    <div class="stat-card"><span class="stat-icon" aria-hidden="true">P</span><div><span class="stat-label">Peserta diklat terdata</span><strong class="stat-value">${members.total}</strong></div></div>
    <div class="stat-card"><span class="stat-icon" aria-hidden="true">D</span><div><span class="stat-label">Diklat berlangsung</span><strong class="stat-value">${events.total}</strong></div></div>
    <div class="stat-card"><span class="stat-icon" aria-hidden="true">S</span><div><span class="stat-label">Surat tugas SKOLAT</span><strong class="stat-value">${letters.total}</strong></div></div>
    <div class="stat-card"><span class="stat-icon" aria-hidden="true">✓</span><div><span class="stat-label">Presensi hari ini</span><strong class="stat-value">${attendance.total}</strong></div></div>
  </div>`;
  const modules = `<section aria-label="Modul SIM"><div class="module-grid">
    ${moduleCard("Database Anggota", "Lihat peserta diklat yang telah lolos screening administrasi.", "/admin/members", "Buka data anggota")}
    ${moduleCard("Kegiatan Diklat", "Catat kegiatan, data peserta, dan hasil screening SUSBALAN, SUSPELAT I, serta DIKLATSUS.", "/admin/trainings", "Kelola kegiatan")}
    ${moduleCard("Surat Tugas SKOLAT", "Catat nomor surat, susunan Struktur Komando Latihan, dan tautan dokumen.", "/admin/skolat", "Kelola surat tugas")}
    ${moduleCard("Presensi", "Rekam kehadiran peserta dan personel SKOLAT dalam setiap kegiatan.", "/admin/attendance", "Kelola presensi")}
  </div></section>`;
  const content = `<div class="page-heading"><div><p class="eyebrow">Ruang kerja administrasi diklat</p><h1>Ringkasan SIM</h1></div></div>
    ${stats}${modules}
    <section class="panel"><h2>Diklat mendatang dan berlangsung</h2>${eventList(upcoming.results)}</section>`;
  return htmlResponse(adminPage(auth.session.username, "dashboard", "Ringkasan SIM", content, auth.session.role));
}
