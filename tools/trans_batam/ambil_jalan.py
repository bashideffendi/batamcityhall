# Jaringan jalan dari snapshot OSM setempat untuk tarik_draf_jalan_besar.py: python ambil_jalan.py <kota.osm.pbf> <jalan.json>
import osmium,json,sys,collections
K={'motorway','trunk','primary','secondary','tertiary','unclassified','residential','living_street','service','road'}
o=[];n=collections.Counter()
class H(osmium.SimpleHandler):
    def way(s,w):
        h=w.tags.get('highway')
        if not h or h.replace('_link','') not in K or w.tags.get('access') in('private','no') and h=='service':return
        try:c=[(x.ref,round(x.lon,7),round(x.lat,7)) for x in w.nodes]
        except osmium.InvalidLocationError:return
        if not any(103.85<a[1]<104.2 and .97<a[2]<1.22 for a in c):return
        ow=w.tags.get('oneway','');r=w.tags.get('junction') in('roundabout','circular') or h.startswith('motorway')
        o.append([w.id,h.replace('_link',''),1 if ow in('yes','1','true') or (r and ow!='no') else -1 if ow=='-1' else 0,w.tags.get('name',''),c]);n[h]+=1
H().apply_file(sys.argv[1],locations=True);json.dump(o,open(sys.argv[2],'w'));print(len(o),n.most_common())
