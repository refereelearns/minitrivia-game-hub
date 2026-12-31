"""Discover sense-specific thesaurus candidates via batched MediaWiki revision reads.
Outputs are NOT approved content. A source must be inspected before inclusion.
"""
import io, json, re, time, urllib.parse, urllib.request, zipfile, mwparserfromhell
from wordfreq import zipf_frequency
words="""absent abundant accept achieve admire afraid agree allow alone amaze amazing amusing ancient anger annoy answer anxious apparent appear argue ask attack avoid awful bad ban battle beat beg begin belief believe bend blame blind boast bold borrow boss break brief bright bring broken build burn bury buy call calm care carry catch cause certain change cheap clean clear clever close cold collect combine comfort complain complete confuse consider control correct cost cover crazy cruel cry cut damage danger dangerous dark dead decide defeat delay deliver demand deny depart depend destroy dirty discover discuss dislike doubt drink dry dull eager eat empty encourage end enjoy enough escape evil examine explain fair fake famous fancy fault fear fight fill find finish fix flat follow forbid forget forgive form free fresh friend frighten fun gather gentle get give glad go good grab grief grow guess happen hate heal hear help hide hold honest hope huge hurry hurt idea ignore imagine improve include increase innocent insist issue join journey jump just keep kill kiss know lazy learn leave lend let lie lift light like limit listen little live lonely look lose loss love loyal mad make manage mark mean meet mend mind miss mix move neat need nervous nice normal notice obey odd offer open order own pain pardon pass pay peace perfect pick pity plan play please poor praise prefer press prevent promise protect proud pull push put question quit raise rapid read real refuse regret remember remove repair reply rest return reveal reward right rise risk rude ruin run safe save say scare search seek seem see seize sell send settle shake shame share shine show sick silent silly simple sing skip sleep slim slow smell smile smooth soft solve sound speak spend stand start stay steal stick still stop straight suffer suggest support surely sweet take talk teach tell thank thick thin think throw tidy touch tough train travel treat trick trust try turn type ugly unclear unfair unhappy unite upset use usual vague vanish wait wake walk want warn waste watch weak wear weird wet wide win wise wish wonder work worry wrong young zeal loudly quickly suddenly slowly quietly carefully clearly easily often rarely almost very truly certainly surely alone finally secretly openly gently bravely simply exactly barely hardly directly immediately praise grief sorrow delight joy kindness courage problem mistake error failure success fight battle speech talk noise silence secret answer request fear worry trouble doubt idea story plan picture money chance time work job duty aim goal friend enemy stranger leader boss teacher worker fool thief gift prize beauty happiness sadness anger help strength weakness freedom prison journey trip belief thought notion house home room food meal drink road path way place area group crowd family team event change surprise show game play abandon abolish accomplish accuse admit advise aggravate alert amazed amazement amusement annoyed apology appreciate approach appropriate argument arrange astonish astonished astonishment attempt attractive awkward barren bashful basic beloved bitter bleak blessed blunt boastful bountiful boundless brilliant brutal bulky burden burdened careless casual cautious cease cheerful chief chilly childish chivalrous clarify collapse comical command commonplace communicate companionship complaint conceited conceal concealment concern concerned conclude conclusion confess confusion confused conform consent console consoling constant continually content contented contradict convenient convince cordial corrupt costly courageous coward cowardly cranky crowded cunning curious curse dainty daring dazzling deceit deceive decent deception deceptive decline decorate decrease defend delighted delicate delicious depression desolate desperate despair despise detach deter detest devote dexterous diminish disappear disappointment disapproval discontent discord discourage dishonest dishonesty disorder displeased dispute disrespect distress disturbed divide dizzy dreadful dreary drunk drunken dumb earnest educate efficient elegant elated embarrass embarrassment enchanting endurance endless enormous enthusiasm envy equality equal equivalent essential esteem eternal evident excellent exception exceptional excessive exhaust exhausted exhaustion exit explicit express extraordinary extremely exuberant fabulous faint fainthearted faith faithful false falsehood fantastic fearful fearless feeble fierce final filthy fine firm flatter flexible flinch foolish forgetful foretell fortune fortunate frank frankly frantic fright frightened frightful frugal frustrate frustrated frustration furious furiously generous genius genuine gigantic gladly glorious gloomy glory gorgeous graceful grateful grave great greatness greedy grieve grim groan gross grumpy guarantee guilt guilty halt handsome hard harm harmful harsh haste hasten hasty hatred haunt healthy hearty heated heavy hideous hilarious honor honour horrendous horrible horror horrific hostile humble humiliate humiliation hungry hurtful ideal ignorant ill illogical immense immediate impolite impatient important impossible improper impressive inability inaccurate incapable incomplete incredible indecent independent indifferent indignation indistinct induce industry industrious ineffective inferior infuriate insane insecurity insignificant insult intelligent intense interest intimate invalid invite irregular irritated irritation jealous jealousy jovial joyful joyous judgment justice keen knowledge known labor labour lame lament last lately laugh laughter lawful lax lead leadership legal lengthy lesser liberty lifeless lively local longing loose loud lovely low loyalty lucky luxurious madness majestic magnificent malice malicious marvel marvelous marvellous mature mediocre meek miserable misery modest monotony monstrous mourn mournful muddled murky naked narrow nasty natural naughty negligent neutral noble noisy notorious numb numerous obedient objective obligation obscure obvious obviously offence offend offensive ominous optimism ordinary organize outrageous outstanding overcome overwhelming painful pale panic peculiar persistent persuade persuasion petty pitiful plain pleasant pleasing pleasure plentiful polite pompous popular powerful prayer precise pretense pretence pretend previous privilege probable prodigious profound prominent prompt proper prosperous protection prudent pure puzzled quarrel queasy quick quickness rapidly rare rational reasonable reassure reckless recollect reconcile redeem reject rejoice relate relaxation reliable relief reluctant remain remarkable remote render renew repeat repent repress reproduce resentment resolve restless restraint retain retire ridiculous rigid robust rotten rough rumour rumor ruthless sacred satisfaction satisfied savage scarce scatter scorn secrecy secure selfless sensible sensitive serious severe shallow shameful sharp shiny shocked shrewd shy sincere sincerely sinful skill skilled slack slander sleepy slender slick slippery sluggish sly smart smoothly sober solemn solid sorrowful spacious spectacular speedy splendid spotless stale steady steep stern stiff stingy strict sturdy stupid stupidity subtle sudden""".split()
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
# Princeton WordNet independently corroborates the lexical part of speech.
url="https://raw.githubusercontent.com/nltk/nltk_data/550b6625bcef1f2abff2ff770a5a0d272c9c6b2a/packages/corpora/wordnet.zip"
wn=zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(url,timeout=60).read()))
pos_index={}
for file,kind in [("noun","noun"),("verb","verb"),("adj","adjective"),("adv","adverb")]:
 for line in wn.read("wordnet/data."+file).decode("utf-8").splitlines():
  if not re.match(r"^\d{8} ",line):continue
  a=line.split(" | ",1)[0].split()
  for i in range(int(a[3],16)):
   w=re.sub(r"\((?:p|a|ip)\)$","",a[4+2*i]).lower()
   if clean(w):pos_index.setdefault((kind,w),a[0])
def extract(text):
 pos=None;sense=None;syn=False
 for line in text.splitlines():
    line=re.sub(r"<!--.*?-->","",line).strip()
    m=re.match(r"^(=+)\s*(.*?)\s*\1\s*$",line)
    if m:
      level=len(m[1]);head=m[2]
      if level<=3:
       pos={"Noun":"noun","Verb":"verb","Adjective":"adjective","Adverb":"adverb"}.get(head);sense=None;syn=False
      elif level==4:
       sense=None
       for t in mwparserfromhell.parse(head).filter_templates():
        if str(t.name).strip()=="ws sense" and t.has(1) and str(t.get(1).value).strip()=="en" and t.has(2):
         sense=str(t.get(2).value).strip()
       if sense is None and head.startswith("Sense:"):sense=head.removeprefix("Sense:").strip()
       syn=False
      elif level>=5:syn=head=="Synonyms"
      continue
    if not(pos and sense and syn):continue
    if re.search(r"\b(?:obsolete|archaic|vulgar|derogatory|offensive|dated|slang|dialect|nonstandard|pejorative)\b",line,re.I):continue
    for t in mwparserfromhell.parse(line).filter_templates():
      name=str(t.name).strip().lower()
      if name=="ws" and t.has(1) and str(t.get(1).value).strip()=="en" and t.has(2):
       w=clean(t.get(2).value)
       if w and (pos,w) in pos_index:yield pos,sense,w
out=[]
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
   if (pos,word) in pos_index and len(terms)>=12 and sum(zipf_frequency(w,"en")>=4 for w in terms)>=3:
    out.append({"word":word,"pos":pos,"sense":sense,"revision":rev["revid"],"zipf":zipf_frequency(word,"en"),"wordnet":pos_index[(pos,word)],"terms":[[w,zipf_frequency(w,"en"),pos_index[(pos,w)]] for w in sorted(terms,key=lambda w:(-zipf_frequency(w,"en"),w))]})
 time.sleep(0.6)
print("WIKI_COUNTS",len(out),{p:sum(x["pos"]==p for x in out) for p in ["noun","verb","adjective","adverb"]})
for entry in sorted(out,key=lambda x:(x["pos"],x["word"],x["sense"])):
 print("WIKI_CANDIDATE "+json.dumps(entry,separators=(",",":"),ensure_ascii=True))
print("WIKI_DISCOVERY_COMPLETE")
