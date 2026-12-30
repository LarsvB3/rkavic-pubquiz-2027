"""Simuleert de puntenverdeling over een hele avond (1 punt = 1 meter).

Gebruik: python hulp/simulatie.py
Elk team krijgt een willekeurige sterkte. Daarna spelen we de vijf rondes.
"""
import random
from statistics import mean

GRENS, N = 83, 20000


def avond(p):
    s = [min(.85, max(.3, random.gauss(.58, .08))) for _ in range(3)]
    pos = [0, 0, 0]

    def bij(t, x, finale=False):
        pos[t] = max(0, pos[t] + x)
        if not finale:
            pos[t] = min(GRENS, pos[t])

    for _ in range(p["cat_n"]):                       # categorie: het hoogste bod speelt
        t = random.choices(range(3), [1 + x for x in s])[0]
        bij(t, p["cat_goed"] if random.random() < s[t] else -p["cat_fout"])
    for n, w in ((p["voet_n"], p["voet"]), (p["muz_n"], p["muz"]), (p["team_n"], p["team"])):
        for _ in range(n):                            # alle teams antwoorden tegelijk
            for t in range(3):
                if random.random() < s[t]:
                    bij(t, w)
    voor = pos[:]
    over = [0, 0, 1, 1, 2, 2]                         # finale: 6 > 4 > 3 > 2 > 1, winnaar pakt alles
    for eruit in (2, 1, 1, 1):
        punt = [0] * len(over)
        for _ in range(random.randint(12, 18)):
            i = random.choices(range(len(over)), [s[t] for t in over])[0]
            punt[i] += 1 if random.random() < s[over[i]] + .05 else -1
        rang = sorted(range(len(over)), key=lambda i: (punt[i], random.random()))
        over = [t for i, t in enumerate(over) if i not in rang[:eruit]]
    bij(over[0], p["fin"], True)
    return voor, pos


def toon(naam, p):
    r = [avond(p) for _ in range(N)]
    kop = [max(v) for v, _ in r]
    print(f"\n{naam}: {p}")
    print(f"  koploper voor de finale   {mean(kop):5.1f} m   (aan de grens: {mean(k == GRENS for k in kop):.0%})")
    print(f"  gat 1-2 voor de finale    {mean(sorted(v)[2] - sorted(v)[1] for v, _ in r):5.1f} m   gat 1-3: {mean(max(v) - min(v) for v, _ in r):.1f} m")
    print(f"  finale wisselt de winnaar {mean(v.index(max(v)) != e.index(max(e)) for v, e in r):.0%}")
    print(f"  laatste wint alsnog       {mean(v.index(min(v)) == e.index(max(e)) for v, e in r):.0%}")
    print(f"  winnaar aan het eind      {mean(max(e) for _, e in r):5.1f} m   haalt 100 m: {mean(max(e) >= 100 for _, e in r):.0%}")
    print(f"  minstens 1 inhaalactie in de finale: {mean(sorted(range(3), key=lambda t: v[t]) != sorted(range(3), key=lambda t: e[t]) for v, e in r):.0%}")


if __name__ == "__main__":
    random.seed(1)
    basis = dict(cat_n=6, cat_goed=8, cat_fout=4, voet_n=12, voet=3, muz_n=10, muz=3, team_n=9, team=3)
    for m in (20, 25, 30):
        toon(f"Finale {m} m", {**basis, "fin": m})
