(() => {
  const indbyggede = new Set(Object.keys(recipes));
  let egne = {};
  try { egne = JSON.parse(localStorage.getItem("paynes-retter")) || {}; } catch (e) {}

  const felt = document.createElement("textarea");
  felt.rows = 5;
  felt.placeholder = "Ingredienser til 3 voksne, én pr. linje:\nKylling 600 g\nRis 300 g\nLøg 2 stk";
  felt.style.cssText = "width:100%;margin-top:8px;padding:10px;font:inherit;border:1px solid #ccc;border-radius:8px";
  document.getElementById("newMeal").after(felt);

  // "Kylling 0,6 kg" -> ["Kylling", 600, "g"]
  function laes(linje) {
    const m = linje.trim().match(/^(.+?)\s+(\d+(?:[.,]\d+)?)\s*(g|kg|ml|dl|l|stk|spsk|dåser|dåse|glas|pakker|pakke|bundt|flaske)?$/i);
    if (!m) return null;
    const navn = m[1][0].toUpperCase() + m[1].slice(1);
    let antal = parseFloat(m[2].replace(",", "."));
    let enhed = (m[3] || "stk").toLowerCase();
    if (enhed === "kg") { antal *= 1000; enhed = "g"; }
    if (enhed === "l") { antal *= 10; enhed = "dl"; }
    if (enhed === "ml") { antal /= 100; enhed = "dl"; }
    if (enhed === "dåse") enhed = "dåser";
    if (enhed === "pakker") enhed = "pakke";
    return [navn, antal, enhed];
  }

  // Holder opskrifterne i takt med listen over egne retter
  function synk() {
    Object.keys(recipes).forEach(n => { if (!indbyggede.has(n)) delete recipes[n]; });
    custom.forEach(n => { if (egne[n] && !indbyggede.has(n)) recipes[n] = egne[n]; });
  }
  const gammelRender = render;

  // Viser under hver dag, hvor meget der skal bruges
  function visDage() {
    document.querySelectorAll("#days .day").forEach((dag, i) => {
      const ret = Object.keys(recipes)
        .find(r => r.toLowerCase() === week[i].trim().toLowerCase());
      if (!ret) return;
      const faktor = i < 4 ? 1 : 5 / 3;
      const boks = document.createElement("details");
      boks.className = "small";
      boks.innerHTML = "<summary>Ingredienser og mængder</summary>" +
        recipes[ret].map(([navn, antal, enhed]) =>
          `${escapeHtml(navn)}: ${(Math.round(antal * faktor * 10) / 10).toLocaleString("da-DK")} ${enhed}`
        ).join("<br>");
      dag.append(boks);
    });
  }
  render = function () { synk(); gammelRender(); visDage(); };

  addMeal = function () {
    const el = document.getElementById("newMeal");
    const navn = el.value.trim();
    if (!navn) return alert("Skriv navnet på retten.");
    if ([...indbyggede].some(n => n.toLowerCase() === navn.toLowerCase())) {
      return alert("Den ret findes allerede. Vælg et andet navn.");
    }
    const linjer = felt.value.split("\n").filter(l => l.trim());
    const forkert = linjer.filter(l => !laes(l));
    if (!linjer.length || forkert.length) {
      return alert("Skriv hver ingrediens som: navn mængde enhed, f.eks. Ris 300 g" +
        (forkert.length ? "\n\nTjek: " + forkert.join(", ") : ""));
    }
    egne[navn] = linjer.map(laes);
    localStorage.setItem("paynes-retter", JSON.stringify(egne));
    if (!custom.includes(navn)) custom.push(navn);
    el.value = "";
    felt.value = "";
    save();
    alert("Retten er gemt.");
  };

  // Egne ingredienser uden fast pris må ikke tælle som manuelt tilføjede varer
  isManual = x => x.manual || (x.price === 0 && !x.name.includes(" – "));

  newWeek = function () {
    if (!confirm("Vil du lave en ny madplan for næste uge?")) return;
    synk();
    const valg = Object.keys(recipes).filter(r => !week.includes(r));
    valg.sort(() => Math.random() - 0.5);
    week = [valg[0], "Rester fra mandag + grøntsager", valg[1],
      "Rester fra onsdag + salat", valg[2], valg[3], valg[4]];
    items = items.filter(x => isManual(x) && !x.done);
    save();
    alert("Din nye madplan er klar!");
  };

  render();
})();
