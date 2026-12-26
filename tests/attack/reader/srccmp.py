import json,random,math,sys,xml.etree.ElementTree as ET
import os
W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','lists')+os.sep
def dist(a,b,c,d):
    return math.hypot((a-c)*111320,(b-d)*111320*math.cos(math.radians(a)))
def load_src(city):
    S=os.environ.get('SRC','src')+'/'
    out=[]
    if city=='newyork':
        for r in json.load(open(S+'ny.json')):
            out.append(dict(lat=float(r['latitude']),lon=float(r['longitude']),name=r['facility_name'],raw=r.get('hours_of_operation'),extra={k:r.get(k) for k in('status','open','restroom_type','accessibility','additional_notes','location_type')}))
    elif city=='paris':
        for r in json.load(open(S+'paris.json')):
            out.append(dict(lat=r['geo_point_2d']['lat'],lon=r['geo_point_2d']['lon'],name=r['adresse'],raw=r['horaire'],extra={k:r.get(k) for k in('type','statut','acces_pmr')}))
    elif city=='london':
        for r in json.load(open(S+'london.json')):
            out.append(dict(lat=r['location']['coordinates'][1],lon=r['location']['coordinates'][0],name=r['name'],raw=r['opening_times'],extra={k:r.get(k) for k in('id','notes','active','urinal_only','attended','no_payment','updated_at','verified_at','areas')}))
    elif city=='berlin':
        for f in json.load(open(S+'berlin.json'))['features']:
            p=f['properties'];c=f['geometry']['coordinates']
            # point or multi
            while isinstance(c[0],list): c=c[0]
            out.append(dict(lat=c[1],lon=c[0],name=p['standort'],raw=p['oeffnungszeiten'],extra={k:p.get(k) for k in('kategorie','betreiber','modelltyp','barrierefrei')}))
    elif city=='munich':
        for f in json.load(open(S+'munich.json'))['features']:
            p=f['properties'];c=f['geometry']['coordinates']
            while isinstance(c[0],list): c=c[0]
            out.append(dict(lat=c[1],lon=c[0],name=p['name'],raw=p['oeffnungszeiten'],extra={k:p.get(k) for k in('stadt','kategorie','zustand','einschraenkungen','erzeugt_bearbeitet','standort_beschreibung','id')},fid=f.get('id')))
    elif city=='vienna':
        for f in json.load(open(S+'vienna.json'))['features']:
            p=f['properties'];c=f['geometry']['coordinates']
            out.append(dict(lat=c[1],lon=c[0],name=p['STRASSE'],raw=p['OEFFNUNGSZEIT'],extra={k:p.get(k) for k in('WC_ID','AKTIV_TXT','EINSCHRAENKUNGEN','PERSONALBETREUUNG','KATEGORIE','ICON_TXT')}))
    elif city=='lyon':
        for f in json.load(open(S+'lyon.json'))['features']:
            p=f['properties'];c=f['geometry']['coordinates']
            while isinstance(c[0],list): c=c[0]
            out.append(dict(lat=c[1],lon=c[0],name=p['nom'],raw=p.get('openinghoursspecification'),extra={k:p.get(k) for k in('uid','gestequip','adresse')}))
    elif city=='hongkong':
        for m in ET.parse(S+'hk.xml').getroot().iter('map'):
            if m.findtext('map_type')!='toilet': continue
            la,lo=m.findtext('map_coordinate').split(',')
            out.append(dict(lat=float(la),lon=float(lo),name=m.findtext('name_e'),raw=m.findtext('openHr_e'),extra={'id':m.findtext('mapID'),'remarks':m.findtext('remarks_e'),'upd':m.findtext('updateDate'),'addr':m.findtext('address_e')}))
    return out
city=sys.argv[1]; n=int(sys.argv[2]) if len(sys.argv)>2 else 40
L=json.load(open(W+city+'.json'))['toilets']
src=load_src(city)
print(city,'list',len(L),'source',len(src))
random.seed(7)
S=random.sample(L,n)
miss=0
for t in S:
    best=min(src,key=lambda s:dist(t['lat'],t['lon'],s['lat'],s['lon']))
    d=dist(t['lat'],t['lon'],best['lat'],best['lon'])
    print('---',t['id'],'|',t['name'],'| d=%.1fm'%d,'| work',t['working'],'acc',t['access'],'urin',t['urinalOnly'],'touched',t['touched'],'read',t['hours']['read'])
    print('   LIST raw:',repr(t['hours']['raw'])[:200],'note:',t['note'])
    print('   SRC  name:',best['name'],'| raw:',json.dumps(best['raw'],ensure_ascii=False)[:260])
    print('   SRC  extra:',json.dumps(best['extra'],ensure_ascii=False)[:420])
