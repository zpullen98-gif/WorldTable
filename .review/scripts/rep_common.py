"""Shared loaders for the repetition scripts (review 02). Read only. Run from anywhere."""
import json, os, re, unicodedata, math, collections
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
D = os.path.join(ROOT, 'src/lib/data')
OUT = os.environ.get('WTREVIEW_OUT', '/tmp/wtreview')
os.makedirs(OUT, exist_ok=True)

def load(p):
    with open(os.path.join(D, p), encoding='utf-8') as f:
        return json.load(f)

def pack():
    with open(os.path.join(ROOT, 'static/shared/packs/brennans-new-orleans.v1.oothouse.json'), encoding='utf-8') as f:
        return json.load(f)['house']

def cuisine():
    idx = load('cuisine/index.json')
    out = []
    for f in sorted(os.listdir(os.path.join(D, 'cuisine'))):
        if f.startswith('ch-'):
            out.append(load('cuisine/' + f))
    return idx, out

def mv(x):
    return x.get('value') if isinstance(x, dict) else x

def fold(s):
    s = unicodedata.normalize('NFKD', s or '')
    s = ''.join(c for c in s if not unicodedata.combining(c)).lower()
    s = s.replace('\u2019', "'").replace('&', ' and ')
    return ' '.join(re.findall(r'[a-z0-9]+', s))

STOP = set('the a an and or of in on to is are it its with for at as by from that this be not no one two you your our what which how does do into than then so but they them their his her was were has have had will would can'.split())

def toks(s):
    return [w[:-1] if len(w) > 3 and w.endswith('s') else w for w in fold(s).split() if w not in STOP]

def shingles(s, n=4):
    w = fold(s).split()
    return {' '.join(w[i:i+n]) for i in range(len(w) - n + 1)}

def facts(s):
    """Hard facts that can be lost in a cut: numbers with units, and capitalised words not opening a sentence."""
    s = s or ''
    nums = set(re.findall(r'\d+(?:[.,]\d+)?', s))
    caps = set()
    for m in re.finditer(r"(?<![.!?:]\s)(?<!^)\b([A-Z\u00c0-\u00de][a-z\u00df-\u00ff'\u2019]{2,})", s):
        caps.add(fold(m.group(1)))
    return nums | caps

def tfidf(docs):
    df = collections.Counter()
    tl = [collections.Counter(toks(d)) for d in docs]
    for t in tl:
        df.update(t.keys())
    N = len(docs)
    vec = []
    for t in tl:
        v = {w: (1 + math.log(c)) * math.log(N / df[w]) for w, c in t.items()}
        n = math.sqrt(sum(x * x for x in v.values())) or 1
        vec.append({w: x / n for w, x in v.items()})
    return vec

def similar_pairs(docs, th, rare=200):
    vec = tfidf(docs)
    inv = collections.defaultdict(list)
    for i, v in enumerate(vec):
        for w in v:
            inv[w].append(i)
    seen = collections.defaultdict(float)
    out = []
    for i, v in enumerate(vec):
        cand = set()
        for w in sorted(v, key=v.get, reverse=True)[:8]:
            if len(inv[w]) <= rare:
                cand.update(j for j in inv[w] if j > i)
        for j in cand:
            u = vec[j]
            s = sum(x * u.get(w, 0) for w, x in v.items())
            if s >= th:
                out.append((round(s, 3), i, j))
    return sorted(out, reverse=True)
