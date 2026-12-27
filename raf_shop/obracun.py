"""Obračun dostave, kupona i ukupnog iznosa porudžbine."""

from raf_shop.izuzeci import NeispravanKupon

CENA_DOSTAVE = 5.99
PRAG_BESPLATNE_DOSTAVE = 100
MAKS_POPUST_STUDENT20 = 30

KUPONI = {
    "RAF10": {"procenat": 10, "minimum": 50},
    "STUDENT20": {"procenat": 20, "minimum": 80},
}


def izracunaj_dostavu(medjuzbir):
    """Vraća cenu dostave za dati međuzbir."""
    if medjuzbir < 0:
        raise ValueError("Međuzbir ne može biti negativan.")
    if medjuzbir == 0 or medjuzbir > PRAG_BESPLATNE_DOSTAVE:
        return 0.0
    return CENA_DOSTAVE


def izracunaj_popust(medjuzbir, kupon):
    """Vraća iznos popusta za dati kupon."""
    kod = kupon.strip().upper()
    if kod not in KUPONI:
        raise NeispravanKupon(f"Kupon {kupon} ne postoji.")
    pravilo = KUPONI[kod]
    if medjuzbir < pravilo["minimum"]:
        raise NeispravanKupon(
            f"Minimalni iznos za kupon je {pravilo['minimum']}."
        )
    return round(medjuzbir * pravilo["procenat"] / 100, 2)


def izracunaj_ukupno(medjuzbir, kupon=None):
    """Vraća konačan iznos: međuzbir - popust + dostava."""
    popust = izracunaj_popust(medjuzbir, kupon) if kupon else 0
    return round(medjuzbir - popust + izracunaj_dostavu(medjuzbir), 2)
