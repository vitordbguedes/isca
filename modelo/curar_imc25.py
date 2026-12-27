"""Recorta e cura o subconjunto em português do Smishing Dataset (IMC 2025, CC BY 4.0).

Uso: python3 modelo/curar_imc25.py caminho/final_dataset_output.csv dados/externos/imc25-pt.csv

A curadoria foi feita lendo as 237 mensagens únicas, uma a uma. O índice é a ordem de
primeira aparição no arquivo original, depois de juntar textos iguais.
"""
import csv
import re
import sys

csv.field_size_limit(10**9)

# Mensagens verdadeiras que foram parar na base: código do WhatsApp, avisos antigolpe, campanhas.
LEGITIMAS = {5, 8, 28, 110, 177, 182, 220, 221, 222}
# Sem rótulo confiável: propaganda comum, texto cortado, duas mensagens coladas, outra língua, piada.
FORA = {2, 11, 15, 17, 39, 82, 90, 103, 111, 114, 127, 136, 146, 175, 176, 178, 179, 189, 204, 205, 207, 210, 219, 226, 227, 233, 234}
# Nomes próprios que escaparam da máscara original.
NOMES = re.compile(r"\b(GILMAR|JULIA|Manuel|Ana|Inma)\b")
REFERENCIA = re.compile(r"\b\d{3} \d{3} \d{3}\b")


def main(origem: str, destino: str) -> None:
    linhas = [r for r in csv.DictReader(open(origem, encoding="utf-8")) if (r["language"] or "").lower() in ("pt", "portuguese")]
    vistas: dict[str, dict] = {}
    for r in linhas:
        texto = re.sub(r"\s+", " ", r["text"]).strip()
        chave = re.sub(r"\W+", "", texto.lower())
        if chave not in vistas:
            vistas[chave] = {"texto": texto, "vezes": 0, "tipo": r["scam_type"], "encurtador": r["url_shortener"]}
        vistas[chave]["vezes"] += 1
    with open(destino, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["id", "rotulo", "tipo", "vezes", "texto"])
        for i, r in enumerate(vistas.values()):
            if i in FORA:
                continue
            texto = REFERENCIA.sub("<REF>", NOMES.sub("<NAMED_ENTITY>", r["texto"]))
            texto = re.sub(r"^\['|'\]$", "", texto).split("', '")[0]
            w.writerow([f"imc-{i:03d}", "legitima" if i in LEGITIMAS else "golpe", r["tipo"], r["vezes"], texto])


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
