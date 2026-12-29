"""(a) one term, several homes: match by folded name and alias, measure likeness and one-sided facts."""
from rep_common import *

recs = []  # home, id, names, text, extra
def add(home, i, names, text, **kw):
    names = [n for n in names if n]
    recs.append(dict(home=home, id=i, name=names[0], keys={fold(n) for n in names} - {''}, text=text or '', **kw))

for e in load('lexicon.json'):
    add('lexicon', e['slug'], [e['term']], e['definition'])
for e in load('culinary-foundations.json')['entries']:
    add('fieldbook', e['id'], [e['term']] + e.get('aliases', []), ' '.join(e.get(k) or '' for k in ('definition','kitchen','compare','guest','correction')), ref=e.get('ref'), definition=e['definition'])
for c in load('floor-deck.json')['cards']:
    add('deck', c['id'], [c['term']] + c.get('aliases', []), ' '.join(c.get(k) or '' for k in ('gist','why','notThis','note','guest','origin')), definition=c.get('why',''), lex=c.get('lexiconSlug'))
idx, chs = cuisine()
def flat(e):
    out = [e.get('summary',''), e.get('guest','')]
    for s in e.get('sections', []): out += s.get('paras', [])
    for r in (e.get('ratios') or []) + (e.get('temps') or []): out.append(' '.join(str(v) for v in r.values()))
    for r in e.get('faults') or []: out.append(' '.join(r.values()))
    for b in e.get('brennans') or []: out.append(b.get('how',''))
    return ' '.join(out)
for ch in chs:
    for e in ch['entries']:
        t = e['title']
        names = [t, re.sub(r'^(The|A|An) ', '', t)]
        add('cuisine', e['slug'], names, flat(e), chapter=ch['key'])
for t in load('techniques.json'):
    add('technique', t['slug'], [t['label']], t['definition'])
for t in load('technique-standards.json'):
    add('standard', t['slug'], [t['label'].split(':')[0], t['label']], ' '.join(m['text'] for m in t['marks']) + ' ' + t.get('fault',''))
H = pack()
for c in H['components']:
    add('component', c['id'], [c['name']], mv(c.get('explain')) or '', kind=c['kind'])
for m in H['mustKnows']:
    add('mustknow', m['id'], [m['title']], mv(m.get('body')) or '')
for x in H['lexicon']:
    add('houseword', x['id'], [x['term']], ' '.join(mv(x.get(k)) or '' for k in ('explain','toGuest','meaning')))
for p in load('plates.json')['plates']:
    add('plate', p['slug'], [p['title']], json.dumps(p.get('teaching') or ''))

# join on any shared key (union find)
par = list(range(len(recs)))
def find(i):
    while par[i] != i:
        par[i] = par[par[i]]; i = par[i]
    return i
bykey = collections.defaultdict(list)
for i, r in enumerate(recs):
    for k in r['keys']: bykey[k].append(i)
for k, l in bykey.items():
    for i in l[1:]: par[find(i)] = find(l[0])
groups = collections.defaultdict(list)
for i, r in enumerate(recs): groups[find(i)].append(r)
multi = [g for g in groups.values() if len({(r['home']) for r in g}) > 1]
within = [g for g in groups.values() for h, c in collections.Counter(r['home'] for r in g).items() if c > 1]

def contain(a, b):
    A, B = shingles(a, 6), shingles(b, 6)
    return len(A & B) / max(1, min(len(A), len(B)))

print('records', len(recs), collections.Counter(r['home'] for r in recs))
print('names in 2+ homes', len(multi), 'in 3+', sum(len({r['home'] for r in g}) >= 3 for g in multi), 'in 4+', sum(len({r['home'] for r in g}) >= 4 for g in multi))
pairs = collections.Counter(); copied = collections.Counter(); examples = collections.defaultdict(list)
for g in multi:
    seen = set()
    for a in g:
        for b in g:
            if a['home'] < b['home']:
                c = contain(a['text'], b['text'])
                k = (a['home'], b['home'])
                if k not in seen: pairs[k] += 1; seen.add(k)
                band = 'copy' if c >= .5 else 'partial' if c >= .1 else 'own words'
                copied[k + (band,)] += 1
                if a['text'] and b['text']:
                    fa, fb = facts(a['text']), facts(b['text'])
                    examples[k].append((round(c,2), a['name'], a['id'], b['id'], len(a['text'].split()), len(b['text'].split()), sorted(fa - fb)[:8], sorted(fb - fa)[:8]))
for k, v in pairs.most_common():
    print(k, 'names', v, {b: copied[k+(b,)] for b in ('copy','partial','own words')})
json.dump({'|'.join(k): sorted(v, reverse=True) for k, v in examples.items()}, open(OUT+'/terms_pairs.json','w'), indent=1)
json.dump([[(r['home'], r['id'], r['name']) for r in g] for g in sorted(multi, key=len, reverse=True)], open(OUT+'/terms_groups.json','w'), indent=0)
for k in [('deck','fieldbook'), ('deck','lexicon'), ('cuisine','fieldbook'), ('cuisine','lexicon'), ('cuisine','deck'), ('component','cuisine'), ('component','lexicon'),('component','deck'), ('technique','lexicon'), ('cuisine','technique'),('component','houseword'),('component','mustknow')]:
    v = examples.get(k) or []
    print('\n##', k, len(v)); 
    for x in sorted(v, reverse=True)[:2] + sorted(v)[:1]: print('  ', x)
print('\nWITHIN one home:', len(within))
c = collections.Counter(g[0]['home'] for g in within)
w = collections.defaultdict(list)
for k, g in groups.items():
    hs = collections.defaultdict(list)
    for r in g: hs[r['home']].append(r)
    for h, l in hs.items():
        if len(l) > 1:
            w[h].append([(r['id'], r['name'], round(contain(l[0]['text'], r['text']),2)) for r in l])
for h, l in w.items():
    print(h, len(l), l[:8])
# fieldbook entries that borrow a deck card
fb = [r for r in recs if r['home']=='fieldbook']
refs = collections.Counter((r['ref'] or '-:')[:2] for r in fb)
dk = {c['id']: c for c in load('floor-deck.json')['cards']}
same = sum(1 for r in fb if (r['ref'] or '').startswith('c:') and dk.get(r['ref'][2:], {}).get('why') == r['definition'])
print('\nfieldbook ref kinds', refs, 'definition identical to deck why', same)

# move-before-cut sheet: per repeated name, the proposed home and what only the other copies hold
ORDER = ['cuisine', 'lexicon', 'deck', 'fieldbook', 'component', 'technique', 'houseword', 'mustknow', 'standard', 'plate']
rows, lose = ['name\thome\tother\tonly_in_other'], 0
for g in multi:
    g = sorted(g, key=lambda r: ORDER.index(r['home']))
    h = g[0]; hf = facts(h['text']); hn = fold(h['text']); any_ = False
    for r in g[1:]:
        only = sorted(f for f in facts(r['text']) - hf if f not in hn)
        if only:
            any_ = True
            rows.append('\t'.join([h['name'], h['home'] + ':' + h['id'], r['home'] + ':' + r['id'], ', '.join(only)]))
    lose += any_
open(OUT + '/move_before_cut.tsv', 'w').write('\n'.join(rows))
print('\ngroups where a shorter copy holds a number or name the proposed home lacks', lose, 'of', len(multi), 'rows', len(rows) - 1)
for n in ('Beurre blanc', 'Andouille', 'Hollandaise', 'Tasso', 'Confit'):
    print([x.split('\t')[2:] for x in rows if x.split('\t')[0] == n][:4])
