"""Salva su file l'HTML grezzo di un URL di ricerca, utile per calibrare il parser
in aste_notifier/sources/pvp.py la prima volta che si esegue con una rete reale.

Uso:
    python -m scripts.dump_html "https://venditepubbliche.giustizia.it/pvp/it/..." pagina.html
"""

import sys

import requests


def main() -> None:
    if len(sys.argv) != 3:
        print("Uso: python -m scripts.dump_html <url> <file_output.html>")
        sys.exit(1)

    url, output = sys.argv[1], sys.argv[2]
    risposta = requests.get(
        url,
        headers={"User-Agent": "aste-notifiche-torino/1.0 (uso personale, non commerciale)"},
        timeout=20,
    )
    risposta.raise_for_status()
    with open(output, "w", encoding="utf-8") as f:
        f.write(risposta.text)
    print(f"Salvato {len(risposta.text)} caratteri in {output}")


if __name__ == "__main__":
    main()
