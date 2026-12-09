import { adminPage, escape, htmlResponse, redirectAfterPost, requireAdmin } from "../lib/admin-page.js";
import { hashPassword, randomHex } from "../lib/auth.js";

function pageContent(session, message = "", dantonAccounts = []) {
  const signature = session.dantonSignature
    ? `<img src="${escape(session.dantonSignature)}" alt="Tanda tangan danton" style="max-width:260px;max-height:100px">`
    : `<span class="muted">Belum ada tanda tangan.</span>`;
  return `<div class="page-heading"><div><p class="eyebrow">Identitas penanggung jawab</p><h1>Menu Danton</h1><p class="muted">Simpan identitas dan tanda tangan yang digunakan pada berita acara presensi.</p></div></div>${message}
    <section class="panel">
      <h2>Profil dan tanda tangan</h2>
      <form method="post" action="/admin/danton">
        <div class="form-grid">
          <div class="field"><label for="danton-name">Nama lengkap *</label><input id="danton-name" name="danton_name" value="${escape(session.dantonName)}" required maxlength="120"></div>
          <div class="field"><label for="danton-rank">Jabatan / pangkat *</label><input id="danton-rank" name="danton_rank" value="${escape(session.dantonRank)}" required maxlength="80"></div>
          <div class="field full"><label>Tanda tangan</label><canvas id="signature-pad" width="720" height="220" style="width:100%;max-width:720px;border:1px dashed #b8c8bd;border-radius:.65rem;touch-action:none;background:#fff"></canvas><input id="signature-data" type="hidden" name="danton_signature" value="${escape(session.dantonSignature)}"><div class="actions"><button class="button secondary" id="clear-signature" type="button">Hapus tanda tangan</button></div><span class="hint">Gambar tanda tangan dengan mouse atau jari.</span></div>
        </div>
        <div class="actions"><button class="button" type="submit">Simpan profil danton</button><button class="button secondary" id="open-berita-acara" type="button">Lihat pop-up berita acara</button></div>
      </form>
      <div id="berita-acara" hidden style="position:fixed;inset:0;z-index:30;padding:1rem;background:rgba(10,24,17,.55);overflow:auto">
        <div class="panel" style="max-width:760px;margin:2rem auto;background:#fff">
          <div style="display:flex;justify-content:space-between;gap:1rem;align-items:flex-start"><div><p class="eyebrow">Pratinjau dokumen</p><h2 style="margin-bottom:.25rem">Berita Acara Penyerahan Presensi</h2><p class="muted">Barisan Ansor Serbaguna Provinsi Jawa Timur</p></div><button class="button secondary" id="close-berita-acara" type="button">Tutup</button></div>
          <hr>
          <div class="form-grid">
            <div class="field"><label>Hari / tanggal</label><input id="ba-date" type="date" value="${new Date().toISOString().slice(0, 10)}"></div>
            <div class="field"><label>Materi</label><input id="ba-material" value="Materi 1"></div>
            <div class="field"><label>Nama pemateri</label><input id="ba-speaker" placeholder="Isi nama pemateri"></div>
            <div class="field"><label>Jumlah peserta terdaftar</label><input id="ba-registered" type="number" min="0" value="0"></div>
            <div class="field"><label>Jumlah peserta hadir</label><input id="ba-attended" type="number" min="0" value="0"></div>
            <div class="field full"><label>Keterangan</label><textarea id="ba-notes" placeholder="Keterangan tambahan"></textarea></div>
          </div>
          <div style="margin-top:3rem;text-align:right"><p>Komandan Peleton / Kompi</p><div style="min-height:90px">${signature}</div><strong>${escape(session.dantonName)}</strong><br><span>${escape(session.dantonRank)}</span></div>
          <div class="actions"><button class="button" id="print-berita-acara" type="button">Cetak berita acara</button></div>
        </div>
      </div>
    ${session.role === "admin" ? `<section class="panel"><h2>Buat akun danton</h2><form method="post" action="/admin/danton"><input type="hidden" name="action" value="create_account"><div class="form-grid"><div class="field"><label for="account-username">Username *</label><input id="account-username" name="username" minlength="3" maxlength="60" required></div><div class="field"><label for="account-password">Password *</label><input id="account-password" name="password" type="password" minlength="8" required></div><div class="field"><label for="account-name">Nama danton *</label><input id="account-name" name="danton_name" maxlength="120" required></div><div class="field"><label for="account-rank">Jabatan / pangkat *</label><input id="account-rank" name="danton_rank" maxlength="80" value="Danton" required></div></div><div class="actions"><button class="button" type="submit">Buat akun danton</button></div></form><h2 style="margin-top:2rem">Akun danton terdaftar</h2>${dantonAccounts.length ? `<div class="table-wrap"><table><thead><tr><th>Username</th><th>Nama</th><th>Jabatan / pangkat</th></tr></thead><tbody>${dantonAccounts.map((account) => `<tr><td>${escape(account.username)}</td><td>${escape(account.danton_name || "—")}</td><td>${escape(account.danton_rank || "—")}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">Belum ada akun danton.</div>`}</section>` : ""}
    </section>
    <script>
      (() => {
        const canvas = document.getElementById("signature-pad");
        const context = canvas.getContext("2d");
        const hidden = document.getElementById("signature-data");
        const existing = hidden.value;
        if (existing) { const image = new Image(); image.onload = () => context.drawImage(image, 0, 0, canvas.width, canvas.height); image.src = existing; }
        let drawing = false;
        function point(event) { const rect = canvas.getBoundingClientRect(); const source = event.touches ? event.touches[0] : event; return { x: (source.clientX - rect.left) * canvas.width / rect.width, y: (source.clientY - rect.top) * canvas.height / rect.height }; }
        function begin(event) { drawing = true; context.beginPath(); const p = point(event); context.moveTo(p.x, p.y); event.preventDefault(); }
        function draw(event) { if (!drawing) return; const p = point(event); context.lineWidth = 3; context.lineCap = "round"; context.strokeStyle = "#173a2c"; context.lineTo(p.x, p.y); context.stroke(); event.preventDefault(); }
        function end() { drawing = false; hidden.value = canvas.toDataURL("image/png"); }
        canvas.addEventListener("pointerdown", begin); canvas.addEventListener("pointermove", draw); canvas.addEventListener("pointerup", end); canvas.addEventListener("pointerleave", end);
        document.getElementById("clear-signature").addEventListener("click", () => { context.clearRect(0, 0, canvas.width, canvas.height); hidden.value = ""; });
        const modal = document.getElementById("berita-acara");
        document.getElementById("open-berita-acara").addEventListener("click", () => { modal.hidden = false; });
        document.getElementById("close-berita-acara").addEventListener("click", () => { modal.hidden = true; });
        document.getElementById("print-berita-acara").addEventListener("click", () => window.print());
      })();
    </script>`;
}

export async function onRequest({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.response) return auth.response;
  if (request.method === "POST") {
    const form = await request.formData();
    if (String(form.get("action") || "") === "create_account") {
      if (auth.session.role !== "admin") return new Response("Forbidden", { status: 403 });
      const username = String(form.get("username") || "").trim();
      const password = String(form.get("password") || "");
      const name = String(form.get("danton_name") || "").trim();
      const rank = String(form.get("danton_rank") || "").trim();
      if (!/^[a-zA-Z0-9._-]{3,60}$/.test(username) || password.length < 8 || !name || name.length > 120 || !rank || rank.length > 80) {
        return redirectAfterPost(request, "/admin/danton?error=Data%20akun%20danton%20tidak%20valid.");
      }
      const existing = await env.DB.prepare("SELECT username FROM users WHERE username = ?").bind(username).first();
      if (existing) return redirectAfterPost(request, "/admin/danton?error=Username%20sudah%20digunakan.");
      const salt = randomHex(16);
      const passwordHash = await hashPassword(password, salt);
      await env.DB.prepare(
        "INSERT INTO users (username, password_salt, password_hash, role, danton_name, danton_rank, danton_signature, created_at) VALUES (?, ?, ?, 'danton', ?, ?, '', ?)"
      ).bind(username, salt, passwordHash, name, rank, new Date().toISOString()).run();
      return redirectAfterPost(request, "/admin/danton?saved=1");
    }
    const name = String(form.get("danton_name") || "").trim();
    const rank = String(form.get("danton_rank") || "").trim();
    const signature = String(form.get("danton_signature") || "").trim();
    if (!name || !rank || name.length > 120 || rank.length > 80 || (signature && (!signature.startsWith("data:image/png;base64,") || signature.length > 300000))) {
      return redirectAfterPost(request, "/admin/danton?error=Periksa%20data%20profil%20danton.");
    }
    await env.DB.prepare(
      "UPDATE users SET danton_name = ?, danton_rank = ?, danton_signature = ? WHERE username = ?"
    ).bind(name, rank, signature, auth.session.username).run();
    return redirectAfterPost(request, "/admin/danton?saved=1");
  }
  const url = new URL(request.url);
  const message = url.searchParams.has("saved")
    ? `<div class="notice success" role="status">Profil dan tanda tangan berhasil disimpan.</div>`
    : url.searchParams.has("error")
      ? `<div class="notice error" role="alert">${escape(url.searchParams.get("error"))}</div>`
      : "";
  const fresh = await env.DB.prepare(
    "SELECT username, role, danton_name, danton_rank, danton_signature FROM users WHERE username = ?"
  ).bind(auth.session.username).first();
  const dantonAccounts = auth.session.role === "admin"
    ? (await env.DB.prepare("SELECT username, danton_name, danton_rank FROM users WHERE role = 'danton' ORDER BY danton_name COLLATE NOCASE").all()).results
    : [];
  const session = { ...auth.session, dantonName: fresh?.danton_name || auth.session.dantonName, dantonRank: fresh?.danton_rank || auth.session.dantonRank, dantonSignature: fresh?.danton_signature || auth.session.dantonSignature };
  return htmlResponse(adminPage(session.username, "danton", "Menu Danton", pageContent(session, message, dantonAccounts), session.role));
}
