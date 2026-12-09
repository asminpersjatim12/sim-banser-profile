import {
  adminPage,
  escape,
  htmlResponse,
  messageFromQuery,
  redirectAfterPost,
  requireAdmin,
  validateDate,
} from "../lib/admin-page.js";
import { getOpenAttendanceSession } from "../lib/attendance-session.js";

const TOTAL_MATERIALS = 22;
const POINTS_PER_MATERIAL = 10;
const MAX_SCORE = TOTAL_MATERIALS * POINTS_PER_MATERIAL;

function activityName(event) {
  return event.cohort_number !== null && event.cohort_number !== undefined
    ? `${event.program_name} Angkatan ke-${event.cohort_number}`
    : event.name;
}

function qrAttendancePanel(events, selectedTrainingId, selectedAttendanceDate, activeSession, companyCount, selectedCompanyNumber, selectedPlatoonNumber, dantonMode = false) {
  if (!events.length) return "";
  const active = Boolean(activeSession);
  const materialNumber = activeSession?.material_number || 1;
  const attendanceDate = activeSession?.attendance_date || selectedAttendanceDate;
  const companyNumber = activeSession?.company_number || selectedCompanyNumber;
  const platoonNumber = activeSession?.platoon_number || selectedPlatoonNumber;
  const companyOptions = Array.from({ length: companyCount }, (_, index) => `<option value="${index + 1}"${index + 1 === companyNumber ? " selected" : ""}>Kompi ${index + 1}</option>`).join("");
  const platoonOptions = Array.from({ length: 3 }, (_, index) => `<option value="${index + 1}"${index + 1 === platoonNumber ? " selected" : ""}>Pleton ${index + 1} (maks. 50 peserta)</option>`).join("");
  const materialOptions = Array.from({ length: TOTAL_MATERIALS }, (_, index) => `<option value="${index + 1}"${index + 1 === materialNumber ? " selected" : ""}>Materi ${index + 1}</option>`).join("");
  const sessionControls = active
    ? `<div class="notice success" role="status">Sesi aktif · Kompi ${companyNumber}, Pleton ${platoonNumber} · Materi ${materialNumber} · berakhir otomatis dalam 30 menit atau setelah semua peserta hadir. <strong id="session-countdown"></strong></div><form method="post" action="/admin/attendance/session" class="actions"><input type="hidden" name="action" value="close"><input type="hidden" name="training_id" value="${selectedTrainingId}"><input type="hidden" name="attendance_date" value="${escape(attendanceDate)}"><input type="hidden" name="company_number" value="${companyNumber}"><input type="hidden" name="platoon_number" value="${platoonNumber}"><button class="button secondary" type="submit">Tutup sesi</button></form>`
    : `<form method="post" action="/admin/attendance/session"><input type="hidden" name="action" value="start"><input type="hidden" name="training_id" value="${selectedTrainingId}"><div class="form-grid"><div class="field"><label for="qr-company-number">Kompi *</label><select id="qr-company-number" name="company_number" required>${companyOptions}</select></div><div class="field"><label for="qr-platoon-number">Pleton *</label><select id="qr-platoon-number" name="platoon_number" required>${platoonOptions}</select></div><div class="field"><label for="qr-material-number">Pilih materi presensi *</label><select id="qr-material-number" name="material_number" required>${materialOptions}</select></div><div class="field"><label for="qr-attendance-date">Tanggal *</label><input id="qr-attendance-date" name="attendance_date" type="date" value="${escape(attendanceDate)}" required></div></div><div class="actions"><button class="button" type="submit">Mulai presensi</button></div></form>`;
  return `<section class="panel">
    <h2>Presensi cepat dengan QR</h2>
    <p class="muted">Kunci satu materi untuk satu sesi. Panitia memindai QR pribadi peserta dari kamera HP.</p>
    <div class="form-grid">
      <div class="field"><label for="qr-training-id">Kegiatan diklat *</label><select id="qr-training-id">${events.map((event) => `<option value="${event.id}"${event.id === selectedTrainingId ? " selected" : ""}>${escape(activityName(event))}</option>`).join("")}</select></div>
      ${active ? `<div class="field"><label>Kompi terkunci</label><input value="Kompi ${companyNumber}, Pleton ${platoonNumber}" disabled></div><div class="field"><label>Materi terkunci</label><input value="Materi ${materialNumber}" disabled></div><div class="field"><label>Tanggal terkunci</label><input value="${escape(attendanceDate)}" disabled></div>` : ""}
    </div>
    ${sessionControls}
    <div class="actions">${dantonMode ? "" : `<a class="button secondary" id="qr-card-link" href="/admin/attendance/qr?training_id=${selectedTrainingId}">Kelola QR peserta</a>`}<button class="button" id="start-qr-scanner" type="button"${active ? "" : " disabled"}>${active ? "Buka kamera scanner" : "Mulai sesi untuk scan"}</button></div>
    <div id="qr-camera-permission" class="notice" role="status">Saat membuka scanner, browser akan meminta izin menggunakan kamera HP.</div>
    <div id="qr-reader" hidden style="max-width:520px;margin-top:1rem"></div>
    <div id="qr-result" class="notice" hidden role="status"></div>
    <div id="qr-toast" class="qr-toast" hidden role="alert"></div>
    <style>.qr-toast{position:fixed;right:1.5rem;bottom:1.5rem;z-index:20;max-width:min(420px,calc(100vw - 3rem));padding:1rem 1.25rem;border-radius:.85rem;color:#fff;font-weight:700;box-shadow:0 12px 30px rgba(20,50,35,.22)}.qr-toast.success{background:#147a4b}.qr-toast.error{background:#a71f2b}</style>
    <script src="https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js"></script>
    <script>
      (() => {
        const training = document.getElementById("qr-training-id");
        const date = document.querySelector("[name='attendance_date']");
        const start = document.getElementById("start-qr-scanner");
        const reader = document.getElementById("qr-reader");
        const result = document.getElementById("qr-result");
        const permission = document.getElementById("qr-camera-permission");
        const cardLink = document.getElementById("qr-card-link");
        let scanner;
        let busy = false;
        let toastTimer;
        const activeSession = ${active ? "true" : "false"};
        const expiresAt = ${active ? `Date.parse("${activeSession.expires_at}")` : "0"};
        function showResult(message, success) {
          result.hidden = false;
          result.className = "notice " + (success ? "success" : "error");
          result.textContent = message;
        }
        function showToast(message, success) {
          const toast = document.getElementById("qr-toast");
          window.clearTimeout(toastTimer);
          toast.hidden = false;
          toast.className = "qr-toast " + (success ? "success" : "error");
          toast.textContent = message;
          toastTimer = window.setTimeout(() => { toast.hidden = true; }, 3500);
        }
        function updateCardLink() {
          if (cardLink) cardLink.href = "/admin/attendance/qr?training_id=" + encodeURIComponent(training.value);
        }
        async function submitToken(token) {
          if (busy || !token) return;
          busy = true;
          const form = new FormData();
          form.set("token", token);
          form.set("training_id", training.value);
          form.set("attendance_date", date.value);
          form.set("company_number", "${companyNumber}");
          form.set("platoon_number", "${platoonNumber}");
          try {
            const response = await fetch("/admin/attendance/scan", { method: "POST", body: form });
            const data = await response.json();
            showResult(data.message || "Scan selesai.", Boolean(data.ok));
            showToast(data.message || "Scan selesai.", Boolean(data.ok) && !data.duplicate);
            if (data.closed) window.setTimeout(() => window.location.reload(), 1600);
          } catch {
            showResult("Scanner tidak dapat menghubungi server.", false);
          } finally {
            window.setTimeout(() => { busy = false; }, 600);
          }
        }
        training.addEventListener("change", () => {
          updateCardLink();
          window.location.href = "/admin/attendance?training_id=" + encodeURIComponent(training.value) + "&attendance_date=" + encodeURIComponent(date.value);
        });
        async function requestCameraPermission() {
          if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error("unsupported");
          }
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false,
          });
          const track = stream.getVideoTracks()[0];
          const cameraId = track && track.getSettings ? track.getSettings().deviceId : "";
          stream.getTracks().forEach((item) => item.stop());
          return cameraId;
        }
        start.addEventListener("click", async () => {
          if (scanner) return;
          reader.hidden = false;
          scanner = new Html5Qrcode("qr-reader");
          permission.className = "notice";
          permission.textContent = "Meminta izin kamera...";
          try {
            const cameraId = await requestCameraPermission();
            await scanner.start(
              cameraId || { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
              {
                fps: 30,
                qrbox: (viewfinderWidth, viewfinderHeight) => {
                  const size = Math.floor(Math.min(viewfinderWidth, viewfinderHeight) * 0.82);
                  return { width: size, height: size };
                },
                aspectRatio: 1.777,
                disableFlip: false,
                experimentalFeatures: { useBarCodeDetectorIfSupported: true },
              },
              submitToken,
              () => {},
            );
            start.textContent = "Kamera aktif";
            start.disabled = true;
          } catch {
            scanner = null;
            reader.hidden = true;
            permission.className = "notice error";
            permission.textContent = "Izin kamera belum diberikan. Pilih Izinkan pada pemberitahuan browser atau buka pengaturan izin kamera situs ini.";
            showResult("Kamera tidak dapat dibuka karena izin kamera belum diberikan.", false);
          }
        });
        if (activeSession) {
          const countdown = document.getElementById("session-countdown");
          const tick = () => {
            const remaining = Math.max(0, expiresAt - Date.now());
            const minutes = Math.floor(remaining / 60000);
            const seconds = Math.floor((remaining % 60000) / 1000).toString().padStart(2, "0");
            countdown.textContent = "Sisa waktu " + minutes + ":" + seconds;
            if (!remaining) window.location.reload();
          };
          tick();
          window.setInterval(tick, 1000);
        }
      })();
    </script>
  </section>`;
}

function attendanceForm(events, participants, members, selectedTrainingId) {
  if (!events.length) {
    return `<section class="panel"><h2>Catat presensi</h2><div class="empty">Tambahkan kegiatan diklat terlebih dahulu.</div></section>`;
  }
  return `<section class="panel">
    <h2>Catat presensi kegiatan</h2>
    <p class="muted">Presensi peserta dicatat saat kegiatan berlangsung dan menjadi acuan kelulusan. Setiap materi yang dihadiri bernilai ${POINTS_PER_MATERIAL} poin; ${TOTAL_MATERIALS} materi bernilai ${MAX_SCORE} poin (100%). Hanya peserta yang lolos screening administrasi yang dapat dicatat.</p>
    <form method="post" action="/admin/attendance">
      <div class="form-grid">
        <div class="field"><label for="training_id">Kegiatan diklat *</label><select id="training_id" name="training_id" required>${events.map((event) => `<option value="${event.id}"${event.id === selectedTrainingId ? " selected" : ""}>${escape(activityName(event))}</option>`).join("")}</select></div>
        <div class="field"><label for="attendance_type">Peran *</label><select id="attendance_type" name="attendance_type" required><option value="peserta">Peserta</option><option value="skolat">Personel SKOLAT</option></select></div>
        <div class="field" id="material-field"><label for="material_number">Materi ke- *</label><select id="material_number" name="material_number" required>${Array.from({ length: TOTAL_MATERIALS }, (_, index) => `<option value="${index + 1}">Materi ${index + 1}</option>`).join("")}</select></div>
        <div class="field"><label for="attendance_date">Tanggal presensi *</label><input id="attendance_date" name="attendance_date" type="date" value="${new Date().toISOString().slice(0, 10)}" required></div>
        <div class="field"><label for="status">Status *</label><select id="status" name="status" required><option value="hadir">Hadir</option><option value="izin">Izin</option><option value="sakit">Sakit</option><option value="alpa">Alpa</option></select></div>
        <div class="field full"><label for="member_id">Nama *</label><select id="member_id" name="member_id" required>
          <option value="">Pilih nama...</option>
          <optgroup id="participant-options" label="Peserta lolos screening">${participants.map((participant) => `<option value="${participant.member_id}" data-training-id="${participant.training_id}">${escape(participant.full_name)} — ${escape(participant.training_name)}</option>`).join("")}</optgroup>
          <optgroup id="skolat-options" label="Anggota untuk presensi SKOLAT" hidden>${members.map((member) => `<option value="${member.id}">${escape(member.full_name)}${member.membership_number ? ` — ${escape(member.membership_number)}` : ""}</option>`).join("")}</optgroup>
        </select><span id="participant-hint" class="hint">Daftar hanya menampilkan peserta yang lolos screening untuk kegiatan terpilih.</span><span id="participant-empty" class="hint" hidden>Belum ada peserta yang lolos screening untuk kegiatan ini.</span><span id="skolat-empty" class="hint" hidden>Belum ada data anggota untuk presensi SKOLAT.</span></div>
        <div class="field full"><label for="notes">Catatan</label><input id="notes" name="notes" maxlength="300"></div>
      </div>
      <div class="actions"><button class="button" type="submit">Simpan presensi</button></div>
    </form>
    <script>
      (() => {
        const training = document.getElementById("training_id");
        const role = document.getElementById("attendance_type");
        const materialField = document.getElementById("material-field");
        const material = document.getElementById("material_number");
        const member = document.getElementById("member_id");
        const participantGroup = document.getElementById("participant-options");
        const skolatGroup = document.getElementById("skolat-options");
        const participantOptions = Array.from(participantGroup.querySelectorAll("option"));
        const participantHint = document.getElementById("participant-hint");
        const participantEmpty = document.getElementById("participant-empty");
        const skolatEmpty = document.getElementById("skolat-empty");
        const skolatCount = skolatGroup.querySelectorAll("option").length;
        function updateOptions() {
          const isSkolat = role.value === "skolat";
          materialField.hidden = isSkolat;
          material.required = !isSkolat;
          participantGroup.hidden = isSkolat;
          skolatGroup.hidden = !isSkolat;
          participantHint.hidden = isSkolat;
          skolatEmpty.hidden = !isSkolat || skolatCount > 0;
          let eligibleCount = 0;
          participantOptions.forEach((option) => {
            const eligible = !isSkolat && option.dataset.trainingId === training.value;
            option.disabled = !eligible;
            if (eligible) eligibleCount += 1;
          });
          participantEmpty.hidden = isSkolat || eligibleCount > 0;
          member.value = "";
        }
        training.addEventListener("change", function () {
          window.location.href = "/admin/attendance?training_id=" + encodeURIComponent(training.value);
        });
        role.addEventListener("change", updateOptions);
        updateOptions();
      })();
    </script>
  </section>`;
}

function graduationList(rows) {
  if (!rows.length) return `<div class="empty">Belum ada peserta yang lolos screening untuk kegiatan ini.</div>`;
  return `<div class="panel"><h2>Rekap kelulusan peserta</h2><p class="muted">Kelulusan tercapai setelah hadir pada seluruh ${TOTAL_MATERIALS} materi (${MAX_SCORE} poin / 100%).</p><div class="table-wrap"><table>
    <thead><tr><th>Nama</th><th>Materi hadir</th><th>Nilai</th><th>Persentase</th><th>Status kelulusan</th></tr></thead>
    <tbody>${rows.map((row) => {
      const points = Number(row.points) || 0;
      const attended = Number(row.attended_materials) || 0;
      const percentage = (points / MAX_SCORE * 100).toFixed(1);
      const graduated = points === MAX_SCORE;
      return `<tr><td>${escape(row.full_name)}</td><td>${attended}/${TOTAL_MATERIALS}</td><td>${points}/${MAX_SCORE}</td><td>${percentage}%</td><td><span class="badge">${graduated ? "Lulus" : "Belum lulus"}</span></td></tr>`;
    }).join("")}</tbody>
  </table></div></div>`;
}

function attendanceList(records) {
  if (!records.length) return `<div class="empty">Belum ada catatan presensi.</div>`;
  return `<div class="panel"><h2>Riwayat presensi</h2><div class="table-wrap"><table>
    <thead><tr><th>Tanggal</th><th>Kegiatan</th><th>Nama</th><th>Peran</th><th>Materi</th><th>Status</th><th>Catatan</th></tr></thead>
    <tbody>${records.map((record) => `<tr><td>${escape(record.attendance_date)}</td><td>${escape(record.training_name)}</td><td>${escape(record.full_name)}</td><td>${record.attendance_type === "skolat" ? "SKOLAT" : "Peserta"}</td><td>${record.material_number ? `Materi ${record.material_number}` : "—"}</td><td><span class="badge">${escape(record.status)}</span></td><td>${escape(record.notes || "—")}</td></tr>`).join("")}</tbody>
  </table></div></div>`;
}

export async function onRequest(context) {
  const { request, env } = context;
  const auth = await requireAdmin(request, env);
  if (auth.response) return auth.response;
  if (auth.session.role === "danton" && request.method !== "GET") {
    return new Response("Forbidden", { status: 403 });
  }

  if (request.method === "POST") {
    const form = await request.formData();
    const trainingId = Number(form.get("training_id"));
    const rawMemberId = String(form.get("member_id") || "").trim();
    const memberId = rawMemberId ? Number(rawMemberId) : 0;
    const attendanceType = String(form.get("attendance_type") || "");
    const materialNumber = Number(form.get("material_number"));
    const attendanceDate = String(form.get("attendance_date") || "").trim();
    const status = String(form.get("status") || "");
    const notes = String(form.get("notes") || "").trim();
    const validIds = Number.isSafeInteger(trainingId) && trainingId > 0 && Number.isSafeInteger(memberId) && memberId > 0;
    const validRole = attendanceType === "peserta" || attendanceType === "skolat";
    const validStatus = ["hadir", "izin", "sakit", "alpa"].includes(status);
    const validMaterial = attendanceType !== "peserta"
      || (Number.isSafeInteger(materialNumber) && materialNumber >= 1 && materialNumber <= TOTAL_MATERIALS);
    if (!validIds || !validRole || !validStatus || !validMaterial || !validateDate(attendanceDate) || notes.length > 300) {
      return redirectAfterPost(request, "/admin/attendance?error=Periksa%20kembali%20data%20presensi.");
    }

    const training = await env.DB.prepare("SELECT id FROM training_events WHERE id = ?").bind(trainingId).first();
    if (!training) return redirectAfterPost(request, "/admin/attendance?error=Kegiatan%20diklat%20tidak%20ditemukan.");
    const member = await env.DB.prepare("SELECT id FROM members WHERE id = ?").bind(memberId).first();
    if (!member) return redirectAfterPost(request, "/admin/attendance?error=Anggota%20tidak%20ditemukan.");
    if (attendanceType === "peserta") {
      const eligible = await env.DB.prepare(
        "SELECT id FROM training_participants WHERE training_id = ? AND member_id = ? AND screening_status = 'lolos'"
      ).bind(trainingId, memberId).first();
      if (!eligible) {
        return redirectAfterPost(request, "/admin/attendance?error=Peserta%20harus%20terdaftar%20dan%20lolos%20screening%20untuk%20kegiatan%20ini.");
      }
      await env.DB.prepare(
        "INSERT INTO training_material_attendance (training_id, member_id, material_number, attendance_date, status, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (training_id, member_id, material_number) DO UPDATE SET attendance_date = excluded.attendance_date, status = excluded.status, notes = excluded.notes"
      ).bind(trainingId, memberId, materialNumber, attendanceDate, status, notes, new Date().toISOString()).run();
    } else {
      const existing = await env.DB.prepare(
        "SELECT id FROM attendance_records WHERE training_id = ? AND member_id = ? AND attendance_type = ? AND attendance_date = ?"
      ).bind(trainingId, memberId, attendanceType, attendanceDate).first();
      if (existing) return redirectAfterPost(request, "/admin/attendance?error=Presensi%20untuk%20anggota%20ini%20sudah%20dicatat%20pada%20tanggal%20tersebut.");
      await env.DB.prepare(
        "INSERT INTO attendance_records (training_id, member_id, attendance_type, attendance_date, status, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      ).bind(trainingId, memberId, attendanceType, attendanceDate, status, notes, new Date().toISOString()).run();
    }
    return redirectAfterPost(request, `/admin/attendance?training_id=${trainingId}&saved=1`);
  }

  if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });
  const url = new URL(request.url);
  const [{ results: events }, { results: records }] = await Promise.all([
    env.DB.prepare(
      "SELECT e.id, e.name, e.cohort_number, p.name AS program_name FROM training_events e JOIN training_programs p ON p.code = e.program_code ORDER BY e.starts_on DESC"
    ).all(),
    env.DB.prepare(
      "SELECT attendance_date, attendance_type, status, notes, training_name, full_name, material_number FROM (SELECT a.attendance_date, a.attendance_type, a.status, a.notes, CASE WHEN e.cohort_number IS NOT NULL THEN p.name || ' Angkatan ke-' || e.cohort_number ELSE e.name END AS training_name, m.full_name, NULL AS material_number, a.id AS record_id FROM attendance_records a JOIN training_events e ON e.id = a.training_id JOIN training_programs p ON p.code = e.program_code JOIN members m ON m.id = a.member_id UNION ALL SELECT a.attendance_date, 'peserta' AS attendance_type, a.status, a.notes, CASE WHEN e.cohort_number IS NOT NULL THEN p.name || ' Angkatan ke-' || e.cohort_number ELSE e.name END AS training_name, m.full_name, a.material_number, a.material_number AS record_id FROM training_material_attendance a JOIN training_events e ON e.id = a.training_id JOIN training_programs p ON p.code = e.program_code JOIN members m ON m.id = a.member_id) ORDER BY attendance_date DESC, record_id DESC LIMIT 200"
    ).all(),
  ]);
  const message = url.searchParams.has("saved")
    ? `<div class="notice success" role="status">Catatan presensi berhasil disimpan.</div>`
    : messageFromQuery(url);
  const requestedTrainingId = Number(url.searchParams.get("training_id"));
  const selectedTrainingId = events.some((event) => event.id === requestedTrainingId) ? requestedTrainingId : events[0]?.id;
  const requestedAttendanceDate = url.searchParams.get("attendance_date") || new Date().toISOString().slice(0, 10);
  const selectedAttendanceDate = validateDate(requestedAttendanceDate) ? requestedAttendanceDate : new Date().toISOString().slice(0, 10);
  const selectedCompanyNumber = Math.min(3, Math.max(1, Number(url.searchParams.get("company_number")) || 1));
  const selectedPlatoonNumber = Math.min(3, Math.max(1, Number(url.searchParams.get("platoon_number")) || 1));
  const companyCount = 3;
  const activeSession = selectedTrainingId ? await getOpenAttendanceSession(env, selectedTrainingId, selectedAttendanceDate, selectedCompanyNumber, selectedPlatoonNumber) : null;
  const graduationRows = selectedTrainingId ? await env.DB.prepare(
    "SELECT m.full_name, COUNT(CASE WHEN a.status = 'hadir' THEN 1 END) AS attended_materials, COALESCE(SUM(CASE WHEN a.status = 'hadir' THEN ? ELSE 0 END), 0) AS points FROM training_participants tp JOIN members m ON m.id = tp.member_id LEFT JOIN training_material_attendance a ON a.training_id = tp.training_id AND a.member_id = tp.member_id WHERE tp.training_id = ? AND tp.screening_status = 'lolos' GROUP BY tp.member_id, m.full_name ORDER BY m.full_name COLLATE NOCASE"
  ).bind(POINTS_PER_MATERIAL, selectedTrainingId).all() : { results: [] };
  const dantonMode = auth.session.role === "danton";
  const content = dantonMode
    ? `<div class="page-heading"><div><p class="eyebrow">Panel Danton</p><h1>Kamera Presensi</h1><p class="muted">Scan QR peserta pada Materi 1 untuk mengunci peserta ke akun Anda.</p></div></div>${message}${qrAttendancePanel(events, selectedTrainingId, selectedAttendanceDate, activeSession, companyCount, selectedCompanyNumber, selectedPlatoonNumber, true)}`
    : `<div class="page-heading"><div><p class="eyebrow">Kehadiran kegiatan</p><h1>Presensi Diklat</h1><p class="muted">Presensi peserta dilakukan melalui QR scanner.</p></div></div>${message}${qrAttendancePanel(events, selectedTrainingId, selectedAttendanceDate, activeSession, companyCount, selectedCompanyNumber, selectedPlatoonNumber)}${selectedTrainingId ? graduationList(graduationRows.results) : ""}${attendanceList(records)}`;
  return htmlResponse(adminPage(auth.session.username, "attendance", "Presensi", content, auth.session.role));
}
