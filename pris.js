(() => {
  const butikker = { rema1000: "Rema 1000", netto: "Netto", bilka: "Bilka" };
  const liste = document.getElementById("shopping");
  const knap = document.createElement("button");
  knap.textContent = "Find billigste priser";
  const resultat = document.createElement("div");
  liste.after(knap, resultat);

  knap.onclick = async () => {
    const navne = [...new Set(items.filter(x => !x.done)
      .map(x => x.name.split(" – ")[0].trim()))];
    if (!navne.length) return alert("Der er ingen varer at søge på.");

    let kode = localStorage.getItem("paynes-kode") || prompt("Familiekode:");
    if (!kode) return;

    knap.disabled = true;
    resultat.textContent = "Søger...";
    try {
      const varer = [];
      for (let i = 0; i < navne.length; i += 20) {
        const q = new URLSearchParams();
        navne.slice(i, i + 20).forEach(n => q.append("q", n));
        const svar = await fetch("/api/prej/search?" + q, { headers: { "X-Kode": kode } });
        const data = await svar.json();
        if (svar.status === 401) localStorage.removeItem("paynes-kode");
        if (!svar.ok) throw new Error(data.error);
        localStorage.setItem("paynes-kode", kode);
        varer.push(...data.varer);
      }
      const billigst = v => {
        const bud = Object.entries(butikker)
          .filter(([k]) => v.butikker[k].length)
          .map(([k, navn]) => ({ navn, pris: v.butikker[k][0].pris }));
        if (!bud.length) return "Ingen pris fundet";
        const min = Math.min(...bud.map(b => b.pris));
        return "Billigst: " + bud.filter(b => b.pris === min).map(b => b.navn).join(" og ") +
          " (" + (min / 100).toFixed(2).replace(".", ",") + " kr.)";
      };
      resultat.innerHTML = varer.map(v => `<div class="check"><strong>${escapeHtml(v.term)}</strong>` +
        `<div class="price">${billigst(v)}</div>` +
        Object.entries(butikker).map(([k, navn]) => {
          const fund = v.butikker[k].map(f =>
            `${escapeHtml(f.navn)} ${escapeHtml(f.maengde)}: ${(f.pris / 100).toFixed(2).replace(".", ",")} kr.`);
          return `<div class="small"><b>${navn}</b><br>${fund.join("<br>") || "Intet match"}</div>`;
        }).join("") + "</div>").join("");
    } catch (e) {
      resultat.textContent = "Fejl: " + e.message;
    }
    knap.disabled = false;
  };
})();
