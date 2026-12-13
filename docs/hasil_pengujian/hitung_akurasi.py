# Jalankan dari folder ini: python hitung_akurasi.py
import csv, glob, json, re
respons = {}
for path in glob.glob("respons_api/*.json"):
    nama = re.sub(r"^S\d\w?_", "", path.replace("\\", "/").split("/")[-1][:-5]).replace("_", " ")
    respons[nama] = json.load(open(path, encoding="utf-8"))["response"]["recommendations"]

total = cocok = 0
for r in csv.DictReader(open("pilihan_manual.csv", encoding="utf-8-sig")):
    top = {x["place_name"].lower() for x in respons[r["skenario"]][:5]}
    hasil = r["pilihan"].strip().lower() in top
    total += 1
    cocok += hasil
    print(r["skenario"], "|", r["penilai"], "|", r["pilihan"], "|", "cocok" if hasil else "tidak cocok")
print(f"Total cocok {cocok}/{total} = {cocok / total:.0%}")
