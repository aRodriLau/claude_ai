"""Calcola un punteggio di "convenienza" 0-100 per un annuncio d'asta.

Il punteggio combina:
  - lo sconto tra prezzo base d'asta e valore di stima/perizia (se disponibile)
  - la presenza di zone preferite nell'indirizzo/comune
  - parole chiave positive/negative nel testo dell'annuncio (stato dell'immobile, ecc.)
  - un bonus se il prezzo e' stato ribassato rispetto a un tentativo d'asta precedente
    (segnale tipico di aste giudiziarie italiane: dopo un'asta deserta il prezzo base
    scende, spesso di un 20-25%, ed e' uno dei momenti migliori per fare un'offerta)

Non e' una valutazione immobiliare/automobilistica: e' un filtro grezzo per decidere
a chi vale la pena dare un'occhiata, pensato per essere personalizzato in config.yaml.
"""

from typing import Any, Dict, Optional

from .models import Listing, ScoreResult


def _testo_normalizzato(listing: Listing) -> str:
    return f"{listing.title} {listing.indirizzo or ''} {listing.testo}".lower()


def score_listing(
    listing: Listing,
    config: Dict[str, Any],
    prezzo_precedente: Optional[float] = None,
) -> ScoreResult:
    filtri = config.get("filtri", {})
    motivi = []
    score = 40  # punteggio di partenza neutro

    prezzo_massimo = filtri.get("prezzo_massimo")
    if prezzo_massimo and listing.prezzo_base and listing.prezzo_base > prezzo_massimo:
        return ScoreResult(
            score=0,
            escluso=True,
            motivo_esclusione=(
                f"Prezzo base {listing.prezzo_base:,.0f}€ oltre il limite di "
                f"{prezzo_massimo:,.0f}€"
            ),
        )

    testo = _testo_normalizzato(listing)

    parole_escludenti = [p.lower() for p in filtri.get("parole_chiave_escludenti", [])]
    for parola in parole_escludenti:
        if parola in testo:
            return ScoreResult(
                score=0,
                escluso=True,
                motivo_esclusione=f'Contiene la parola esclusa "{parola}"',
            )

    # Sconto rispetto al valore di stima/perizia.
    if listing.prezzo_base and listing.valore_stima and listing.valore_stima > 0:
        sconto_percento = 100 * (1 - listing.prezzo_base / listing.valore_stima)
        if sconto_percento > 0:
            bonus = min(35, round(sconto_percento * 0.9))
            score += bonus
            motivi.append(
                f"Sconto del {sconto_percento:.0f}% rispetto al valore di stima "
                f"({listing.valore_stima:,.0f}€)"
            )
        sconto_minimo = filtri.get("sconto_minimo_percento")
        if sconto_minimo and sconto_percento < sconto_minimo:
            score -= 15
            motivi.append(
                f"Sconto ({sconto_percento:.0f}%) sotto la soglia minima richiesta "
                f"({sconto_minimo}%)"
            )

    # Ribasso rispetto a un tentativo d'asta precedente: segnale forte di convenienza.
    if prezzo_precedente and listing.prezzo_base and listing.prezzo_base < prezzo_precedente:
        calo_percento = 100 * (1 - listing.prezzo_base / prezzo_precedente)
        bonus = min(20, round(calo_percento))
        score += bonus
        motivi.append(
            f"Prezzo ribassato del {calo_percento:.0f}% rispetto al tentativo precedente "
            f"({prezzo_precedente:,.0f}€ -> {listing.prezzo_base:,.0f}€)"
        )

    # Zone preferite (posizione).
    zone_preferite = [z.lower() for z in config.get("zone_preferite", [])]
    luogo = f"{listing.comune or ''} {listing.indirizzo or ''}".lower()
    zone_trovate = [z for z in zone_preferite if z in luogo]
    if zone_trovate:
        score += 15
        motivi.append(f"In zona preferita ({', '.join(zone_trovate)})")

    # Parole chiave positive/negative (stato dell'immobile/veicolo, ecc.).
    positive = [p.lower() for p in config.get("parole_chiave_positive", [])]
    negative = [p.lower() for p in config.get("parole_chiave_negative", [])]

    trovate_positive = [p for p in positive if p in testo]
    if trovate_positive:
        score += min(20, 5 * len(trovate_positive))
        motivi.append("Punti positivi: " + ", ".join(trovate_positive))

    trovate_negative = [p for p in negative if p in testo]
    if trovate_negative:
        score -= min(30, 8 * len(trovate_negative))
        motivi.append("Punti da verificare: " + ", ".join(trovate_negative))

    score = max(0, min(100, score))
    return ScoreResult(score=score, motivi=motivi)
