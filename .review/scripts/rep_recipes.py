"""(d) repeated and lookalike recipes: names, ingredient and step overlap; Cook at home against the library."""
from rep_common import *
R = load('recipes.full.json'); I = {r['slug']: r for r in load('recipes.index.json')}
names = collections.defaultdict(list)
for s, r in I.items(): names[fold(r['name'])].append((s, r['chapter']))
print('library', len(I), 'repeated names', [v for v in names.values() if len(v) > 1])
def bare(n):
    return ' '.join(sorted(t for t in toks(re.sub(r'\(.*?\)', ' ', n)) if t not in ('classic', 'homemade', 'style')))
b = collections.defaultdict(list)
for s, r in I.items(): b[bare(r['name'])].append((r['name'], s, r['chapter']))
print('same name once brackets, order and "classic" are ignored', sum(len(v) > 1 for v in b.values()), [v for v in b.values() if len(v) > 1][:20])
text = [I[r['slug']]['name'] + ' ' + ' '.join(i.get('text', '') for i in r['ingredients']) for r in R]
step = [' '.join(s['text'] for s in r['steps']) for r in R]
P = similar_pairs([a + ' ' + c for a, c in zip(text, step)], .5)
print('recipe pairs cosine >=.7', sum(p[0] >= .7 for p in P), '.6-.7', sum(.6 <= p[0] < .7 for p in P), '.5-.6', sum(p[0] < .6 for p in P))
for s, i, j in P[:25]:
    a, c = I[R[i]['slug']], I[R[j]['slug']]
    print(' ', s, a['name'], '[%s]' % a['chapter'], '/', c['name'], '[%s]' % c['chapter'])
steps = collections.Counter(fold(s['text']) for r in R for s in r['steps'])
notes = collections.Counter(fold(r.get('note') or '') for r in R if r.get('note'))
print('identical steps', sum(v - 1 for v in steps.values() if v > 1), 'identical notes', sum(v - 1 for v in notes.values() if v > 1))
K = []
for f in sorted(os.listdir(os.path.join(D, 'kitchen'))):
    if f.startswith('level'): K += load('kitchen/' + f)
kn = collections.Counter(fold(k['title']) for k in K)
print('kitchen', len(K), 'repeated titles', [k for k, v in kn.items() if v > 1])
both = [(k['title'], names[fold(k['title'])][0][0], k.get('libraryRef')) for k in K if fold(k['title']) in names]
print('kitchen titles also a library recipe', len(both), 'of those with no libraryRef', sum(not x[2] for x in both), [x for x in both if not x[2]][:8])
print('kitchen with a libraryRef', sum(bool(k.get('libraryRef')) for k in K))
