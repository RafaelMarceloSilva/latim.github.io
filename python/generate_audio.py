#!/usr/bin/env python3
"""
generate_audio.py
=================
Gera arquivos de áudio para o Latin Master usando gTTS (Google Text-to-Speech).
Funciona offline após a geração — os arquivos MP3 ficam em /audio/words/

Instalar dependências:
    pip install gtts

Uso:
    python3 generate_audio.py
"""
import json, os, sys, time
from pathlib import Path

try:
    from gtts import gTTS
except ImportError:
    print("Instale o gTTS: pip install gtts")
    sys.exit(1)

HERE    = Path(__file__).resolve().parent
ROOT    = HERE.parent
VOCAB   = ROOT / 'data' / 'vocabulary.json'
OUT_DIR = ROOT / 'audio' / 'words'
OUT_DIR.mkdir(parents=True, exist_ok=True)

with open(VOCAB, encoding='utf-8') as f:
    data = json.load(f)

words = data['words']
print(f"Gerando áudio para {len(words)} palavras...")

for i, w in enumerate(words):
    path_la = OUT_DIR / f"{w['id']}_la.mp3"
    path_pt = OUT_DIR / f"{w['id']}_pt.mp3"

    if not path_la.exists():
        try:
            gTTS(text=w['latin'], lang='it', slow=True).save(str(path_la))  # italiano aproxima o clássico
            time.sleep(0.3)
        except Exception as e:
            print(f"  Erro {w['id']} (lat): {e}")

    if not path_pt.exists() and w.get('pronunciation_ptbr'):
        try:
            gTTS(text=w['pronunciation_ptbr'], lang='pt', slow=False).save(str(path_pt))
            time.sleep(0.3)
        except Exception as e:
            print(f"  Erro {w['id']} (pt): {e}")

    if (i+1) % 10 == 0:
        print(f"  {i+1}/{len(words)}...")

print(f"\n✓ Áudios gerados em {OUT_DIR}")
