"""Kreiranje porudžbine."""

from raf_shop.izuzeci import PraznaKorpa
from raf_shop.obracun import izracunaj_ukupno


class ServisPorudzbina:
    """Povezuje korpu, API i slanje email obaveštenja."""

    def __init__(self, api, email_servis):
        self.api = api
        self.email_servis = email_servis

    def poruci(self, korisnik_id, email, korpa, kupon=None):
        """Kreira porudžbinu i vraća rečnik sa ID-jem i iznosom."""
        if not korpa.stavke:
            raise PraznaKorpa("Korpa je prazna.")
        ukupno = izracunaj_ukupno(korpa.medjuzbir, kupon)
        self.email_servis.posalji(
            email, f"Porudžbina je primljena. Iznos: ${ukupno:.2f}"
        )
        porudzbina_id = self.api.kreiraj_korpu(korisnik_id, korpa.stavke)
        korpa.isprazni()
        return {"id": porudzbina_id, "ukupno": ukupno}
