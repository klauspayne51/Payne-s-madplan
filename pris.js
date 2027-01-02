(() => {
  const butikker = { rema1000: "Rema 1000", netto: "Netto", bilka: "Bilka" };
  const liste = document.getElementById("shopping");
  const knap = document.createElement("button");
  knap.textContent = "Find billigste priser";
  const status = document.createElement("p");
  status.className = "small";
  liste.after(knap, status);

  const kr = oere => (oere / 100).toFixed(2).replace(".", ",") + " kr.";
  const vareNavn = x => x.name.split(" – ")[0].trim();
  let priser = {};
  try { priser = JSON.parse(localStorage.getItem("paynes-priser")) || {}; } catch (e) {}

  function tekst(v) {
    const bud = Object.entries(butikker)
      .filter(([k]) => v[k].length)
      .map(([k, butik]) => ({ butik, ...v[k][0] }))
      .sort((a, b) => a.pris - b.pris);
    if (!bud.length) return "Ingen pris fundet";
    const b = bud[0];
    return `<b>Billigst: ${b.butik}, ${kr(b.pris)} pr. pakke</b><br>` +
      `${escapeHtml(b.navn)} ${escapeHtml(b.maengde)}<br>` +
      bud.slice(1).map(x => `${x.butik}: ${kr(x.pris)}`).join(" · ");
  }

  // Viser den billigste butik direkte under hver vare på indkøbslisten
  function vis() {
    liste.querySelectorAll(".check").forEach((raekke, i) => {
      const v = items[i] && priser[vareNavn(items[i])];
      if (!v) return;
      const linje = document.createElement("div");
      linje.className = "small";
      linje.innerHTML = tekst(v);
      raekke.append(linje);
    });
  }
  const gammelRender = render;
  render = function () { gammelRender(); vis(); };

  knap.onclick = async () => {
    const navne = [...new Set(items.filter(x => !x.done).map(vareNavn))];
    if (!navne.length) return alert("Der er ingen varer at søge på.");

    let kode = localStorage.getItem("paynes-kode") || prompt("Familiekode:");
    if (!kode) return;

    knap.disabled = true;
    status.textContent = "Søger...";
    try {
      for (let i = 0; i < navne.length; i += 20) {
        const q = new URLSearchParams();
        navne.slice(i, i + 20).forEach(n => q.append("q", n));
        const svar = await fetch("/api/prej/search?" + q, { headers: { "X-Kode": kode } });
        const data = await svar.json();
        if (svar.status === 401) localStorage.removeItem("paynes-kode");
        if (!svar.ok) throw new Error(data.error);
        localStorage.setItem("paynes-kode", kode);
        data.varer.forEach(v => priser[v.term] = v.butikker);
      }
      localStorage.setItem("paynes-priser", JSON.stringify(priser));
      render();
      status.textContent = "Priserne står nu under hver vare.";
    } catch (e) {
      status.textContent = "Fejl: " + e.message;
    }
    knap.disabled = false;
  };
  render();
})();
