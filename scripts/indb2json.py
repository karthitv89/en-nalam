import openpyxl, json, sys, re
src, out = sys.argv[1], sys.argv[2]
wb = openpyxl.load_workbook(src, read_only=True)
ws = wb.worksheets[0]
rows = ws.iter_rows(values_only=True)
h = next(rows); ix = {k: i for i, k in enumerate(h)}
items = []
for r in rows:
    if not r[ix['food_code']]: continue
    k = r[ix['energy_kcal']]
    if k is None or k <= 0: continue
    name = re.sub(r'\s+', ' ', str(r[ix['food_name']])).strip()
    f = lambda c: round(float(r[ix[c]] or 0), 1)
    items.append([r[ix['food_code']], name, round(float(k)), f('protein_g'), f('carb_g'), f('fat_g'), f('fibre_g')])
json.dump(items, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(items))
