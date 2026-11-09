import importlib.util, json, sys
spec = importlib.util.spec_from_file_location("bs", "scripts/build-seed.py")
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
entries, skipped = m.build()
out = dict(categories=[dict(name=n,hue=h,sort=s) for n,h,s in m.CATEGORIES],
 districts=[dict(name=n,area=a,sort=s) for n,a,s in m.DISTRICTS],
 tags=[dict(name=n,sort=s) for n,s in m.TAGS],
 entries=[{k:e[k] for k in ['kind','name','category','district','address','price','drive_km','drive_min','straight_km','dine_in','delivery','delivery_spot','hours','letter','tips','tags']} for e in entries])
json.dump(out, open('.qa/seed.json','w'), ensure_ascii=False, indent=0)
print(len(out['entries']))
