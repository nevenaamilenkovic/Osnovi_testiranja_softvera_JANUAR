"use strict";

const PO_STRANI = 12;
const MAKS_KOLICINA = 10;
const CENA_DOSTAVE = 5.99;
const PRAG_DOSTAVE = 100;
const KUPON = { kod: "RAF10", procenat: 10, minimum: 50 };

const el = (id) => document.getElementById(id);
const dolari = (iznos) => `$${iznos.toFixed(2)}`;
const zaokruzi = (iznos) => Math.round(iznos * 100) / 100;

const skladiste = {
  citaj: (kljuc, podrazumevano) =>
    JSON.parse(localStorage.getItem(kljuc)) ?? podrazumevano,
  pisi: (kljuc, vrednost) =>
    localStorage.setItem(kljuc, JSON.stringify(vrednost)),
};

const sesija = () => skladiste.citaj("sesija", null);
const korpa = () => skladiste.citaj("korpa", []);
const sacuvajKorpu = (stavke) => skladiste.pisi("korpa", stavke);

async function api(putanja, telo) {
  const opcije = telo && {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(telo),
  };
  const odgovor = await fetch(API_URL + putanja, opcije || {});
  const podaci = await odgovor.json();
  if (!odgovor.ok) {
    const greska = new Error(podaci.message);
    greska.status = odgovor.status;
    throw greska;
  }
  return podaci;
}

function zahtevajPrijavu() {
  if (!sesija()) {
    location.replace("index.html");
    return false;
  }
  return true;
}

function osveziNavigaciju() {
  const korisnik = sesija();
  el("pozdrav").textContent = korisnik ? `Zdravo, ${korisnik.ime}` : "";
  el("broj-artikala").textContent = korpa().length;
}

function pokreniNavigaciju() {
  osveziNavigaciju();
  el("odjava").addEventListener("click", () => {
    localStorage.clear();
    location.href = "index.html";
  });
}

function obracun() {
  const medjuzbir = zaokruzi(
    korpa().reduce((zbir, s) => zbir + s.cena * s.kolicina, 0)
  );
  let primena = skladiste.citaj("kupon", 0);
  if (medjuzbir < KUPON.minimum) {
    primena = 0;
    skladiste.pisi("kupon", 0);
  }
  const popust = Math.min(
    medjuzbir,
    zaokruzi((medjuzbir * KUPON.procenat * primena) / 100)
  );
  const dostava =
    medjuzbir === 0 || medjuzbir >= PRAG_DOSTAVE ? 0 : CENA_DOSTAVE;
  return {
    medjuzbir,
    popust,
    dostava,
    ukupno: zaokruzi(medjuzbir - popust + dostava),
  };
}

function dodajUKorpu(proizvod, kolicina) {
  const stavke = korpa();
  const postojeca = stavke.find((s) => s.id === proizvod.id);
  if (postojeca) {
    postojeca.kolicina += kolicina;
  } else {
    stavke.push({
      id: proizvod.id,
      naziv: proizvod.title,
      cena: proizvod.price,
      stanje: proizvod.stock,
      kolicina,
    });
  }
  sacuvajKorpu(stavke);
  osveziNavigaciju();
  el("poruka").textContent = "Proizvod je dodat u korpu.";
}

function prijava() {
  if (sesija()) {
    location.replace("katalog.html");
    return;
  }
  el("forma-prijava").addEventListener("submit", async (dogadjaj) => {
    dogadjaj.preventDefault();
    const username = el("korisnicko-ime").value.trim();
    const password = el("lozinka").value;
    el("greska").textContent = "";
    if (!username || !password) {
      el("greska").textContent = "Unesite korisničko ime i lozinku.";
      return;
    }
    try {
      const korisnik = await api("/auth/login", { username, password });
      skladiste.pisi("sesija", { id: korisnik.id, ime: korisnik.firstName });
      location.href = "katalog.html";
    } catch (greska) {
      el("greska").textContent = greska.status
        ? "Pogrešno korisničko ime ili lozinka."
        : "Servis trenutno nije dostupan.";
    }
  });
}

function karticaProizvoda(proizvod) {
  const kartica = document.createElement("article");
  kartica.className = "proizvod";
  kartica.dataset.proizvodId = proizvod.id;

  const slika = document.createElement("img");
  slika.src = proizvod.thumbnail;
  slika.alt = "";
  const naziv = document.createElement("a");
  naziv.className = "naziv";
  naziv.href = `proizvod.html?id=${proizvod.id}`;
  naziv.textContent = proizvod.title;
  const cena = document.createElement("p");
  cena.className = "cena";
  cena.textContent = dolari(proizvod.price);
  const stanje = document.createElement("p");
  stanje.className = "stanje";
  stanje.textContent = proizvod.stock
    ? `Na stanju: ${proizvod.stock}`
    : "Nema na stanju";
  const dugme = document.createElement("button");
  dugme.type = "button";
  dugme.className = "dodaj";
  dugme.textContent = "Dodaj u korpu";
  dugme.disabled = proizvod.stock === 0;
  dugme.addEventListener("click", () => dodajUKorpu(proizvod, 1));

  kartica.append(slika, naziv, cena, stanje, dugme);
  return kartica;
}

function katalog() {
  const SORTIRANJE = {
    "cena-rastuce": "price&order=asc",
    "cena-opadajuce": "price&order=desc",
    "naziv-az": "title&order=asc",
    "naziv-za": "title&order=asc",
  };
  const stanje = { strana: 1, ukupnoStrana: 1, upit: "", sort: "" };
  let zahtev = 0;

  function adresa(kategorija) {
    let putanja = "/products";
    if (stanje.upit) {
      putanja = "/products/search";
    } else if (kategorija) {
      putanja = `/products/category/${kategorija}`;
    }
    const parametri = [
      `limit=${PO_STRANI}`,
      `skip=${(stanje.strana - 1) * PO_STRANI}`,
      "select=title,price,stock,thumbnail",
    ];
    if (stanje.upit) parametri.push(`q=${encodeURIComponent(stanje.upit)}`);
    if (stanje.sort) parametri.push(`sortBy=${SORTIRANJE[stanje.sort]}`);
    return `${putanja}?${parametri.join("&")}`;
  }

  async function ucitaj(kategorija) {
    const redni = ++zahtev;
    el("ucitavanje").hidden = false;
    el("poruka").textContent = "";
    el("greska").textContent = "";
    el("proizvodi").replaceChildren();
    try {
      const podaci = await api(adresa(kategorija));
      if (redni !== zahtev) return;
      stanje.ukupnoStrana = Math.max(1, Math.ceil(podaci.total / PO_STRANI));
      el("ukupno-proizvoda").textContent = podaci.total;
      el("strana-info").textContent =
        `Strana ${stanje.strana} od ${stanje.ukupnoStrana}`;
      el("prethodna").disabled = stanje.strana === 1;
      el("sledeca").disabled = stanje.strana === stanje.ukupnoStrana;
      el("proizvodi").replaceChildren(
        ...podaci.products.map(karticaProizvoda)
      );
      if (!podaci.total) el("greska").textContent = "Nema rezultata.";
    } catch {
      if (redni !== zahtev) return;
      el("greska").textContent = "Katalog trenutno nije dostupan.";
    }
    el("ucitavanje").hidden = true;
  }

  el("forma-pretraga").addEventListener("submit", (dogadjaj) => {
    dogadjaj.preventDefault();
    stanje.upit = el("pretraga").value.trim();
    stanje.strana = 1;
    el("kategorija").value = "";
    ucitaj();
  });
  el("kategorija").addEventListener("change", () => {
    stanje.upit = "";
    stanje.strana = 1;
    el("pretraga").value = "";
    ucitaj(el("kategorija").value);
  });
  el("sortiranje").addEventListener("change", () => {
    stanje.sort = el("sortiranje").value;
    stanje.strana = 1;
    ucitaj(el("kategorija").value);
  });
  el("prethodna").addEventListener("click", () => {
    stanje.strana -= 1;
    ucitaj();
  });
  el("sledeca").addEventListener("click", () => {
    stanje.strana += 1;
    ucitaj();
  });

  api("/products/category-list")
    .then((lista) => {
      lista.forEach((naziv) => el("kategorija").add(new Option(naziv, naziv)));
    })
    .catch(() => {});
  ucitaj();
}

async function proizvod() {
  const id = new URLSearchParams(location.search).get("id");
  let podaci;
  try {
    podaci = await api(`/products/${encodeURIComponent(id)}`);
  } catch (greska) {
    el("ucitavanje").hidden = true;
    el("greska").textContent =
      greska.status === 404
        ? "Proizvod ne postoji."
        : "Proizvod trenutno nije dostupan.";
    return;
  }
  el("ucitavanje").hidden = true;
  el("naziv").textContent = podaci.title;
  el("opis").textContent = podaci.description;
  el("cena").textContent = dolari(podaci.price);
  el("stanje").textContent = podaci.stock
    ? `Na stanju: ${podaci.stock}`
    : "Nema na stanju";
  el("slika").src = podaci.thumbnail;
  el("detalji").hidden = false;
  el("dodaj").addEventListener("click", () => {
    const kolicina = Number(el("kolicina").value);
    el("poruka").textContent = "";
    el("greska").textContent = "";
    if (
      !Number.isInteger(kolicina) || kolicina < 1 || kolicina > MAKS_KOLICINA
    ) {
      el("greska").textContent = "Količina mora biti od 1 do 10.";
      return;
    }
    if (podaci.stock && kolicina > podaci.stock) {
      el("greska").textContent = "Nema dovoljno proizvoda na stanju.";
      return;
    }
    dodajUKorpu(podaci, kolicina);
  });
}

function prikaziKorpu() {
  const stavke = korpa();
  el("prazna-korpa").hidden = stavke.length > 0;
  el("tabela-korpe").hidden = stavke.length === 0;
  el("nastavi").disabled = stavke.length === 0;
  el("stavke").replaceChildren(
    ...stavke.map((stavka) => {
      const red = document.createElement("tr");
      red.className = "stavka";
      red.dataset.proizvodId = stavka.id;
      const celija = (klasa, sadrzaj) => {
        const td = document.createElement("td");
        td.className = klasa;
        td.append(sadrzaj);
        return td;
      };
      const unos = document.createElement("input");
      unos.type = "number";
      unos.className = "kolicina";
      unos.value = stavka.kolicina;
      unos.setAttribute("aria-label", `Količina: ${stavka.naziv}`);
      unos.addEventListener("change", () =>
        promeniKolicinu(stavka.id, Number(unos.value))
      );
      const ukloni = document.createElement("button");
      ukloni.type = "button";
      ukloni.className = "ukloni sporedno";
      ukloni.textContent = "Ukloni";
      ukloni.addEventListener("click", () => {
        sacuvajKorpu(korpa().filter((s) => s.id !== stavka.id));
        prikaziKorpu();
      });
      red.append(
        celija("naziv", stavka.naziv),
        celija("cena-komad", dolari(stavka.cena)),
        celija("kolicina-celija", unos),
        celija("cena-ukupno", dolari(stavka.cena * stavka.kolicina)),
        celija("akcije", ukloni)
      );
      return red;
    })
  );
  const iznosi = obracun();
  el("medjuzbir").textContent = dolari(iznosi.medjuzbir);
  el("popust").textContent = dolari(iznosi.popust);
  el("dostava").textContent = dolari(iznosi.dostava);
  el("ukupno").textContent = dolari(iznosi.ukupno);
  osveziNavigaciju();
}

function promeniKolicinu(id, kolicina) {
  const stavke = korpa();
  const stavka = stavke.find((s) => s.id === id);
  el("greska").textContent = "";
  if (
    !Number.isInteger(kolicina) || kolicina < 1 || kolicina > MAKS_KOLICINA
  ) {
    el("greska").textContent = "Količina mora biti od 1 do 10.";
  } else if (kolicina > stavka.stanje) {
    el("greska").textContent = "Nema dovoljno proizvoda na stanju.";
  } else {
    stavka.kolicina = kolicina;
    sacuvajKorpu(stavke);
  }
  prikaziKorpu();
}

function stranaKorpa() {
  prikaziKorpu();
  el("forma-kupon").addEventListener("submit", (dogadjaj) => {
    dogadjaj.preventDefault();
    const kod = el("kupon").value.trim().toUpperCase();
    const poruka = el("poruka-kupon");
    if (kod !== KUPON.kod) {
      poruka.textContent = "Kupon ne postoji.";
    } else if (obracun().medjuzbir < KUPON.minimum) {
      poruka.textContent = "Minimalni iznos za kupon je $50.00.";
    } else {
      skladiste.pisi("kupon", skladiste.citaj("kupon", 0) + 1);
      poruka.textContent = "Kupon je primenjen.";
    }
    prikaziKorpu();
  });
  el("nastavi").addEventListener("click", () => {
    location.href = "placanje.html";
  });
}

function placanje() {
  if (!korpa().length) {
    location.replace("korpa.html");
    return;
  }
  el("za-placanje").textContent = dolari(obracun().ukupno);
  el("forma-placanje").addEventListener("submit", async (dogadjaj) => {
    dogadjaj.preventDefault();
    const greske = {
      ime:
        el("ime-prezime").value.trim().length < 3
          ? "Unesite ime i prezime (najmanje 3 znaka)."
          : "",
      email: /^[^\s@]+@[^\s@]+$/.test(el("email").value.trim())
        ? ""
        : "Unesite ispravnu email adresu.",
      telefon: /^\d{9,10}$/.test(el("telefon").value.trim())
        ? ""
        : "Telefon mora imati 9 ili 10 cifara.",
      grad: el("grad").value ? "" : "Izaberite grad.",
    };
    Object.entries(greske).forEach(([polje, poruka]) => {
      el(`greska-${polje}`).textContent = poruka;
    });
    if (Object.values(greske).some(Boolean)) return;

    el("poruci").disabled = true;
    try {
      const odgovor = await api("/carts/add", {
        userId: sesija().id,
        products: korpa().map((s) => ({ id: s.id, quantity: s.kolicina })),
      });
      const iznosi = obracun();
      skladiste.pisi("porudzbina", {
        id: odgovor.id,
        nacin: document.querySelector("input[name=nacin]:checked").value,
        ukupno: zaokruzi(iznosi.medjuzbir - iznosi.popust),
      });
      sacuvajKorpu([]);
      skladiste.pisi("kupon", 0);
      location.href = "potvrda.html";
    } catch {
      el("greska").textContent = "Porudžbina nije poslata. Pokušajte ponovo.";
      el("poruci").disabled = false;
    }
  });
}

function potvrda() {
  const porudzbina = skladiste.citaj("porudzbina", null);
  if (!porudzbina) {
    location.replace("katalog.html");
    return;
  }
  el("broj-porudzbine").textContent = porudzbina.id;
  el("nacin-placanja").textContent = porudzbina.nacin;
  el("ukupan-iznos").textContent = dolari(porudzbina.ukupno);
}

const STRANE = { prijava, katalog, proizvod, korpa: stranaKorpa, placanje, potvrda };
const ime = document.body.dataset.strana;
if (ime === "prijava") {
  prijava();
} else if (ime === "korpa" || zahtevajPrijavu()) {
  pokreniNavigaciju();
  STRANE[ime]();
}
