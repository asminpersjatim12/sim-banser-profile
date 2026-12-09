function jakartaDate() {
  const dateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(dateParts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export async function onRequest({ request, env }) {
  if (request.method !== "GET") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: { Allow: "GET" },
    });
  }
  if (!env.DB) return new Response("Konfigurasi Cloudflare belum lengkap.", { status: 500 });

  const { results } = await env.DB.prepare(
    "SELECT CASE WHEN e.cohort_number IS NOT NULL THEN p.name || ' Angkatan ke-' || e.cohort_number ELSE e.name END AS name, e.cohort_number, e.location, e.starts_on, e.ends_on, p.name AS program_name FROM training_events e JOIN training_programs p ON p.code = e.program_code WHERE e.starts_on >= ? ORDER BY e.starts_on, e.id LIMIT 10"
  ).bind(jakartaDate()).all();
  return new Response(JSON.stringify({ events: results }), {
    headers: {
      "Content-Type": "application/json;charset=UTF-8",
      "Cache-Control": "public, max-age=60",
    },
  });
}
