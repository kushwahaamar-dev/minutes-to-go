import json,os,sys,collections,math
sys.argv=['x','newyork']
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'srccmp.py')).read().split("city=sys.argv[1]")[0])
cities=['newyork','paris','berlin','munich','hongkong','lyon','vienna','london']
for city in cities:
    L=json.load(open(W+city+'.json'))['toilets']; src=load_src(city)
    # grid index
    grid=collections.defaultdict(list)
    for s in src: grid[(round(s['lat'],3),round(s['lon'],3))].append(s)
    def near(t):
        best=None;bd=1e9
        for dx in(-.001,0,.001):
            for dy in(-.001,0,.001):
                for s in grid.get((round(t['lat']+dx,3),round(t['lon']+dy,3)),[]):
                    d=dist(t['lat'],t['lon'],s['lat'],s['lon'])
                    if d<bd: bd=d;best=s
        return best,bd
    far=0;rawdiff=0;ct=collections.Counter();unm=0;ex=[]
    used=collections.Counter()
    for t in L:
        s,d=near(t)
        if s is None or d>30: unm+=1; ex.append(('nomatch',t['id'],d)); continue
        used[id(s)]+=1
        if d>5: far+=1
        if city in('newyork','paris','berlin','munich','hongkong'):
            sr=s['raw']
            if (sr or None)!=(t['hours']['raw'] or None) and not (sr is None and t['hours']['raw'] is None):
                rawdiff+=1; ex.append(('raw',t['id'],sr,t['hours']['raw']))
    dup=sum(1 for v in used.values() if v>1)
    print(city,'list',len(L),'src',len(src),'unmatched',unm,'moved>5m',far,'rawdiff',rawdiff,'src rows used twice',dup)
    for e in ex[:6]: print('   ',str(e)[:300])
