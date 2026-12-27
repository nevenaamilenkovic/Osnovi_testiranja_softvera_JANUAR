"""Proizvod i korpa za kupovinu."""

from dataclasses import dataclass

from raf_shop.izuzeci import NeispravnaKolicina, ProizvodNijeUKorpi

MAKS_KOLICINA = 10


@dataclass(frozen=True)
class Proizvod:
    """Proizvod iz kataloga."""

    id: int
    naziv: str
    cena: float
    stanje: int


class Korpa:
    """Čuva izabrane proizvode i njihove količine."""

    def __init__(self):
        self._stavke = {}

    def dodaj(self, proizvod, kolicina=1):
        """Dodaje proizvod; ako već postoji, količine se sabiraju."""
        self._proveri_kolicinu(proizvod, kolicina)
        self._stavke[proizvod.id] = (proizvod, kolicina)

    def promeni_kolicinu(self, proizvod_id, kolicina):
        """Postavlja novu količinu proizvoda koji je već u korpi."""
        if proizvod_id not in self._stavke:
            raise ProizvodNijeUKorpi(proizvod_id)
        proizvod, _ = self._stavke[proizvod_id]
        self._proveri_kolicinu(proizvod, kolicina)
        self._stavke[proizvod_id] = (proizvod, kolicina)

    def ukloni(self, proizvod_id):
        """Uklanja proizvod iz korpe."""
        self._stavke.pop(proizvod_id, None)

    def isprazni(self):
        """Uklanja sve proizvode."""
        self._stavke.clear()

    def kolicina(self, proizvod_id):
        """Vraća količinu proizvoda, odnosno 0 ako nije u korpi."""
        if proizvod_id not in self._stavke:
            return 0
        return self._stavke[proizvod_id][1]

    @property
    def stavke(self):
        """Lista parova (proizvod, količina)."""
        return list(self._stavke.values())

    @property
    def broj_artikala(self):
        """Ukupan broj komada u korpi."""
        return sum(kolicina for _, kolicina in self.stavke)

    @property
    def medjuzbir(self):
        """Zbir cena svih komada, zaokružen na dve decimale."""
        return round(sum(p.cena * k for p, k in self.stavke), 2)

    @staticmethod
    def _proveri_kolicinu(proizvod, kolicina):
        if not isinstance(kolicina, int):
            raise NeispravnaKolicina("Količina mora biti ceo broj.")
        if kolicina < 0 or kolicina > MAKS_KOLICINA:
            raise NeispravnaKolicina("Količina mora biti od 1 do 10.")
        if kolicina > proizvod.stanje:
            raise NeispravnaKolicina("Nema dovoljno proizvoda na stanju.")
