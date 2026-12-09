import { escape, htmlResponse, redirectAfterPost, validateDate } from "./lib/admin-page.js";
import { indonesiaKabupatenKota } from "./lib/indonesia-regions.js";

const eastJavaSatkorcab = [
  ["SATKORCAB Kota Surabaya", "XII-01"], ["SATKORCAB Kabupaten Sidoarjo", "XII-02"],
  ["SATKORCAB Kabupaten Gresik", "XII-03"], ["SATKORCAB Kota Mojokerto", "XII-04"],
  ["SATKORCAB Kabupaten Mojokerto", "XII-05"], ["SATKORCAB Kabupaten Jombang", "XII-06"],
  ["SATKORCAB Kota Pasuruan", "XII-07"], ["SATKORCAB Kabupaten Pasuruan", "XII-08"],
  ["SATKORCAB Kota Malang", "XII-09"], ["SATKORCAB Kabupaten Malang", "XII-10"],
  ["SATKORCAB Kabupaten Blitar", "XII-11"], ["SATKORCAB Kota Blitar", "XII-12"],
  ["SATKORCAB Kabupaten Lumajang", "XII-13"], ["SATKORCAB Kabupaten Jember", "XII-14"],
  ["SATKORCAB Kabupaten Bondowoso", "XII-15"], ["SATKORCAB Kabupaten Situbondo", "XII-16"],
  ["SATKORCAB Kota Probolinggo", "XII-17"], ["SATKORCAB Kabupaten Probolinggo", "XII-18"],
  ["SATKORCAB Kabupaten Banyuwangi", "XII-19"], ["SATKORCAB Kota Kediri", "XII-20"],
  ["SATKORCAB Kabupaten Kediri", "XII-21"], ["SATKORCAB Kabupaten Tulungagung", "XII-22"],
  ["SATKORCAB Kabupaten Trenggalek", "XII-23"], ["SATKORCAB Kabupaten Sampang", "XII-24"],
  ["SATKORCAB Kabupaten Nganjuk", "XII-25"], ["SATKORCAB Kota Madiun", "XII-26"],
  ["SATKORCAB Kabupaten Madiun", "XII-27"], ["SATKORCAB Kabupaten Magetan", "XII-28"],
  ["SATKORCAB Kabupaten Ngawi", "XII-29"], ["SATKORCAB Kabupaten Pacitan", "XII-30"],
  ["SATKORCAB Kabupaten Ponorogo", "XII-31"], ["SATKORCAB Kabupaten Bojonegoro", "XII-32"],
  ["SATKORCAB Kabupaten Pamekasan", "XII-33"], ["SATKORCAB Kabupaten Lamongan", "XII-34"],
  ["SATKORCAB Kabupaten Tuban", "XII-35"], ["SATKORCAB Kabupaten Sumenep", "XII-36"],
  ["SATKORCAB Kabupaten Bangkalan", "XII-37"], ["SATKORCAB Kota Batu", "XII-38"],
  ["SATKORCAB Bawean", "XII-39"], ["SATKORCAB Kraksaan", "XII-40"],
  ["SATKORCAB Bangil", "XII-41"], ["SATKORCAB Kencong", "XII-42"],
];

const otherProvinceSatkorwil = [
  ["SATKORWIL Provinsi Aceh", "I"], ["SATKORWIL Provinsi Sumatera Utara", "II"],
  ["SATKORWIL Provinsi Sumatera Barat", "III"], ["SATKORWIL Provinsi Riau", "IV"],
  ["SATKORWIL Provinsi Jambi", "V"], ["SATKORWIL Provinsi Sumatera Selatan", "VI"],
  ["SATKORWIL Provinsi Lampung", "VII"], ["SATKORWIL Provinsi DKI Jakarta", "VIII"],
  ["SATKORWIL Provinsi Jawa Barat", "IX"], ["SATKORWIL Provinsi Jawa Tengah", "X"],
  ["SATKORWIL Daerah Istimewa Yogyakarta", "XI"], ["SATKORWIL Provinsi Jawa Timur", "XII"],
  ["SATKORWIL Provinsi Kalimantan Barat", "XIII"], ["SATKORWIL Provinsi Kalimantan Selatan", "XIV"],
  ["SATKORWIL Provinsi Kalimantan Tengah", "XV"], ["SATKORWIL Provinsi Kalimantan Timur", "XVI"],
  ["SATKORWIL Provinsi Sulawesi Selatan", "XVII"], ["SATKORWIL Provinsi Sulawesi Tenggara", "XVIII"],
  ["SATKORWIL Provinsi Sulawesi Tengah", "XIX"], ["SATKORWIL Provinsi Sulawesi Utara", "XX"],
  ["SATKORWIL Provinsi Bali", "XXI"], ["SATKORWIL Provinsi Nusa Tenggara Barat", "XXII"],
  ["SATKORWIL Provinsi Nusa Tenggara Timur", "XXIII"], ["SATKORWIL Provinsi Maluku", "XXIV"],
  ["SATKORWIL Provinsi Papua", "XXV"], ["SATKORWIL Provinsi Bengkulu", "XXVI"],
  ["SATKORWIL Provinsi Banten", "XXVII"], ["SATKORWIL Provinsi Kepulauan Bangka Belitung", "XXVIII"],
  ["SATKORWIL Provinsi Maluku Utara", "XXIX"], ["SATKORWIL Provinsi Gorontalo", "XXX"],
  ["SATKORWIL Provinsi Kepulauan Riau", "XXXI"], ["SATKORWIL Provinsi Sulawesi Barat", "XXXII"],
  ["SATKORWIL Provinsi Papua Barat", "XXXIII"], ["SATKORWIL Provinsi Kalimantan Utara", "XXXIV"],
];

const allowedDelegations = new Set([
  ...eastJavaSatkorcab.map(([name, code]) => `${name} (${code})`),
  ...otherProvinceSatkorwil.map(([name, code]) => `${name} (${code})`),
]);
const allowedRegionNames = new Set(indonesiaKabupatenKota.map(({ name }) => name));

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
  const regionOptions = `<option value="">Pilih kabupaten / kota</option>${indonesiaKabupatenKota.map(({ name }) => `<option value="${escape(name)}">${escape(name)}</option>`).join("")}`;
  const delegationOptions = `<option value="">Pilih asal utusan</option>
    <optgroup label="42 Satkorcab Jawa Timur">${eastJavaSatkorcab.map(([name, code]) => `<option value="${escape(`${name} (${code})`)}">${escape(name)} — ${escape(code)}</option>`).join("")}</optgroup>
    <optgroup label="Satkorwil Indonesia">${otherProvinceSatkorwil.map(([name, code]) => `<option value="${escape(`${name} (${code})`)}">${escape(name)} — ${escape(code)}</option>`).join("")}</optgroup>`;
  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#123528">
  <link rel="icon" type="image/png" href="/assets/banser-logo.png">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <title>Pendaftaran Diklat | SIM BANSER JATIM</title>
  <style>
    body{background:#f8f9fa}
    .brand-logo{width:44px;height:44px;padding:3px;border:1px solid #f2cd62;border-radius:12px;background:#fff;object-fit:contain}
    .intro-panel{position:sticky;top:2rem}
    .eyebrow{letter-spacing:.14em}
    .hero-title{font-family:Georgia,"Times New Roman",serif}
    .form-card{border:0;border-radius:1rem}
    .special-unit{background:#f8f9fa}
    .trap{position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden}
    @media(max-width:991.98px){.intro-panel{position:static}}
  </style>
</head>
<body>
  <header class="bg-success-subtle border-bottom border-success">
    <nav class="container navbar navbar-expand-lg py-3">
      <a class="navbar-brand d-flex align-items-center gap-2 fw-bold text-success-emphasis" href="/">
        <img class="brand-logo" src="/assets/banser-logo.png" alt="">
        <span>SIM BANSER JATIM</span>
      </a>
    </nav>
  </header>
  <main class="container py-4 py-lg-5">
    <div class="row g-4 g-lg-5 align-items-start">
    <section class="col-lg-5 intro-panel" aria-labelledby="registration-title">
    <p class="eyebrow text-danger fw-bold text-uppercase mb-2">Portal peserta</p>
    <h1 id="registration-title" class="hero-title display-4 fw-bold text-success-emphasis mb-3">Pendaftaran Diklat</h1>
    <p class="lead text-secondary">Pilih kegiatan yang tersedia dan isi data diri dengan benar.</p>
    <div class="alert alert-success border-0 shadow-sm mt-4" role="note">Data pendaftaran akan diperiksa oleh panitia. Pastikan seluruh informasi yang dikirim sudah benar.</div>
    </section>
    <section class="col-lg-7" aria-label="Formulir pendaftaran">
    ${success ? `<div class="alert alert-success" role="status"><strong>Pendaftaran berhasil dikirim.</strong><br>Panitia akan memeriksa data Anda.</div>` : ""}
    ${error ? `<div class="alert alert-danger" role="alert">${escape(error)}</div>` : ""}
    ${trainings.length ? `<form class="card form-card shadow-sm" method="post" action="/pendaftaran">
      <div class="card-body p-4 p-lg-5">
      <h2 class="h4 text-success-emphasis fw-bold mb-4">Data pendaftaran</h2>
      <div class="mb-3"><label class="form-label fw-semibold" for="training_id">Kegiatan diklat *</label><select class="form-select" id="training_id" name="training_id" required>${options}</select>${selected ? `<div class="form-text">${escape(selected.location || "Lokasi akan diinformasikan panitia")} · ${escape(selected.starts_on)} – ${escape(selected.ends_on)}</div>` : ""}</div>
      <div class="row g-3">
        <div class="col-md-6"><label class="form-label fw-semibold" for="full_name">Nama lengkap *</label><input class="form-control" id="full_name" name="full_name" maxlength="160" autocomplete="name" required></div>
        <div class="col-md-6"><label class="form-label fw-semibold" for="delegation">Utusan *</label><select class="form-select" id="delegation" name="delegation" required>${delegationOptions}</select><div class="form-text">Pilih Satkorcab Jawa Timur atau Satkorwil dari provinsi lain.</div></div>
        <div class="col-md-6"><label class="form-label fw-semibold" for="whatsapp">Nomor WhatsApp *</label><input class="form-control" id="whatsapp" name="whatsapp" type="tel" inputmode="tel" maxlength="24" autocomplete="tel" placeholder="08xxxxxxxxxx" required></div>
        <div class="col-md-6"><label class="form-label fw-semibold" for="birth_place">Tempat lahir *</label><select class="form-select" id="birth_place" name="birth_place" required>${regionOptions}</select></div>
        <div class="col-md-6"><label class="form-label fw-semibold" for="birth_date">Tanggal lahir *</label><input class="form-control" id="birth_date" name="birth_date" type="date" autocomplete="bday" required></div>
        <div class="col-md-6"><label class="form-label fw-semibold" for="national_id">NIK *</label><input class="form-control" id="national_id" name="national_id" type="text" inputmode="numeric" pattern="[0-9]{16}" minlength="16" maxlength="16" autocomplete="off" required><div class="form-text">Masukkan 16 digit NIK.</div></div>
        <div class="col-12"><fieldset class="border rounded-3 p-3"><legend class="float-none w-auto px-2 fs-6 fw-semibold mb-0">Kabupaten / kota domisili *</legend><div class="d-flex flex-wrap gap-3 mb-3"><div class="form-check"><input class="form-check-input" type="radio" name="district_mode" id="district_same" value="same" checked><label class="form-check-label" for="district_same">Sesuai tempat lahir</label></div><div class="form-check"><input class="form-check-input" type="radio" name="district_mode" id="district_different" value="different"><label class="form-check-label" for="district_different">Berbeda</label></div></div><select class="form-select" id="district" name="district" required>${regionOptions}</select><div class="form-text" id="district-help">Akan mengikuti tempat lahir.</div></fieldset></div>
        <div class="col-12"><label class="form-label fw-semibold" for="address">Alamat lengkap *</label><textarea class="form-control" id="address" name="address" maxlength="500" autocomplete="street-address" rows="3" required></textarea></div>
        <div class="col-md-6"><label class="form-label fw-semibold" for="education">Pendidikan terakhir *</label><input class="form-control" id="education" name="education" maxlength="120" required></div>
        <div class="col-md-6"><label class="form-label fw-semibold" for="occupation">Pekerjaan *</label><input class="form-control" id="occupation" name="occupation" maxlength="120" required></div>
        <div class="col-12 special-unit" id="special-unit-field" hidden><label class="form-label fw-semibold" for="special_unit_code">Satuan Khusus *</label><select class="form-select" id="special_unit_code" name="special_unit_code"><option value="">Pilih Satuan Khusus</option>${specialUnitOptions}</select><div class="form-text">Pilih satuan khusus tujuan DIKLATSUS.</div></div>
      </div>
      <div class="trap" aria-hidden="true"><label for="website">Biarkan kosong</label><input id="website" name="website" tabindex="-1" autocomplete="off"></div>
      <div class="form-check mt-4 mb-4"><input class="form-check-input" type="checkbox" name="consent" id="consent" required><label class="form-check-label small text-secondary" for="consent">Saya menyatakan data yang dikirim benar dan menyetujui penggunaan data ini untuk administrasi pendaftaran diklat.</label></div>
      <button class="btn btn-success btn-lg w-100" type="submit">Kirim pendaftaran</button>
      </div>
    </form>` : `<div class="alert alert-light border">Belum ada kegiatan yang membuka pendaftaran. Silakan kembali lagi setelah agenda diklat diumumkan.</div>`}
    </section>
    </div>
    <footer class="text-center py-4"><a class="link-danger fw-semibold text-decoration-none" href="/">← Kembali ke profil BANSER JATIM</a></footer>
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
    (() => {
      const birthPlace = document.getElementById("birth_place");
      const district = document.getElementById("district");
      const districtHelp = document.getElementById("district-help");
      const same = document.getElementById("district_same");
      const different = document.getElementById("district_different");
      if (!birthPlace || !district || !same || !different) return;
      function updateDistrict() {
        if (same.checked) {
          district.value = birthPlace.value;
          district.disabled = true;
          districtHelp.textContent = "Akan mengikuti tempat lahir.";
        } else {
          district.disabled = false;
          districtHelp.textContent = "Pilih kabupaten / kota domisili saat ini.";
        }
      }
      birthPlace.addEventListener("change", updateDistrict);
      same.addEventListener("change", updateDistrict);
      different.addEventListener("change", updateDistrict);
      document.querySelector("form").addEventListener("submit", () => {
        if (same.checked) district.disabled = false;
      });
      updateDistrict();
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
  const birthPlace = String(form.get("birth_place") || "").trim();
  const districtMode = String(form.get("district_mode") || "").trim();
  const requestedDistrict = String(form.get("district") || "").trim();
  const district = districtMode === "same" ? birthPlace : requestedDistrict;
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
    !fullName || !allowedDelegations.has(delegation) || !whatsapp || !allowedRegionNames.has(birthPlace) ||
    !["same", "different"].includes(districtMode) || !allowedRegionNames.has(district) || !validateDate(birthDate) ||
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
