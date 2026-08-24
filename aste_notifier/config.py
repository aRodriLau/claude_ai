import os
from pathlib import Path
from typing import Any, Dict

import yaml

DEFAULT_CONFIG_PATH = Path(__file__).resolve().parent.parent / "config.yaml"


def load_config(path: Path = DEFAULT_CONFIG_PATH) -> Dict[str, Any]:
    if not path.exists():
        example = path.with_name("config.example.yaml")
        raise FileNotFoundError(
            f"Config non trovata: {path}. Copia {example.name} in {path.name} "
            "e personalizzala prima di eseguire il bot."
        )
    with open(path, "r", encoding="utf-8") as f:
        config = yaml.safe_load(f) or {}

    config.setdefault("ricerche", [])
    config.setdefault("filtri", {})
    config.setdefault("zone_preferite", [])
    config.setdefault("parole_chiave_positive", [])
    config.setdefault("parole_chiave_negative", [])
    config.setdefault("punteggio_minimo_notifica", 60)
    config.setdefault("max_pagine_per_ricerca", 3)
    config.setdefault("notifiche", {})

    # I segreti (token, password) non vanno mai messi nel file di config in chiaro:
    # si leggono dalle variabili d'ambiente / secrets di GitHub Actions.
    config["_secrets"] = {
        "telegram_bot_token": os.environ.get("TELEGRAM_BOT_TOKEN"),
        "telegram_chat_id": os.environ.get("TELEGRAM_CHAT_ID"),
        "smtp_host": os.environ.get("SMTP_HOST"),
        "smtp_port": os.environ.get("SMTP_PORT", "465"),
        "smtp_user": os.environ.get("SMTP_USER"),
        "smtp_pass": os.environ.get("SMTP_PASS"),
        "smtp_from": os.environ.get("SMTP_FROM"),
        "smtp_to": os.environ.get("SMTP_TO"),
        "whatsapp_access_token": os.environ.get("WHATSAPP_ACCESS_TOKEN"),
        "whatsapp_phone_number_id": os.environ.get("WHATSAPP_PHONE_NUMBER_ID"),
        "whatsapp_to": os.environ.get("WHATSAPP_TO"),
    }
    return config
