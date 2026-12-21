import time
import hashlib
import numpy as np
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.cluster import KMeans
from collections import defaultdict
from fastapi.responses import JSONResponse

app = FastAPI(title="VOGUE AI — Fashion E-Commerce Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# --- ანომალიური ტრაფიკის / ბოტების დეტექტორი ---
REQUEST_LOGS = defaultdict(list)
BLOCKED_EVENTS = []

RATE_LIMIT_MAX_REQUESTS = 15    # მაქსიმუმ 15 მოთხოვნა
RATE_LIMIT_WINDOW_SECONDS = 10  # 10 წამში

@app.middleware("http")
async def anomaly_bot_detector(request: Request, call_next):
    client_ip = request.client.host if request.client else "unknown"
    now = time.time()

    recent = [t for t in REQUEST_LOGS[client_ip] if now - t < RATE_LIMIT_WINDOW_SECONDS]
    recent.append(now)
    REQUEST_LOGS[client_ip] = recent

    if len(recent) > RATE_LIMIT_MAX_REQUESTS:
        BLOCKED_EVENTS.append({
            "ip": client_ip,
            "path": request.url.path,
            "count": len(recent),
            "time": time.strftime("%H:%M:%S")
        })
        return JSONResponse(
            status_code=429,
            content={
                "error": "Anomaly Detected",
                "message": "ზედმეტად ბევრი მოთხოვნა! ბოტებისგან დაცვის სისტემამ დროებით დაბლოკა თქვენი IP."
            }
        )

    return await call_next(request)

@app.get("/api/security/stats")
def get_security_stats():
    return {
        "status": "Active",
        "rule": f"Max {RATE_LIMIT_MAX_REQUESTS} req / {RATE_LIMIT_WINDOW_SECONDS}s",
        "blocked_count": len(BLOCKED_EVENTS),
        "recent_blocks": BLOCKED_EVENTS[-5:]
    }

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()

USERS_DB = {
    "demo@vogue.ge": {
        "email": "demo@vogue.ge",
        "password_hash": hash_password("123456"),
        "region": "თბილისი",
        "role": "admin"
    }
}

# 24 პროდუქტი: 8 ქალების, 8 მამაკაცების, 8 საბავშვო
PRODUCTS = [
    # ================= ქალების (8) =================
    {
        "id": 1,
        "name": "ქალის ზამთრის თბილი პარკა",
        "gender": "ქალების",
        "category": "მოსაცმელი",
        "season": "ზამთარი",
        "price": 245,
        "sizes": ["XS", "S", "M", "L"],
        "material": "წყალგაუმტარი პოლიესტერი",
        "description": "მაღალი ყელისა და კაპიუშონის მქონე თბილი ზამთრის მოსაცმელი ყინვისა და ქარისგან დასაცავად.",
        "image": "https://images.unsplash.com/photo-1544923246-77307dd654cb?auto=format&fit=crop&w=600&q=80",
        "images": [
            "https://images.unsplash.com/photo-1544923246-77307dd654cb?auto=format&fit=crop&w=700&q=80",
            "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=700&q=80"
        ],
        "reviews": [
            {"user": "ნინო კ.", "text": "ძალიან თბილი მოსაცმელია, ნაჭერი წყალს არ ატარებს და ზომაც ზუსტად მომერგო.", "sentiment": "დადებითი", "aspects": ["ხარისხი/მატერია", "ზომა"]}
        ]
    },
    {
        "id": 2,
        "name": "ქალის კრემისფერი ლაბადა (Trench)",
        "gender": "ქალების",
        "category": "მოსაცმელი",
        "season": "შემოდგომა",
        "price": 220,
        "sizes": ["XS", "S", "M", "L"],
        "material": "ბამბა",
        "description": "ელეგანტური კრემისფერი საშემოდგომო მოსაცმელი ქამრით, წვიმიანი ამინდისთვის.",
        "image": "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 3,
        "name": "ქალის მაღალწელიანი ჯინსის შარვალი",
        "gender": "ქალების",
        "category": "შარვლები",
        "season": "ყველა სეზონი",
        "price": 120,
        "sizes": ["XS", "S", "M", "L"],
        "material": "დენიმი",
        "description": "კომფორტული სწორი ჭრილის ჯინსის შარვალი ყოველდღიური სტილისთვის.",
        "image": "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 4,
        "name": "ქალის კლასიკური შავი შარვალი",
        "gender": "ქალების",
        "category": "შარვლები",
        "season": "გაზაფხული",
        "price": 135,
        "sizes": ["XS", "S", "M", "L"],
        "material": "ვისკოზა",
        "description": "თავისუფალი ჭრილის ელეგანტური შარვალი ოფისისა და ყოველდღიური შეხვედრებისთვის.",
        "image": "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 5,
        "name": "ქალის თეთრი ბამბის მაისური",
        "gender": "ქალების",
        "category": "მაიკები",
        "season": "ზაფხული",
        "price": 45,
        "sizes": ["XS", "S", "M", "L"],
        "material": "ბამბა",
        "description": "მსუბუქი და სუნთქვადი თეთრი მაისური ცხელი ზაფხულის დღეებისთვის.",
        "image": "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 6,
        "name": "ქალის პასტელური Oversize მაისური",
        "gender": "ქალების",
        "category": "მაიკები",
        "season": "ზაფხული",
        "price": 55,
        "sizes": ["S", "M", "L"],
        "material": "ბამბა",
        "description": "რბილი ორგანული ბამბის თავისუფალი მაისური ყოველდღიური სეირნობისთვის.",
        "image": "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 7,
        "name": "ქალის თეთრი ტყავის კედები",
        "gender": "ქალების",
        "category": "ფეხსაცმელები",
        "season": "გაზაფხული",
        "price": 145,
        "sizes": ["36", "37", "38", "39", "40"],
        "material": "ტყავი",
        "description": "მინიმალისტური თეთრი კედები ნატურალური ტყავისგან, ყოველდღიური კომფორტისთვის.",
        "image": "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 8,
        "name": "ქალის სპორტული სარბენი ფეხსაცმელი",
        "gender": "ქალების",
        "category": "ფეხსაცმელები",
        "season": "ყველა სეზონი",
        "price": 160,
        "sizes": ["36", "37", "38", "39", "40"],
        "material": "სუნთქვადი ბადე",
        "description": "მსუბუქი სპორტული ფეხსაცმელი რბილი ამორტიზაციით ფიტნესისა და სირბილისთვის.",
        "image": "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },

    # ================= მამაკაცების (8) =================
    {
        "id": 9,
        "name": "მამაკაცის შავი ტყავის მოსაცმელი",
        "gender": "მამაკაცების",
        "category": "მოსაცმელი",
        "season": "შემოდგომა",
        "price": 290,
        "sizes": ["M", "L", "XL"],
        "material": "ტყავი",
        "description": "კლასიკური შავი ბაიკერის მოსაცმელი მეტალის შესაკრავებით და ატლასის სარჩულით.",
        "image": "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=700&q=80"],
        "reviews": [
            {"user": "გიორგი მ.", "text": "ფასი ოდნავ მაღალია, მაგრამ ხარისხი იდეალურია.", "sentiment": "ნეიტრალური", "aspects": ["ფასი", "ხარისხი/მატერია"]}
        ]
    },
    {
        "id": 10,
        "name": "მამაკაცის კლასიკური შავი პიჯაკი",
        "gender": "მამაკაცების",
        "category": "მოსაცმელი",
        "season": "ყველა სეზონი",
        "price": 195,
        "sizes": ["M", "L", "XL"],
        "material": "შალი",
        "description": "საქმიანი შეხვედრებისა და ოფისის ელეგანტური შავი პიჯაკი.",
        "image": "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 11,
        "name": "მამაკაცის ლურჯი ჯინსის შარვალი",
        "gender": "მამაკაცების",
        "category": "შარვლები",
        "season": "ყველა სეზონი",
        "price": 115,
        "sizes": ["S", "M", "L", "XL"],
        "material": "დენიმი",
        "description": "გამძლე ორგანული დენიმის შარვალი თავისუფალი ჭრილით.",
        "image": "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 12,
        "name": "მამაკაცის კრემისფერი ჩინოს შარვალი",
        "gender": "მამაკაცების",
        "category": "შარვლები",
        "season": "გაზაფხული",
        "price": 105,
        "sizes": ["S", "M", "L", "XL"],
        "material": "ბამბა",
        "description": "მსუბუქი ბამბის კლასიკური შარვალი ყოველდღიური და ოფისის სტილისთვის.",
        "image": "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 13,
        "name": "მამაკაცის შავი პოლო მაისური",
        "gender": "მამაკაცების",
        "category": "მაიკები",
        "season": "ზაფხული",
        "price": 65,
        "sizes": ["S", "M", "L", "XL"],
        "material": "ბამბა",
        "description": "კლასიკური საყელოიანი შავი პოლო მაისური პიკე ბამბისგან.",
        "image": "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 14,
        "name": "მამაკაცის ნაცრისფერი ბამბის მაისური",
        "gender": "მამაკაცების",
        "category": "მაიკები",
        "season": "ზაფხული",
        "price": 45,
        "sizes": ["S", "M", "L", "XL"],
        "material": "ბამბა",
        "description": "საბაზისო ყოველდღიური მაისური 100% სუნთქვადი ბამბის ქსოვილით.",
        "image": "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 15,
        "name": "მამაკაცის სარბენი სპორტული ბოტასი",
        "gender": "მამაკაცების",
        "category": "ფეხსაცმელები",
        "season": "გაზაფხული",
        "price": 170,
        "sizes": ["40", "41", "42", "43", "44"],
        "material": "სუნთქვადი ბადე",
        "description": "ულტრამსუბუქი სპორტული ბოტასი ამორტიზებული ძირით სირბილისა და ფიტნესისთვის.",
        "image": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 16,
        "name": "მამაკაცის ყავისფერი ტყავის ფეხსაცმელი",
        "gender": "მამაკაცების",
        "category": "ფეხსაცმელები",
        "season": "შემოდგომა",
        "price": 210,
        "sizes": ["40", "41", "42", "43", "44"],
        "material": "ტყავი",
        "description": "ნატურალური ტყავის ელეგანტური ფეხსაცმელი კლასიკური და ყოველდღიური სტილისთვის.",
        "image": "https://images.unsplash.com/photo-1614252369475-531eba835eb1?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1614252369475-531eba835eb1?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },

    # ================= საბავშვო (8) =================
    {
        "id": 17,
        "name": "საბავშვო თბილი საზამთრო მოსაცმელი",
        "gender": "საბავშვო",
        "category": "მოსაცმელი",
        "season": "ზამთარი",
        "price": 135,
        "sizes": ["4-5 წ.", "6-7 წ.", "8-9 წ.", "10-11 წ."],
        "material": "წყალგაუმტარი პოლიესტერი",
        "description": "მსუბუქი და ძალიან თბილი ზამთრის ქურთუკი ბავშვებისთვის რბილი ფლისის სარჩულით.",
        "image": "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 18,
        "name": "საბავშვო ჯინსის მოსაცმელი ქურთუკი",
        "gender": "საბავშვო",
        "category": "მოსაცმელი",
        "season": "გაზაფხული",
        "price": 95,
        "sizes": ["4-5 წ.", "6-7 წ.", "8-9 წ.", "10-11 წ."],
        "material": "დენიმი",
        "description": "რბილი დენიმის მოსაცმელი გაზაფხულისა და შემოდგომის გრილი ამინდებისთვის.",
        "image": "https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 19,
        "name": "საბავშვო რბილი ჯინსის შარვალი",
        "gender": "საბავშვო",
        "category": "შარვლები",
        "season": "შემოდგომა",
        "price": 75,
        "sizes": ["4-5 წ.", "6-7 წ.", "8-9 წ."],
        "material": "დენიმი",
        "description": "ელასტიური წელის მქონე კომფორტული ჯინსის შარვალი ყოველდღიური თამაშისა და სკოლისთვის.",
        "image": "https://images.unsplash.com/photo-1519457431-44ccd64a579b?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1519457431-44ccd64a579b?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 20,
        "name": "საბავშვო სპორტული ბამბის შარვალი",
        "gender": "საბავშვო",
        "category": "შარვლები",
        "season": "ყველა სეზონი",
        "price": 60,
        "sizes": ["4-5 წ.", "6-7 წ.", "8-9 წ.", "10-11 წ."],
        "material": "ბამბა",
        "description": "თავისუფალი და რბილი ყოველდღიური შარვალი აქტიური ბავშვებისთვის.",
        "image": "https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 21,
        "name": "საბავშვო ფერადი ბამბის მაისური",
        "gender": "საბავშვო",
        "category": "მაიკები",
        "season": "ზაფხული",
        "price": 35,
        "sizes": ["4-5 წ.", "6-7 წ.", "8-9 წ.", "10-11 წ."],
        "material": "ბამბა",
        "description": "100% ორგანული ჰიპოალერგიული ბამბის მაისური ბავშვებისთვის.",
        "image": "https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 22,
        "name": "საბავშვო ზოლებიანი საზაფხულო მაისური",
        "gender": "საბავშვო",
        "category": "მაიკები",
        "season": "ზაფხული",
        "price": 40,
        "sizes": ["4-5 წ.", "6-7 წ.", "8-9 წ."],
        "material": "ბამბა",
        "description": "მსუბუქი საზაფხულო მაისური რბილი ბამბის ქსოვილისგან.",
        "image": "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 23,
        "name": "საბავშვო სპორტული ფეხსაცმელი",
        "gender": "საბავშვო",
        "category": "ფეხსაცმელები",
        "season": "გაზაფხული",
        "price": 90,
        "sizes": ["28", "30", "32", "34", "35"],
        "material": "სუნთქვადი ბადე",
        "description": "მსუბუქი და მოსახერხებელი სპორტული ფეხსაცმელი ორთოპედიული ძირით.",
        "image": "https://images.unsplash.com/photo-1514989940723-e8e51635b782?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1514989940723-e8e51635b782?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    },
    {
        "id": 24,
        "name": "საბავშვო ყოველდღიური კედები",
        "gender": "საბავშვო",
        "category": "ფეხსაცმელები",
        "season": "შემოდგომა",
        "price": 85,
        "sizes": ["28", "30", "32", "34"],
        "material": "ტყავი",
        "description": "გამძლე და კომფორტული კედები მარტივი შესაკრავით სკოლისა და სეირნობისთვის.",
        "image": "https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=600&q=80",
        "images": ["https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=700&q=80"],
        "reviews": []
    }
]

request_logs = {}
blocked_ips = set()

@app.middleware("http")
async def anomaly_detection_middleware(request: Request, call_next):
    start_time = time.time()
    client_ip = request.client.host if request.client else "127.0.0.1"
    
    now = time.time()
    timestamps = request_logs.get(client_ip, [])
    timestamps = [t for t in timestamps if now - t < 5.0]
    timestamps.append(now)
    request_logs[client_ip] = timestamps

    if len(timestamps) > 25 and "/api/security" not in request.url.path:
        blocked_ips.add(client_ip)
        raise HTTPException(status_code=429, detail="ანომალიური ტრაფიკი დაფიქსირდა! წვდომა დროებით შეიზღუდა.")

    response = await call_next(request)
    process_time = round((time.time() - start_time) * 1000, 2)
    response.headers["X-Process-Time-Ms"] = str(process_time)
    return response

class RegisterCheckRequest(BaseModel):
    email: str
    password: str
    confirm_password: str
    region: str

class LoginCheckRequest(BaseModel):
    email: str
    password: str

class SearchQuery(BaseModel):
    query: str

class ChatRequest(BaseModel):
    message: str

class ReviewRequest(BaseModel):
    product_id: int
    user: str
    text: str

@app.post("/api/auth/register-validate")
def register_validate(data: RegisterCheckRequest):
    email = data.email.strip().lower()
    if "@" not in email or "." not in email:
        raise HTTPException(status_code=400, detail="შეიყვანეთ სწორი ელ-ფოსტის მისამართი.")
    if email in USERS_DB:
        raise HTTPException(status_code=400, detail="ეს ელ-ფოსტა უკვე რეგისტრირებულია!")
    if len(data.password) < 4:
        raise HTTPException(status_code=400, detail="პაროლი უნდა შედგებოდეს მინიმუმ 4 სიმბოლოსგან.")
    if data.password != data.confirm_password:
        raise HTTPException(status_code=400, detail="შეყვანილი პაროლები არ ემთხვევა ერთმანეთს!")
    if not data.region.strip():
        raise HTTPException(status_code=400, detail="აირჩიეთ თქვენი რეგიონი.")
    return {"status": "ok", "message": "მონაცემები ვალიდურია."}

@app.post("/api/auth/register-complete")
def register_complete(data: RegisterCheckRequest):
    email = data.email.strip().lower()
    USERS_DB[email] = {
        "email": email,
        "password_hash": hash_password(data.password),
        "region": data.region,
        "role": "user"
    }
    return {"user": {"email": email, "region": data.region, "role": "user"}}

@app.post("/api/auth/login-validate")
def login_validate(data: LoginCheckRequest):
    email = data.email.strip().lower()
    user = USERS_DB.get(email)
    if not user:
        raise HTTPException(status_code=404, detail="მომხმარებელი ამ ელ-ფოსტით ვერ მოიძებნა.")
    if user["password_hash"] != hash_password(data.password):
        raise HTTPException(status_code=401, detail="პაროლი არასწორია!")
    return {
        "status": "ok",
        "user": {"email": user["email"], "region": user["region"], "role": user["role"]}
    }

@app.get("/api/products")
def get_products():
    return {"products": PRODUCTS}

@app.post("/api/semantic-search")
def semantic_search(data: SearchQuery):
    t0 = time.time()
    if not data.query.strip():
        return {"results": PRODUCTS, "latency_ms": 0}

    corpus = [
        f"{p['name']} {p['gender']} {p['category']} {p['season']} {p['material']} {p['description']}"
        for p in PRODUCTS
    ]
    vectorizer = TfidfVectorizer()
    tfidf_matrix = vectorizer.fit_transform(corpus + [data.query])
    
    similarities = cosine_similarity(tfidf_matrix[-1], tfidf_matrix[:-1]).flatten()
    scored_products = []
    for idx, score in enumerate(similarities):
        if score > 0.03:
            item = PRODUCTS[idx].copy()
            item["similarity_score"] = round(float(score), 3)
            scored_products.append(item)

    scored_products.sort(key=lambda x: x["similarity_score"], reverse=True)
    latency = round((time.time() - t0) * 1000, 2)
    return {"results": scored_products if scored_products else PRODUCTS, "latency_ms": latency}

@app.post("/api/chat")
def rag_chatbot(data: ChatRequest):
    t0 = time.time()
    msg = data.message.lower()

    corpus = [
        f"{p['name']} {p['gender']} {p['category']} {p['season']} {p['material']} {p['description']}"
        for p in PRODUCTS
    ]
    vectorizer = TfidfVectorizer()
    tfidf = vectorizer.fit_transform(corpus + [msg])
    sims = cosine_similarity(tfidf[-1], tfidf[:-1]).flatten()
    
    top_indices = sims.argsort()[::-1][:3]
    retrieved = [PRODUCTS[i] for i in top_indices if sims[i] > 0.01]

    # თუ ზუსტი სიტყვა ვერ დაემთხვა, მაინც შევთავაზოთ 3 პოპულარული მოდელი კატალოგიდან
    if not retrieved:
        retrieved = [PRODUCTS[0], PRODUCTS[8], PRODUCTS[16]]
        reply = "ჩვენს კატალოგში გვაქვს ქალების, მამაკაცების და საბავშვო კოლექცია. აი რამდენიმე გამორჩეული მოდელი:"
    else:
        reply = "ჩვენი კატალოგის მიხედვით თქვენს მოთხოვნას ეს მოდელები შეესაბამება:"

    latency = round((time.time() - t0) * 1000, 2)
    return {
        "reply": reply,
        "recommended_products": retrieved,
        "latency_ms": latency
    }
@app.post("/api/reviews")
def add_review(data: ReviewRequest):
    text = data.text.lower()
    positive_words = [
        "კარგ", "თბილ", "ხარისხიან", "იდეალურ", "მომეწონ", "რბილ", "სუპერ",
        "ზუსტ", "მაგარ", "ლამაზ", "მშვენიერ", "საუკეთესო", "კომფორტულ",
        "ელეგანტურ", "მომერგ", "სასიამოვნო", "გამძლ", "შესანიშნავ", "მოხერხებულ"
    ]
    negative_words = [
        "ცუდ", "პატარ", "დიდ", "ძვირ", "თხელ", "უხარისხო", "არ მომეწონ",
        "საშინელ", "საზიზღარ", "აუტანელ", "სამარცხვინო", "მახინჯ", "უვარგის",
        "არაკომფორტულ", "უხეშ", "გაიხ", "დაიხ", "გაფუჭ", "შემომახ", "არ მომერგ",
        "ვერ მოვირგ", "ნანობ", "იმედგაცრუებ", "ნაგავ", "უაზრო", "დაბალხარისხიან"
    ]

    pos_count = sum(1 for w in positive_words if w in text)
    neg_count = sum(1 for w in negative_words if w in text)

    if "არ არის კარგ" in text or "არ ვარგ" in text:
        neg_count += 2
        pos_count = max(0, pos_count - 1)

    if pos_count > neg_count:
        sentiment = "დადებითი"
    elif neg_count > pos_count:
        sentiment = "უარყოფითი"
    else:
        sentiment = "ნეიტრალური"

    aspects = []
    if any(w in text for w in ["ზომა", "პატარ", "დიდ", "მომერგ", "ვიწრო"]):
        aspects.append("ზომა")
    if any(w in text for w in ["ნაჭერ", "მატერია", "ხარისხ", "ქსოვილ", "რბილ", "თბილ", "ტყავ"]):
        aspects.append("ხარისხი/მატერია")
    if any(w in text for w in ["ფას", "ძვირ", "იაფ", "ღირ"]):
        aspects.append("ფასი")
    if not aspects:
        aspects.append("ზოგადი შთაბეჭდილება")

    new_review = {
        "user": data.user or "მომხმარებელი",
        "text": data.text,
        "sentiment": sentiment,
        "aspects": aspects
    }

    for p in PRODUCTS:
        if p["id"] == data.product_id:
            p["reviews"].append(new_review)
            return {"review": new_review, "product_reviews": p["reviews"]}

    raise HTTPException(status_code=404, detail="პროდუქტი ვერ მოიძებნა")
@app.get("/api/analytics/clusters")
def traffic_clustering():
    user_sessions = np.array([
        [45, 2, 50], [60, 3, 65], [30, 1, 45], [55, 2, 70],
        [180, 7, 130], [210, 8, 150], [160, 6, 120], [195, 9, 140],
        [340, 12, 230], [400, 15, 290], [310, 11, 220], [380, 14, 245]
    ])
    kmeans = KMeans(n_clusters=3, random_state=42, n_init=10)
    labels = kmeans.fit_predict(user_sessions)
    centers = kmeans.cluster_centers_

    sorted_cluster_ids = np.argsort(centers[:, 2])
    cluster_names = {
        int(sorted_cluster_ids[0]): "ბიუჯეტური მყიდველები",
        int(sorted_cluster_ids[1]): "აქტიური დამთვალიერებლები",
        int(sorted_cluster_ids[2]): "პრემიუმ სეგმენტი"
    }

    clustered_data = []
    for i, row in enumerate(user_sessions):
        cid = int(labels[i])
        clustered_data.append({
            "session_id": f"USR-{100+i}",
            "time_spent_sec": int(row[0]),
            "pages_viewed": int(row[1]),
            "avg_price": int(row[2]),
            "segment": cluster_names[cid]
        })

    return {
        "algorithm": "K-Means (k=3)",
        "total_sessions": len(clustered_data),
        "segments": clustered_data
    }

@app.get("/api/security/status")
def security_status():
    return {
        "active_ips": len(request_logs),
        "blocked_ips": list(blocked_ips),
        "registered_users_count": len(USERS_DB),
        "anomaly_threshold": "25 მოთხოვნა / 5 წამში",
        "status": "დაცულია (Rate & Anomaly Filter აქტიურია)"
    }