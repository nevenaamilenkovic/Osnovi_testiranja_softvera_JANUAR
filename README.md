# OTS – ispitni projekat, startni paket

- **Web aplikacija:** https://nevenaamilenkovic.github.io/Osnovi_testiranja_softvera_JANUAR/web/index.html
- **Mobilna aplikacija:** [RAF-Planer.apk](mobile/RAF-Planer.apk)
- **Ceo paket:** dugme **Code → Download ZIP**

| Folder / fajl | Šta je |
|---|---|
| `raf_shop/` | Python modul sa poslovnom logikom prodavnice (jedinični testovi) |
| `web/` | Web aplikacija RAF Shop (Selenium testovi) |
| `mobile/RAF-Planer.apk` | Android aplikacija RAF Planer (Appium testovi) |
| `index.html` | Početna strana sa linkovima (GitHub Pages) |
| `pokreni.py` | Pokreće web aplikaciju na vašem računaru |
| `rezerva/` | Podaci za rezervni API |
| `requirements.txt` | Biblioteke |
| `docs/Bug_report_sablon.docx` | Šablon za prijavu bagova, jedan fajl po bagu |

Kod aplikacija se **ne menja**. Vaš framework se dodaje pored ovih foldera.

## Web aplikacija: online ili lokalno

Aplikacija je ista na obe adrese. U `config.py` upišite onu koju koristite:

| Način | Adresa |
|---|---|
| Online | `https://nevenaamilenkovic.github.io/Osnovi_testiranja_softvera_JANUAR/web` |
| Lokalno | `http://localhost:8000` |

Online verzija uvek koristi javni API. Rezervni API radi samo lokalno.

## Lokalno pokretanje

```
python -m venv venv
venv\Scripts\activate          (macOS/Linux: source venv/bin/activate)
pip install -r requirements.txt
python pokreni.py
```

Lokalna adresa: http://localhost:8000, prijava `emilys` / `emilyspass`.
Terminal sa serverom ostaje otvoren, a testovi se pokreću u drugom terminalu.

API: https://dummyjson.com (dokumentacija: https://dummyjson.com/docs).
Ako API nije dostupan: `python pokreni.py --rezerva`, a adresa API-ja je tada
http://localhost:8000/api.

Mobilna aplikacija: prijava `student@raf.rs` / `Test123!`, paket
`rs.raf.planer`, početna aktivnost `.PrijavaActivity`, Android 7.0 ili noviji.
Podaci se čuvaju samo u memoriji: svako novo pokretanje vraća početno stanje.

## Izvor podataka

`rezerva/podaci.json` sadrži podatke projekta DummyJSON
(https://github.com/Ovi/DummyJSON, MIT licenca, Muhammad Ovi).
