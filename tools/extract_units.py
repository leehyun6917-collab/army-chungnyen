"""상담 응답 엑셀에서 '군대 내 소속' 열만 뽑아 tools/units.json으로 저장합니다 (이름·연락처 등은 읽지 않음).
사용: python3 -m venv .venv && .venv/bin/pip install openpyxl && .venv/bin/python tools/extract_units.py "응답파일.xlsx"
"""
import json, sys, openpyxl
wb = openpyxl.load_workbook(sys.argv[1], read_only=True, data_only=True)
ws = wb.worksheets[0]
rows = ws.iter_rows(values_only=True)
hdr = next(rows)
col = next(i for i, h in enumerate(hdr) if h and '소속' in str(h))
vals = [str(r[col]).strip() for r in rows if r and col < len(r) and r[col] not in (None, '')]
json.dump({'form': vals}, open('tools/units.json', 'w'), ensure_ascii=False)
print('소속', len(vals), '건 → tools/units.json')
