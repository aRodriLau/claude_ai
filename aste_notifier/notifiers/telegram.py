import requests

_TIMEOUT = 15


def invia_telegram(bot_token: str, chat_id: str, testo: str) -> None:
    url = f"https://api.telegram.org/bot{bot_token}/sendMessage"
    risposta = requests.post(
        url,
        json={
            "chat_id": chat_id,
            "text": testo,
            "parse_mode": "Markdown",
            "disable_web_page_preview": False,
        },
        timeout=_TIMEOUT,
    )
    risposta.raise_for_status()
