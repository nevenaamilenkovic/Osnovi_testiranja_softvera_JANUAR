"""Klijent za DummyJSON API."""

import requests

from raf_shop.izuzeci import ApiGreska
from raf_shop.korpa import Proizvod


class ApiKlijent:
    """Šalje zahteve ka API-ju i prevodi odgovore u objekte."""

    def __init__(self, osnovni_url="https://dummyjson.com", timeout=10):
        self.osnovni_url = osnovni_url.rstrip("/")
        self.timeout = timeout

    def dohvati_proizvod(self, proizvod_id):
        """Vraća Proizvod sa zadatim ID-jem."""
        podaci = self._posalji("GET", f"/products/{proizvod_id}")
        return Proizvod(
            id=podaci["id"],
            naziv=podaci["title"],
            cena=podaci["price"],
            stanje=podaci["stock"],
        )

    def kreiraj_korpu(self, korisnik_id, stavke):
        """Šalje korpu na server i vraća njen ID."""
        telo = {
            "userId": korisnik_id,
            "products": [
                {"id": proizvod.id, "quantity": kolicina}
                for proizvod, kolicina in stavke
            ],
        }
        return self._posalji("POST", "/carts/add", json=telo)["id"]

    def _posalji(self, metod, putanja, **opcije):
        try:
            odgovor = requests.request(
                metod,
                self.osnovni_url + putanja,
                timeout=self.timeout,
                **opcije,
            )
        except requests.RequestException as greska:
            raise ApiGreska("API nije dostupan.") from greska
        if not odgovor.ok:
            raise ApiGreska(f"API je vratio status {odgovor.status_code}.")
        return odgovor.json()
