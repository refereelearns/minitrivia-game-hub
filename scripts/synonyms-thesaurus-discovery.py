"""Discover sense-specific thesaurus candidates via batched MediaWiki revision reads.
Outputs are NOT approved content. A source must be inspected before inclusion.
"""
import json, re, time, urllib.parse, urllib.request, mwparserfromhell
from wordfreq import zipf_frequency
words="""absent abundant accept achieve admire afraid agree allow alone amaze amazing amusing ancient anger annoy answer anxious apparent appear argue ask attack avoid awful bad ban battle beat beg begin belief believe bend blame blind boast bold borrow boss break brief bright bring broken build burn bury buy call calm care carry catch cause certain change cheap clean clear clever close cold collect combine comfort complain complete confuse consider control correct cost cover crazy cruel cry cut damage danger dangerous dark dead decide defeat delay deliver demand deny depart depend destroy dirty discover discuss dislike doubt drink dry dull eager eat empty encourage end enjoy enough escape evil examine explain fair fake famous fancy fault fear fight fill find finish fix flat follow forbid forget forgive form free fresh friend frighten fun gather gentle get give glad go good grab grief grow guess happen hate heal hear help hide hold honest hope huge hurry hurt idea ignore imagine improve include increase innocent insist issue join journey jump just keep kill kiss know lazy learn leave lend let lie lift light like limit listen little live lonely look lose loss love loyal mad make manage mark mean meet mend mind miss mix move neat need nervous nice normal notice obey odd offer open order own pain pardon pass pay peace perfect pick pity plan play please poor praise prefer press prevent promise protect proud pull push put question quit raise rapid read real refuse regret remember remove repair reply rest return reveal reward right rise risk rude ruin run safe save say scare search seek seem see seize sell send settle shake shame share shine show sick silent silly simple sing skip sleep slim slow smell smile smooth soft solve sound speak spend stand start stay steal stick still stop straight suffer suggest support surely sweet take talk teach tell thank thick thin think throw tidy touch tough train travel treat trick trust try turn type ugly unclear unfair unhappy unite upset use usual vague vanish wait wake walk want warn waste watch weak wear weird wet wide win wise wish wonder work worry wrong young zeal loudly quickly suddenly slowly quietly carefully clearly easily often rarely almost very truly certainly surely alone finally secretly openly gently bravely simply exactly barely hardly directly immediately praise grief sorrow delight joy kindness courage problem mistake error failure success fight battle speech talk noise silence secret answer request fear worry trouble doubt idea story plan picture money chance time work job duty aim goal friend enemy stranger leader boss teacher worker fool thief gift prize beauty happiness sadness anger help strength weakness freedom prison journey trip belief thought notion house home room food meal drink road path way place area group crowd family team event change surprise show game play""".split()
words=sorted(set(words)-set("happy brave beautiful tired smart quiet strange angry fast careful messy kind sad strong small big easy difficult old new interesting boring scared calm funny important busy rich cold hot".split()))
# One batched revision query per 35 titles, no individual scraping loop.
def request(titles):
 p={"action":"query","prop":"revisions","rvprop":"ids|content","rvslots":"main","format":"json","formatversion":"2","redirects":"1","titles":"|".join("Thesaurus:"+w for w in titles)}
 url="https://en.wiktionary.org/w/api.php?"+urllib.parse.urlencode(p)
 req=urllib.request.Request(url,headers={"User-Agent":"MinitriviaLexicalSourceReview/1.0 (https://github.com/refereelearns/minitrivia-game-hub; offline vocabulary review)"})
 with urllib.request.urlopen(req,timeout=35) as f:return json.load(f)
def clean(w):
 w=str(w).strip()
 return w if re.fullmatch(r"[a-z]+(?:-[a-z]+)*",w) and len(w)<=32 else None
def extract(text):
 pos=None;sense=None;syn=False
 for line in text.splitlines():
    m=re.match(r"^(=+)\s*(.*?)\s*\1\s*$",line)
    if m:
      level=len(m[1]);head=m[2]
      if level<=3:
       pos={"Noun":"noun","Verb":"verb","Adjective":"adjective","Adverb":"adverb"}.get(head);sense=None;syn=False
      elif level==4:
       sense=head.removeprefix("Sense:").strip() if head.startswith("Sense:") else None;syn=False
      elif level>=5:
       syn=head=="Synonyms"
      continue
    if not(pos and sense and syn):continue
    for t in mwparserfromhell.parse(line).filter_templates():
      name=str(t.name).strip().lower()
      if name in ("ws","l","link","m","mention") and t.has(1) and str(t.get(1).value).strip()=="en" and t.has(2):
       w=clean(t.get(2).value)
       if w:
        qualifiers=" ".join(str(x.value) for x in t.params[2:])
        if not re.search(r"\b(?:obsolete|archaic|vulgar|derogatory|offensive|dated|slang|dialect|nonstandard)\b",qualifiers,re.I):yield pos,sense,w
      elif name.startswith("col") and t.has(1) and str(t.get(1).value).strip()=="en":
       for p in t.params[1:]:
        if str(p.name).isdigit():
         w=clean(p.value)
         if w:yield pos,sense,w
    # Some pages use direct links, without templates.
    for link in mwparserfromhell.parse(line).filter_wikilinks():
       w=clean(link.title)
       if w:yield pos,sense,w
out=[]
probe=request(["angry","bad","large","walk","money"])
print("WIKI_DEBUG_KEYS",str(probe.keys()),"ERROR",str(probe.get("error"))[:500])
for page in probe.get("query",{}).get("pages",[]):
 print("PAGE",page.get("title"),"REV",str(page.get("revisions",[]))[:3500])
for k in range(0,len(words),30):
 batch=words[k:k+30]
 try:data=request(batch)
 except Exception as e:
  print("SOURCE_ERROR",type(e).__name__,str(e)[:200],flush=True);break
 for page in data.get("query",{}).get("pages",[]):
  if not page.get("revisions"):continue
  rev=page["revisions"][0];raw=rev["slots"]["main"]["content"];word=page["title"].removeprefix("Thesaurus:")
  if not clean(word) or zipf_frequency(word,"en")<4.0:continue
  groups={}
  for pos,sense,w in extract(raw):
   if w!=word and zipf_frequency(w,"en")>=2:groups.setdefault((pos,sense),set()).add(w)
  for (pos,sense),terms in groups.items():
   if len(terms)>=12 and sum(zipf_frequency(w,"en")>=4 for w in terms)>=3:
    out.append({"word":word,"pos":pos,"sense":sense,"revision":rev["revid"],"zipf":zipf_frequency(word,"en"),"terms":[[w,zipf_frequency(w,"en")] for w in sorted(terms,key=lambda w:(-zipf_frequency(w,"en"),w))]})
 time.sleep(0.6)
print("WIKI_COUNTS",len(out),{p:sum(x["pos"]==p for x in out) for p in ["noun","verb","adjective","adverb"]})
for entry in sorted(out,key=lambda x:(x["pos"],x["word"],x["sense"])):
 print("WIKI_CANDIDATE "+json.dumps(entry,separators=(",",":"),ensure_ascii=True))
print("WIKI_DISCOVERY_COMPLETE")
