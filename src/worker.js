const json = (x, status = 200) =>
  Response.json(x, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
    },
  });
export default {
  async fetch(req, env) {
    const path = new URL(req.url).pathname;
    try {
      if (req.method === "GET") {
        if (path === "/api/health") {
          const db = await env.DB.prepare(
            "SELECT count(*) AS count FROM traces",
          ).first();
          return json({ status: "ok", version, db: "ready", runs: db.count });
        }
        if (path === "/api/metrics") {
          const { results } = await env.DB.prepare(
            "SELECT id,at,model,duration FROM traces ORDER BY id DESC LIMIT 100",
          ).all();
          const ms = results.map((r) => r.duration).sort((a, b) => a - b);
          return json({
            version,
            samples: ms.length,
            percentiles: [0.5, 0.95, 0.99].map(
              (p) => ms[Math.ceil(ms.length * p) - 1] ?? null,
            ),
            recent: results.slice(0, 8),
          });
        }
        if (path === "/api/benchmark") return json(benchmark);
        if (path === "/")
          return new Response(html, {
            headers: {
              "Content-Type": "text/html;charset=utf-8",
              "X-Content-Type-Options": "nosniff",
              "Referrer-Policy": "no-referrer",
            },
          });
        return new Response("Not found", { status: 404 });
      }
      if (path !== "/api/plan" || req.method !== "POST")
        return json({ error: "Yöntem geçersiz." }, 405);
      if (!req.headers.get("content-type")?.startsWith("application/json"))
        return json({ error: "JSON bekleniyor." }, 415);
      if (+req.headers.get("content-length") > 90000)
        return json({ error: "Dosya çok büyük." }, 413);
      let body = "";
      for await (const chunk of req.body ?? []) {
        body += new TextDecoder().decode(chunk, { stream: true });
        if (body.length > 90000)
          return json({ error: "Dosya çok büyük." }, 413);
      }
      const input = JSON.parse(body);
      if (
        !input ||
        typeof input !== "object" ||
        Array.isArray(input) ||
        Object.keys(input).some(
          (k) =>
            !["stock", "week", "minimum", "transfer", "budget"].includes(k),
        )
      )
        return json({ error: "Geçersiz alan." }, 400);
      const start = Date.now(),
        result = solve(trees, input);
      // Include the first database round trip in this server-side elapsed time.
      await env.DB.prepare("SELECT 1").first();
      const ms = Date.now() - start;
      const [trace] = await env.DB.batch([
        env.DB.prepare(
          "INSERT INTO traces(at,model,duration,units,gap) VALUES(?,?,?,?,?)",
        ).bind(start, version, ms, result.plan.sent, result.plan.missing),
        env.DB.prepare(
          "DELETE FROM traces WHERE id < (SELECT MAX(id) FROM traces)-999",
        ).bind(),
      ]);
      return json({ ...result, trace: trace.meta.last_row_id, ms });
    } catch (e) {
      if (e instanceof RangeError || e instanceof SyntaxError)
        return json(
          { error: e instanceof RangeError ? e.message : "Geçersiz JSON." },
          400,
        );
      return json({ error: "Servis geçici olarak kullanılamıyor." }, 503);
    }
  },
};
