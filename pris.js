(() => {
  const butikker = { rema1000: "Rema 1000", netto: "Netto", bilka: "Bilka", lidl: "Lidl", lovbjerg: "Løvbjerg" };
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

  const enheder = { g: ["g", 1], kg: ["g", 1000], ml: ["ml", 1], cl: ["ml", 10],
    dl: ["ml", 100], l: ["ml", 1000], liter: ["ml", 1000], spsk: ["ml", 15], stk: ["stk", 1] };

  function maal(tekst) {
    const m = String(tekst).toLowerCase().replace(/\.(?=\d{3}(?!\d))/g, "")
      .match(/(?:(\d+)\s*[x×]\s*)?(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|dl|liter|l|spsk|stk)(?![a-zæøå])/);
    if (!m) return null;
    const [enhed, faktor] = enheder[m[3]];
    return { enhed, antal: (m[1] || 1) * parseFloat(m[2].replace(",", ".")) * faktor };
  }

  // Antal pakker, der skal til. sikker = false betyder, at mængden ikke kunne sammenlignes
  function pakker(vare, fund) {
    const behov = vare.name.split(" – ")[1];
    if (!behov) return { antal: 1, sikker: true };
    const stykvis = behov.match(/^(\d+) (dåser|glas|pakke|bundt|flaske)/);
    if (stykvis) return { antal: Number(stykvis[1]), sikker: true };
    const skal = maal(behov);
    const har = maal(fund.maengde) || maal(fund.navn);
    if (skal && har && skal.enhed === har.enhed) {
      return { antal: Math.ceil(skal.antal / har.antal), sikker: true };
    }
    return { antal: 1, sikker: false };
  }

  // Billigste køb i hver butik for den mængde, der skal bruges
  function bud(vare) {
    const v = priser[vareNavn(vare)];
    if (!v) return [];
    return Object.entries(butikker)
      .filter(([k]) => v[k] && v[k].length)
      .map(([k, butik]) => v[k]
        .map(f => {
          const p = pakker(vare, f);
          return { butik, ...f, ...p, ialt: p.antal * f.pris };
        })
        .sort((a, b) => b.sikker - a.sikker || a.ialt - b.ialt)[0])
     .sort((a, b) => a.ialt - b.ialt);
  }

  function tekst(alle, valg, iButik) {
    if (!alle.length) return "Ingen pris fundet";
    const b = alle[0];
    const titel = !valg ? "Billigst: " + b.butik
      : iButik ? b.butik
      : `Ikke fundet i ${valg}, regnet fra ${b.butik}`;
    return `<b>${titel}, ${b.antal} × ${kr(b.pris)} = ${kr(b.ialt)}</b><br>` +
      `${escapeHtml(b.navn)} ${escapeHtml(b.maengde)}` +
      (b.sikker ? "" : "<br>Tjek mængden: regnet som 1 pakke") +
      (alle.length > 1 ? "<br>" + alle.slice(1).map(x => `${x.butik}: ${kr(x.ialt)}`).join(" · ") : "");
  }

  // Viser billigste butik under hver vare og regner totalen ud fra de fundne priser
  const vaelger = document.getElementById("store");
  vaelger.innerHTML = '<option value="">Billigste butik pr. vare</option>' +
    Object.values(butikker).map(b => `<option value="${b}">Alt i ${b}</option>`).join("");
  vaelger.value = localStorage.getItem("paynes-butik") || "";
  vaelger.hidden = false;
  vaelger.onchange = () => {
    localStorage.setItem("paynes-butik", vaelger.value);
    render();
  };

  function vis() {
    const valg = vaelger.value;
    let billigstIalt = 0, mangler = 0;
    let total = 0, skoen = 0, uden = 0, fundet = 0;
    const raekker = liste.querySelectorAll(".check");
    items.forEach((vare, i) => {
      const alle = bud(vare);
      // Flyt den valgte butik forrest. Mangler varen dér, bruges den billigste
      const billigste = alle[0];
      const j = alle.findIndex(b => b.butik === valg);
      if (j > 0) alle.unshift(...alle.splice(j, 1));
      const iButik = !valg || (alle.length && alle[0].butik === valg);
      if (!iButik) mangler++;
      billigstIalt += billigste ? billigste.ialt : (vare.price || 0) * 100;
      if (alle.length) {
        fundet++;
        total += alle[0].ialt;
        raekker[i].querySelector(".price").textContent = kr(alle[0].ialt);
      } else if (vare.price) {
        skoen++;
        total += vare.price * 100;
      } else {
        uden++;
      }
      if (priser[vareNavn(vare)]) {
        const linje = document.createElement("div");
        linje.className = "small";
        linje.innerHTML = tekst(alle, valg, iButik);
        raekker[i].append(linje);
      }
    });
    if (!fundet) { status.textContent = ""; return; }

    const saet = (id, t) => document.getElementById(id).textContent = t;
    saet("total", kr(total));
    saet("shopTotal", kr(total));
    document.getElementById("bar").style.width = Math.min(100, total / 1000) + "%";
    saet("budgetText", total <= 100000
      ? "Du har " + kr(100000 - total) + " tilbage."
      : "Du overskrider budgettet med " + kr(total - 100000) + ".");
    status.textContent = `Totalen: ${fundet} varer med fundne priser, ` +
      `${skoen} med skønspris og ${uden} uden pris.`;
    if (valg) {
      const forskel = total - billigstIalt;
      status.textContent += ` ${mangler} varer er ikke fundet i ${valg}. ` +
        (forskel > 0 ? `Det koster ${kr(forskel)} mere end billigste pris pr. vare.`
          : "Samme pris som billigste pris pr. vare.");
    }
  }
  const gammelRender = render;
  render = function () { gammelRender(); vis(); };

  const DOEGN = 24 * 60 * 60 * 1000;
  let tider = {};
  try { tider = JSON.parse(localStorage.getItem("paynes-pristid")) || {}; } catch (e) {}

  knap.onclick = async () => {
    const alle = [...new Set(items.filter(x => !x.done).map(vareNavn))];
    if (!alle.length) return alert("Der er ingen varer at søge på.");

    // Søg kun efter varer, vi ikke har hentet det seneste døgn
    const navne = alle.filter(n => !priser[n] || !(Date.now() - tider[n] < DOEGN));
    if (!navne.length) {
      render();
      status.textContent += " Priserne er under et døgn gamle, så der er ikke brugt nye kald.";
      return;
    }

    let kode = localStorage.getItem("paynes-kode") || prompt("Familiekode:");
    if (!kode) return;

    knap.disabled = true;
    status.textContent = "Søger...";
    try {
      // Små portioner, så det hentede gemmes, selv om kvoten løber tør undervejs
      for (let i = 0; i < navne.length; i += 5) {
        const q = new URLSearchParams();
        navne.slice(i, i + 5).forEach(n => q.append("q", n));
        const svar = await fetch("/api/prej/search?" + q, { headers: { "X-Kode": kode } });
        const data = await svar.json().catch(() => {
          throw new Error("Serveren svarede " + svar.status + " på " + location.host);
        });
        if (svar.status === 401) localStorage.removeItem("paynes-kode");
        if (!svar.ok) throw new Error(data.error);
        localStorage.setItem("paynes-kode", kode);
        data.varer.forEach(v => {
          priser[v.term] = v.butikker;
          tider[v.term] = Date.now();
        });
        localStorage.setItem("paynes-priser", JSON.stringify(priser));
        localStorage.setItem("paynes-pristid", JSON.stringify(tider));
      }
      render();
    } catch (e) {
      render();
      status.textContent = "Fejl: " + e.message;
    }
    knap.disabled = false;
  };
  render();
})();
