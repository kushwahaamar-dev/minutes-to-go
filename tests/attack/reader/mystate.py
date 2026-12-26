import json,os,datetime as dt,sys
sys.path.insert(0,'.')
import myreader as R
W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','lists')+os.sep
CITIES=["newyork","london","paris","berlin","vienna","munich","lyon","hongkong"]

def easter(y):
    a=y%19;b=y//100;c=y%100;d=b//4;e=b%4;f=(b+8)//25;g=(b-f+1)//3;h=(19*a+b-d-g+15)%30
    i=c//4;k=c%4;l=(32+2*e+2*i-h-k)%7;m=(a+11*h+22*l)//451
    mo=(h+l-7*m+114)//31;da=(h+l-7*m+114)%31+1
    return dt.date(y,mo,da)
def nth(y,m,wd,n):
    d=dt.date(y,m,1);d+=dt.timedelta((wd-d.weekday())%7);return d+dt.timedelta(7*(n-1))
def last(y,m,wd):
    d=dt.date(y,m+1,1)-dt.timedelta(1) if m<12 else dt.date(y,12,31)
    return d-dt.timedelta((d.weekday()-wd)%7)
def hols(city,y):
    E=easter(y);D=dt.date;td=dt.timedelta;H={}
    def add(d,n): H[d]=n
    if city=='newyork':
        fed=[(D(y,1,1),"NY"),(nth(y,1,0,3),"MLK"),(nth(y,2,0,3),"Pres"),(last(y,5,0),"Mem"),(D(y,6,19),"June"),(D(y,7,4),"Jul4"),(nth(y,9,0,1),"Labor"),(nth(y,10,0,2),"Col"),(D(y,11,11),"Vet"),(nth(y,11,3,4),"Thanks"),(D(y,12,25),"Xmas")]
        for d,n in fed:
            add(d,n)
            if d.weekday()==5 and n in('Jul4','Xmas','NY','June','Vet'): add(d-td(1),n+' obs')
            if d.weekday()==6 and n in('Jul4','Xmas','NY','June','Vet'): add(d+td(1),n+' obs')
    elif city=='london':
        fx=[D(y,1,1),D(y,12,25),D(y,12,26)]
        for d in fx:
            add(d,'fixed')
        # substitutes
        if D(y,1,1).weekday()>=5: add(D(y,1,1)+td(7-D(y,1,1).weekday()),'sub')
        x=D(y,12,25);b=D(y,12,26)
        if x.weekday()==5: add(D(y,12,27),'sub');add(D(y,12,28),'sub')
        elif x.weekday()==6: add(D(y,12,27),'sub')   # Boxing day Mon 26 already
        if b.weekday()==5: add(D(y,12,28),'sub')
        add(E-td(2),'GF');add(E+td(1),'EM');add(nth(y,5,0,1),'May');add(last(y,5,0),'spring');add(last(y,8,0),'summer')
    elif city in('paris','lyon'):
        for md in [(1,1),(5,1),(5,8),(7,14),(8,15),(11,1),(11,11),(12,25)]: add(D(y,*md),'fr')
        add(E+td(1),'EM');add(E+td(39),'Asc');add(E+td(50),'Pent')
    elif city=='berlin':
        for md in [(1,1),(3,8),(5,1),(10,3),(12,25),(12,26)]: add(D(y,*md),'de')
        add(E-td(2),'GF');add(E+td(1),'EM');add(E+td(39),'Asc');add(E+td(50),'Pent')
    elif city=='munich':
        for md in [(1,1),(1,6),(5,1),(8,15),(10,3),(11,1),(12,25),(12,26)]: add(D(y,*md),'by')
        add(E-td(2),'GF');add(E+td(1),'EM');add(E+td(39),'Asc');add(E+td(50),'Pent');add(E+td(60),'CC')
    elif city=='vienna':
        for md in [(1,1),(1,6),(5,1),(8,15),(10,26),(11,1),(12,8),(12,25),(12,26)]: add(D(y,*md),'at')
        add(E,'Easter');add(E+td(1),'EM');add(E+td(39),'Asc');add(E+td(50),'Pent');add(E+td(60),'CC')
    elif city=='hongkong':
        for md in [(1,1),(5,1),(7,1),(10,1),(12,25),(12,26)]: add(D(y,*md),'hk')
        add(E-td(2),'GF');add(E-td(1),'sat');add(E+td(1),'EM')
    return H
def is_hol(city,date):
    d=dt.date.fromisoformat(date)
    return d in hols(city,d.year)

def yminus(d,n):
    try: return d.replace(year=d.year-n)
    except ValueError: return d.replace(year=d.year-n,day=28)

_h=R.H;_w=R._wk;_s=R._season
VIENNA={
 'M48_0026':_s([(range(1,13),_w(('MoTuWeThFr',[(360,1110)]),('Sa',[(360,840)]),('Su',[(660,1080)])))]),
 'M48_0039':_s([(range(1,13),_w(('MoTuWeThFrSa',[_h(6,22)])))]),
 'M48_0040':_s([(range(1,13),_w(('MoTuWeThFr',[(360,1110)]),('Sa',[(360,1020)])))]),
 'M48_0069':_s([((10,11,12,1,2,3,4),_w(('all',[_h(8,18)]))),(range(5,10),_w(('all',[_h(8,20)])))]),
 'M48_0002':_s([((1,2,3,4,10,11),_w(('MoTuWeThFrSa',[_h(10,18)]))),((5,6,7,8,9,12),_w(('all',[_h(10,19)])))]),
 'M48_0038':_s([(range(1,13),_w(('MoTuWeThFr',[(360,1110)]),('Sa',[(360,1020)])))]),
 'M48_0001':_s([((1,2,3,4,10,11),_w(('MoTuWeThFrSa',[_h(10,20)]),('Su',[_h(10,17)]))),((5,6,7,8,9,12),_w(('MoTuWeThFrSa',[_h(10,21)]),('Su',[_h(10,20)])))]),
}
def load(city):
    L=json.load(open(W+city+'.json'))
    for t in L['toilets']:
        t['_r']=R.read(city,t['hours']['raw'])
        if city=='vienna' and t['id'] in VIENNA:
            t['_r']={'week':None,'mweek':VIENNA[t['id']],'months':None,'shut_dec':False,'sunhol_shut':t['id']=='M48_0038'}
        if city=='vienna' and t['_r'] and t['_r'].get('months'): t['_r']['months_len']=set(range(4,11))
    return L

def states(city,L,date,fresh=False):
    """returns (strict, lenient): lists of 96-char strings. o open, u not open."""
    d=dt.date.fromisoformat(date); wd=d.weekday()
    prev=d-dt.timedelta(1)
    fetched=dt.date.fromisoformat('2028-02-20' if fresh else L['list']['fetched'])
    age=(d-fetched).days
    hol=is_hol(city,date); holp=is_hol(city,prev.isoformat())
    cut_strict=yminus(d,3)
    strict=[];len_=[]
    for t in L['toilets']:
        r=t['_r']
        ok_base = t['from']=='list' and t['working'] and t['access']=='public' and not t['urinalOnly'] and r is not None and age<=365 and not (t.get('check') or {}).get('verdict')=='contradicted'
        touched=t['touched']
        if ok_base and touched:
            td_=dt.date.fromisoformat(touched)
            fresh_s = td_>cut_strict   # exclusive
            fresh_l = td_>=cut_strict
        else: fresh_s=fresh_l=True
        def inmonth(dd,lenient=False):
            ms=r.get('months_len') if lenient else r['months']
            return ms is None or dd.month in ms
        def ivs(dd,lenient=False): 
            w=dd.weekday()
            if r.get('mweek'): return r['mweek'].get(dd.month,[[]]*7)[w]
            if r['sunhol_shut'] and (w==6): return []
            return r['week'][w] if inmonth(dd,lenient) else []
        def full24(dd):
            if r.get('mweek'): return all(r['mweek'].get(dd.month,[[]]*7)[i]==[(0,1440)] for i in range(7))
            return ivs(dd)==[(0,1440)] and all(r['week'][i]==[(0,1440)] for i in range(7))
        so='';lo=''
        for q in range(96):
            m=q*15
            s=l=False
            if ok_base:
                # window on this day
                a_cur=any(a<=m<b for a,b in ivs(d))
                a_prev=any(a<=m+1440<b for a,b in ivs(prev))
                a_cur_l=any(a<=m<b for a,b in ivs(d,True)); a_prev_l=any(a<=m+1440<b for a,b in ivs(prev,True))
                # H1: the clock date decides about holidays
                def opn(origin_hol,on_day):
                    return True
                # strict/lenient
                cur_ok_h1 = a_cur and (not hol or full24(d)) and not (hol and r['sunhol_shut'])
                prev_ok_h1 = a_prev and (not hol or full24(prev)) and not (hol and r['sunhol_shut'])  # spilt hours on a holiday date: need 24h
                prev_ok_h2 = a_prev and (not holp or full24(prev)) and not (holp and r['sunhol_shut'])
                cur_ok_h2 = cur_ok_h1
                cur_l=a_cur_l and (not hol or full24(d)) and not (hol and r['sunhol_shut']); pl1=a_prev_l and (not hol or full24(prev)) and not (hol and r['sunhol_shut']); pl2=a_prev_l and (not holp or full24(prev)) and not (holp and r['sunhol_shut'])
                lenient = (cur_l or pl1 or pl2) and fresh_l
                strict_ = (cur_ok_h1 or (prev_ok_h1 and prev_ok_h2)) and fresh_s
                if hol and not full24(d) and not cur_ok_h1 and a_prev and prev_ok_h2: pass
                s=strict_;l=lenient
            so+='o' if s else 'u';lo+='o' if l else 'u'
        strict.append(so);len_.append(lo)
    return strict,len_
