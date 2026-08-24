"""Invio notifiche via WhatsApp Cloud API (Meta).

Le notifiche automatiche "business-initiated" (il bot scrive per primo, senza che tu
gli abbia scritto nelle ultime 24 ore) richiedono un message template approvato da
Meta: non si puo' mandare testo libero come prima notifica. Vedi README.md per come
creare e far approvare il template.
"""

import requests

_TIMEOUT = 15
_API_VERSION = "v20.0"


def invia_whatsapp_template(
    access_token: str,
    phone_number_id: str,
    destinatario: str,
    template_name: str,
    language_code: str,
    corpo: str,
) -> None:
    url = f"https://graph.facebook.com/{_API_VERSION}/{phone_number_id}/messages"
    payload = {
        "messaging_product": "whatsapp",
        "to": destinatario,
        "type": "template",
        "template": {
            "name": template_name,
            "language": {"code": language_code},
            "components": [
                {
                    "type": "body",
                    "parameters": [{"type": "text", "text": corpo}],
                }
            ],
        },
    }
    risposta = requests.post(
        url,
        headers={"Authorization": f"Bearer {access_token}"},
        json=payload,
        timeout=_TIMEOUT,
    )
    risposta.raise_for_status()
