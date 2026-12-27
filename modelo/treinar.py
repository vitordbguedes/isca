"""Treina e mede a leitura da Isca.

Três partes, todas regressões logísticas pequenas:
1. texto: palavras e pares de palavras;
2. sinais: as regras do motor, com peso aprendido e direção travada
   (sinal contra nunca tira pontos, sinal a favor nunca soma);
3. junção: sinais, combinações e a nota do texto em uma conta só.

A validação é cruzada por família de texto: mensagens quase iguais ficam sempre do mesmo lado.
"""
import json
import math
import os
import re
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
from scipy.optimize import minimize
from sklearn.model_selection import StratifiedGroupKFold

RAIZ = Path(__file__).resolve().parent.parent
PRIVADO = Path(os.environ.get("ISCA_CORPUS", "/root/corpus"))
SEMENTE = 20261227
MIN_DF = 3
L2_TEXTO = 1.2
L2_SINAIS = 0.6


def logistica(X, y, peso, l2, limites=None, livre=()):
    """Regressão logística com L2, peso por exemplo e limites por coeficiente."""
    n, d = X.shape
    pen = np.full(d, l2)
    for j in livre:
        pen[j] = 0.0

    def f(w):
        z = X @ w[:-1] + w[-1]
        m = np.where(y == 1, z, -z)
        perda = np.sum(peso * np.logaddexp(0, -m)) + 0.5 * np.sum(pen * w[:-1] ** 2)
        g = -peso * np.where(y == 1, 1, -1) / (1 + np.exp(m))
        return perda, np.append(X.T @ g + pen * w[:-1], g.sum())

    r = minimize(f, np.zeros(d + 1), jac=True, method="L-BFGS-B", bounds=(limites + [(None, None)]) if limites else None, options={"maxiter": 500})
    return r.x[:-1], r.x[-1]


def pesos_de_origem(y, origem):
    """Cada origem pesa o mesmo dentro da sua classe, e as duas classes pesam o mesmo."""
    w = np.zeros(len(y))
    for c in (0, 1):
        ors = sorted({o for o, v in zip(origem, y) if v == c})
        for o in ors:
            i = [k for k in range(len(y)) if y[k] == c and origem[k] == o]
            w[i] = len(y) / 2 / len(ors) / len(i)
    return w


def familias(msgs, corte=0.45):
    """Junta mensagens de SMS real que compartilham quase todas as palavras (Jaccard, ligação simples)."""
    pai = list(range(len(msgs)))

    def acha(i):
        while pai[i] != i:
            pai[i] = pai[pai[i]]
            i = pai[i]
        return i

    conj = [set(m["termos"]) for m in msgs]
    for i in range(len(msgs)):
        for j in range(i + 1, len(msgs)):
            u = len(conj[i] | conj[j])
            if u and len(conj[i] & conj[j]) / u >= corte:
                pai[acha(i)] = acha(j)
    dono = {}
    for i, m in enumerate(msgs):
        chave = m["familia"] or f"s-{acha(i)}"
        # textos quase iguais entre arquivos também ficam juntos
        dono.setdefault(acha(i), chave)
    return [dono[acha(i)] if not m["familia"] else m["familia"] for i, m in enumerate(msgs)]


class Texto:
    def ajustar(self, ts, y, w):
        df = defaultdict(int)
        for t in ts:
            for x in t:
                df[x] += 1
        self.v = {x: i for i, x in enumerate(sorted(x for x, n in df.items() if n >= MIN_DF))}
        self.w, self.b = logistica(self.matriz(ts), y, w, L2_TEXTO)
        return self

    def matriz(self, ts):
        X = np.zeros((len(ts), len(self.v)))
        for i, t in enumerate(ts):
            js = [self.v[x] for x in t if x in self.v]
            if js:
                X[i, js] = 1 / math.sqrt(len(js))
        return X

    def nota(self, ts):
        return self.matriz(ts) @ self.w + self.b


def main():
    d = json.loads((PRIVADO / "extraido.json").read_text())
    M = d["mensagens"]
    ids = [r["id"] for r in d["regras"]]
    sent = {r["id"]: r["sentido"] for r in d["regras"]}
    combos = d["combinacoes"]
    y = np.array([int(m["golpe"]) for m in M])
    origem = [m["origem"] for m in M]
    G = np.array(familias(M))
    T = [m["termos"] for m in M]
    S = np.array([[1.0 if i in set(m["sinais"]) else 0.0 for i in ids] + [1.0 if c in m["combinacoes"] else 0.0 for c in combos] for m in M])
    lim = [(0, None) if sent[i] == "contra" else (None, 0) for i in ids] + [(0, None)] * len(combos)
    W = pesos_de_origem(y, origem)
    ns = S.shape[1]

    def linha(m):
        return [1.0 if i in m["sinais"] else 0.0 for i in ids] + [1.0 if c in m["combinacoes"] else 0.0 for c in combos]

    # versões revisadas dos modelos de marca, avaliadas por um modelo que nunca viu aquela fonte
    REV = {v: (np.array([linha(m.get(v, m)) for m in M]), [m.get(v, m)["termos"] for m in M]) for v in ("so_trocas", "com_prova")}

    def ajusta(tr, com=("sinais", "texto"), semente=0):
        """Devolve uma função que dá a nota de novos exemplos, sem olhar para eles."""
        w = pesos_de_origem(y[tr], [origem[i] for i in tr])
        Ttr = [T[i] for i in tr]
        zt = np.zeros(len(tr))
        if "texto" in com:
            for a, b in StratifiedGroupKFold(5, shuffle=True, random_state=semente).split(tr, y[tr], G[tr]):
                zt[b] = Texto().ajustar([Ttr[i] for i in a], y[tr][a], w[a]).nota([Ttr[i] for i in b])
        texto = Texto().ajustar(Ttr, y[tr], w)
        X = np.column_stack([S[tr] if "sinais" in com else np.zeros((len(tr), ns)), zt])
        coef, b0 = logistica(X, y[tr], w, L2_SINAIS, lim + [(0, None)], livre=(ns,))
        if "texto" not in com:
            coef[-1] = 0
        return texto, coef, b0, lambda idx, S=S, T=T: (S[idx] if "sinais" in com else np.zeros((len(idx), ns))) @ coef[:-1] + coef[-1] * texto.nota([T[i] for i in idx]) + b0

    resultado = {}
    for nome, com in (("juntos", ("sinais", "texto")), ("so_regras", ("sinais",)), ("so_texto", ("texto",))):
        P = np.zeros((3, len(M)))
        R = {v: np.zeros((3, len(M))) for v in REV}
        for rep in range(3):
            for tr, te in StratifiedGroupKFold(5, shuffle=True, random_state=SEMENTE + rep).split(S, y, G):
                nota = ajusta(tr, com, rep)[3]
                P[rep, te] = nota(te)
                if nome == "juntos":
                    for v, (Sv, Tv) in REV.items():
                        R[v][rep, te] = nota(te, Sv, Tv)
        resultado[nome] = P.mean(0)
        if nome == "juntos":
            resultado |= {v: x.mean(0) for v, x in R.items()}

    texto, coef, b0, _ = ajusta(np.arange(len(M)))
    z = resultado["juntos"]
    # limiares: saem das notas fora da amostra, com teto de alarme falso nas legítimas de cada origem
    leg = {o: np.sort(z[[i for i in range(len(M)) if y[i] == 0 and origem[i] == o]]) for o in ("escrita", "modelo-de-marca")}
    corte_golpe = max(float(np.quantile(leg["escrita"], 0.99)), float(np.quantile(leg["modelo-de-marca"], 0.95)))
    corte_confira = float(np.quantile(leg["escrita"], 0.93))
    sig = lambda v: 1 / (1 + math.exp(-v))
    pesos = {
        "versao": "1",
        "sinais": {i: round(float(c), 4) for i, c in zip(ids, coef)},
        "combinacoes": {i: round(float(c), 4) for i, c in zip(combos, coef[len(ids):ns])},
        "texto": {"intercepto": round(float(texto.b), 4), "peso": round(float(coef[-1]), 4), "palavras": {t: round(float(texto.w[j]), 4) for t, j in texto.v.items() if abs(texto.w[j]) >= 0.02}},
        "intercepto": round(float(b0), 4),
        "limiares": {"confira": round(sig(min(corte_confira, corte_golpe - 0.5)), 4), "golpe": round(sig(corte_golpe), 4)},
    }
    (RAIZ / "motor/pesos.json").write_text(json.dumps(pesos, ensure_ascii=False, indent=0, separators=(",", ":")) + "\n")
    notas = [{"id": m["id"], "origem": m["origem"], "fonte": m["fonte"], "familia": str(g), "golpe": bool(m["golpe"]), **{k: round(float(v[i]), 4) for k, v in resultado.items()}} for i, (m, g) in enumerate(zip(M, G))]
    (PRIVADO / "notas.json").write_text(json.dumps({"semente": SEMENTE, "limiares": pesos["limiares"], "notas": notas}))
    print("mensagens", len(M), "familias", len(set(G)), "palavras", len(pesos["texto"]["palavras"]))
    print("limiares", pesos["limiares"])
    print({k: v for k, v in sorted(pesos["sinais"].items(), key=lambda kv: -kv[1])})
    print(pesos["combinacoes"], "peso do texto", pesos["texto"]["peso"], "base", pesos["intercepto"])
    mm = [i for i in range(len(M)) if origem[i] == "modelo-de-marca"]
    for v in ("juntos", "so_trocas", "com_prova"):
        print("marcas", v, "golpe", int((resultado[v][mm] >= corte_golpe).sum()), "confira+", int((resultado[v][mm] >= min(corte_confira, corte_golpe - 0.5)).sum()), "de", len(mm))
    for k, v in resultado.items():
        if k in REV:
            continue
        for corte, nome in ((corte_golpe, "golpe"), (min(corte_confira, corte_golpe - 0.5), "confira")):
            linha = []
            for o, g in (("sms-real", 1), ("golpe-2026", 1), ("escrita", 1), ("escrita", 0), ("modelo-de-marca", 0)):
                idx = [i for i in range(len(M)) if origem[i] == o and y[i] == g]
                linha.append(f"{o}/{'golpe' if g else 'legit'} {np.mean(v[idx] >= corte):.3f} (n={len(idx)})")
            print(k, nome, " | ".join(linha))


if __name__ == "__main__":
    main()
