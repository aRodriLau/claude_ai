from aste_notifier.models import Listing
from aste_notifier.scoring import score_listing

BASE_CONFIG = {
    "filtri": {
        "prezzo_massimo": 250000,
        "sconto_minimo_percento": 15,
        "parole_chiave_escludenti": ["quota indivisa"],
    },
    "zone_preferite": ["Torino", "Crocetta"],
    "parole_chiave_positive": ["buono stato", "ristrutturato"],
    "parole_chiave_negative": ["occupato", "rudere"],
}


def _listing(**overrides):
    base = dict(
        id="1",
        title="Appartamento in Crocetta, buono stato",
        url="https://example.com/annuncio/1",
        categoria="immobili",
        comune="Torino",
        indirizzo="Via Roma 1, Crocetta, Torino",
        prezzo_base=100000,
        valore_stima=150000,
        testo="Appartamento in buono stato, zona Crocetta",
    )
    base.update(overrides)
    return Listing(**base)


def test_sconto_e_zona_aumentano_il_punteggio():
    esito = score_listing(_listing(), BASE_CONFIG)
    assert not esito.escluso
    assert esito.score > 60
    assert any("Sconto" in m for m in esito.motivi)
    assert any("zona preferita" in m for m in esito.motivi)


def test_prezzo_oltre_il_massimo_esclude():
    esito = score_listing(_listing(prezzo_base=300000), BASE_CONFIG)
    assert esito.escluso
    assert esito.score == 0


def test_parola_esclusa_esclude():
    esito = score_listing(
        _listing(testo="Vendita quota indivisa dell'immobile"), BASE_CONFIG
    )
    assert esito.escluso


def test_ribasso_rispetto_a_tentativo_precedente_aumenta_punteggio():
    senza_ribasso = score_listing(_listing(), BASE_CONFIG, prezzo_precedente=None)
    con_ribasso = score_listing(_listing(), BASE_CONFIG, prezzo_precedente=140000)
    assert con_ribasso.score > senza_ribasso.score
    assert any("ribassato" in m for m in con_ribasso.motivi)


def test_parole_negative_riducono_il_punteggio():
    pulito = score_listing(_listing(), BASE_CONFIG)
    con_negative = score_listing(
        _listing(testo="Appartamento occupato, in stato di rudere"), BASE_CONFIG
    )
    assert con_negative.score < pulito.score
