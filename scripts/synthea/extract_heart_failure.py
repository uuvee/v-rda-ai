# Lists living heart-failure patients from a Synthea CSV export.
# Usage: python3 extract_heart_failure.py <synthea-output>/csv [cohort.json]
import csv,collections,json,sys,datetime
d=sys.argv[1]
P={r['Id']:r for r in csv.DictReader(open(d+'/patients.csv'))}
hf={}
for r in csv.DictReader(open(d+'/conditions.csv')):
    if 'heart failure' in r['DESCRIPTION'].lower(): hf.setdefault(r['PATIENT'],r)
alive=[p for p in hf if not P[p]['DEATHDATE']]
cond=collections.defaultdict(set);meds=collections.defaultdict(set);w=collections.defaultdict(list);ef=collections.defaultdict(list)
for r in csv.DictReader(open(d+'/conditions.csv')):
    if r['PATIENT'] in alive and not r['STOP'] and '(disorder)' in r['DESCRIPTION']: cond[r['PATIENT']].add(r['DESCRIPTION'].replace(' (disorder)',''))
for r in csv.DictReader(open(d+'/medications.csv')):
    if r['PATIENT'] in alive and not r['STOP']: meds[r['PATIENT']].add(r['DESCRIPTION'])
for r in csv.DictReader(open(d+'/observations.csv')):
    if r['PATIENT'] in alive:
        if r['DESCRIPTION']=='Body Weight': w[r['PATIENT']].append((r['DATE'][:10],float(r['VALUE'])))
        if 'Ejection fraction' in r['DESCRIPTION']: ef[r['PATIENT']].append((r['DATE'][:10],float(r['VALUE'])))
ref=datetime.date(2026,11,28)
out=[]
for p in alive:
    x=P[p]; b=datetime.date.fromisoformat(x['BIRTHDATE'])
    age=ref.year-b.year-((ref.month,ref.day)<(b.month,b.day))
    out.append(dict(id=p,first=x['FIRST'],last=x['LAST'],prefix=x['PREFIX'],sex=x['GENDER'],age=age,city=x['CITY'],
      hf=hf[p]['DESCRIPTION'],hfSince=hf[p]['START'][:10],conditions=sorted(cond[p]),medications=sorted(meds[p]),
      lastWeight=sorted(w[p])[-1] if w[p] else None,ef=sorted(ef[p])[-1] if ef[p] else None))
json.dump(out,open(sys.argv[2] if len(sys.argv)>2 else 'cohort.json','w'),indent=1)
print(len(hf),"HF;",len(out),"alive")
for o in out: print(o['first'],o['last'],o['sex'],o['age'],'| EF',o['ef'],'| wt',o['lastWeight'],'| meds',len(o['medications']),'|',', '.join(c for c in o['conditions'] if 'heart failure' not in c.lower())[:150])
