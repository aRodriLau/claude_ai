import logging
import sys
from typing import Any, Dict

from .config import load_config
from .models import Listing, ScoreResult
from .notifiers.email_smtp import invia_email
from .notifiers.telegram import invia_telegram
from .notifiers.whatsapp_cloud import invia_whatsapp_template
from .scoring import score_listing
from .sources.pvp import PortaleVenditePubblicheSource
from .storage import load_state, save_state

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("aste_notifier")


def _formatta_messaggio(listing: Listing, esito: ScoreResult, is_new: bool) -> str:
    intestazione = "🆕 Nuovo annuncio" if is_new else "📉 Prezzo ribassato"
    righe = [
        f"{intestazione} conveniente ({esito.score}/100)",
        f"*{listing.title}*",
    ]
    if listing.prezzo_base:
        righe.append(f"Prezzo base: {listing.prezzo_base:,.0f}€")
    if listing.valore_stima:
        righe.append(f"Valore di stima: {listing.valore_stima:,.0f}€")
    if esito.motivi:
        righe.append("Motivi: " + "; ".join(esito.motivi))
    righe.append(listing.url)
    return "\n".join(righe)


def _campi_whatsapp(listing: Listing, esito: ScoreResult, is_new: bool) -> Dict[str, str]:
    prezzo = f"{listing.prezzo_base:,.0f}" if listing.prezzo_base else "N/D"
    motivo = "; ".join(esito.motivi) if esito.motivi else ("Nuovo annuncio" if is_new else "Prezzo ribassato")
    return {
        "titolo": listing.title[:200],
        "punteggio": str(esito.score),
        "prezzo": prezzo,
        "motivo": motivo[:300],
        "link": listing.url,
    }


def _invia_notifiche(config: Dict[str, Any], listing: Listing, esito: ScoreResult, is_new: bool) -> None:
    secrets = config["_secrets"]
    notifiche = config.get("notifiche", {})
    testo = _formatta_messaggio(listing, esito, is_new)

    if notifiche.get("telegram", {}).get("enabled") and secrets["telegram_bot_token"]:
        try:
            invia_telegram(secrets["telegram_bot_token"], secrets["telegram_chat_id"], testo)
        except Exception:
            log.exception("Invio Telegram fallito")

    if notifiche.get("email", {}).get("enabled") and secrets["smtp_host"]:
        try:
            invia_email(
                smtp_host=secrets["smtp_host"],
                smtp_port=int(secrets["smtp_port"]),
                smtp_user=secrets["smtp_user"],
                smtp_pass=secrets["smtp_pass"],
                mittente=secrets["smtp_from"],
                destinatario=secrets["smtp_to"],
                oggetto="Asta giudiziaria conveniente trovata",
                corpo=testo,
            )
        except Exception:
            log.exception("Invio email fallito")

    whatsapp_config = notifiche.get("whatsapp", {})
    if whatsapp_config.get("enabled") and secrets["whatsapp_access_token"]:
        try:
            invia_whatsapp_template(
                access_token=secrets["whatsapp_access_token"],
                phone_number_id=secrets["whatsapp_phone_number_id"],
                destinatario=secrets["whatsapp_to"],
                template_name=whatsapp_config.get("template_name", "aste_notifica"),
                language_code=whatsapp_config.get("language_code", "it"),
                **_campi_whatsapp(listing, esito, is_new),
            )
        except Exception:
            log.exception("Invio WhatsApp fallito")


def esegui() -> None:
    config = load_config()
    state = load_state()
    source = PortaleVenditePubblicheSource()
    max_pagine = config["max_pagine_per_ricerca"]
    soglia = config["punteggio_minimo_notifica"]

    trovati = 0
    notificati = 0

    for ricerca in config["ricerche"]:
        nome = ricerca.get("nome", ricerca["url"])
        categoria = ricerca.get("categoria", "altro")
        log.info("Ricerca: %s", nome)

        try:
            annunci = list(source.fetch(ricerca["url"], categoria, max_pagine))
        except Exception:
            log.exception("Errore durante il recupero di '%s'", nome)
            continue

        for listing in annunci:
            trovati += 1
            precedente = state.get(listing.id)
            prezzo_precedente = precedente.get("prezzo_base") if precedente else None

            esito = score_listing(listing, config, prezzo_precedente)

            is_new = precedente is None
            prezzo_ribassato = bool(
                precedente
                and prezzo_precedente
                and listing.prezzo_base
                and listing.prezzo_base < prezzo_precedente
            )

            if not esito.escluso and esito.score >= soglia and (is_new or prezzo_ribassato):
                _invia_notifiche(config, listing, esito, is_new)
                notificati += 1
                log.info("Notificato: %s (score=%s)", listing.title, esito.score)

            state[listing.id] = {
                "title": listing.title,
                "url": listing.url,
                "prezzo_base": listing.prezzo_base,
                "score": esito.score,
            }

    save_state(state)
    log.info("Fine: %s annunci analizzati, %s notifiche inviate", trovati, notificati)


if __name__ == "__main__":
    try:
        esegui()
    except FileNotFoundError as e:
        print(e, file=sys.stderr)
        sys.exit(1)
