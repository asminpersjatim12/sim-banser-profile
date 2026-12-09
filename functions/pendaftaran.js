import { escape, htmlResponse, redirectAfterPost, validateDate } from "./lib/admin-page.js";

function jakartaDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function trainingLabel(training) {
  return training.cohort_number !== null && training.cohort_number !== undefined
    ? `${training.program_name} Angkatan ke-${training.cohort_number}`
    : `${training.name} — ${training.program_name}`;
}

function pageContent(trainings, specialUnits, selectedId, url) {
  const selected = trainings.find((training) => String(training.id) === selectedId);
  const error = url.searchParams.get("error");
  const success = url.searchParams.has("submitted");
  const options = `<option value="">Pilih kegiatan diklat</option>${trainings.map((training) => `<option value="${training.id}" data-program-code="${escape(training.program_code)}"${String(training.id) === selectedId ? " selected" : ""}>${escape(trainingLabel(training))} · ${escape(training.starts_on)}</option>`).join("")}`;
  const specialUnitOptions = specialUnits.map((unit) => `<option value="${escape(unit.code)}">${escape(unit.name)} — ${escape(unit.description)}</option>`).join("");
  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#123528">
  <link rel="icon" type="image/png" href="/assets/banser-logo.png">
  <title>Pendaftaran Diklat | SIM BANSER JATIM</title>
  <style>
    :root{font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:#1d2a38;background:#f8f7f2;font-synthesis:none}
    *{box-sizing:border-box}
    [hidden]{display:none!important}
    body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 85% 10%,#f2cd6230,transparent 30rem),#f5f6f2}
    header{padding:1rem max(1.25rem,calc((100vw - 1120px)/2));background:#123528;color:#fff}
    .brand{display:flex;align-items:center;gap:.8rem;font-size:.95rem;font-weight:900;letter-spacing:.02em}
    .brand img{width:46px;height:46px;padding:3px;border:1px solid #f2cd62;border-radius:14px;background:#fff;object-fit:contain}
    main{display:grid;grid-template-columns:minmax(0,.82fr) minmax(0,1.18fr);gap:clamp(2rem,6vw,5rem);align-items:start;width:min(1120px,calc(100% - 2rem));margin:clamp(2rem,7vh,5rem) auto}
    .intro-panel{position:sticky;top:2rem;padding:2rem 0}
    .eyebrow{display:inline-flex;align-items:center;gap:.5rem;margin:0 0 .85rem;color:#a71f2b;font-size:.72rem;font-weight:900;letter-spacing:.13em;text-transform:uppercase}
    .eyebrow:before{width:1.5rem;height:2px;background:#a71f2b;content:""}
    h1{margin:0 0 1rem;color:#173a2c;font-family:Georgia,"Times New Roman",serif;font-size:clamp(2.5rem,5vw,4.2rem);letter-spacing:-.045em;line-height:1.02}
    .intro{max-width:34rem;margin:0;color:#667079;font-size:1rem;line-height:1.75}
    .steps{display:grid;gap:.9rem;margin-top:2rem}
    .step{display:flex;align-items:flex-start;gap:.8rem;color:#34404d;font-size:.88rem;line-height:1.5}
    .step-number{display:grid;width:1.8rem;height:1.8rem;flex:none;place-items:center;border:1px solid #e7dfcf;border-radius:50%;background:#fff;color:#176b45;font-size:.75rem;font-weight:900}
    .panel{padding:clamp(1.25rem,3vw,2rem);border:1px solid #e7dfcf;border-radius:1.25rem;background:#fff;box-shadow:0 22px 65px #173a2c12}
    .form-heading{margin:0 0 1.4rem;color:#173a2c;font-family:Georgia,serif;font-size:1.45rem}
    .details-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 1rem}
    .field.full{grid-column:1/-1}
    .field{display:flex;flex-direction:column;gap:.45rem;margin-bottom:1.1rem}
    label{color:#173a2c;font-size:.82rem;font-weight:800}
    input,select,textarea{width:100%;min-height:48px;padding:.8rem .9rem;border:1px solid #d6dcd5;border-radius:.7rem;background:#fff;color:#1d2a38;font:inherit;transition:border-color .15s,box-shadow .15s}
    textarea{min-height:96px;resize:vertical}
    input:focus,select:focus,textarea:focus{outline:0;border-color:#176b45;box-shadow:0 0 0 4px #176b4518}
    .hint{color:#667079;font-size:.76rem;line-height:1.5}
    .button{display:inline-flex;width:100%;min-height:50px;justify-content:center;align-items:center;padding:.85rem 1.1rem;border:0;border-radius:.7rem;background:linear-gradient(135deg,#176b45,#123528);color:#fff;font:inherit;font-weight:900;text-decoration:none;cursor:pointer;transition:transform .15s,box-shadow .15s}
    .button:hover{transform:translateY(-1px);box-shadow:0 10px 24px #1235282c}
    .notice{margin:0 0 1rem;padding:1rem;border-radius:.75rem;line-height:1.5}
    .notice.error{border:1px solid #e6b9b9;background:#fff1f1;color:#7e2020}
    .notice.success{border:1px solid #b8d7c8;background:#edf7f1;color:#175d3c}
    .closed{padding:1.25rem;border:1px dashed #d6d1c5;border-radius:.7rem;color:#667079;line-height:1.6}
    .consent{display:flex;align-items:flex-start;gap:.65rem;margin:1.25rem 0;color:#4e5961;font-size:.78rem;line-height:1.55}
    .consent input{width:17px;min-height:17px;flex:none;margin:.1rem 0 0;accent-color:#176b45}
    .special-unit{padding:.9rem;border:1px solid #e7dfcf;border-radius:.8rem;background:#fbfaf6}
    .trap{position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden}
    footer{grid-column:1/-1;margin-top:-1rem;text-align:center}
    footer a{color:#a71f2b;font-size:.85rem;font-weight:800;text-decoration:none}
    @media(max-width:800px){main{grid-template-columns:1fr;gap:1.25rem;margin:2rem auto}.intro-panel{position:static;padding:0}.steps{grid-template-columns:repeat(3,minmax(0,1fr));gap:.6rem;margin-top:1.25rem}.step{font-size:.76rem}.step-number{width:1.6rem;height:1.6rem}}
    @media(max-width:520px){header{padding:.8rem 1rem}main{width:calc(100% - 1.25rem);margin:1.5rem auto}.steps{grid-template-columns:1fr}.step{font-size:.83rem}.panel{padding:1.15rem;border-radius:1rem}.details-grid{grid-template-columns:1fr}.field.full{grid-column:auto}footer{margin-top:0}}
  </style>
</head>
<body>
  <header><a class="brand" href="/" style="color:inherit;text-decoration:none"><img src="/assets/banser-logo.png" alt=""> SIM BANSER JATIM</a></header>
  <main>
    <section class="intro-panel" aria-labelledby="registration-title">
    <p class="eyebrow">Portal peserta</p>
    <h1 id="registration-title">Pendaftaran Diklat</h1>
    <p class="intro">Pilih kegiatan yang tersedia dan isi data diri dengan benar. Pendaftaran akan masuk ke proses screening administrasi oleh panitia; presensi baru tersedia setelah dinyatakan lolos.</p>
    <div class="steps" aria-label="Tahapan pendaftaran">
      <div class="step"><span class="step-number">1</span><span>Isi identitas dan pilih diklat.</span></div>
      <div class="step"><span class="step-number">2</span><span>Panitia memeriksa administrasi.</span></div>
      <div class="step"><span class="step-number">3</span><span>Presensi dilakukan saat kegiatan berlangsung dan menjadi dasar kelulusan: 10 poin per materi, 22 materi (220 poin = 100%).</span></div>
    </div>
    </section>
    <section class="form-column" aria-label="Formulir pendaftaran">
    ${success ? `<div class="notice success" role="status"><strong>Pendaftaran berhasil dikirim.</strong><br>Panitia akan memeriksa data administrasi Anda. Status awal pendaftaran adalah menunggu screening.</div>` : ""}
    ${error ? `<div class="notice error" role="alert">${escape(error)}</div>` : ""}
    ${trainings.length ? `<form class="panel" method="post" action="/pendaftaran">
      <h2 class="form-heading">Data pendaftaran</h2>
      <div class="field"><label for="training_id">Kegiatan diklat *</label><select id="training_id" name="training_id" required>${options}</select>${selected ? `<span class="hint">${escape(selected.location || "Lokasi akan diinformasikan panitia")} · ${escape(selected.starts_on)} – ${escape(selected.ends_on)}</span>` : ""}</div>
      <div class="details-grid">
        <div class="field"><label for="full_name">Nama lengkap *</label><input id="full_name" name="full_name" maxlength="160" autocomplete="name" required></div>
        <div class="field"><label for="delegation">Utusan *</label><input id="delegation" name="delegation" maxlength="160" required></div>
        <div class="field"><label for="whatsapp">Nomor WhatsApp *</label><input id="whatsapp" name="whatsapp" type="tel" inputmode="tel" maxlength="24" autocomplete="tel" placeholder="08xxxxxxxxxx" required></div>
        <div class="field"><label for="birth_place">Tempat lahir *</label><input id="birth_place" name="birth_place" maxlength="100" required></div>
        <div class="field"><label for="birth_date">Tanggal lahir *</label><input id="birth_date" name="birth_date" type="date" autocomplete="bday" required></div>
        <div class="field"><label for="national_id">NIK *</label><input id="national_id" name="national_id" type="text" inputmode="numeric" pattern="[0-9]{16}" minlength="16" maxlength="16" autocomplete="off" required><span class="hint">Masukkan 16 digit NIK.</span></div>
        <div class="field"><label for="district">Kabupaten / kota *</label><input id="district" name="district" maxlength="120" autocomplete="address-level2" required></div>
        <div class="field full"><label for="address">Alamat lengkap *</label><textarea id="address" name="address" maxlength="500" autocomplete="street-address" required></textarea></div>
        <div class="field"><label for="education">Pendidikan terakhir *</label><input id="education" name="education" maxlength="120" required></div>
        <div class="field"><label for="occupation">Pekerjaan *</label><input id="occupation" name="occupation" maxlength="120" required></div>
        <div class="field special-unit full" id="special-unit-field" hidden><label for="special_unit_code">Satuan Khusus *</label><select id="special_unit_code" name="special_unit_code"><option value="">Pilih Satuan Khusus</option>${specialUnitOptions}</select><span class="hint">Pilih satuan khusus yang menjadi tujuan DIKLATSUS.</span></div>
      </div>
      <div class="trap" aria-hidden="true"><label for="website">Biarkan kosong</label><input id="website" name="website" tabindex="-1" autocomplete="off"></div>
      <label class="consent"><input type="checkbox" name="consent" required><span>Saya menyatakan data yang dikirim benar dan menyetujui penggunaan NIK serta data pribadi ini hanya untuk administrasi pendaftaran diklat oleh panitia.</span></label>
      <button class="button" type="submit">Kirim pendaftaran</button>
    </form>` : `<div class="closed">Belum ada kegiatan yang membuka pendaftaran. Silakan kembali lagi setelah agenda diklat diumumkan.</div>`}
    </section>
    <footer><a href="/">← Kembali ke profil BANSER JATIM</a></footer>
  </main>
  <script>
    (() => {
      const activity = document.getElementById("training_id");
      const unitField = document.getElementById("special-unit-field");
      const unitSelect = document.getElementById("special_unit_code");
      if (!activity || !unitField || !unitSelect) return;
      function updateSpecialUnit() {
        const selected = activity.options[activity.selectedIndex];
        const isDiklatsus = selected && selected.dataset.programCode === "diklatsus";
        unitField.hidden = !isDiklatsus;
        unitSelect.required = Boolean(isDiklatsus);
        if (!isDiklatsus) unitSelect.value = "";
      }
      activity.addEventListener("change", updateSpecialUnit);
      updateSpecialUnit();
    })();
  </script>
</body>
</html>`;
}

async function submitRegistration(request, env) {
  const form = await request.formData();
  const trainingId = Number(form.get("training_id"));
  const fullName = String(form.get("full_name") || "").trim();
  const delegation = String(form.get("delegation") || "").trim();
  const whatsapp = String(form.get("whatsapp") || "").trim();
  const district = String(form.get("district") || "").trim();
  const birthPlace = String(form.get("birth_place") || "").trim();
  const birthDate = String(form.get("birth_date") || "").trim();
  const nationalId = String(form.get("national_id") || "").trim();
  const address = String(form.get("address") || "").trim();
  const education = String(form.get("education") || "").trim();
  const occupation = String(form.get("occupation") || "").trim();
  const specialUnitCode = String(form.get("special_unit_code") || "").trim();
  const website = String(form.get("website") || "");
  const honeypotPath = "/pendaftaran?error=Formulir%20tidak%20dapat%20diproses.";
  const whatsappDigits = whatsapp.replace(/\D/g, "");
  if (website || form.get("consent") !== "on" || !Number.isSafeInteger(trainingId) || trainingId < 1 ||
    !fullName || !delegation || !whatsapp || !birthPlace || !validateDate(birthDate) ||
    !/^\d{16}$/.test(nationalId) || !address || !district || !education || !occupation ||
    fullName.length > 160 || delegation.length > 160 || !/^\+?[0-9][0-9 -]{7,19}$/.test(whatsapp) ||
    whatsappDigits.length < 9 || whatsappDigits.length > 15 ||
    district.length > 120 || birthPlace.length > 100 || birthDate > jakartaDate() ||
    address.length > 500 || education.length > 120 || occupation.length > 120) {
    return redirectAfterPost(request, honeypotPath);
  }

  const training = await env.DB.prepare(
    "SELECT e.id, e.starts_on, e.program_code FROM training_events e WHERE e.id = ?"
  ).bind(trainingId).first();
  if (!training || !validateDate(training.starts_on) || training.starts_on < jakartaDate()) {
    return redirectAfterPost(request, "/pendaftaran?error=Pendaftaran%20untuk%20kegiatan%20ini%20sudah%20ditutup.");
  }
  let specialUnit = null;
  if (training.program_code === "diklatsus") {
    if (!specialUnitCode) return redirectAfterPost(request, "/pendaftaran?error=Pilih%20Satuan%20Khusus%20untuk%20pendaftaran%20DIKLATSUS.");
    specialUnit = await env.DB.prepare(
      "SELECT code FROM special_units WHERE code = ? AND training_program = 'DIKLATSUS'"
    ).bind(specialUnitCode).first();
    if (!specialUnit) return redirectAfterPost(request, "/pendaftaran?error=Satuan%20Khusus%20tidak%20valid.");
  } else if (specialUnitCode) {
    return redirectAfterPost(request, "/pendaftaran?error=Satuan%20Khusus%20hanya%20dipilih%20untuk%20DIKLATSUS.");
  }

  const duplicateNationalId = await env.DB.prepare(
    "SELECT id FROM training_participants WHERE training_id = ? AND national_id = ?"
  ).bind(trainingId, nationalId).first();
  if (duplicateNationalId) return redirectAfterPost(request, "/pendaftaran?error=NIK%20sudah%20terdaftar%20pada%20kegiatan%20ini.");

  const member = await env.DB.prepare(
    "SELECT id, full_name FROM members WHERE LOWER(TRIM(full_name)) = LOWER(?) AND LOWER(TRIM(district)) = LOWER(?) ORDER BY id LIMIT 1"
  ).bind(fullName, district).first();
  let memberId = member?.id;
  if (!memberId) {
    await env.DB.prepare(
      "INSERT INTO members (full_name, district, created_at) VALUES (?, ?, ?)"
    ).bind(fullName, district, new Date().toISOString()).run();
    const savedMember = await env.DB.prepare(
      "SELECT id, full_name FROM members WHERE LOWER(TRIM(full_name)) = LOWER(?) AND LOWER(TRIM(district)) = LOWER(?) ORDER BY id LIMIT 1"
    ).bind(fullName, district).first();
    if (!savedMember || savedMember.full_name.trim().toLocaleLowerCase() !== fullName.toLocaleLowerCase()) {
      return redirectAfterPost(request, "/pendaftaran?error=Data%20anggota%20belum%20dapat%20diproses.%20Hubungi%20panitia.");
    }
    memberId = savedMember.id;
  }

  const existing = await env.DB.prepare(
    "SELECT id FROM training_participants WHERE training_id = ? AND member_id = ?"
  ).bind(trainingId, memberId).first();
  if (existing) return redirectAfterPost(request, "/pendaftaran?error=Anda%20sudah%20terdaftar%20pada%20kegiatan%20ini.");
  const inserted = await env.DB.prepare(
    "INSERT OR IGNORE INTO training_participants (training_id, member_id, screening_status, created_at, special_unit_code, delegation, whatsapp, birth_place, birth_date, national_id, address, education, occupation) VALUES (?, ?, 'menunggu', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  ).bind(
    trainingId,
    memberId,
    new Date().toISOString(),
    specialUnit?.code || null,
    delegation,
    whatsapp,
    birthPlace,
    birthDate,
    nationalId,
    address,
    education,
    occupation,
  ).run();
  if (inserted.meta.changes === 0) return redirectAfterPost(request, "/pendaftaran?error=Data%20pendaftaran%20ini%20sudah%20tercatat.");
  return redirectAfterPost(request, "/pendaftaran?submitted=1");
}

export async function onRequest({ request, env }) {
  if (!env.DB) return new Response("Konfigurasi Cloudflare belum lengkap.", { status: 500 });
  if (request.method === "POST") return submitRegistration(request, env);
  if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, POST" } });

  const [{ results: trainings }, { results: specialUnits }] = await Promise.all([
    env.DB.prepare(
      "SELECT e.id, e.name, e.cohort_number, e.location, e.starts_on, e.ends_on, e.program_code, p.name AS program_name FROM training_events e JOIN training_programs p ON p.code = e.program_code WHERE e.starts_on >= ? ORDER BY e.starts_on, e.id"
    ).bind(jakartaDate()).all(),
    env.DB.prepare("SELECT code, name, description FROM special_units WHERE training_program = 'DIKLATSUS' ORDER BY sort_order").all(),
  ]);
  const url = new URL(request.url);
  const requestedTraining = url.searchParams.get("training_id") || "";
  const selectedId = trainings.some((training) => String(training.id) === requestedTraining) ? requestedTraining : "";
  return htmlResponse(pageContent(trainings, specialUnits, selectedId, url));
}
