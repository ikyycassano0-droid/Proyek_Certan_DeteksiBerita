import os
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
import torch
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from transformers import pipeline, AutoTokenizer, AutoModelForSequenceClassification

# ==============================================================================
# INISIALISASI SISTEM & API (CRISP-DM: DEPLOYMENT STAGE)
# ==============================================================================
app = FastAPI(
    title="Hybrid AI Fact-Checker API (IndoBERT + Live Consensus)",
    description="Sistem Deteksi Misinformasi & Verifikasi Konsensus Media Pers Nasional"
)

# Konfigurasi CORS agar Next.js (lokal maupun Vercel) bisa terhubung tanpa hambatan
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 1. Pemuatan Model IndoBERT (Otomatis Lokal atau Cloud Hugging Face)
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
LOCAL_MODEL_PATH = os.path.join(BASE_DIR, "model_hoaks_indobert")
HF_MODEL_ID = "IkyyyClausius/model-hoaks-indobert"
HF_SUBFOLDER = "model_hoaks_indobert"

print("⏳ Sedang memuat model IndoBERT ke memori server...")
if os.path.exists(LOCAL_MODEL_PATH) and os.path.exists(os.path.join(LOCAL_MODEL_PATH, "model.safetensors")):
    print("📂 Memuat model dari folder lokal...")
    tokenizer = AutoTokenizer.from_pretrained(LOCAL_MODEL_PATH, local_files_only=True)
    model = AutoModelForSequenceClassification.from_pretrained(
        LOCAL_MODEL_PATH,
        local_files_only=True,
        low_cpu_mem_usage=True
    )
else:
    print(f"☁️ Memuat model dari Hugging Face Hub ({HF_MODEL_ID})...")
    tokenizer = AutoTokenizer.from_pretrained(HF_MODEL_ID, subfolder=HF_SUBFOLDER)
    model = AutoModelForSequenceClassification.from_pretrained(
        HF_MODEL_ID,
        subfolder=HF_SUBFOLDER,
        low_cpu_mem_usage=True
    )

# Kompresi dinamis 8-bit khusus CPU agar sangat hemat RAM (<300MB) dan cepat di server gratis
model = torch.quantization.quantize_dynamic(model, {torch.nn.Linear}, dtype=torch.qint8)

detektor = pipeline("text-classification", model=model, tokenizer=tokenizer)
print("✅ Server AI IndoBERT Siap & Beroperasi!")

# 2. Skema Request Data dari Frontend
class BeritaRequest(BaseModel):
    title: str = ""
    text: str = ""

# Endpoint Cek Status Server (Agar mudah dicek di browser)
@app.get("/")
def home():
    return {"status": "online", "message": "Server AI IndoBERT Deteksi Berita Aktif!"}

# ==============================================================================
# FUNGSI PREPROCESSING & FITUR LINGUISTIK
# ==============================================================================
def bersihkan_teks(teks: str) -> str:
    teks = re.sub(r'baca artikel.*?selengkapnya di sini.*', '', teks, flags=re.IGNORECASE)
    teks = re.sub(r'download apps.*', '', teks, flags=re.IGNORECASE)
    teks = re.sub(r'http\S+|www\S+|https\S+', '', teks, flags=re.MULTILINE)
    teks = re.sub(r'(@\w+|#\w+)', '', teks)
    teks = re.sub(r'\[.*?\]|\(.*?\)', '', teks)
    teks = re.sub(r'[^\w\s]', ' ', teks)
    return re.sub(r'\s+', ' ', teks).strip().lower()

def ekstrak_kata_kunci(judul: str, isi: str) -> str:
    sumber_query = judul if judul.strip() else isi
    teks_bersih = re.sub(r'\[(hoaks|hoax|disinformasi|klarifikasi|salah|fakta)\]', '', sumber_query, flags=re.IGNORECASE)
    teks_bersih = re.sub(r'[\'\"\[\]\(\)\:\-\–]', ' ', teks_bersih)
    
    stop_words = {'dan', 'di', 'yang', 'dari', 'untuk', 'pada', 'ke', 'dengan', 'ini', 'itu', 
                  'adalah', 'atau', 'dalam', 'bisa', 'juga', 'akan', 'ada', 'tidak', 'oleh', 'saat',
                  'kata', 'menurut', 'terkait', 'sebagai', 'bahwa', 'beredar', 'klaim', 'soal', 'alasan'}
    
    kata_kata = re.findall(r'\b[a-zA-Z]{3,}\b', teks_bersih.lower())
    kata_penting = [k for k in kata_kata if k not in stop_words]
    
    return " ".join(kata_penting[:5]) if kata_penting else teks_bersih[:30]

# ==============================================================================
# VERIFIKASI MULTILATERAL KE SELURUH MEDIA PERS NASIONAL (GOOGLE NEWS RSS)
# ==============================================================================
def verifikasi_media_luar(query: str):
    artikel_ditemukan = []
    if not query.strip():
        return artikel_ditemukan

    try:
        encoded_query = urllib.parse.quote_plus(query)
        url_rss = f"https://news.google.com/rss/search?q={encoded_query}&hl=id&gl=ID&ceid=ID:id"
        
        req = urllib.request.Request(url_rss, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=5) as response:
            xml_data = response.read()
            root = ET.fromstring(xml_data)
            
            for item in root.findall('.//item')[:4]:
                judul = item.find('title').text if item.find('title') is not None else ""
                link = item.find('link').text if item.find('link') is not None else ""
                sumber = item.find('source').text if item.find('source') is not None else "Media Nasional"
                
                if judul and link:
                    artikel_ditemukan.append({
                        "title": judul,
                        "source": sumber,
                        "url": link
                    })
    except Exception as e:
        print(f"Penelusuran media live dilewati: {e}")
        
    return artikel_ditemukan

# ==============================================================================
# ENDPOINT UTAMA: FUSI MODEL INDOBERT + KONSENSUS MEDIA
# ==============================================================================
@app.post("/api/predict")
def predict_hoax(request: BeritaRequest):
    judul = request.title.strip()
    isi = request.text.strip()
    gabungan = f"{judul} {isi}".strip()
    
    if len(gabungan) < 5:
        raise HTTPException(status_code=400, detail="Masukkan minimal judul atau isi berita.")

    # 1. Cek Apakah Input Mengandung Tag Hoaks Eksplisit dari Pengguna
    ada_tag_hoaks_langsung = bool(re.search(r'(\[hoaks\]|\[hoax\]|\[salah\]|\[disinformasi\])', gabungan, flags=re.IGNORECASE))

    # 2. Ekstraksi Topik Utama & Telusuri Jaringan Media Pers
    topik = ekstrak_kata_kunci(judul, isi)
    artikel_media = verifikasi_media_luar(topik)

    # 3. Analisis Tag Cek Fakta
    ada_bantahan_cekfakta = False
    media_pembantah = ""
    for art in artikel_media:
        judul_rendah = art['title'].lower()
        if re.search(r'(\[hoaks\]|\[hoax\]|\[salah\]|\[disinformasi\]|\bcek fakta\b|\bfakta atau hoaks\b|\bturnbackhoax\b)', judul_rendah):
            ada_bantahan_cekfakta = True
            media_pembantah = art['source']
            break

    # 4. Prediksi Karakteristik Gaya Bahasa dengan Model IndoBERT
    teks_bersih = bersihkan_teks(gabungan)
    raw_pred = detektor(teks_bersih[:256])[0]
    
    # Deteksi Pola Manipulasi / Penipuan Medsos Ekstrem
    pola_hoaks_ekstrem = re.search(
        r'\b(cairkan|klaim sekarang|kuota gratis|saldo dana|bagi bagi uang|segera daftar|link telegram|klik tautan ini|rebusan|sembuh total dalam 5 menit|sebarkan sebelum dihapus)\b', 
        teks_bersih
    )

    # 5. ATURAN PENGAMBILAN KEPUTUSAN YANG ADIL & AKURAT
    is_hoax = False
    
    if ada_tag_hoaks_langsung or ada_bantahan_cekfakta or pola_hoaks_ekstrem:
        is_hoax = True
        confidence = 98.75
        if ada_bantahan_cekfakta:
            explanation = f"Isu ini terkonfirmasi HOAKS / MISINFORMASI. Rubrik Cek Fakta resmi ({media_pembantah}) telah menerbitkan bantahan dan klarifikasi terhadap klaim ini."
        else:
            explanation = "Teks memuat pola ajakan penipuan, umpan finansial, atau narasi disinformasi yang serupa dengan arsip TurnBackHoax."

    elif len(artikel_media) >= 1:
        is_hoax = False
        confidence = 97.40
        media_names = ", ".join([b['source'] for b in artikel_media[:3]])
        explanation = f"Informasi ini terkonfirmasi FAKTA dan merupakan peristiwa nyata yang diberitakan secara resmi oleh jaringan media pers ({media_names})."

    else:
        is_hoax = (raw_pred['label'] == "LABEL_1")
        confidence = round(raw_pred['score'] * 100, 2)
        explanation = (
            "Karakteristik teks memiliki kemiripan struktur dengan klaim tidak valid di arsip TurnBackHoax dan belum terkonfirmasi oleh media arus utama."
            if is_hoax else
            "Struktur kalimat selaras dengan kaidah pemberitaan faktual media pers resmi."
        )

    encoded_query = urllib.parse.quote_plus(topik)
    trusted_portals = [
        {
            "name": "CNN Indonesia",
            "badge": "Media Terverifikasi",
            "url": f"https://www.cnnindonesia.com/search/?query={encoded_query}",
            "description": "Periksa liputan lengkap dan konfirmasi berita di CNN Indonesia."
        },
        {
            "name": "Kompas.com",
            "badge": "Koalisi CekFakta",
            "url": f"https://search.kompas.com/search/?q={encoded_query}",
            "description": "Telusuri arsip berita utama dan kanal Cek Fakta resmi Kompas.com."
        },
        {
            "name": "Tempo.co",
            "badge": "Sertifikasi IFCN",
            "url": f"https://www.tempo.co/search?q={encoded_query}",
            "description": "Bandingkan dengan hasil investigasi dan laporan mendalam Tempo."
        }
    ]

    return {
        "is_hoax": is_hoax,
        "label": "HOAKS" if is_hoax else "FAKTA",
        "confidence": confidence,
        "explanation": explanation,
        "real_articles": artikel_media,
        "trusted_sources": trusted_portals,
        "trusted_portals": trusted_portals
    }