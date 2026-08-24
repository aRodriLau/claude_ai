"""Sorgente dati: Portale delle Vendite Pubbliche (PVP) del Ministero della Giustizia.

https://venditepubbliche.giustizia.it/ e' la fonte ufficiale e gratuita di TUTTE le
aste giudiziarie italiane (immobili e beni mobili registrati, incluse le auto).

IMPORTANTE - leggi prima di usare:
Questo ambiente non ha accesso alla rete pubblica, quindi il parser qui sotto non ha
potuto essere verificato contro l'HTML reale del sito (i selettori/markup potrebbero
essere cambiati). E' scritto con una strategia "best effort" basata su pattern generici
(link di dettaglio annuncio + regex su prezzi/indirizzi) pensata per essere robusta ai
piccoli cambi di grafica, ma va validata la prima volta che gira con una connessione
vera. Usa `python -m scripts.dump_html <url>` per salvare l'HTML grezzo e, se il parser
non trova annunci, guarda quel file e aggiusta `_CARD_LINK_PATTERN` /
`_estrai_annunci_da_html` di conseguenza (o incolla l'HTML in una chat con accesso
internet per farlo sistemare).

Come ottenere l'URL di ricerca da mettere in config.yaml:
1. Vai su https://venditepubbliche.giustizia.it/pvp/it/risultati_ricerca.page
2. Imposta i filtri desiderati (es. localita "Torino", raggio 30km, tipo bene
   "Immobili" oppure "Beni Mobili Registrati" per le auto, ordina per data di
   inserimento decrescente)
3. Premi "Cerca" e copia l'URL completo dalla barra degli indirizzi
4. Incollalo in config.yaml sotto `ricerche: - url: ...`

Il modulo si limita ad aggiungere/forzare il parametro di paginazione a quell'URL.
"""

import hashlib
import re
from typing import Any, Dict, Iterable, List, Optional
from urllib.parse import urljoin, urlparse, urlunparse, parse_qsl, urlencode

import requests
from bs4 import BeautifulSoup

from ..models import Listing

_BASE_ORIGIN = "https://venditepubbliche.giustizia.it"
_USER_AGENT = "aste-notifiche-torino/1.0 (uso personale, non commerciale)"
_TIMEOUT = 20

# Pattern generico: i link di dettaglio dei portali del Ministero della Giustizia
# contengono quasi sempre "annuncio" o "dettaglio" nel path.
_CARD_LINK_PATTERN = re.compile(r"(annunc|dettagli)", re.IGNORECASE)
_PREZZO_PATTERN = re.compile(r"€\s?([\d.]+(?:,\d+)?)")


def _pagina_url(url: str, pagina: int) -> str:
    parsed = urlparse(url)
    query = dict(parse_qsl(parsed.query))
    query["pagina"] = str(pagina)
    query.setdefault("elementiPerPagina", "20")
    return urlunparse(parsed._replace(query=urlencode(query)))


def _numero_da_prezzo(testo: str) -> Optional[float]:
    match = _PREZZO_PATTERN.search(testo)
    if not match:
        return None
    grezzo = match.group(1).replace(".", "").replace(",", ".")
    try:
        return float(grezzo)
    except ValueError:
        return None


def _tutti_i_prezzi(testo: str) -> List[float]:
    valori = []
    for match in _PREZZO_PATTERN.finditer(testo):
        grezzo = match.group(1).replace(".", "").replace(",", ".")
        try:
            valori.append(float(grezzo))
        except ValueError:
            continue
    return valori


def _card_da_link(link) -> Any:
    """Risale dal link di dettaglio al contenitore ("card") dell'annuncio.

    Si ferma al primo antenato con una quantita' di testo "ragionevole" per una
    singola card (non troppo poco, non troppo -- altrimenti rischia di includere
    anche gli annunci vicini o l'intera pagina).
    """
    nodo = link
    ultimo_valido = link.parent or link
    for _ in range(5):
        if nodo.parent is None:
            break
        nodo = nodo.parent
        lunghezza = len(nodo.get_text(strip=True))
        if 15 <= lunghezza <= 600:
            return nodo
        if lunghezza > 600:
            break
        ultimo_valido = nodo
    return ultimo_valido


def _estrai_annunci_da_html(html: str, base_url: str, categoria: str) -> List[Listing]:
    soup = BeautifulSoup(html, "html.parser")
    annunci: Dict[str, Listing] = {}

    for link in soup.find_all("a", href=True):
        href = link["href"]
        if not _CARD_LINK_PATTERN.search(href):
            continue

        url_assoluto = urljoin(base_url, href)
        listing_id = hashlib.sha1(url_assoluto.encode("utf-8")).hexdigest()
        if listing_id in annunci:
            continue

        card = _card_da_link(link)
        testo_card = card.get_text(" ", strip=True)
        if len(testo_card) < 15:
            continue

        titolo = link.get_text(strip=True) or testo_card[:80]
        prezzi = _tutti_i_prezzi(testo_card)
        prezzo_base = prezzi[0] if prezzi else None
        valore_stima = prezzi[1] if len(prezzi) > 1 and prezzi[1] > (prezzi[0] or 0) else None

        annunci[listing_id] = Listing(
            id=listing_id,
            title=titolo,
            url=url_assoluto,
            categoria=categoria,
            prezzo_base=prezzo_base,
            valore_stima=valore_stima,
            testo=testo_card,
        )

    return list(annunci.values())


class PortaleVenditePubblicheSource:
    name = "portale_vendite_pubbliche"

    def __init__(self, session: Optional[requests.Session] = None):
        self.session = session or requests.Session()
        self.session.headers.setdefault("User-Agent", _USER_AGENT)

    def fetch(self, url: str, categoria: str, max_pagine: int = 3) -> Iterable[Listing]:
        for pagina in range(1, max_pagine + 1):
            pagina_url = _pagina_url(url, pagina)
            risposta = self.session.get(pagina_url, timeout=_TIMEOUT)
            risposta.raise_for_status()
            annunci = _estrai_annunci_da_html(risposta.text, pagina_url, categoria)
            if not annunci:
                break
            yield from annunci
