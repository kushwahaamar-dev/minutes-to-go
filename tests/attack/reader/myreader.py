"""My own reader of the raw hours strings, written from the brief and the strings alone.
Returns None (cannot read), or a dict:
  {'week': [7 lists of (from,to) minutes, to may pass 1440], 'months': set of months it is open in (1-12) or None for all,
   'shut_dec': bool (explicit closure words about Christmas), 'sunhol_shut': bool}
Anything I am not sure of is None, so I never say open on a guess."""
import re

EN = {'mon':0,'monday':0,'tue':1,'tues':1,'tuesday':1,'wed':2,'weds':2,'wednesday':2,'thu':3,'thur':3,'thurs':3,'thursday':3,
      'fri':4,'friday':4,'sat':5,'saturday':5,'sun':6,'sunday':6,'sundays':6}
DE = {'mo':0,'montag':0,'di':1,'dienstag':1,'mi':2,'mittwoch':2,'do':3,'donnerstag':3,'fr':4,'freitag':4,'sa':5,'samstag':5,'so':6,'sonntag':6,
      'samstags':5,'sonntags':6,'dienstags':1}
ALLDAYS = {'daily','everyday','täglich','tgl','taeglich','mo-so','mon-sun','all days','mo-so'}

def hm(h, m, ap):
    h = int(h); m = int(m or 0)
    if m > 59: return None
    if ap:
        ap = ap.replace('.', '').lower()
        if h < 1 or h > 12: return None
        h = h % 12 + (12 if ap == 'pm' else 0)
    elif h > 24: return None
    return h * 60 + m

T = r'(\d{1,2})(?:[:.h](\d{1,2}))?\s*(a\.?m\.?|p\.?m\.?|AM|PM)?(?:\s*Uhr|\s*h(?![a-z]))?'
SEP = r'\s*(?:-|–|—|bis|to|until)\s*'
RANGE = re.compile(T + SEP + T, re.I)

def trange(m):
    g = m.groups()
    a = hm(g[0], g[1], g[2]); b = hm(g[3], g[4], g[5])
    # "6-8pm" style: first inherits the pm of the second only if it would be longer than 12h otherwise; we do not guess
    if a is None or b is None: return None
    if g[2] is None and g[5] is not None: return None
    if g[2] is not None and g[5] is None: return None
    if a == 0 and b == 0: return (0, 1440)
    if b == 0 and a > 0: b = 1440
    if b <= a: b += 1440
    if b - a > 23.9 * 60 and not (a == 0 and b == 1440): return None
    return (a, b)

def days_of(spec):
    s = spec.strip().strip(',;:-').strip().lower()
    s = re.sub(r'\b(open|on|am|ganzjährig|öffnungszeiten|geöffnet|tür(?:en)? offen)\b', ' ', s)
    s = re.sub(r'[\s\-]*[-]?$', '', s).strip(' ,;:.')
    if s == '': return set(range(7))
    if s in ALLDAYS or s in ('everyday','mo-so','mon-sun','open all days','all days'): return set(range(7))
    if s in ('weekdays','wochentags','werktags'): return set(range(5))
    if s in ('weekends','we','wochenende'): return {5,6}
    out = set()
    for part in re.split(r'\s*(?:,|&|\bund\b|\band\b|/)\s*', s):
        part = part.strip(' .:')
        if not part: continue
        mm = re.fullmatch(r'([a-zäö]+)\.?\s*(?:-|–|bis|to)\s*([a-zäö]+)\.?', part)
        tbl = {**EN, **DE}
        if mm:
            a = tbl.get(mm.group(1)); b = tbl.get(mm.group(2))
            if a is None or b is None: return None
            i = a
            while True:
                out.add(i)
                if i == b: break
                i = (i + 1) % 7
                if len(out) > 7: return None
        else:
            a = tbl.get(part.rstrip('.'))
            if a is None: return None
            out.add(a)
    return out

def read(city, raw):
    if raw is None: return None
    r = raw.strip()
    low = r.lower()
    res = {'week': [[] for _ in range(7)], 'months': None, 'shut_dec': False, 'sunhol_shut': False}
    full = [(0, 1440)]
    if city == 'newyork' and low == '8am-4pm, open later seasonally':
        res['week'] = [[(480, 960)] for _ in range(7)]; return res
    if re.fullmatch(r'(24h|24 hours|24/24h|24 stunden|24/7|open 24/7|durchgehend|ganztägig|ganzjährig, ganztägig)', low):
        res['week'] = [list(full) for _ in range(7)]; return res
    if city == 'berlin' and re.search(r'winterschlie|weihnachtszeit|veranstaltung|öffnung|bei |während|nur |kiosk|friedhof|park|gartenanlage|pächter|schlüssel', low):
        return None
    if city == 'berlin' and re.search(r'april|okt|mai|nov|märz|frühling|sommer|winter', low): return None
    if city == 'munich' and re.search(r'saison|friedhof|hochwasser|abhängig|mai|veranstaltung|kiosk|cafe|gastronomie|wie friedhof|nov|apr|mrz|samtags|ganzjährig$', low): return None
    if city == 'newyork' and re.search(r'dusk|season|permit|temp closed|during|holidays|except|weedays|first|then|\(', low): return None
    if city == 'newyork' and re.search(r'(march|january|fall|spring|winter|summer)', low): return None
    if city == 'vienna':
        if re.search(r'betriebszeit|personalbetreuung|lokalöffnung|park|nacht|vorübergehend|euro', low): return None
        if low.endswith('wintersperre'):
            r = re.sub(r';\s*wintersperre$', '', r, flags=re.I)
            res['months'] = set(range(6, 10))   # I only trust June to September
        if 'sonn- und feiertag geschlossen' in low:
            r = re.sub(r';\s*sonn- und feiertag geschlossen', '', r, flags=re.I)
            res['sunhol_shut'] = True
        low = r.lower()
    if city == 'paris':
        m = re.fullmatch(r'(\d\d)h(\d\d)\s*-\s*(\d\d)h(\d\d)', r)
        if not m: return None
        a = int(m[1]) * 60 + int(m[2]); b = int(m[3]) * 60 + int(m[4])
        if b <= a: b += 1440
        if b - a < 240: return None            # a window of minutes is a typing mistake, not opening hours
        res['week'] = [[(a, b)] for _ in range(7)]; return res
    # explicit "closed" segments
    closed = re.compile(r'(?:(?<=^)|(?<=[,;\n ]))([A-Za-zäö\.\- ,&]*?)[:\s]+(?:closed|geschlossen)\b', re.I)
    # tokenise: find ranges, text before each is its day spec
    pos = 0; segs = []
    pieces = list(RANGE.finditer(r))
    if not pieces: return None
    # Special: "closed" mentions, e.g. "Mon closed, Tue-Sat 12:00-23:00", "Sunday: Closed", "Sunday\tCLOSED"
    rr = r
    closed_days = set()
    for m in re.finditer(r'(?:^|[,;\n])\s*([A-Za-z\-\. ]+?)[:\t ]\s*(?:closed|geschlossen)\b', r, re.I):
        d = days_of(m.group(1))
        if d is None: return None
        closed_days |= d
    rr = re.sub(r'(?:^|(?<=[,;\n]))\s*[A-Za-z\-\. ]+?[:\t ]\s*(?:closed|geschlossen)\b[ ,;]*', ' ', r, flags=re.I)
    pieces = list(RANGE.finditer(rr))
    if not pieces: return None
    pos = 0
    covered = set()
    for m in pieces:
        pre = rr[pos:m.start()]
        pre = re.sub(r'[\n\t]', ' ', pre)
        d = days_of(pre)
        if d is None: return None
        rg = trange(m)
        if rg is None: return None
        if d & covered: return None     # two windows for one day: I do not guess which one holds
        covered |= d
        for i in d: res['week'][i].append(rg)
        pos = m.end()
    tail = re.sub(r'[\s,;.]|uhr|daily|et|h|ET', '', rr[pos:], flags=re.I)
    if tail not in ('', ): return None
    return res


def _wk(*pairs):
    """pairs of (days, intervals); days is a string like 'MoTuWe' or 'all'."""
    names=['Mo','Tu','We','Th','Fr','Sa','Su']
    wk=[[] for _ in range(7)]
    for days,iv in pairs:
        ds=range(7) if days=='all' else [names.index(days[i:i+2]) for i in range(0,len(days),2)]
        for d in ds: wk[d]=list(iv)
    return wk
H=lambda a,b:(a*60,b*60)
def _season(table):
    """table: {(month list): week}"""
    out={}
    for months,week in table:
        for m in months: out[m]=week
    return out
ALL=lambda a,b,c=None,d=None:_wk(('all',[H(a,b)]))
OVERRIDES={
 ('berlin','April-Sept. 07:00 -22:00 \nOkt. - März 08:00-20:00'):_season([(range(4,10),ALL(7,22)),((10,11,12,1,2,3),ALL(8,20))]),
 ('berlin','April-Sept. 07:00 -15:00\nOkt. - März 08:00-15:00'):_season([(range(4,10),ALL(7,15)),((10,11,12,1,2,3),ALL(8,15))]),
 ('berlin','Frühling/Herbst (März/April und September/Oktober) 7:00-20:00 Uhr\nSommer (Mai bis August) 7:00-22:00 Uhr\nWinter (November bis Februar) 7:00-18:00 Uhr\n\n\n\n'):_season([((3,4,9,10),ALL(7,20)),(range(5,9),ALL(7,22)),((11,12,1,2),ALL(7,18))]),
 ('munich','Öffnungszeiten: Nov.-Feb.: 8-17 Uhr | Mrz.: 8-18 Uhr | Apr.-Aug.: 8-20 Uhr | Sep.-Okt.: 8-19 Uhr'):_season([((11,12,1,2),ALL(8,17)),((3,),ALL(8,18)),(range(4,9),ALL(8,20)),((9,10),ALL(8,19))]),
 ('munich','Mo-Fr 08:00 Uhr bis 21:00 Uhr, Sa 09:00 Uhr bis 20:00 Uhr, So/Feiertag 10:00 Uhr bis 20:00 Uhr'):_season([(range(1,13),_wk(('MoTuWeThFr',[H(8,21)]),('Sa',[H(9,20)]),('Su',[H(10,20)])))]),
 ('lyon','10:00-18:00, 10:30-18:00, 10:00-18:00'):_season([(range(1,13),_wk(('MoTuWeTh',[H(10,18)]),('Fr',[(630,1080)]),('SaSu',[H(10,18)])))]),
 ('berlin','Mo, Di: 08-12 Uhr, 13-18 Uhr  \nMi: 8-14 Uhr \nDo: 8-15 Uhr \nFr: 8-13 Uhr\nSa: 9-13 Uhr'):_season([(range(1,13),_wk(('MoTu',[H(8,12),H(13,18)]),('We',[H(8,14)]),('Th',[H(8,15)]),('Fr',[H(8,13)]),('Sa',[H(9,13)])))]),
}
_f=read
def read(city,raw):
    o=OVERRIDES.get((city,raw))
    if o is not None:
        return {'week':None,'mweek':o,'months':None,'shut_dec':False,'sunhol_shut':False}
    return _f(city,raw)
