const KAEDER = ["rema1000", "netto", "bilka", "lidl", "lovbjerg"];

// Varer, der nævner søgeordet uden at være den vare, vi leder efter
const FRASORTER = /foder|hundemad|kattemad|vådmad|cesar|pedigree|whiskas|sheba|felix|babymad|mdr\b|chips|snack|suppe/;

// Finder de 3 billigste match i hver butik
function vaelg(term, products) {
  const ord = term.toLowerCase().split(/\s+/);
  const ud = Object.fromEntries(KAEDER.map(k => [k, []]));
  for (const p of products) {
    const navn = p.name.toLowerCase().split(/[^a-zæøå0-9]+/);
    if (!ord.every(o => navn.includes(o))) continue;
    const lille = p.name.toLowerCase();
    if (FRASORTER.test(lille)) continue;
    // "Ret med kartofler" og lange ingredienslister er ikke råvaren
    const hoved = lille.split(/ med | m\. /)[0].split(/[^a-zæøå0-9]+/);
    if (!ord.every(o => hoved.includes(o)) || lille.split(", ").length > 2) continue;
    for (const pris of p.prices || []) {
      if (!ud[pris.chain_slug] || typeof pris.price !== "number") continue;
      ud[pris.chain_slug].push({
        navn: p.name,
        maengde: pris.quantity_label || p.quantity_label || "",
        pris: pris.price // i øre
      });
    }
  }
  for (const k of KAEDER) {
    ud[k] = ud[k].sort((a, b) => a.pris - b.pris).slice(0, 15);
  }
  return ud;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/prej/search") return env.ASSETS.fetch(request);

    const fejl = (tekst, status) => Response.json({ error: tekst }, { status });
  const mangler = ["PREJ_API_KEY", "APP_KODE"].filter(n => !env[n]);
if (mangler.length) return fejl("Mangler: " + mangler.join(" og "), 500);
    if (request.headers.get("X-Kode") !== env.APP_KODE) return fejl("Forkert familiekode", 401);

    const terms = url.searchParams.getAll("q");
    if (terms.length < 1 || terms.length > 20) return fejl("Angiv mellem 1 og 20 varer", 400);

    const varer = [];
    for (const term of terms) {
      const api = new URL("https://api.prej.app/v1/products");
      api.searchParams.set("q", term);
      api.searchParams.set("grocery", "1");
      api.searchParams.set("limit", "100");
      const svar = await fetch(api, {
        headers: { Authorization: `Bearer ${env.PREJ_API_KEY}` }
      });
      if (!svar.ok) return fejl("Prej svarede med fejl " + svar.status, 502);
      const data = await svar.json();
      varer.push({ term, butikker: vaelg(term, data.products || []) });
    }
    return Response.json({ varer });
  }
};
