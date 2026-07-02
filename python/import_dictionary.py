#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
import_dictionary.py
=====================
Converte o "Dicionário do Latim Essencial" (Rezende & Bianchet) de PDF para
um arquivo JSON estruturado, usado pela página dictionary.html do Latin Master.

USO:
    python3 import_dictionary.py caminho/para/dicionario.pdf

Requer:
    - poppler-utils instalado (comando `pdftotext`), OU
    - pypdf (pip install pypdf) como alternativa automática

Saída:
    ../data/dictionary.json

NOTA SOBRE ORTOGRAFIA: o dicionário original usa a ortografia clássica
(sem as letras J e V -- todas as palavras usam I e U), conforme explicado
na introdução da própria obra ("Os latinos não conheciam os grafemas j e v").
O parser preserva essa grafia original em "headword".
"""

import json
import re
import subprocess
import sys
import shutil
import unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT_PATH = HERE.parent / "data" / "dictionary.json"

# ----------------------------------------------------------------------
# 1. EXTRACAO DE TEXTO
# ----------------------------------------------------------------------

def extract_text(pdf_path: str) -> str:
    if shutil.which("pdftotext"):
        result = subprocess.run(
            ["pdftotext", "-layout", pdf_path, "-"],
            capture_output=True, text=True, check=True
        )
        return result.stdout
    from pypdf import PdfReader
    reader = PdfReader(pdf_path)
    return "\n".join(page.extract_text() or "" for page in reader.pages)


# ----------------------------------------------------------------------
# 2. LOCALIZACAO DO CORPO DO DICIONARIO (ignora introducao e apendice)
# ----------------------------------------------------------------------

START_MARKERS = [r"A = abrevia"]
END_MARKERS = [r"A elabora[cç][aã]o deste ap[eê]ndice"]

SECTION_HEADER_RE = re.compile(r"^[A-Z](,\s*[A-Z])*$")

# Letra latina esperada para o lema de cada secao do dicionario.
# A secao "V" reune todas as palavras grafadas com "u" (pois o dicionario
# nao distingue u/v), e a secao final reune X e Z.
SECTION_EXPECTED_LETTERS = {
    "A": {"a"}, "B": {"b"}, "C": {"c"}, "D": {"d"}, "E": {"e"}, "F": {"f"},
    "G": {"g"}, "H": {"h"}, "I": {"i"}, "K": {"k"}, "L": {"l"}, "M": {"m"},
    "N": {"n"}, "O": {"o"}, "P": {"p"}, "Q": {"q"}, "R": {"r"}, "S": {"s"},
    "T": {"t"}, "V": {"u"}, "X, Z": {"x", "z"},
}

# Caracteres que SO existem em portugues (nunca em palavras latinas deste
# dicionario, que usa apenas macron/breve: a e i o u com ¯ ou ˘).
PT_ONLY_CHARS = set("çÇãÃõÕáÁéÉíÍóÓúÚâÂêÊôÔàÀ")

LEADING_WORD_RE = re.compile(r"^([A-Za-zĀ-ſ\u1E00-\u1EFF]+-?)")


def strip_diacritics(s: str) -> str:
    if not s:
        return ""
    nfkd = unicodedata.normalize("NFKD", s)
    return "".join(c for c in nfkd if not unicodedata.combining(c))


def slice_dictionary_body(full_text: str) -> str:
    text = full_text.replace("\x0c", "")
    start_idx = 0
    for pat in START_MARKERS:
        m = re.search(pat, text)
        if m:
            start_idx = m.start()
            break
    end_idx = len(text)
    for pat in END_MARKERS:
        m = re.search(pat, text)
        if m:
            end_idx = m.start()
            break
    return text[start_idx:end_idx]


# ----------------------------------------------------------------------
# 3. SEGMENTACAO EM VERBETES
# ----------------------------------------------------------------------

def is_plausible_new_entry(line: str, current_letter: str) -> bool:
    """True se a 1a palavra da linha parece ser um lema latino novo
    (e nao a continuacao de uma definicao em portugues quebrada de linha)."""
    m = LEADING_WORD_RE.match(line)
    if not m:
        return False
    word = m.group(1)
    rest = line[m.end():]
    # precisa ser seguida imediatamente por ',' ou '.' (sem espaco) -- e' assim
    # que o dicionario separa o lema das formas/definicao
    if not rest[:1] in (",", "."):
        return False
    if any(ch in PT_ONLY_CHARS for ch in word):
        return False
    expected = SECTION_EXPECTED_LETTERS.get(current_letter)
    if expected is None:
        return True
    first = strip_diacritics(word[0].lower())
    return first in expected


def split_into_raw_entries(body: str):
    lines = [ln.rstrip() for ln in body.split("\n")]
    entries = []
    current = []
    current_letter = "A"
    just_saw_header = False

    def flush():
        if current:
            joined = " ".join(s.strip() for s in current if s.strip())
            joined = re.sub(r"\s+", " ", joined).strip()
            if joined:
                entries.append((current_letter, joined))

    for raw_line in lines:
        line = raw_line.strip()
        if not line:
            continue
        if SECTION_HEADER_RE.match(line):
            flush()
            current = []
            current_letter = line.split(",")[0].strip()
            if "," in line:
                current_letter = line.strip()  # ex: "X, Z" mantem como esta
            just_saw_header = True
            continue

        starts_new = is_plausible_new_entry(line, current_letter)
        if not current and just_saw_header:
            # primeira linha de conteudo logo apos o cabecalho da secao:
            # e sempre um novo verbete, mesmo que o regex nao tenha pego
            # (ex: "A = abreviatura de Aulus...")
            starts_new = True

        if starts_new:
            flush()
            current = [line]
        else:
            if current:
                current.append(line)
        just_saw_header = False

    flush()
    return entries


# ----------------------------------------------------------------------
# 4. PARSE DETALHADO DE CADA VERBETE
# ----------------------------------------------------------------------

GENDER_PATTERNS = [
    (re.compile(r"^m\.?\s*e\s*f\.?$", re.I), "masculino e feminino"),
    (re.compile(r"^f\.?\s*e\s*m\.?$", re.I), "masculino e feminino"),
    (re.compile(r"^m\.?\s*e\s*n\.?$", re.I), "masculino e neutro"),
    (re.compile(r"^f\.?\s*e\s*n\.?$", re.I), "feminino e neutro"),
    (re.compile(r"^m\.?,?\s*f\.?\s*e\s*n\.?$", re.I), "comum de três gêneros"),
    (re.compile(r"^m\.?$", re.I), "masculino"),
    (re.compile(r"^f\.?$", re.I), "feminino"),
    (re.compile(r"^n\.?$", re.I), "neutro"),
    (re.compile(r"^comum.*$", re.I), "comum de dois gêneros"),
]

VERB_INFINITIVE_HINTS = ("are", "ăre", "āre", "ari", "āri", "ĕre", "ere",
                          "ire", "īre", "iri", "īri", "esse")


def gender_label(content: str):
    c = content.strip()
    for pat, label in GENDER_PATTERNS:
        if pat.match(c):
            return label
    return None


def strip_trailing_groups(text: str):
    """Remove (e devolve) grupos entre parenteses/colchetes colados ao FIM
    do texto. Retorna (texto_sem_grupos, [lista_de_conteudos_em_ordem])."""
    groups = []
    t = text.rstrip()
    while True:
        m = re.search(r"[\(\[]([^\(\)\[\]]*)[\)\]]\.?\s*$", t)
        if not m:
            break
        groups.append(m.group(1).strip())
        t = t[:m.start()].rstrip()
        if t.endswith(","):
            t = t[:-1].rstrip()
    groups.reverse()
    return t.strip(), groups


def strip_leading_groups(text: str):
    """Remove (e devolve) grupos entre parenteses/colchetes colados ao
    INICIO do texto (apos espacos)."""
    groups = []
    t = text.lstrip()
    while True:
        m = re.match(r"^[\(\[]([^\(\)\[\]]*)[\)\]]\.?\s*", t)
        if not m:
            break
        groups.append(m.group(1).strip())
        t = t[m.end():]
    return t.strip(), groups


def find_header_split(raw: str) -> int:
    """Encontra a posicao do primeiro '.' fora de parenteses/colchetes --
    fim do 'cabecalho morfologico' (lema + formas [+ genero])."""
    depth = 0
    for i, ch in enumerate(raw):
        if ch in "([":
            depth += 1
        elif ch in ")]":
            depth = max(0, depth - 1)
        elif ch == "." and depth == 0:
            return i
    return len(raw)


def classify_pos(forms_no_gender: str, gender: str, is_xref: bool) -> str:
    if is_xref:
        return "remissão"
    if gender:
        return "substantivo"
    low = strip_diacritics(forms_no_gender).lower()
    tokens = [t.strip() for t in low.split(",") if t.strip()]
    if any(any(tok.endswith(h) for h in ("are", "ari", "ere", "ire", "iri", "esse")) for tok in tokens):
        return "verbo"
    if "sum" in tokens or low.endswith(" sum"):
        return "verbo"
    if len(tokens) >= 2 and all(re.match(r"^-?[a-z]+$", t) for t in tokens):
        last = tokens[-1]
        if last in ("um", "a", "e", "is") or last.endswith(("um", "a", "e", "is", "es")):
            return "adjetivo"
    if len(tokens) <= 1 and "," not in forms_no_gender:
        return "invariável"
    return "outro"


def parse_entry(letter: str, raw: str, idx: int):
    raw = raw.strip()
    if not raw:
        return None

    cut = find_header_split(raw)
    header = raw[:cut].strip()
    definition_raw = raw[cut + 1:].strip() if cut < len(raw) else ""

    m = LEADING_WORD_RE.match(header)
    lemma = m.group(1) if m else header.split(",")[0].strip()
    if not lemma:
        return None

    # genero (e eventualmente outro grupo) podem ter ficado colados ao
    # FINAL do cabecalho quando nao havia ponto antes do parenteses
    # (padrao tipico de substantivos: "abacus,-i, (m.)")
    header_wo_groups, trailing_groups = strip_trailing_groups(header)

    gender = None
    etym_from_header = None
    leftover_trailing = []
    for g in trailing_groups:
        lbl = gender_label(g)
        if lbl and gender is None:
            gender = lbl
        elif "-" in g and etym_from_header is None:
            etym_from_header = g
        else:
            leftover_trailing.append(g)

    forms = header_wo_groups
    if forms.endswith(","):
        forms = forms[:-1].rstrip()

    # etimologia (e eventual genero, raramente) podem estar no INICIO da
    # definicao (padrao tipico de verbos: ". (ad-colo). Habitar...")
    definition, leading_groups = strip_leading_groups(definition_raw)
    etymology = etym_from_header
    for g in leading_groups:
        lbl = gender_label(g)
        if lbl and gender is None:
            gender = lbl
        elif etymology is None:
            etymology = g
        else:
            etymology = etymology + "; " + g

    is_xref = bool(re.match(r"^(ver\s+tamb[eé]m|ver\b|tb\.)", definition, re.IGNORECASE))
    if not definition and leftover_trailing:
        definition = "; ".join(leftover_trailing)

    pos = classify_pos(forms[len(lemma):].lstrip(", "), gender, is_xref)

    return {
        "id": f"{letter}-{idx:05d}",
        "letter": letter if letter != "X, Z" else (
            "X" if strip_diacritics(lemma[0].lower()) == "x" else "Z"),
        "headword": lemma,
        "forms": forms if forms != lemma else "",
        "gender": gender,
        "etymology": etymology,
        "definition_pt": definition,
        "pos": pos,
        "is_xref": is_xref,
        "raw": raw,
    }


FRAGMENT_RE = re.compile(r"^[A-Za-zĀ-ſ\u1E00-\u1EFF]+\.\Z")


def merge_orphan_fragments(entries: list) -> list:
    """Algumas quebras de linha do PDF originam um 'verbete fantasma' que e'
    na verdade só a última palavra da definição anterior (ex.: 'aderir.').
    Esses casos são identificáveis com segurança: o bloco inteiro do
    verbete e' apenas uma palavra seguida de ponto, sem forma, genero,
    etimologia ou qualquer outro conteudo -- nenhum verbete real do
    dicionario e' assim (todo verbete real tem ao menos uma definicao)."""
    cleaned = []
    for e in entries:
        if FRAGMENT_RE.match(e["raw"]) and cleaned:
            prev = cleaned[-1]
            extra = e["raw"]
            prev["raw"] = (prev["raw"].rstrip() + " " + extra).strip()
            prev["definition_pt"] = (prev["definition_pt"].rstrip() + " " + extra).strip()
            continue
        cleaned.append(e)
    return cleaned


def build_search_key(entry: dict) -> str:
    return strip_diacritics(entry["headword"]).lower()


def main():
    if len(sys.argv) < 2:
        print("Uso: python3 import_dictionary.py caminho/para/dicionario.pdf")
        sys.exit(1)

    pdf_path = sys.argv[1]
    print(f"Lendo {pdf_path} ...")
    full_text = extract_text(pdf_path)
    print(f"  -> {len(full_text):,} caracteres extraidos")

    body = slice_dictionary_body(full_text)
    print(f"  -> corpo do dicionario: {len(body):,} caracteres")

    raw_entries = split_into_raw_entries(body)
    print(f"  -> {len(raw_entries):,} blocos de verbete identificados")

    entries = []
    counters = {}
    for letter, raw in raw_entries:
        counters[letter] = counters.get(letter, 0) + 1
        e = parse_entry(letter, raw, counters[letter])
        if e:
            e["search_key"] = build_search_key(e)
            entries.append(e)

    before = len(entries)
    entries = merge_orphan_fragments(entries)
    print(f"  -> {before - len(entries):,} fragmentos de quebra de linha mesclados de volta")

    pos_counts = {}
    letter_counts = {}
    for e in entries:
        pos_counts[e["pos"]] = pos_counts.get(e["pos"], 0) + 1
        letter_counts[e["letter"]] = letter_counts.get(e["letter"], 0) + 1

    letters = sorted(letter_counts.keys())

    payload = {
        "source": "Dicionário do Latim Essencial — Rezende, A. M. & Bianchet, S. B. (Autêntica, 2014)",
        "note": "Importado automaticamente a partir do PDF para fins de estudo pessoal offline.",
        "total_entries": len(entries),
        "letters": letters,
        "pos_distribution": pos_counts,
        "entries": entries,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))

    print(f"\nOK! {len(entries):,} verbetes gravados em {OUT_PATH}")
    print("Distribuicao por classe gramatical detectada:")
    for k, v in sorted(pos_counts.items(), key=lambda kv: -kv[1]):
        print(f"   {k:15s} {v:6d}")
    print("\nVerbetes por letra:")
    for k in letters:
        print(f"   {k:3s} {letter_counts[k]:6d}")


if __name__ == "__main__":
    main()
