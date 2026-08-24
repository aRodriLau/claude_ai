from dataclasses import dataclass, field
from typing import Optional


@dataclass
class Listing:
    """Un singolo annuncio d'asta (immobile o veicolo)."""

    id: str
    title: str
    url: str
    categoria: str  # "immobili" | "veicoli"
    comune: Optional[str] = None
    indirizzo: Optional[str] = None
    prezzo_base: Optional[float] = None
    valore_stima: Optional[float] = None
    data_asta: Optional[str] = None
    tribunale: Optional[str] = None
    procedura: Optional[str] = None
    testo: str = ""  # testo grezzo della card, usato per il matching delle parole chiave


@dataclass
class ScoreResult:
    score: int
    motivi: list = field(default_factory=list)
    escluso: bool = False
    motivo_esclusione: Optional[str] = None
