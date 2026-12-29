"""(c) sentences and paragraphs stored more than once, per field family."""
from rep_common import *
idx, chs = cuisine(); H = pack()
S = collections.defaultdict(list); P = collections.defaultdict(list)
def walk(o, where):
    if isinstance(o, dict):
        if set(o) >= {'value', 'by'}: return walk(o['value'], where)
        for k, v in o.items():
            if k in ('url','sources','source','film','films','image','href','reviewedOn','history','pack','app','build','removed','videos'): continue
            walk(v, (where[0], where[1], k))
    elif isinstance(o, list):
        for v in o: walk(v, where)
    elif isinstance(o, str) and len(o.split()) >= 7:
        if len(o.split()) >= 20: P[fold(o)].append((where, o))
        for s in re.split(r'(?<=[.!?])\s+', o):
            if len(s.split()) >= 7: S[fold(s)].append((where, s))
def each(name, rows, key):
    for r in rows: walk(r, (name, r.get(key), ''))
for ch in chs: each('cuisine', ch['entries'], 'slug')
each('lexicon', load('lexicon.json'), 'slug')
each('fieldbook', load('culinary-foundations.json')['entries'], 'id')
each('deck', load('floor-deck.json')['cards'], 'id')
each('primer', load('primers.json')['primers'], 'subsection')
each('technique', load('techniques.json'), 'slug')
each('standard', load('technique-standards.json'), 'slug')
each('plate', load('plates.json')['plates'], 'slug')
for k in ('dishes','components','mustKnows','lexicon','scenarios','mixUps','wines','cocktails','askAtLineup'):
    each('pack.'+k, H[k], 'id')
rep = {k: v for k, v in S.items() if len(v) > 1}
print('distinct sentences', len(S), 'stored twice or more', len(rep), 'extra copies', sum(len(v)-1 for v in rep.values()))
fam = collections.Counter()
for v in rep.values():
    fam[' + '.join(sorted({w[0][0] for w in v}))] += 1
print(fam.most_common(22))
for k, v in sorted(rep.items(), key=lambda kv: -len(kv[1]))[:22]:
    print(len(v), sorted({w[0][0] for w in v}), v[0][1][:150], [w[0][1] for w in v][:3])
pr = {k: v for k, v in P.items() if len(v) > 1}
print('whole paragraphs repeated', len(pr), sum(len(v)-1 for v in pr.values()))
pf = collections.Counter(' + '.join(sorted({w[0][0]+'.'+w[0][2] for w in v})) for v in pr.values()); print(pf.most_common(14))
# openings
for name, texts in (('cuisine what', [s['paras'][0] for ch in chs for e in ch['entries'] for s in e['sections'] if s['key']=='what']),
                    ('cuisine brennans', [s['paras'][0] for ch in chs for e in ch['entries'] for s in e['sections'] if s['key']=='brennans']),
                    ('primer lede', [p['lede'] for p in load('primers.json')['primers']]),
                    ('dish kept', [k['a'] for d in H['dishes'] for k in d.get('kept',[])]),
                    ('deck guest', [c['guest'] for c in load('floor-deck.json')['cards']]),
                    ('field guest', [c['guest'] for c in load('culinary-foundations.json')['entries']]),
                    ('field kitchen', [c.get('kitchen','') for c in load('culinary-foundations.json')['entries']])):
    c = collections.Counter(' '.join(t.split()[:4]) for t in texts)
    print(name, len(texts), 'distinct', len(set(texts)), c.most_common(5))
phr = ['confirm at lineup','ask the kitchen','recipes vary','confirm with the kitchen','until november 2026','at lineup','house guide','the sheet says']
allt = [(w[0][0], s) for v in S.values() for w, s in v]
for p in phr:
    c = collections.Counter(n for n, s in allt if p in fold(s))
    print(p, sum(c.values()), c.most_common(5))
# same sentence shown twice on one dish page
H_ = 0
for d in H['dishes']:
    seen = collections.Counter(); 
    def g(o):
        if isinstance(o, str):
            for s in re.split(r'(?<=[.!?])\s+', o):
                if len(s.split())>=7: seen[fold(s)] += 1
        elif isinstance(o, dict): [g(v) for k,v in o.items() if k not in('sources',)]
        elif isinstance(o, list): [g(v) for v in o]
    g(d); H_ += sum(v-1 for v in seen.values() if v>1)
    if d['name'] in ('Eggs Hussarde','Louisiana Oysters'):
        print(d['name'], 'fields', {k: len(json.dumps(d[k]).split()) for k in d}, 'kept qs', [k['q'] for k in d['kept']], 'repeat sentences', sum(v-1 for v in seen.values() if v>1))
print('repeat sentences inside single dish records', H_)
