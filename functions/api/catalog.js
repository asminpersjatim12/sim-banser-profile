export async function onRequest({ request, env }) {
  if (request.method !== "GET") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: { Allow: "GET" },
    });
  }
  if (!env.DB) return new Response("Konfigurasi Cloudflare belum lengkap.", { status: 500 });

  const [{ results: programs }, { results: specialUnits }] = await Promise.all([
    env.DB.prepare(
      "SELECT code, name, description, logo_path, tag_primary, tag_secondary FROM training_programs ORDER BY sort_order"
    ).all(),
    env.DB.prepare(
      "SELECT code, name, description, training_program, logo_path FROM special_units ORDER BY sort_order"
    ).all(),
  ]);
  return new Response(JSON.stringify({ programs, specialUnits }), {
    headers: {
      "Content-Type": "application/json;charset=UTF-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
