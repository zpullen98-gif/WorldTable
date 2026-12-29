"""(e) spelling, accents, capitals and units, counted per content family."""
from rep_common import *
idx, chs = cuisine(); H = pack()
fam = collections.defaultdict(list)
def walk(o, f):
    if isinstance(o, dict):
        for k, v in o.items():
            if k not in ('url','slug','id','sources','source','film','films','image','href','recipes','ref','aliases','keys','query','libraryRef','video','videos','history','lexiconSlug','recipe','seeAlso','confusedWith','itemIds','termIds','techniqueRefs','buildsOn','methods','subsection','section','key','cites','teaches','lexiconCategories','deckSections'): walk(v, f)
    elif isinstance(o, list):
        for v in o: walk(v, f)
    elif isinstance(o, str): fam[f].append(o)
walk([ch['entries'] for ch in chs], 'cuisine'); walk(load('lexicon.json'), 'lexicon'); walk(load('culinary-foundations.json')['entries'], 'fieldbook')
walk(load('floor-deck.json')['cards'], 'deck'); walk(load('primers.json'), 'primers'); walk(load('techniques.json'), 'techniques'); walk(load('technique-standards.json'), 'standards')
walk({k: H[k] for k in ('dishes','components','mustKnows','lexicon','mixUps','scenarios','wines','cocktails','askAtLineup')}, 'pack')
walk(load('recipes.full.json'), 'recipes'); walk(load('plates.json')['plates'], 'plates')
for f in sorted(os.listdir(os.path.join(D,'kitchen'))):
    if f.startswith('level'): walk(load('kitchen/'+f), 'kitchen')
T = {f: '\n'.join(v) for f, v in fam.items()}
def count(rx, flags=re.I):
    c = {f: len(re.findall(rx, t, flags)) for f, t in T.items()}
    return sum(c.values()), {k: v for k, v in sorted(c.items(), key=lambda x: -x[1]) if v}
GROUPS = {
 'American/British': [r'\bflavor', r'\bflavour', r'\bcolor', r'\bcolour', r'\bcaramelize', r'\bcaramelise', r'\bfiber\b', r'\bfibre\b', r'\bmold\b', r'\bmould\b', r'\byogurt\b', r'\byoghurt\b'],
 'chile': [r'\bchiles?\b', r'\bchill?ies\b', r'\bchilli\b', r'\bchili\b'],
 'crawfish': [r'\bcrawfish\b', r'\bcrayfish\b'],
 'accents': [r'\bbéarnaise', r'\bbearnaise', r'\bvelouté', r'\bveloute\b', r'\bsauté', r'\bsaute[ed]*\b', r'étouffée', r'\betouffee', r'\brémoulade', r'\bremoulade', r'\bcrème', r'\bcreme\b', r'\bbrûlée', r'\bbrulee', r'\bbrûlot', r'\bbrulot', r'\bpurée', r'\bpuree', r'\bflamb[ée]', r'\bentrée', r'\bentree', r'\bjalapeño', r'\bjalapeno', r'\bpâté', r'\bpate\b', r'\bconsommé', r'\bconsomme\b', r'\bfilé\b', r'\bbéchamel', r'\bbechamel', r'\bprovençal', r'\bprovencal'],
 'compounds': [r'\bdemi-glace', r'\bdemi glace', r'\bdemiglace', r'\bbeurre blanc', r'\bbeurre-blanc', r'\bmarchand de vin', r'\bmarchands? de vins', r'\bcourt[- ]bouillon', r'\bcourtbouillon', r'\bpo[- ]boy', r"\bpo'? ?boy", r'\bbread ?crumbs', r'\bcrème fraîche', r'\bcreme fraiche', r'\bhalf[- ]shell'],
}
for g, l in GROUPS.items():
    print('\n##', g)
    for rx in l:
        n, c = count(rx)
        if n: print(' ', rx, n, dict(list(c.items())[:5]))
print('\n## capitals')
for rx in (r'\bCreole\b', r'(?<![\w-])creole\b', r'\bCajun\b', r'\bcajun\b', r'\bHoly Trinity\b', r'\bholy trinity\b', r'\bhollandaise\b', r'\bHollandaise\b', r'BBQ', r'barbecue'):
    print(' ', rx, count(rx, 0)[0])
print('\n## temperature styles')
for name, rx in (('100°C (212°F)', r'\d ?°C \(\d+ ?°F\)'), ('100 C (212 F)', r'\d C \(\d+ F\)'), ('°F first', r'\d ?°F \(\d+ ?°C\)'), ('F alone', r'\d ?°F\b(?! ?\()(?<!\(\d\d°F)'), ('to X°F ranges', r'\d+ to \d+°F'), ('degrees', r'\d+ degrees')):
    n, c = count(rx, 0); print(' ', name, n, c)
