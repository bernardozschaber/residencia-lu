"""Mostra as questões de uma edição em formato compacto, para leitura e classificação.

Uso: .venv/bin/python analise/scripts/compacto.py psu-mg-2022 [inicio fim]
"""
import json, os, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
eds = {e["id"]: e for e in json.load(open(os.path.join(RAIZ, "analise", "edicoes.json")))["edicoes"]}
ed = eds[sys.argv[1]]
ini, fim = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (1, 999)
qs = json.load(open(os.path.join(RAIZ, "provas", ed["prova"], ed["edicao"], "questoes.json")))


def corta(s, n1=200, n2=150):
    return s if len(s) <= n1 + n2 + 10 else s[:n1] + " … " + s[-n2:]


for q in qs:
    if not ini <= q["n"] <= fim:
        continue
    alts = " ".join(f"{k}){v[:55]}" for k, v in q["alternativas"].items())
    print(f"{q['n']}{'†' if q['anulada'] else ''}| {corta(q['enunciado'])} || {alts}")
