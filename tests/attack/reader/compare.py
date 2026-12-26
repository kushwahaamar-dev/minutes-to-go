import json,sys,collections
sys.path.insert(0,'.')
import mystate as M
theirs=json.load(open(sys.argv[1])); fresh=len(sys.argv)>2 and sys.argv[2]=='fresh'
dates=sys.argv[3].split(',') if len(sys.argv)>3 else None
issues=[]; summary=[]
for c in M.CITIES:
    L=M.load(c)
    for date,v in theirs[c].items():
        if dates and date not in dates: continue
        st,le=M.states(c,L,date,fresh)
        bad=0;cons=0;tot_t=0;tot_m=0
        for i,t in enumerate(L['toilets']):
            th=v['rows'][i]
            for q in range(96):
                if th[q]=='o':
                    tot_t+=1
                    if le[i][q]!='o':
                        bad+=1; issues.append((c,date,i,q,t['id'],t['hours']['raw']))
                if st[i][q]=='o' and th[q]!='o': cons+=1
                if st[i][q]=='o': tot_m+=1
        summary.append((c,date,v['hol'],M.is_hol(c,date),tot_t,tot_m,bad,cons))
for s in summary: print(s)
json.dump(issues,open('issues.json','w'))
print(len(issues))
