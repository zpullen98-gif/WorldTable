"""(b) near duplicate cards and questions, within and across decks (TF-IDF cosine on stored text)."""
from rep_common import *
idx, chs = cuisine(); H = pack()
cards, qs = [], []
for ch in chs:
    for e in ch['entries']:
        for c in e.get('cards', []):
            cards.append(dict(src='cuisine', id=c['id'], home=ch['key']+'/'+e['slug'], level=e['level'], f=c['front'], b=c['back']))
        for q in e.get('questions', []):
            qs.append(dict(src='cuisine', id=q['id'], home=ch['key']+'/'+e['slug'], level=e['level'], f=q['q'], b=q['answer'], t=q.get('teaches')))
for x in H['components']:
    v = mv(x.get('card'))
    if v: cards.append(dict(src='component', id=x['id'], home=x['name'], level=0, f=v['front'], b=v['back']))
# Floor Deck deals gist and term; its card is that pair
for c in load('floor-deck.json')['cards']:
    cards.append(dict(src='deck', id=c['id'], home=c['term'], level=c['level'], f=c.get('prompt') or c['term'], b=c['gist']))
# kitchen (Cook at home) questions, if any
import collections
def run(name, items, th):
    docs = [i['f'] + ' ' + i['b'] + ' ' + i['b'] for i in items]
    pairs = similar_pairs(docs, th, rare=400)
    out = []
    for s, i, j in pairs:
        a, b = items[i], items[j]
        sameans = fold(a['b']) == fold(b['b'])
        kind = ('same-entry' if a['home'] == b['home'] else 'same-source' if a['src'] == b['src'] else a['src'] + '+' + b['src'])
        out.append(dict(s=s, kind=kind, sameans=sameans, la=a['level'], lb=b['level'], a=a, b=b))
    json.dump(out, open(OUT+'/dup_'+name+'.json', 'w'), indent=0)
    print('\n==', name, 'items', len(items), collections.Counter(i['src'] for i in items))
    for lo, hi in ((.85, 2), (.7, .85), (.6, .7), (.5, .6), (.4, .5)):
        band = [p for p in out if lo <= p['s'] < hi]
        print(' band', lo, len(band), dict(collections.Counter(p['kind'] for p in band).most_common()), 'same level', sum(p['la']==p['lb'] for p in band))
    # exact repeats
    ex = collections.Counter(fold(i['f']) for i in items)
    print(' identical fronts', sum(v-1 for v in ex.values() if v > 1), [k for k,v in ex.items() if v>1][:6])
    return out
a = run('cards', cards, .4)
b = run('questions', qs, .4)
def clusters(out, th, n):
    par = list(range(n)); 
    return
