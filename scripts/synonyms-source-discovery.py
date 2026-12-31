"""Reproducible, offline lexical source discovery. Not a publishing job.
WordNet 3.0 source archive pinned to nltk_data commit. wordfreq 3.1.1.
Only dictionary candidates; no approval or frequency fabrication.
"""
import io, json, re, urllib.request, zipfile
from wordfreq import zipf_frequency
URL = "https://raw.githubusercontent.com/nltk/nltk_data/550b6625bcef1f2abff2ff770a5a0d272c9c6b2a/packages/corpora/wordnet.zip"
wordnet = zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(URL, timeout=60).read()))
rows = {}
for part in ("noun","verb","adj","adv"):
    for line in wordnet.read("wordnet/data."+part).decode("utf-8").splitlines():
        if not re.match(r"^\d{8} ", line): continue
        data, _, gloss = line.partition(" | ")
        a=data.split()
        offset, pos, cnt=a[0], a[2], int(a[3],16)
        terms=[re.sub(r"\((?:p|a|ip)\)$","",a[4+2*i]) for i in range(cnt)]
        index=4+cnt*2
        pointers=int(a[index]); index+=1
        links=[]
        for i in range(pointers):
            sym,target,other,lex=a[index+i*4:index+i*4+4]
            if sym in ("&","$") and lex=="0000": links.append(("a" if other=="s" else other,target))
        key=("a" if pos=="s" else pos,offset)
        rows[key]={"terms":terms,"gloss":gloss,"links":links,"pos":pos,"offset":offset}
def valid(w): return bool(re.fullmatch(r"[a-z]+(?:-[a-z]+)*",w)) and 2 <= len(w)<=32
def z(w): return zipf_frequency(w,"en")
legacy=set("happy brave beautiful tired smart quiet strange angry fast careful messy kind sad strong small big easy difficult old new interesting boring scared calm funny important busy rich cold hot".split())
groups=[]
for key,entry in rows.items():
    # For adjectives, head synsets and direct satellite links only, not a transitive closure.
    # Similar and verb-group links are CANDIDATES, never independent synonym proof.
    if entry["pos"]=="s": continue
    ids=[key]+[k for k in entry["links"] if k in rows and k[0]==key[0]]
    candidates={}
    for k in ids:
        for w in rows[k]["terms"]:
            if valid(w) and z(w)>=2.0: candidates.setdefault(w,k[1])
    if len(candidates)<13: continue
    roots=[w for w in entry["terms"] if w in candidates and w not in legacy and z(w)>=4.1]
    if not roots: continue
    root=max(roots,key=z)
    if sum(z(w)>=3.8 for w in candidates if w!=root)<3:continue
    sortedterms=sorted((w for w in candidates if w!=root),key=lambda w:(-z(w),w))
    groups.append({"word":root,"pos":key[0],"zipf":z(root),"senseId":key[1],"sense":entry["gloss"],"terms":[[w,z(w),candidates[w]] for w in sortedterms[:60]]})
groups.sort(key=lambda x:(x["pos"],-x["zipf"],x["word"],x["senseId"]))
print("COUNTS", {p:sum(g["pos"]==p for g in groups) for p in "nvar"})
for p in "nvar":
    seen=set()
    for g in [g for g in groups if g["pos"]==p]:
        if g["word"] in seen:continue
        if len(seen)>=65:break
        seen.add(g["word"])
        print("LEXICAL_CANDIDATE "+json.dumps(g,separators=(",",":"),ensure_ascii=True))
print("SOURCE_DISCOVERY_COMPLETE")
