import json,urllib.request,sys,xml.etree.ElementTree as E
url='https://api.openstreetmap.org/api/0.6/map?bbox=29.052,40.253,29.089,40.285'
osm=E.parse(sys.argv[1] if len(sys.argv)>1 else urllib.request.urlopen(url))
nodes={n.get('id'):[round((float(n.get('lon'))-29.069)*85000,2),round((40.26738-float(n.get('lat')))*111050,2)] for n in osm.iter('node')}
data=dict(roads=[],buildings=[],source='© OpenStreetMap contributors • ODbL 1.0 https://www.openstreetmap.org/copyright')
for w in osm.iter('way'):
 t={i.get('k'):i.get('v') for i in w.findall('tag')}
 p=[nodes[n.get('ref')] for n in w.findall('nd')]
 if len(p)<2:continue
 h=t.get('highway')
 if h in 'primary secondary tertiary residential service unclassified living_street primary_link secondary_link trunk trunk_link'.split():
  data['roads'].append([t.get('name',''), 7 if h=='service' else 10 if 'oneway' in t else 14,p])
 if 'building' in t and len(p)>3 and p[0]==p[-1]:data['buildings'].append(p[:-1])
print(len(data['roads']),len(data['buildings']))
json.dump(data,open('assets/dosab.json','w'),ensure_ascii=False,separators=(',',':'))
