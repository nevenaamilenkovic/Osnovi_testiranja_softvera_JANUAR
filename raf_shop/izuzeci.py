"""Izuzeci koje podiže paket raf_shop."""


class NeispravnaKolicina(ValueError):
    """Količina nije ceo broj od 1 do 10 ili prelazi stanje na lageru."""


class ProizvodNijeUKorpi(KeyError):
    """Traženi proizvod se ne nalazi u korpi."""


class NeispravanKupon(ValueError):
    """Kupon ne postoji ili uslov za njegovu primenu nije ispunjen."""


class PraznaKorpa(ValueError):
    """Porudžbina ne može da se kreira od prazne korpe."""


class ApiGreska(RuntimeError):
    """API nije dostupan ili je vratio neuspešan status kod."""
