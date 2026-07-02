#!/usr/bin/env python3
"""
create_flashcards.py
====================
Exporta as palavras do Latin Master para o formato ANKI (.apkg via genanki).
Requer: pip install genanki

Uso:
    python3 create_flashcards.py
"""
import json, sys
from pathlib import Path

try:
    import genanki
except ImportError:
    print("Instale o genanki: pip install genanki")
    sys.exit(1)

HERE  = Path(__file__).resolve().parent
ROOT  = HERE.parent
VOCAB = ROOT / 'data' / 'vocabulary.json'
OUT   = ROOT / 'latin_master_flashcards.apkg'

with open(VOCAB, encoding='utf-8') as f:
    data = json.load(f)

MODEL = genanki.Model(1234567890, 'Latin Master',
    fields=[{'name':'Latin'},{'name':'Significado'},{'name':'Pronúncia'},{'name':'IPA'},{'name':'Etimologia'},{'name':'Exemplo'}],
    templates=[{'name':'Card 1',
        'qfmt':'<div style="font-family:Georgia;font-size:2em;color:#8B1A1A;font-style:italic;">{{Latin}}</div>',
        'afmt':'{{FrontSide}}<hr><div style="font-size:1.3em;font-weight:bold;">{{Significado}}</div>'
               '<div style="color:#9E9689;font-size:0.9em;">{{Pronúncia}} · [{{IPA}}]</div>'
               '<div style="font-size:0.85em;margin-top:8px;color:#5C3A1E;">{{Etimologia}}</div>'
               '<div style="font-style:italic;margin-top:8px;color:#8B1A1A;">{{Exemplo}}</div>'}])

DECK = genanki.Deck(9876543210, 'Latin Master :: Vocabulário')

for w in data['words']:
    note = genanki.Note(model=MODEL, fields=[
        w.get('latin',''), w.get('meaning_pt',''),
        f"Cl: {w.get('pronunciation_classical','')} | Pt: {w.get('pronunciation_ptbr','')}",
        w.get('ipa_classical',''), w.get('etymology',''),
        f"{w.get('example_la','')} — {w.get('example_pt','')}"
    ])
    DECK.add_note(note)

genanki.Package(DECK).write_to_file(str(OUT))
print(f"✓ {len(data['words'])} cartões exportados para {OUT}")
