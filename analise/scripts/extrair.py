"""Extrai as questões e o gabarito de cada edição em provas/<prova>/<edicao>/.

Gera provas/<prova>/<edicao>/questoes.json (fora do Git, porque contém o texto das provas):
  [{ "n": 1, "enunciado": "...", "alternativas": {"A": "...", ...}, "gabarito": "C", "anulada": false }]

Uso: .venv/bin/python analise/scripts/extrair.py [id-da-edicao ...]
"""
import json, os, re, sys
import pypdf

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
EDICOES = json.load(open(os.path.join(RAIZ, "analise", "edicoes.json")))["edicoes"]

LIXO = re.compile(
    r"Grupo Medcof|Todos os direitos reservados|Proibida reprodução|"
    r"PRM - ACESSO DIRETO|PROGRAMA DE RESIDÊNCIA COM ACESSO DIRETO|Tipo\s+0?1\s+–\s+Página|ADAceDirT|"
    r"^\s*Página \d+|^\s*CADERNO 01\s*Enamed|^\s*\d+\s*$(?#numero de pagina solto tratado depois)",
)
RESPOSTAS = {"A", "B", "C", "D", "E", "X", "*"}


def texto_paginas(pdf):
    return [(p.extract_text() or "") for p in pypdf.PdfReader(pdf).pages]


def recortar(ed, paginas):
    """Fica só com o caderno analisado (Tipo 01 no ENARE) e sem o questionário final do ENAMED."""
    if ed["prova"] == "enare":
        for i, t in enumerate(paginas[1:], 1):
            if re.search(r"Tipo\s+0?2\b|TIPO\s+0?2\b", t) or re.search(r"(?m)^\s*PROVA\s*$\s*^\s*0?2\s*$", t):
                paginas = paginas[:i]
                break
    texto = "\n".join(paginas)
    corte = texto.find("QUESTIONÁRIO DE PERCEPÇÃO")
    if corte > 0:
        texto = texto[:corte]
    return texto


FAMILIAS = {
    "QUESTÃO n": lambda k: rf"(?m)^\s*QUESTÃO\s+{k}\b\s*",
    "Questão n": lambda k: rf"(?m)^\s*Questão\s+{k}\b\s*",
    "n sozinho": lambda k: rf"(?m)^\s*0?{k}\s*$\n",
    "n - / n)": lambda k: rf"(?m)^\s*0?{k}\s*[-–)]\s*",
    "n.": lambda k: rf"(?m)^\s*0?{k}\s*\.\s+",
}


def achar_questoes(texto):
    """Procura 1, 2, 3... em sequência com cada família de padrão e fica com a que achar mais."""
    melhor = (0, None, [])
    for nome, pad in FAMILIAS.items():
        pos, inicios, k = 0, [], 1
        while True:
            m = re.compile(pad(k)).search(texto, pos)
            if not m:
                break
            inicios.append((k, m.start(), m.end()))
            pos, k = m.end(), k + 1
        if len(inicios) > melhor[0]:
            melhor = (len(inicios), nome, inicios)
    _, nome, inicios = melhor
    questoes = []
    for i, (k, ini, fim) in enumerate(inicios):
        fim_q = inicios[i + 1][1] if i + 1 < len(inicios) else len(texto)
        questoes.append((k, texto[fim:fim_q]))
    return nome, questoes


ALT = re.compile(r"(?m)^\s*\(?([A-E])\s*(?:\)|[-–](?=\s))\s*")


def limpar(s):
    linhas = [l for l in s.splitlines() if l.strip() and not LIXO.search(l)]
    return re.sub(r"\s+", " ", " ".join(linhas)).strip()


ALT_SIMPLES = re.compile(r"(?m)^\s*([A-E])\s+(?=\S)")  # "A Texto" (FELUMA 2026+), só como reserva


def separar(corpo):
    enun, alts = _separar(corpo, ALT)
    return (enun, alts) if len(alts) >= 2 else _separar(corpo, ALT_SIMPLES)


def _separar(corpo, padrao):
    ms = list(padrao.finditer(corpo))
    # alternativas: a última sequência A, B, C... do bloco
    seq = []
    for m in ms:
        letra = m.group(1)
        if letra == "A":
            seq = [m]
        elif seq and ord(letra) == ord(seq[-1].group(1)) + 1:
            seq.append(m)
    if len(seq) < 2:
        return limpar(corpo), {}
    enun = limpar(corpo[: seq[0].start()])
    alts = {}
    for i, m in enumerate(seq):
        fim = seq[i + 1].start() if i + 1 < len(seq) else len(corpo)
        alts[m.group(1)] = limpar(corpo[m.end():fim])
    return enun, alts


def ler_gabarito(ed, pdf, total):
    texto = "\n".join(texto_paginas(pdf))
    if ed["prova"] == "enare":
        # o PDF traz todos os programas: fica só com o bloco do Acesso Direto, tipo/prova 1
        m = re.search(r"(?i)acesso direto[^\n]*?(?:prova|tipo)\s*0?1\b", texto)
        if m:
            fim = re.search(r"(?i)(?:prova|tipo)\s*0?2\b", texto[m.end():])
            texto = texto[m.end(): m.end() + fim.start()] if fim else texto[m.end():]
    gab = {}
    # 1) pares "Q1 a"
    for n, r in re.findall(r"Q(\d+)\s*\n?\s*([a-eA-EX])\b", texto):
        gab.setdefault(int(n), r.upper())
    # 2) pares "1 A 11 Anulada" (ENAMED)
    if not gab:
        for n, r in re.findall(r"(?<![\d/])(\d{1,3})\s+(A|B|C|D|E|Anulada|Excluída)(?![a-z])", texto):
            gab.setdefault(int(n), "X" if r in ("Anulada", "Excluída") else r)
    # 3) grade: linha de números seguida de linha de respostas
    if len(gab) < total:
        linhas = [l.split() for l in texto.splitlines() if l.strip()]
        for a, b in zip(linhas, linhas[1:]):
            if len(a) >= 2 and all(t.isdigit() for t in a) and len(a) == len(b) and all(t in RESPOSTAS for t in b):
                for n, r in zip(a, b):
                    gab.setdefault(int(n), "X" if r == "*" else r)
    return {n: r for n, r in gab.items() if 1 <= n <= total}


def processar(ed):
    pasta = os.path.join(RAIZ, "provas", ed["prova"], ed["edicao"])
    texto = recortar(ed, texto_paginas(os.path.join(pasta, "prova.pdf")))
    familia, brutas = achar_questoes(texto)
    questoes = []
    for n, corpo in brutas:
        enun, alts = separar(corpo)
        questoes.append({"n": n, "enunciado": enun, "alternativas": alts})
    gab = ler_gabarito(ed, os.path.join(pasta, "gabarito.pdf"), len(questoes))
    for q in questoes:
        r = gab.get(q["n"])
        q["gabarito"] = None if r in (None, "X") else r
        q["anulada"] = r == "X"
    json.dump(questoes, open(os.path.join(pasta, "questoes.json"), "w"), ensure_ascii=False, indent=1)
    sem_alt = [q["n"] for q in questoes if len(q["alternativas"]) < 4]
    sem_gab = [q["n"] for q in questoes if q["n"] not in gab]
    print(f"{ed['id']:24} {familia:10} questões={len(questoes):3} gabarito={len(gab):3} "
          f"anuladas={sum(q['anulada'] for q in questoes):2} sem_alternativas={sem_alt[:8]} sem_gabarito={sem_gab[:8]}")


if __name__ == "__main__":
    alvo = set(sys.argv[1:])
    for ed in EDICOES:
        if (not alvo or ed["id"] in alvo) and not ed.get("mesmaProvaQue"):
            processar(ed)
