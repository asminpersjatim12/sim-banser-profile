import {
  adminPage,
  escape,
  htmlResponse,
  requireAdmin,
} from "../lib/admin-page.js";

function memberList(members) {
  if (!members.length) {
    return `<div class="empty">Belum ada peserta yang lolos screening administrasi. Daftarkan peserta di menu Kegiatan Diklat dan perbarui status screening untuk menampilkan mereka di sini.</div>`;
  }
  return `<div class="panel"><h2>Database anggota</h2><table>
    <thead><tr><th>Nama</th><th>Nomor anggota</th><th>Kabupaten / kota</th><th>Satuan Khusus</th></tr></thead>
    <tbody>${members.map((member) => `<tr><td>${escape(member.full_name)}</td><td>${escape(member.membership_number || "—")}</td><td>${escape(member.district || "—")}</td><td>${escape(member.special_units || "—")}</td></tr>`).join("")}</tbody>
  </table></div>`;
}

export async function onRequest(context) {
  const { request, env } = context;
  const auth = await requireAdmin(request, env);
  if (auth.response) return auth.response;

  if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });
  const { results: members } = await env.DB.prepare(
    "SELECT m.id, m.membership_number, m.full_name, m.district, GROUP_CONCAT(DISTINCT su.name) AS special_units FROM training_participants tp JOIN members m ON m.id = tp.member_id LEFT JOIN special_units su ON su.code = tp.special_unit_code WHERE tp.screening_status = 'lolos' GROUP BY m.id ORDER BY m.full_name COLLATE NOCASE"
  ).all();
  const content = `<div class="page-heading"><div><p class="eyebrow">Data peserta diklat</p><h1>Database Anggota</h1><p class="muted">Data peserta terintegrasi dari Kegiatan Diklat setelah lolos screening administrasi.</p></div></div>${memberList(members)}`;
  return htmlResponse(adminPage(auth.session.username, "members", "Database Anggota", content, auth.session.role));
}
