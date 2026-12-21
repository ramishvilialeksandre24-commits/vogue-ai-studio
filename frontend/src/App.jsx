/* eslint-disable no-unused-vars, no-empty, preserve-caught-error */
import { useState, useEffect, useRef } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as mobilenet from '@tensorflow-models/mobilenet';
import emailjs from '@emailjs/browser';
import './App.css';
import ChatBot from './ChatBot';

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
const EMAILJS_CFG = {
    service: import.meta.env.VITE_EMAILJS_SERVICE,
    template: import.meta.env.VITE_EMAILJS_TEMPLATE,
    key: import.meta.env.VITE_EMAILJS_KEY
};
const MAKE_WEBHOOK_URL = import.meta.env.VITE_MAKE_WEBHOOK_URL;
const MAKE_ORDERS_WEBHOOK_URL = import.meta.env.VITE_MAKE_ORDERS_WEBHOOK_URL;
const EMAILJS_ORDER_TEMPLATE = import.meta.env.VITE_EMAILJS_ORDER_TEMPLATE;
const GOOGLE_SHEET_SHARE_URL = import.meta.env.VITE_GOOGLE_SHEET_URL; const REGIONS = ['თბილისი', 'ბათუმი', 'ქუთაისი', 'რუსთავი', 'გორი', 'ზუგდიდი', 'თელავი', 'ფოთი'];
const GENDER_TABS = [
    { label: 'ყველა', value: 'ყველა' },
    { label: 'ქალი', value: 'ქალების' },
    { label: 'მამაკაცი', value: 'მამაკაცების' },
    { label: 'ბავშვი', value: 'საბავშვო' }
];
const SUBCATEGORIES = ['ყველა', 'შარვლები', 'მოსაცმელი', 'მაიკები', 'ფეხსაცმელები'];
const SEASONS = ['ყველა', 'ზამთარი', 'გაზაფხული', 'ზაფხული', 'შემოდგომა'];

const CV_KEYWORDS = [
    { keys: ['t-shirt', 'tee', 'jersey', 'shirt', 'top', 'polo', 'blouse', 'sweatshirt', 'sweater', 'tank', 'maillot', 'undershirt'], cat: 'მაიკები' },
    { keys: ['coat', 'jacket', 'trench', 'parka', 'suit', 'blazer', 'cardigan', 'hoodie', 'overcoat'], cat: 'მოსაცმელი' },
    { keys: ['shoe', 'sneaker', 'running', 'boot', 'sandal', 'loafer'], cat: 'ფეხსაცმელები' },
    { keys: ['jean', 'denim', 'trouser', 'pant', 'legging', 'short'], cat: 'შარვლები' }
];
const SHOE_SUBTYPES = [
    { label: 'ბოტასი', keys: ['running', 'athletic', 'trainer', 'jogging', 'sport'], matchWords: ['სარბენი', 'სპორტული', 'ბოტასი'] },
    { label: 'კლასიკური', keys: ['loafer', 'oxford', 'brogue', 'dress', 'clog', 'derby', 'wingtip'], matchWords: ['კლასიკური', 'ტყავის ფეხსაცმელი'] },
    { label: 'კედები', keys: ['sneaker', 'canvas', 'plimsoll', 'skate', 'tennis'], matchWords: ['კედები'] }
];
const COLOR_FILTERS = [
    { label: 'შავი', keys: ['შავი'] },
    { label: 'თეთრი', keys: ['თეთრი'] },
    { label: 'ლურჯი', keys: ['ლურჯი', 'ჯინსის', 'დენიმი'] },
    { label: 'კრემისფერი', keys: ['კრემისფერი'] },
    { label: 'ყავისფერი', keys: ['ყავისფერი'] },
    { label: 'ნაცრისფერი', keys: ['ნაცრისფერი'] },
    { label: 'ფერადი', keys: ['ფერადი', 'პასტელური', 'ზოლებიანი'] }
];

const uImg = (src, w = 600) =>
    src.startsWith('/') ? encodeURI(src) : `https://images.unsplash.com/photo-${src}?auto=format&fit=crop&w=${w}&q=80`;

const RAW_PRODUCTS = [
    [1, "ქალის ზამთრის თბილი პარკა", "ქალების", "მოსაცმელი", "ზამთარი", 245, ["XS", "S", "M", "L"], "წყალგაუმტარი პოლიესტერი", "მაღალი ყელისა და კაპიუშონის მქონე თბილი ზამთრის მოსაცმელი ყინვისა და ქარისგან დასაცავად.", ["/ქალის ზამთრის თბილი პარკა.jpg"], [{ user: "ნინო კ.", text: "ძალიან თბილი მოსაცმელია, ნაჭერი წყალს არ ატარებს და ზომაც ზუსტად მომერგო.", sentiment: "დადებითი", aspects: ["ხარისხი/მატერია", "ზომა"] }]],
    [2, "ქალის კრემისფერი ლაბადა (Trench)", "ქალების", "მოსაცმელი", "შემოდგომა", 220, ["XS", "S", "M", "L"], "ბამბა", "ელეგანტური კრემისფერი საშემოდგომო მოსაცმელი ქამრით, წვიმიანი ამინდისთვის.", ["/ქალის კრემისფერი ლაბადა (Trench).jpg"]],
    [3, "ქალის მაღალწელიანი ჯინსის შარვალი", "ქალების", "შარვლები", "გაზაფხული", 120, ["XS", "S", "M", "L"], "დენიმი", "კომფორტული სწორი ჭრილის ჯინსის შარვალი ყოველდღიური სტილისთვის.", ["/ქალის მაღალწელიანი ჯინსის შარვალი.jpg"]],
    [4, "ქალის კლასიკური შავი შარვალი", "ქალების", "შარვლები", "გაზაფხული", 135, ["XS", "S", "M", "L"], "ვისკოზა", "თავისუფალი ჭრილის ელეგანტური შავი შარვალი ოფისისა და ყოველდღიური შეხვედრებისთვის.", ["/ქალის კლასიკური შავი შარვალი.jpg"]],
    [5, "ქალის თეთრი ბამბის მაისური", "ქალების", "მაიკები", "ზაფხული", 45, ["XS", "S", "M", "L"], "ბამბა", "მსუბუქი და სუნთქვადი თეთრი მაისური ცხელი ზაფხულის დღეებისთვის.", ["/ქალის თეთრი ბამბის მაისური.jpg"]],
    [6, "ქალის პასტელური Oversize მაისური", "ქალების", "მაიკები", "ზაფხული", 55, ["S", "M", "L"], "ბამბა", "რბილი ორგანული ბამბის თავისუფალი მაისური ყოველდღიური სეირნობისთვის.", ["/ქალის პასტელური Oversize მაისური.jpg"]],
    [7, "ქალის თეთრი ტყავის კედები", "ქალების", "ფეხსაცმელები", "გაზაფხული", 145, ["36", "37", "38", "39", "40"], "ტყავი", "მინიმალისტური თეთრი კედები ნატურალური ტყავისგან, ყოველდღიური კომფორტისთვის.", ["/ქალის თეთრი ტყავის კედები.jpg"]],
    [8, "ქალის სპორტული სარბენი ფეხსაცმელი", "ქალების", "ფეხსაცმელები", "გაზაფხული", 160, ["36", "37", "38", "39", "40"], "სუნთქვადი ბადე", "მსუბუქი სპორტული ფეხსაცმელი რბილი ამორტიზაციით ფიტნესისა და სირბილისთვის.", ["/ქალის სპორტული სარბენი ფეხსაცმელი.jpg"]],
    [9, "მამაკაცის შავი ტყავის მოსაცმელი", "მამაკაცების", "მოსაცმელი", "შემოდგომა", 290, ["M", "L", "XL"], "ტყავი", "კლასიკური შავი ბაიკერის მოსაცმელი მეტალის შესაკრავებით და ატლასის სარჩულით.", ["/მამაკაცის შავი ტყავის მოსაცმელი.jpg"], [{ user: "გიორგი მ.", text: "ფასი ოდნავ მაღალია, მაგრამ ხარისხი იდეალურია.", sentiment: "ნეიტრალური", aspects: ["ფასი", "ხარისხი/მატერია"] }]],
    [10, "მამაკაცის კლასიკური შავი პიჯაკი", "მამაკაცების", "მოსაცმელი", "შემოდგომა", 195, ["M", "L", "XL"], "შალი", "საქმიანი შეხვედრებისა და ოფისის ელეგანტური შავი პიჯაკი.", ["/მამაკაცის კლასიკური შავი პიჯაკი.jpg"]],
    [11, "მამაკაცის ლურჯი ჯინსის შარვალი", "მამაკაცების", "შარვლები", "გაზაფხული", 115, ["S", "M", "L", "XL"], "დენიმი", "გამძლე ორგანული დენიმის შარვალი თავისუფალი ჭრილით.", ["/მამაკაცის ლურჯი ჯინსის შარვალი-.jpg"]],
    [12, "მამაკაცის კრემისფერი ჩინოს შარვალი", "მამაკაცების", "შარვლები", "გაზაფხული", 105, ["S", "M", "L", "XL"], "ბამბა", "მსუბუქი ბამბის კლასიკური შარვალი ყოველდღიური და ოფისის სტილისთვის.", ["/მამაკაცის კრემისფერი ჩინოს შარვალი.jpg"]],
    [13, "მამაკაცის შავი პოლო მაისური", "მამაკაცების", "მაიკები", "ზაფხული", 65, ["S", "M", "L", "XL"], "ბამბა", "კლასიკური საყელოიანი შავი პოლო მაისური პიკე ბამბისგან.", ["/მამაკაცის შავი პოლო მაისური.jpg"]],
    [14, "მამაკაცის ნაცრისფერი ბამბის მაისური", "მამაკაცების", "მაიკები", "ზაფხული", 45, ["S", "M", "L", "XL"], "ბამბა", "საბაზისო ყოველდღიური მაისური 100% სუნთქვადი ბამბის ქსოვილით.", ["/მამაკაცის ნაცრისფერი ბამბის მაისური.jpg"]],
    [15, "მამაკაცის სარბენი სპორტული ბოტასი", "მამაკაცების", "ფეხსაცმელები", "გაზაფხული", 170, ["40", "41", "42", "43", "44"], "სუნთქვადი ბადე", "ულტრამსუბუქი სპორტული ბოტასი ამორტიზებული ძირით სირბილისა და ფიტნესისთვის.", ["/მამაკაცის სარბენი სპორტული ბოტასი.jpg"]],
    [16, "მამაკაცის ყავისფერი ტყავის ფეხსაცმელი", "მამაკაცების", "ფეხსაცმელები", "შემოდგომა", 210, ["40", "41", "42", "43", "44"], "ტყავი", "ნატურალური ტყავის ელეგანტური ფეხსაცმელი კლასიკური და ყოველდღიური სტილისთვის.", ["/მამაკაცის ყავისფერი ტყავის ფეხსაცმელი.jpg"]],
    [17, "საბავშვო თბილი საზამთრო მოსაცმელი", "საბავშვო", "მოსაცმელი", "ზამთარი", 135, ["4-5 წ.", "6-7 წ.", "8-9 წ.", "10-11 წ."], "წყალგაუმტარი პოლიესტერი", "მსუბუქი და ძალიან თბილი ზამთრის ქურთუკი ბავშვებისთვის რბილი ფლისის სარჩულით.", ["/საბავშვო თბილი საზამთრო მოსაცმელი.jpg"]],
    [18, "საბავშვო ჯინსის მოსაცმელი ქურთუკი", "საბავშვო", "მოსაცმელი", "გაზაფხული", 95, ["4-5 წ.", "6-7 წ.", "8-9 წ.", "10-11 წ."], "დენიმი", "რბილი დენიმის მოსაცმელი გაზაფხულისა და შემოდგომის გრილი ამინდებისთვის.", ["/საბავშვო ჯინსის მოსაცმელი ქურთუკი.jpg"]],
    [19, "საბავშვო რბილი ჯინსის შარვალი", "საბავშვო", "შარვლები", "შემოდგომა", 75, ["4-5 წ.", "6-7 წ.", "8-9 წ."], "დენიმი", "ელასტიური წელის მქონე კომფორტული ჯინსის შარვალი ყოველდღიური თამაშისა და სკოლისთვის.", ["/საბავშვო რბილი ჯინსის შარვალი.jpg"]],
    [20, "საბავშვო სპორტული ბამბის შარვალი", "საბავშვო", "შარვლები", "გაზაფხული", 60, ["4-5 წ.", "6-7 წ.", "8-9 წ.", "10-11 წ."], "ბამბა", "თავისუფალი და რბილი ყოველდღიური შარვალი აქტიური ბავშვებისთვის.", ["/საბავშვო სპორტული ბამბის შარვალი.jpg"]],
    [21, "საბავშვო ფერადი ბამბის მაისური", "საბავშვო", "მაიკები", "ზაფხული", 35, ["4-5 წ.", "6-7 წ.", "8-9 წ.", "10-11 წ."], "ბამბა", "100% ორგანული ჰიპოალერგიული ბამბის მაისური ბავშვებისთვის.", ["/საბავშვო ფერადი ბამბის მაისური.jpg"]],
    [22, "საბავშვო ზოლებიანი საზაფხულო მაისური", "საბავშვო", "მაიკები", "ზაფხული", 40, ["4-5 წ.", "6-7 წ.", "8-9 წ."], "ბამბა", "მსუბუქი საზაფხულო მაისური რბილი ბამბის ქსოვილისგან.", ["/საბავშვო ზოლებიანი საზაფხულო მაისური.jpg"]],
    [23, "საბავშვო სპორტული ფეხსაცმელი", "საბავშვო", "ფეხსაცმელები", "გაზაფხული", 90, ["28", "30", "32", "34", "35"], "სუნთქვადი ბადე", "მსუბუქი და მოსახერხებელი სპორტული ფეხსაცმელი ორთოპედიული ძირით.", ["/საბავშვო სპორტული ფეხსაცმელი.png"]],
    [24, "საბავშვო ყოველდღიური კედები", "საბავშვო", "ფეხსაცმელები", "შემოდგომა", 85, ["28", "30", "32", "34"], "ტყავი", "გამძლე და კომფორტული კედები მარტივი შესაკრავით სკოლისა და სეირნობისთვის.", ["/საბავშვო ყოველდღიური კედები.jpg"]]
];

const INITIAL_PRODUCTS = RAW_PRODUCTS.map(([id, name, gender, category, season, price, sizes, material, description, imgs, reviews = []]) => ({
    id, name, gender, category, season, price, sizes, material, description,
    image: uImg(imgs[0], 600),
    images: imgs.map(i => uImg(i, 700)),
    reviews
}));

const detectImageColor = (imgEl) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const w = 100, h = 100;
    canvas.width = w;
    canvas.height = h;
    ctx.drawImage(imgEl, 0, 0, w, h);

    const { data } = ctx.getImageData(20, 20, 60, 60);
    let rSum = 0, gSum = 0, bSum = 0, count = 0;
    let brightCount = 0;

    for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const max = Math.max(r, g, b), min = Math.min(r, g, b), diff = max - min;

        // ვტოვებთ კანის ფერს
        const isSkin = r > 135 && g > 80 && b > 55 && r > g && g > b && (r - b) > 35;
        if (isSkin) continue;

        // ვთვლით მკვეთრად ნათელ/თეთრ პიქსელებს (ჩრდილიანი თეთრის ჩათვლით)
        if (min > 170 && diff < 35) {
            brightCount++;
        }

        // თუ პიქსელი ძალიან მუქია (ხის სკამი / ჩრდილიანი ფონი), არ ვურევთ საშუალოში
        if (max < 95) continue;

        rSum += r; gSum += g; bSum += b; count++;
    }

    const totalPixels = (data.length / 4);
    // თუ ცენტრალური ზონის მინიმუმ 18% ნათელი/თეთრია — ეს თეთრი ნივთია
    if (brightCount / totalPixels > 0.18) {
        return COLOR_FILTERS.find(c => c.label === 'თეთრი');
    }

    if (!count) return COLOR_FILTERS.find(c => c.label === 'შავი');

    const r = rSum / count, g = gSum / count, b = bSum / count;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), diff = max - min;

    let label = 'ფერადი';
    if (max < 85) label = 'შავი';
    else if (min > 155 && diff < 32) label = 'თეთრი';
    else if (diff < 22) label = 'ნაცრისფერი';
    else if (b > r + 18 && b > g + 10) label = 'ლურჯი';
    else if (r > 175 && g > 145 && b > 105 && r >= g && g >= b) label = 'კრემისფერი';
    else if (r > g + 15 && g > b + 10 && max < 185) label = 'ყავისფერი';

    return COLOR_FILTERS.find(c => c.label === label);
};

const checkEmailInGoogleSheet = async (email) => {
    const match = GOOGLE_SHEET_SHARE_URL.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (!match) {
        throw new Error('Google Sheets-ის ბმული არასწორადაა მითითებული კოდში!');
    }

    const sheetId = match[1];
    const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&_=${Date.now()}`;

    const res = await fetch(csvUrl);
    if (!res.ok) {
        throw new Error('ცხრილთან წვდომა შეზღუდულია! Google Sheets-ში Share -> Anyone with the link (Viewer) ჩართეთ.');
    }

    const csvText = await res.text();
    if (csvText.trim().startsWith('<!DOCTYPE') || csvText.trim().startsWith('<html')) {
        throw new Error('ცხრილი დახურულია! Google Sheets-ში Share -> Anyone with the link (Viewer) ჩართეთ.');
    }

    const cleanTarget = email.trim().toLowerCase();
    const lines = csvText.split(/\r?\n/);
    let foundRowNumber = null;

    for (let i = 0; i < lines.length; i++) {
        if (!lines[i].trim()) continue;
        const firstCol = lines[i].split(',')[0].replace(/^"|"$/g, '').trim().toLowerCase();
        if (firstCol === cleanTarget) {
            foundRowNumber = i + 1;
            break;
        }
    }

    return { configured: true, exists: foundRowNumber !== null, rowNumber: foundRowNumber };
};
const isEmailBlocked = async (email) => {
    const cleanEmail = email.trim().toLowerCase();
    try {
        const match = GOOGLE_SHEET_SHARE_URL.match(/\/d\/([a-zA-Z0-9-_]+)/);
        if (!match) return false;
        const sheetId = match[1];
        // Date.now() უზრუნველყოფს, რომ ბრაუზერმა ძველი ქეში არ გამოიყენოს
        const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json&sheet=Blocked_Users&_=${Date.now()}`;
        const res = await fetch(url);
        const text = await res.text();
        return text.toLowerCase().includes(`"${cleanEmail}"`);
    } catch (err) {
        console.error('Blocked_Users შემოწმების შეცდომა:', err);
        return false;
    }
};
const apiPost = (path, body) =>
    fetch(`${API_URL}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    }); 

const knownRowNumbers = {};
let syncQueue = Promise.resolve();
function App() {
    const heroVideoRef = useRef(null);
    const cartDropdownRef = useRef(null);
    const fileInputRef = useRef(null);
    const lastActionTimeRef = useRef(Date.now());
    const rapidClicksRef = useRef(0);
    const requestTimestampsRef = useRef([]);
    const sessionStartRef = useRef(Date.now());
    const [securityAlert, setSecurityAlert] = useState('');

    const checkRateLimit = () => {
        const now = Date.now();
        // ვინახავთ ბოლო 10 წამის მოთხოვნებს
        const recent = requestTimestampsRef.current.filter(t => now - t < 10000);
        recent.push(now);
        requestTimestampsRef.current = recent;

        if (recent.length > 8) {
            setSecurityAlert('🛡️ ანომალიური აქტივობა დაფიქსირდა! ბოტებისგან დაცვის ფილტრი გააქტიურდა — გთხოვთ მოიცადოთ 10 წამი.');
            setTimeout(() => setSecurityAlert(''), 6000);
            return false;
        }
        return true;
    };
    const [videoFinished, setVideoFinished] = useState(false);
    const [activeTab, setActiveTab] = useState(() => localStorage.getItem('vogue_active_tab') || 'shop');
    useEffect(() => {
        localStorage.setItem('vogue_active_tab', activeTab);
    }, [activeTab]);
    const [currentUser, setCurrentUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('vogue_current_user') || 'null');
        } catch {
            return null;
        }
    });
    const [behaviorStats, setBehaviorStats] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('vogue_behavior_stats') || '{"actions":0,"purchases":0,"reviews":0,"negReviews":0}');
        } catch (err) {
            return { actions: 0, purchases: 0, reviews: 0, negReviews: 0 };
        }
    });

    const [products, setProducts] = useState(INITIAL_PRODUCTS);
    const [searchResults, setSearchResults] = useState(null);
    const [selectedGender, setSelectedGender] = useState('ყველა');
    const [selectedSubcat, setSelectedSubcat] = useState('ყველა');

    const [filters, setFilters] = useState({ material: 'ყველა', size: 'ყველა', maxPrice: 350, season: 'ყველა' });
    const [searchQuery, setSearchQuery] = useState('');
    const [isListening, setIsListening] = useState(false);
    const [cvModel, setCvModel] = useState(null);
    const [cvStatus, setCvStatus] = useState('');
    const [latency, setLatency] = useState({ cv: null, api: null });

    const [activeProduct, setActiveProduct] = useState(null);
    const [activeImgIdx, setActiveImgIdx] = useState(0);
    const [selectedSize, setSelectedSize] = useState('');
    const [quantity, setQuantity] = useState(1);
    const [reviewForm, setReviewForm] = useState({ user: '', text: '' });

    const [cart, setCart] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('vogue_cart') || '[]');
        } catch {
            return [];
        }
    });
    useEffect(() => {
        if (currentUser) {
            localStorage.setItem('vogue_current_user', JSON.stringify(currentUser));
        } else {
            localStorage.removeItem('vogue_current_user');
        }
    }, [currentUser]);

    useEffect(() => {
        localStorage.setItem('vogue_cart', JSON.stringify(cart));
    }, [cart]);
    const [cartDropdownOpen, setCartDropdownOpen] = useState(false);
    const [favorites, setFavorites] = useState(() => {
        try { return JSON.parse(localStorage.getItem('vogue_favorites') || '{}'); } catch { return {}; }
    });
    const [favDropdownOpen, setFavDropdownOpen] = useState(false);
    const [onlyMySize, setOnlyMySize] = useState(false);
    const favDropdownRef = useRef(null);
    const [checkoutForm, setCheckoutForm] = useState({ firstName: '', lastName: '', email: '', region: 'თბილისი' });
    const [checkoutLoading, setCheckoutLoading] = useState(false);
    const [receiptOrder, setReceiptOrder] = useState(null);

    const [authMode, setAuthMode] = useState('login');
    const [authForm, setAuthForm] = useState({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        confirmPassword: '',
        region: 'თბილისი',
        gender: '' // '' = არჩეული არ არის (გამოტოვებულია)
    });
    const [authMsg, setAuthMsg] = useState({ error: '', success: '', sending: false });
    const [otp, setOtp] = useState({ step: false, generated: '', entered: '', seconds: 0, pending: null });

    const [chatOpen, setChatOpen] = useState(false);
    const [chatInput, setChatInput] = useState('');
    const [messages, setMessages] = useState([{
        sender: 'bot',
        text: 'გამარჯობა! მკითხეთ სასურველ ტანსაცმელზე (მაგ: ქალის მოსაცმელი, მამაკაცის ფეხსაცმელი, საბავშვო შარვალი) — პირდაპირ აქედან შეგიძლიათ კალათაში დამატება ან გვერდზე გადასვლა.',
        products: []
    }]);

    const [clusters, setClusters] = useState([]);
    const [securityInfo, setSecurityInfo] = useState(null);

    const evaluateRiskStatus = (stats) => {
        const now = Date.now();
        const elapsedSec = (now - lastActionTimeRef.current) / 1000;
        lastActionTimeRef.current = now;

        rapidClicksRef.current = elapsedSec < 6 ? rapidClicksRef.current + 1 : 0;

        if (stats.purchases === 0 && stats.negReviews >= 2) {
            return `საეჭვო ბოტი (0 შენაძენი • ${stats.negReviews} უარყოფითი კომენტარი)`;
        }
        if (stats.purchases === 0 && stats.negReviews === 1) {
            return 'დაკვირვების ქვეშ (0 შენაძენი • 1 უარყოფითი კომენტარი)';
        }
        if (rapidClicksRef.current >= 3) {
            return `საეჭვო სისწრაფე (${stats.actions} მოქმედება • ბოტის რისკი)`;
        }
        return `უსაფრთხო (${stats.purchases} შენაძენი • ${stats.reviews} კომენტარი)`;
    };

    const syncUserToMake = (email, region, riskStatus, actionsCount = 1, registeredAt = null) => {
        if (!MAKE_WEBHOOK_URL) return;
        const cleanEmail = email.trim().toLowerCase();

        syncQueue = syncQueue.then(async () => {
            let rowNumber = knownRowNumbers[cleanEmail] || null;
            try {
                const check = await checkEmailInGoogleSheet(email);
                if (check.exists) {
                    rowNumber = check.rowNumber;
                    knownRowNumbers[cleanEmail] = rowNumber;
                }
            } catch (err) { }

            const totalSeconds = Math.max(1, Math.round((Date.now() - sessionStartRef.current) / 1000));
            const avgCartPrice = cart.length > 0
                ? Math.round(cart.reduce((sum, item) => sum + Number(item.price || 0), 0) / cart.length)
                : 0;

            let calculatedSegment = 'ბიუჯეტური მყიდველები';
            if (avgCartPrice >= 200 || totalSeconds >= 300) {
                calculatedSegment = 'პრემიუმ სეგმენტი';
            } else if (avgCartPrice >= 100 || totalSeconds >= 120) {
                calculatedSegment = 'აქტიური დამთვალიერებლები';
            }

            await fetch(MAKE_WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    row_number: rowNumber,
                    email: cleanEmail,
                    region: region || 'თბილისი',
                    registered_at: registeredAt || new Date().toLocaleString('ka-GE'),
                    risk_status: riskStatus,
                    actions_count: actionsCount,
                    time_spent_sec: totalSeconds,
                    avg_price: avgCartPrice,
                    segment: calculatedSegment
                })
            }).catch(() => { });
        });
    };
    const updateAndSyncBehavior = (userObj, updater) => {
        if (!userObj) return;
        const next = updater(behaviorStats);
        setBehaviorStats(next);
        localStorage.setItem('vogue_behavior_stats', JSON.stringify(next));
        syncUserToMake(
            userObj.email,
            userObj.region || 'თბილისი',
            evaluateRiskStatus(next),
            next.actions,
            userObj.registered_at
        );
    };

    useEffect(() => {
        fetch(`${API_URL}/products`)
            .then(r => r.json())
            .then(d => {
                if (d.products?.[0]?.gender) {
                    setProducts(d.products.map(p => {
                        const local = INITIAL_PRODUCTS.find(lp => lp.id === p.id);
                        return local ? { ...p, image: local.image, images: local.images, season: local.season } : p;
                    }));
                }
            })
            .catch(() => { });

        tf.ready()
            .then(() => mobilenet.load({ version: 2, alpha: 0.5 }))
            .then(setCvModel)
            .catch(() => { });
    }, []);

    useEffect(() => {
        if (!otp.step || otp.seconds <= 0) return;
        const timer = setInterval(() => setOtp(p => ({ ...p, seconds: Math.max(0, p.seconds - 1) })), 1000);
        return () => clearInterval(timer);
    }, [otp.step, otp.seconds]);

    useEffect(() => {
        const onClickOut = e => {
            if (cartDropdownRef.current && !cartDropdownRef.current.contains(e.target)) setCartDropdownOpen(false);
            if (favDropdownRef.current && !favDropdownRef.current.contains(e.target)) setFavDropdownOpen(false);
        };
        document.addEventListener('mousedown', onClickOut);
        return () => document.removeEventListener('mousedown', onClickOut);
    }, []);

    const handleImgError = (e, fallbackSrc = uImg('1483985988355-763728e1935b', 600)) => {
        if (e.currentTarget.src !== fallbackSrc) e.currentTarget.src = fallbackSrc;
    };

    const openProductPage = product => {
        setActiveProduct(product);
        setActiveImgIdx(0);
        setSelectedSize(product.sizes[0] || '');
        setQuantity(1);
        setActiveTab('product');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const addToCart = (product, size = product.sizes[0], qty = 1) => {
        setCart(prev => {
            const idx = prev.findIndex(i => i.id === product.id && i.size === size);
            if (idx > -1) return prev.map((item, i) => (i === idx ? { ...item, quantity: item.quantity + qty } : item));
            return [...prev, { ...product, size, quantity: qty }];
        });
        setCartDropdownOpen(true);

        if (currentUser) {
            updateAndSyncBehavior(currentUser, prev => ({ ...prev, actions: prev.actions + 1 }));
        }
    };

    const updateCartQty = (idx, delta) =>
        setCart(prev => prev.map((item, i) => (i === idx ? { ...item, quantity: item.quantity + delta } : item)).filter(i => i.quantity > 0));

    const removeCartItem = idx => setCart(prev => prev.filter((_, i) => i !== idx));
    const userEmail = currentUser?.email?.toLowerCase();
    const userFavs = userEmail ? (favorites[userEmail] || []) : [];

    const toggleFavorite = (e, product) => {
        e?.stopPropagation();
        if (!currentUser) {
            alert('ფავორიტებში დასამატებლად გთხოვთ შეხვიდეთ აქაუნთზე!');
            setActiveTab('auth');
            return;
        }
        const email = currentUser.email.toLowerCase();
        const list = favorites[email] || [];
        const exists = list.some(item => item.id === product.id);
        const updatedList = exists ? list.filter(i => i.id !== product.id) : [...list, product];
        const nextFavs = { ...favorites, [email]: updatedList };
        setFavorites(nextFavs);
        localStorage.setItem('vogue_favorites', JSON.stringify(nextFavs));
    };

    const updateUserProfile = (patch) => {
        if (!currentUser) return;
        const updatedUser = { ...currentUser, ...patch };
        setCurrentUser(updatedUser);
        const savedUsers = JSON.parse(localStorage.getItem('vogue_users') || '[]');
        const nextUsers = savedUsers.map(u =>
            u.email.toLowerCase() === updatedUser.email.toLowerCase() ? { ...u, ...patch } : u
        );
        localStorage.setItem('vogue_users', JSON.stringify(nextUsers));
    };

    const selectCategory = (gender, subcat = 'ყველა') => {
        if (gender !== null) setSelectedGender(gender);
        setSelectedSubcat(subcat);
        setSearchResults(null);
        setCvStatus('');
        setOnlyMySize(false); 
        setActiveTab('shop');
    };

    const isHomePage =
        activeTab === 'shop' &&
        selectedGender === 'ყველა' &&
        selectedSubcat === 'ყველა' &&
        !searchResults;

    const matchesUserSize = (product) => {
        if (!onlyMySize || !currentUser) return true;
        // თუ მომხმარებელს პროფილში გენდერი აქვს არჩეული, მხოლოდ იმ გენდერის ნივთებს აჩვენებს
        if (currentUser.gender && product.gender !== currentUser.gender) return false;

        if (!currentUser.sizes) return true;
        const { shoe, clothing, pants } = currentUser.sizes;
        const mySizes = [shoe, clothing, pants].map(s => (s || '').trim().toUpperCase()).filter(Boolean);
        if (mySizes.length === 0) return true;
        if (product.category === 'ფეხსაცმელები') return !shoe || product.sizes.some(s => s.toUpperCase() === shoe.trim().toUpperCase());
        if (product.category === 'შარვლები') return !pants || product.sizes.some(s => s.toUpperCase() === pants.trim().toUpperCase());
        return !clothing || product.sizes.some(s => s.toUpperCase() === clothing.trim().toUpperCase());
    };

    const displayedProducts = (searchResults || products).filter(p =>
        (selectedGender === 'ყველა' || p.gender === selectedGender) &&
        (selectedSubcat === 'ყველა' || p.category === selectedSubcat) &&
        matchesUserSize(p) &&
        (isHomePage || (
            (filters.material === 'ყველა' || p.material === filters.material) &&
            (filters.size === 'ყველა' || p.sizes.includes(filters.size)) &&
            p.price <= Number(filters.maxPrice) &&
            (filters.season === 'ყველა' || p.season === filters.season)
        ))
    );

    const uniqueMaterials = ['ყველა', ...new Set(products.map(p => p.material))];
    const uniqueSizes = ['ყველა', ...new Set(products.flatMap(p => p.sizes))];

    const handleSemanticSearch = async (queryText = searchQuery) => {
        if (!checkRateLimit()) return;
        const q = queryText.trim().toLowerCase();
        if (!q) return setSearchResults(null);

        try {
            const data = await (await apiPost('/semantic-search', { query: queryText })).json();
            if (data.results?.[0]?.gender) {
                setSearchResults(data.results.map(r => products.find(p => p.id === r.id) || r));
                setLatency(l => ({ ...l, api: data.latency_ms }));
                return setActiveTab('shop');
            }
        } catch (err) { }

        const matches = products.filter(p =>
            `${p.name} ${p.gender} ${p.category} ${p.season} ${p.material} ${p.description}`.toLowerCase().includes(q)
        );
        setSearchResults(matches.length ? matches : products);
        setActiveTab('shop');
    };

    const handleVoiceSearch = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) return alert('ხმოვანი ძიებისთვის გამოიყენეთ Google Chrome.');

        const rec = new SpeechRecognition();
        rec.lang = 'ka-GE';
        rec.start();
        setIsListening(true);
        rec.onresult = e => {
            const text = e.results[0][0].transcript;
            setSearchQuery(text);
            setIsListening(false);
            handleSemanticSearch(text);
        };
        rec.onerror = rec.onend = () => setIsListening(false);
    };

    const handleImageUpload = e => {
        const file = e.target.files[0];
        if (!file) return;
        if (!cvModel) return setCvStatus('CV მოდელი ჯერ იტვირთება, სცადეთ 2 წამში...');

        const t0 = performance.now();
        setCvStatus('მიმდინარეობს ფოტოსა და ფერის ანალიზი...');
        const imgEl = document.createElement('img');
        imgEl.src = URL.createObjectURL(file);
        imgEl.onload = async () => {
            try {
                const preds = await cvModel.classify(imgEl);
                const labels = preds.map(p => p.className.toLowerCase()).join(' ');
                console.log('MobileNet Predictions:', preds);
                const matchedCat = CV_KEYWORDS.find(k => k.keys.some(word => labels.includes(word)))?.cat;
                const matchedShoeType = matchedCat === 'ფეხსაცმელები'
                    ? SHOE_SUBTYPES.find(t => t.keys.some(word => labels.includes(word)))
                    : null;
                const detectedColor = detectImageColor(imgEl);
                const elapsed = (performance.now() - t0).toFixed(1);

                setLatency(l => ({ ...l, cv: elapsed }));
                const genderScope = selectedGender === 'ყველა' ? products : products.filter(p => p.gender === selectedGender);
                let catFiltered = matchedCat ? genderScope.filter(p => p.category === matchedCat) : genderScope;

                const colorFiltered = detectedColor
                    ? catFiltered.filter(p => detectedColor.keys.some(k => `${p.name} ${p.material} ${p.description}`.toLowerCase().includes(k)))
                    : [];

                let finalMatches = colorFiltered.length > 0 ? colorFiltered : catFiltered;

                if (matchedShoeType && finalMatches.length > 1) {
                    const typeFiltered = finalMatches.filter(p =>
                        matchedShoeType.matchWords.some(w => `${p.name} ${p.description}`.toLowerCase().includes(w))
                    );
                    if (typeFiltered.length > 0) finalMatches = typeFiltered;
                }
                const genderLabel = GENDER_TABS.find(g => g.value === selectedGender)?.label;
                const scopeText = selectedGender !== 'ყველა' ? ` [${genderLabel}]` : '';
                const colorText = detectedColor ? ` • ფერი: ${detectedColor.label}` : '';

                const typeText = matchedShoeType ? ` (${matchedShoeType.label})` : '';
                if (matchedCat) {
                    setSelectedSubcat(matchedCat);
                    setSearchResults(finalMatches);
                    setCvStatus(`ნაპოვნია${scopeText}: ${matchedCat}${typeText}${colorText} (${elapsed} მწმ)`);
                } else {
                    setSearchResults(finalMatches);
                    setCvStatus(`ამოცნობილია${scopeText}: ${preds[0]?.className || 'სამოსი'}${colorText} (${elapsed} მწმ)`);
                }
            } catch (err) {
                console.error('CV Error:', err);
                setCvStatus('ფოტოს ანალიზისას მოხდა შეცდომა. სცადეთ სხვა სურათი.');
            } finally {
                URL.revokeObjectURL(imgEl.src);
            }
        };


        setActiveTab('shop');
        e.target.value = '';
    };


    const sendOtp = async (targetEmail, pending) => {
        const code = Math.floor(100000 + Math.random() * 900000).toString();

        try {
            await emailjs.send(
                EMAILJS_CFG.service,
                EMAILJS_CFG.template,
                { to_email: targetEmail, otp_code: code },
                EMAILJS_CFG.key
            );
            setOtp({ step: true, generated: code, entered: '', seconds: 60, pending });
            setAuthMsg(m => ({
                ...m,
                error: '',
                success: `ერთჯერადი კოდი გაიგზავნა მისამართზე ${targetEmail}. ვადა: 1 წუთი.`
            }));
        } catch (err) {
            setAuthMsg(m => ({
                ...m,
                error: `შეცდომა: ${err?.text || 'შეამოწმეთ EmailJS გასაღებები და Template-ის პარამეტრები.'}`
            }));
        }
    };

    const handleAuthSubmit = async e => {
        e.preventDefault();
        const blocked = await isEmailBlocked(authForm.email);
        if (blocked) {
            alert('ეს ელ-ფოსტა დაბლოკილია წესების დარღვევის გამო (5 უარყოფითი კომენტარი, 0 შენაძენი).');
            return;
        }
        setAuthMsg({ error: '', success: '', sending: true });
        const { email, password, confirmPassword, region } = authForm;
        const cleanEmail = email.trim().toLowerCase();
        const isReg = authMode === 'register';

        if (isReg && (!authForm.firstName.trim() || !authForm.lastName.trim())) {
            return setAuthMsg({ error: 'გთხოვთ შეავსოთ სახელი და გვარი.', success: '', sending: false });
        }
        if (!cleanEmail) {
            return setAuthMsg({ error: 'გთხოვთ შეიყვანოთ ელ-ფოსტა.', success: '', sending: false });
        }
        if (!cleanEmail.includes('@')) {
            return setAuthMsg({ error: 'გთხოვთ შეიყვანოთ სწორი ელ-ფოსტა.', success: '', sending: false });
        }
        if (!password) {
            return setAuthMsg({ error: 'გთხოვთ შეიყვანოთ პაროლი.', success: '', sending: false });
        }
        if (isReg && !confirmPassword) {
            return setAuthMsg({ error: 'გთხოვთ გაიმეოროთ პაროლი.', success: '', sending: false });
        }

        try {
            const isReg = authMode === 'register';
            const sheetCheck = await checkEmailInGoogleSheet(cleanEmail);

            if (!isReg) {
                if (sheetCheck.configured && !sheetCheck.exists) {
                    const savedUsers = JSON.parse(localStorage.getItem('vogue_users') || '[]');
                    localStorage.setItem('vogue_users', JSON.stringify(savedUsers.filter(u => u.email !== cleanEmail)));
                    setAuthMode('register');
                    setAuthForm(f => ({ ...f, password: '', confirmPassword: '' }));
                    throw new Error('ამ მეილზე აქაუნთი არ მოიძებნა მთავარ ცხრილში! გთხოვთ გაიაროთ რეგისტრაცია თავიდან.');
                }
            } else {
                if (password !== confirmPassword) throw new Error('პაროლები არ ემთხვევა!');
                if (password.length < 6) throw new Error('პაროლი უნდა შედგებოდეს მინიმუმ 6 სიმბოლოსგან!');
                if (sheetCheck.configured && sheetCheck.exists) {
                    throw new Error('ეს ელ-ფოსტა უკვე რეგისტრირებულია მთავარ ცხრილში!');
                }
            }

            const payload = isReg
                ? {
                    fullName: `${authForm.firstName.trim()} ${authForm.lastName.trim()}`.trim(),
                    email: cleanEmail,
                    password,
                    confirm_password: confirmPassword,
                    region,
                    gender: authForm.gender
                }
                : { email: cleanEmail, password };

            try {
                const res = await apiPost(isReg ? '/auth/register-validate' : '/auth/login-validate', payload);
                const data = await res.json();
                if (!res.ok) {
                    // რეგისტრაციისას, თუ ცხრილში არაა, მაინც ვუშვებთ OTP-ზე
                    if (isReg && sheetCheck.configured && !sheetCheck.exists) {
                        await sendOtp(cleanEmail, { type: 'register', ...payload, localFallback: true });
                        return;
                    }
                    // შესვლისას, თუ ცხრილში უკვე წერია (მაგრამ ბექენდი დარესტარტდა), მაინც ვუშვებთ
                    if (!isReg && sheetCheck.configured && sheetCheck.exists) {
                        const savedUsers = JSON.parse(localStorage.getItem('vogue_users') || '[]');
                        const localUser = savedUsers.find(u => u.email.toLowerCase() === cleanEmail);
                        if (localUser && localUser.password !== password) {
                            throw new Error('პაროლი არასწორია!');
                        }
                        const userObj = localUser || {
                            email: cleanEmail,
                            password,
                            region: 'თბილისი',
                            registered_at: new Date().toLocaleString('ka-GE'),
                            sizes: { shoe: '', clothing: '', pants: '' },
                            orders: []
                        };
                        await sendOtp(cleanEmail, { type: 'login', user: userObj, localFallback: true });
                        return;
                    }
                    throw new Error(data.detail || 'ავტორიზაციის შეცდომა');
                }
                await sendOtp(cleanEmail, isReg ? { type: 'register', ...payload } : { type: 'login', user: data.user });
            } catch (networkErr) {
                if (networkErr.message !== 'Failed to fetch') throw networkErr;
                const savedUsers = JSON.parse(localStorage.getItem('vogue_users') || '[]');
                if (isReg) {
                    const filtered = savedUsers.filter(u => u.email !== cleanEmail);
                    localStorage.setItem('vogue_users', JSON.stringify(filtered));
                    await sendOtp(cleanEmail, { type: 'register', ...payload, localFallback: true });
                } else {
                    const found = savedUsers.find(u => u.email === cleanEmail && u.password === password);
                    if (!found) throw new Error('ელ-ფოსტა ან პაროლი არასწორია!');
                    await sendOtp(cleanEmail, { type: 'login', user: found, localFallback: true });
                }
            }
        } catch (err) {
            setAuthMsg(m => ({ ...m, error: err.message }));
        } finally {
            setAuthMsg(m => ({ ...m, sending: false }));
        }
    };

    const handleVerifyOtp = async e => {
        e.preventDefault();
        setAuthMsg(m => ({ ...m, error: '' }));

        if (otp.seconds <= 0) return setAuthMsg(m => ({ ...m, error: 'კოდის 1-წუთიანი ვადა ამოიწურა!' }));
        if (otp.entered.trim() !== otp.generated) return setAuthMsg(m => ({ ...m, error: 'შეყვანილი კოდი არასწორია!' }));

        if (otp.pending?.type === 'register') {
            const regTime = new Date().toLocaleString('ka-GE');
            const savedUsers = JSON.parse(localStorage.getItem('vogue_users') || '[]').filter(u => u.email !== otp.pending.email);
            const newUser = {
                fullName: otp.pending.fullName || '',
                email: otp.pending.email,
                password: otp.pending.password,
                region: otp.pending.region,
                gender: otp.pending.gender || '',
                registered_at: regTime,
                sizes: { shoe: '', clothing: '', pants: '' },
                orders: []
            };
            localStorage.setItem('vogue_users', JSON.stringify([...savedUsers, newUser]));

            if (otp.pending.localFallback) {
                setCurrentUser(newUser);
            } else {
                try {
                    const data = await (await apiPost('/auth/register-complete', otp.pending)).json();
                    setCurrentUser({ ...data.user, registered_at: regTime });
                } catch (err) {
                    setCurrentUser(newUser);
                }
            }

            rapidClicksRef.current = 0;
            lastActionTimeRef.current = Date.now();
            const initStats = { actions: 1, purchases: 0, reviews: 0, negReviews: 0 };
            setBehaviorStats(initStats);
            localStorage.setItem('vogue_behavior_stats', JSON.stringify(initStats));
            syncUserToMake(otp.pending.email, otp.pending.region, 'უსაფრთხო (0 შენაძენი • 0 კომენტარი)', 1, regTime);
        } else if (otp.pending?.type === 'login') {
            const savedUsers = JSON.parse(localStorage.getItem('vogue_users') || '[]');
            const localMatch = savedUsers.find(u => u.email === otp.pending.user.email);
            const loggedUser = {
                ...otp.pending.user,
                registered_at: otp.pending.user.registered_at || localMatch?.registered_at || new Date().toLocaleString('ka-GE')
            };
            setCurrentUser(loggedUser);
            updateAndSyncBehavior(loggedUser, prev => ({ ...prev, actions: prev.actions + 1 }));
        }

        setOtp({ step: false, generated: '', entered: '', seconds: 0, pending: null });
        setAuthForm(f => ({ ...f, password: '', confirmPassword: '' }));
        setActiveTab('shop');
    };

    const detectLocalSentiment = (text) => {
        const lower = text.toLowerCase();

        const negRoots = [
            'ცუდ', 'საშინელ', 'საზიზღ', 'აუტანელ', 'უხარისხ', 'არ ვარგ', 'არ მომეწონ',
            'არ მომწონ', 'იმედგაცრუ', 'ნაგავ', 'ბანძ', 'უშნო', 'მახინჯ', 'დაზიან',
            'გახეულ', 'დახეულ', 'გაფუჭ', 'ლაქა', 'ჭუჭყ', 'პატარაა', 'დიდია', 'ძვირია',
            'ძალიან ძვირ', 'არ ღირს', 'ფულის გადაყრ', 'ტყუილ', 'მატყუარ', 'ბოტ', 'სპამ',
            'სუსტ', 'თხელ', 'უხეშ', 'არაკომფორტ', 'მტკივ', 'მიჭერს', 'მძიმე', 'უფორმ',
            'გაიწელ', 'დაპატარავდ', 'გაუფერულ', 'ფერი გადაუვ', 'სუნი', 'ყარს', 'ნელ',
            'დაგვიან', 'უყურადღებ', 'უპასუხისმგებლ', 'არ გირჩევ', 'არ იყიდოთ', 'ვერ ვიხმარ',
            'bad', 'terrible', 'awful', 'worst', 'poor', 'hate', 'broken', 'fake', 'scam'
        ];

        const posRoots = [
            'კარგ', 'იდეალურ', 'საუკეთეს', 'მომეწონ', 'მომწონ', 'მაგარ', 'ულამაზ',
            'ლამაზ', 'ხარისხიან', 'კომფორტულ', 'რბილ', 'თბილ', 'მსუბუქ', 'მომერგ',
            'ზუსტ', 'სწრაფ', 'მადლობ', 'გირჩევთ', 'კმაყოფილ', 'შესანიშნავ', 'ბრწყინვალ',
            'good', 'great', 'awesome', 'love', 'perfect', 'nice', 'amazing', 'best'
        ];

        const hasNeg = negRoots.some(root => lower.includes(root));
        const hasPos = posRoots.some(root => lower.includes(root));

        if (hasNeg && !hasPos) return 'უარყოფითი';
        if (hasNeg && hasPos) return 'ნეიტრალური';
        return 'დადებითი';
    };
    const handleAddReview = async e => {
        e.preventDefault();
        if (!reviewForm.text.trim() || !activeProduct) return;

        let latestSentiment = detectLocalSentiment(reviewForm.text);

        try {
            const data = await (await apiPost('/reviews', {
                product_id: activeProduct.id,
                user: currentUser ? currentUser.email.split('@')[0] : (reviewForm.user || 'მომხმარებელი'),
                text: reviewForm.text
            })).json();
            const updated = { ...activeProduct, reviews: data.product_reviews };
            setActiveProduct(updated);
            setProducts(products.map(p => (p.id === updated.id ? updated : p)));
            latestSentiment = data.product_reviews[data.product_reviews.length - 1]?.sentiment || latestSentiment;
        } catch (err) {
            const fallbackRev = {
                user: currentUser ? currentUser.email.split('@')[0] : (reviewForm.user || 'მომხმარებელი'),
                text: reviewForm.text,
                sentiment: latestSentiment,
                aspects: ['ზოგადი']
            };
            const updated = { ...activeProduct, reviews: [...activeProduct.reviews, fallbackRev] };
            setActiveProduct(updated);
            setProducts(products.map(p => (p.id === updated.id ? updated : p)));
        }

        setReviewForm(r => ({ ...r, text: '' }));

        if (currentUser) {
            const updatedNegCount = (behaviorStats.negReviews || 0) + (latestSentiment === 'უარყოფითი' ? 1 : 0);
            const updatedPurchases = behaviorStats.purchases || 0;

            if (updatedNegCount >= 5 && updatedPurchases === 0) {
                const cleanEmail = currentUser.email.trim().toLowerCase();

                // 1. გაუგზავნე Make.com-ს დაბლოკვის სტატუსი
                syncUserToMake(
                    cleanEmail,
                    currentUser.region || 'თბილისი',
                    'დაბლოკილია (5 უარყოფითი • 0 შენაძენი)',
                    behaviorStats.actions + 1,
                    currentUser.registered_at
                );

                setCurrentUser(null);
                setActiveTab('auth');
                alert('თქვენი ანგარიში დაიბლოკა 5 უარყოფითი კომენტარისა და 0 შენაძენის გამო.');
                return;
            }

            updateAndSyncBehavior(currentUser, prev => ({
                ...prev,
                actions: prev.actions + 1,
                reviews: prev.reviews + 1,
                negReviews: prev.negReviews + (latestSentiment === 'უარყოფითი' ? 1 : 0)
            }));
        }
    };


    const handleConfirmOrder = async (e) => {
        e.preventDefault();
        if (!checkoutForm.firstName.trim() || !checkoutForm.lastName.trim() || !checkoutForm.email.includes('@')) {
            alert('გთხოვთ სწორად შეავსოთ სახელი, გვარი და ელ-ფოსტა.');
            return;
        }

        setCheckoutLoading(true);
        const orderDate = new Date().toLocaleString('ka-GE');
        const itemsSummary = cart.map(i => `${i.name} (${i.size}) x${i.quantity} - ${i.price * i.quantity} ₾`).join('; ');
        const itemsHtml = cart.map(i => `
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;border-bottom:1px solid #eee;padding-bottom:8px;">
            <img src="${i.image}" alt="${i.name}" width="60" height="72" style="object-fit:cover;border-radius:6px;" />
            <div>
                <div><strong>${i.name}</strong></div>
                <div>ზომა: ${i.size} • რაოდენობა: ${i.quantity}</div>
                <div>ფასი: ${i.price} ₾ (ჯამი: <strong>${i.price * i.quantity} ₾</strong>)</div>
            </div>
        </div>
    `).join('');

        const orderPayload = {
            first_name: checkoutForm.firstName.trim(),
            last_name: checkoutForm.lastName.trim(),
            date: orderDate,
            email: checkoutForm.email.trim().toLowerCase(),
            region: checkoutForm.region,
            items: itemsSummary,
            total: totalCartPrice
        };

        // 1. Google Sheets (Orders ტაბი) Make.com-ით
        if (MAKE_ORDERS_WEBHOOK_URL) {
            await fetch(MAKE_ORDERS_WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(orderPayload)
            }).catch(() => { });
        }

        // 2. EmailJS ქვითარი
        if (EMAILJS_CFG.service && EMAILJS_CFG.key && EMAILJS_ORDER_TEMPLATE) {
            await emailjs.send(
                EMAILJS_CFG.service,
                EMAILJS_ORDER_TEMPLATE,
                {
                    to_email: orderPayload.email,
                    customer_name: `${orderPayload.first_name} ${orderPayload.last_name}`,
                    order_date: orderDate,
                    region: orderPayload.region,
                    items_html: itemsHtml,
                    total_price: totalCartPrice
                },
                EMAILJS_CFG.key
            ).catch(() => { });
        }

        // 3. პროფილში შეძენის ისტორიის განახლება
        if (currentUser) {
            const newOrder = { date: orderDate, items: itemsSummary, total: totalCartPrice };
            updateUserProfile({ orders: [newOrder, ...(currentUser.orders || [])] });
            updateAndSyncBehavior(currentUser, prev => ({
                ...prev,
                actions: prev.actions + 1,
                purchases: prev.purchases + 1
            }));
        }

        // 4. ქვითრის ჩვენება და კალათის გასუფთავება
        setReceiptOrder({
            ...orderPayload,
            cartSnapshot: [...cart]
        });
        setCart([]);
        setCheckoutLoading(false);
    };
    const openAdminAnalytics = async () => {
        setActiveTab('admin');
        try {
            const [cRes, sRes] = await Promise.all([fetch(`${API_URL}/analytics/clusters`), fetch(`${API_URL}/security/status`)]);
            setClusters((await cRes.json()).segments || []);
            setSecurityInfo(await sRes.json());
        } catch (err) { }
    };

    const simulateBotAttack = async () => {
        let blocked = false;
        for (let i = 0; i < 30; i++) {
            if ((await fetch(`${API_URL}/products`)).status === 429) { blocked = true; break; }
        }
        setSecurityInfo(await (await fetch(`${API_URL}/security/status`)).json());
        alert(blocked ? 'კიბერდაცვამ იმუშავა! ბოტ-მოთხოვნები დაიბლოკა.' : 'ტრაფიკი შემოწმდა.');
    };

    const totalCartItems = cart.reduce((sum, i) => sum + i.quantity, 0);
    const totalCartPrice = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);

    const QtyStepper = ({ value, onDec, onInc, inline }) => (
        <div className="qty-control" style={inline ? { display: 'inline-flex' } : undefined}>
            <button type="button" onClick={onDec}>-</button>
            <span>{value}</span>
            <button type="button" onClick={onInc}>+</button>
        </div>
    );

    const renderSearchBar = (extraClass = '') => (
        <>
            <div className={`compact-search-bar ${extraClass}`}>
                <input
                    className="compact-search-input"
                    type="text"
                    placeholder="მოძებნეთ სამოსი (მაგ: ზამთრის მოსაცმელი, ჯინსი, ბოტასი)..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSemanticSearch()}
                />
                <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
                <button type="button" className="icon-action-btn" title="ფოტოთი და ფერით ძიება (Visual Search)" onClick={() => fileInputRef.current?.click()}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                        <circle cx="12" cy="13" r="4" />
                    </svg>
                </button>
                <button type="button" className={`icon-action-btn ${isListening ? 'listening' : ''}`} title="ხმოვანი ძიება" onClick={handleVoiceSearch}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                        <line x1="12" y1="19" x2="12" y2="23" />
                        <line x1="8" y1="23" x2="16" y2="23" />
                    </svg>
                </button>
                <button className="search-submit-pill" onClick={() => handleSemanticSearch()}>ძიება</button>
            </div>
            {cvStatus && <div className={`cv-hint ${extraClass ? 'topbar-cv-hint' : ''}`}>{cvStatus}</div>}
        </>
    );

    return (
        <div className="app-foreground">
            {securityAlert && (
                <div style={{
                    position: 'fixed',
                    top: '80px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    backgroundColor: '#b91c1c',
                    color: '#ffffff',
                    padding: '12px 24px',
                    borderRadius: '12px',
                    zIndex: 99999,
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
                    border: '1px solid #fca5a5',
                    textAlign: 'center'
                }}>
                    {securityAlert}
                </div>
            )}
            <header className="transparent-topbar">
                <div className="topbar-left">
                    <div className="brand-clean" onClick={() => selectCategory('ყველა')}>
                        VOGUE <span>AI STUDIO</span>
                    </div>
                    <nav className="gender-nav-clean">
                        {GENDER_TABS.map(t => (
                            <button
                                key={t.value}
                                className={`gender-tab-clean ${selectedGender === t.value && activeTab === 'shop' ? 'active' : ''}`}
                                onClick={() => selectCategory(t.value)}
                            >
                                {t.label}
                            </button>
                        ))}
                    </nav>
                </div>
                    <div className="topbar-center-search">
                        {renderSearchBar('topbar-search-bar')}
                    </div>
                <div className="topbar-right">
                    <div className="cart-dropdown-wrapper" ref={favDropdownRef}>
                        <button
                            type="button"
                            className="cart-icon-btn"
                            title="ფავორიტები"
                            onClick={() => setFavDropdownOpen(p => !p)}
                        >
                            <svg width="22" height="22" viewBox="0 0 24 24" fill={userFavs.length > 0 ? "#ffffff" : "none"} stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                            </svg>
                            <span className="cart-badge-bottom-right">{userFavs.length}</span>
                        </button>

                        {favDropdownOpen && (
                            <div className="cart-dropdown-menu">
                                <div className="cart-dropdown-header">
                                    <strong>ფავორიტები ({userFavs.length})</strong>
                                </div>
                                {userFavs.length === 0 ? (
                                    <div className="cart-dropdown-empty">ფავორიტები ცარიელია</div>
                                ) : (
                                    <div className="cart-dropdown-items">
                                        {userFavs.map(item => (
                                            <div
                                                className="cart-dropdown-item"
                                                key={item.id}
                                                style={{ cursor: 'pointer' }}
                                                onClick={() => {
                                                    setFavDropdownOpen(false);
                                                    openProductPage(item);
                                                }}
                                            >
                                                <img src={item.image} alt={item.name} onError={handleImgError} />
                                                <div className="cart-dropdown-item-info">
                                                    <div className="cart-dropdown-item-title">{item.name}</div>
                                                    <div className="cart-dropdown-item-meta">{item.price} ₾</div>
                                                </div>
                                                <button
                                                    type="button"
                                                    className="cart-dropdown-remove"
                                                    title="ფავორიტებიდან წაშლა"
                                                    onClick={e => toggleFavorite(e, item)}
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                    <div className="cart-dropdown-wrapper" ref={cartDropdownRef}>
                        <button type="button" className="cart-icon-btn" title="კალათა" onClick={() => setCartDropdownOpen(p => !p)}>
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
                                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                            </svg>
                            <span className="cart-badge-bottom-right">{totalCartItems}</span>
                        </button>

                        {cartDropdownOpen && (
                            <div className="cart-dropdown-menu">
                                <div className="cart-dropdown-header">
                                    <strong>კალათა ({totalCartItems})</strong>
                                    <span>{totalCartPrice} ₾</span>
                                </div>
                                {cart.length === 0 ? (
                                    <div className="cart-dropdown-empty">კალათა ცარიელია</div>
                                ) : (
                                    <div className="cart-dropdown-items">
                                        {cart.map((item, idx) => (
                                            <div className="cart-dropdown-item" key={`${item.id}-${item.size}`}>
                                                <img src={item.image} alt={item.name} onError={handleImgError} />
                                                <div className="cart-dropdown-item-info">
                                                    <div className="cart-dropdown-item-title">{item.name}</div>
                                                    <div className="cart-dropdown-item-meta">ზომა: {item.size} • {item.price * item.quantity} ₾</div>
                                                    <div className="cart-dropdown-qty">
                                                        <button type="button" onClick={() => updateCartQty(idx, -1)}>-</button>
                                                        <span>{item.quantity}</span>
                                                        <button type="button" onClick={() => updateCartQty(idx, 1)}>+</button>
                                                    </div>
                                                </div>
                                                <button type="button" className="cart-dropdown-remove" title="ნივთის წაშლა" onClick={() => removeCartItem(idx)}>×</button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                <div className="cart-dropdown-footer">
                                    <button type="button" className="btn btn-accent" style={{ width: '100%' }} onClick={() => { setCartDropdownOpen(false); setActiveTab('cart'); }}>
                                        მთავარ კალათაში გადასვლა
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {currentUser ? (
                        <button className="login-btn-clean" onClick={() => setActiveTab('profile')}>
                            {currentUser.fullName || currentUser.email.split('@')[0]} • პროფილი
                        </button>
                    ) : (
                        <button className="login-btn-clean" onClick={() => { setActiveTab('auth'); setOtp(o => ({ ...o, step: false })); }}>
                            შესვლა
                        </button>
                    )}
                </div>
            </header>

            <aside className="left-vertical-sidebar">
                {SUBCATEGORIES.map(sub => (
                    <button
                        key={sub}
                        className={`vertical-cat-btn ${selectedSubcat === sub && activeTab === 'shop' ? 'active' : ''}`}
                        onClick={() => selectCategory(null, sub)}
                    >
                        {sub}
                    </button>
                ))}
                <button
                    className={`vertical-cat-btn ${activeTab === 'admin' ? 'active' : ''}`}
                    style={{ marginTop: '12px', fontSize: '0.88rem', opacity: 0.85 }}
                    onClick={openAdminAnalytics}
                >
                    AI ანალიტიკა
                </button>
            </aside>

            {isHomePage && (
                <section className="home-hero-section">
                    <div className="site-bg-video-wrap">
                        <video
                            ref={heroVideoRef}
                            src="/hero-bg.mp4"
                            autoPlay
                            muted
                            playsInline
                            onEnded={() => {
                                heroVideoRef.current?.pause();
                                setVideoFinished(true);
                            }}
                            className={`site-bg-video ${videoFinished ? 'breathing-active' : ''}`}
                        />
                    </div>

                    <div className="home-hero-content">
                        <div className="hero-transparent-intro">
                            <h1>THE NEXT LEVEL OF FASHION</h1>
                            <p>აღმოაჩინე ახალი თაობის AI შოპინგი — მოძებნე სამოსი ტექსტით, ხმით ან ფოტოთი.</p>
                            <button className="btn soft-red-cta-btn" onClick={() => setChatOpen(true)}>
                                AI სტილისტთან კონსულტაცია
                            </button>
                        </div>
                    </div>
                </section>
            )}

            {activeTab === 'shop' && (
                <main className={`shop-content-area ${isHomePage ? 'home-products-section' : ''}`}>
                    {!isHomePage && (
                        <div className="filter-bar">
                            {[
                                { label: 'მატერია', val: filters.material, key: 'material', opts: uniqueMaterials },
                                { label: 'ზომა', val: filters.size, key: 'size', opts: uniqueSizes }
                            ].map(f => (
                                <div className="filter-item" key={f.key}>
                                    <label>{f.label}</label>
                                    <select className="input-field" value={f.val} onChange={e => setFilters(prev => ({ ...prev, [f.key]: e.target.value }))}>
                                        {f.opts.map(o => <option key={o} value={o}>{o}</option>)}
                                    </select>
                                </div>
                            ))}

                            <div className="filter-item">
                                <label>მაქსიმალური ფასი: {filters.maxPrice} ₾</label>
                                <input type="range" min="30" max="350" step="5" value={filters.maxPrice} onChange={e => setFilters(p => ({ ...p, maxPrice: e.target.value }))} style={{ width: '100%' }} />
                            </div>

                            <div className="filter-item">
                                <label>სეზონი</label>
                                <select className="input-field" value={filters.season} onChange={e => setFilters(p => ({ ...p, season: e.target.value }))}>
                                    {SEASONS.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                            </div>

                            <button
                                className="btn btn-outline"
                                onClick={() => {
                                    setFilters({ material: 'ყველა', size: 'ყველა', maxPrice: 350, season: 'ყველა' });
                                    setSearchResults(null);
                                    setSearchQuery('');
                                    setCvStatus('');
                                    setOnlyMySize(false);
                                }}
                            >
                                გასუფთავება
                            </button>
                        </div>
                    )}

                    <h2 style={{ marginBottom: '18px', color: '#fff3f5', textShadow: '0 2px 10px rgba(80, 10, 22, 0.45)' }}>
                        {onlyMySize
                            ? `ჩემი ზომის ნივთები (${displayedProducts.length} მოდელი)`
                            : isHomePage
                                ? `პოპულარული კოლექცია (${displayedProducts.length} მოდელი)`
                                : `${GENDER_TABS.find(g => g.value === selectedGender)?.label || selectedGender} • ${selectedSubcat} (${displayedProducts.length} მოდელი)`}
                    </h2>

                    {displayedProducts.length === 0 ? (
                        <div className="panel-card" style={{ textAlign: 'center', padding: '40px' }}>
                            <h3>არჩეული ფილტრებით პროდუქტი ვერ მოიძებნა</h3>
                            <p style={{ color: '#6b3b44' }}>სცადეთ ფილტრის პარამეტრების შეცვლა ან გასუფთავება.</p>
                        </div>
                    ) : (
                        <div className="products-grid">
                            {displayedProducts.map(product => (
                                <div className="product-card" key={product.id} onClick={() => openProductPage(product)}>
                                    <div className="img-wrapper">
                                        <img src={product.image} alt={product.name} onError={handleImgError} />
                                        <span className="cat-badge">{product.gender}</span>
                                        <span className="season-badge">{product.season}</span>
                                        <button
                                            type="button"
                                            onClick={e => toggleFavorite(e, product)}
                                            title="ფავორიტებში დამატება"
                                            style={{
                                                position: 'absolute',
                                                bottom: '10px',
                                                right: '10px',
                                                background: 'rgba(255,255,255,0.88)',
                                                border: 'none',
                                                borderRadius: '50%',
                                                width: '34px',
                                                height: '34px',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: '16px',
                                                boxShadow: '0 2px 8px rgba(0,0,0,0.18)'
                                            }}
                                        >
                                            {userFavs.some(f => f.id === product.id) ? '❤️' : '🤍'}
                                        </button>
                                    </div>
                                    <div className="card-content">
                                        <h3 className="card-title" style={{ color: '#1f1216' }}>{product.name}</h3>
                                        <div className="card-meta">
                                            მატერია: <strong>{product.material}</strong> <br />
                                            ზომები: {product.sizes.join(', ')}
                                        </div>
                                        <div className="card-footer">
                                            <span className="price-tag">{product.price} ₾</span>
                                            <button className="btn btn-accent">ნახვა</button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </main>
            )}

            {activeTab === 'product' && activeProduct && (
                <div className="container">
                    <button className="btn btn-outline" onClick={() => setActiveTab('shop')} style={{ marginBottom: '16px' }}>← უკან კატალოგში</button>
                    <div className="product-page">
                        <div className="product-layout">
                            <div>
                                <img
                                    className="gallery-main"
                                    src={activeProduct.images?.[activeImgIdx] || activeProduct.image}
                                    alt={activeProduct.name}
                                    onError={handleImgError}
                                />
                                {activeProduct.images?.length > 1 && (
                                    <div className="gallery-thumbs">
                                        {activeProduct.images.map((url, idx) => (
                                            <img
                                                key={idx}
                                                src={url}
                                                alt=""
                                                className={activeImgIdx === idx ? 'active' : ''}
                                                onClick={() => setActiveImgIdx(idx)}
                                                onError={handleImgError}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div>
                                <span style={{ background: '#ffe4e8', color: '#9f1239', padding: '4px 10px', borderRadius: '6px', fontWeight: 700, fontSize: '0.82rem' }}>
                                    {activeProduct.gender} / {activeProduct.category}
                                </span>
                                <h1 style={{ margin: '10px 0', fontSize: '1.85rem', fontWeight: 900, color: '#1f1216' }}>
                                    {activeProduct.name}
                                </h1>
                                <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#881337', marginBottom: '14px' }}>{activeProduct.price} ₾</div>
                                <p style={{ color: '#4c2c33', lineHeight: 1.6 }}>{activeProduct.description}</p>

                                <div style={{ marginTop: '18px' }}>
                                    <strong style={{ color: '#1f1216' }}>აირჩიეთ ზომა:</strong>
                                    <div className="size-grid">
                                        {activeProduct.sizes.map(sz => {
                                            const isSelected = selectedSize === sz;
                                            return (
                                                <button
                                                    key={sz}
                                                    type="button"
                                                    className={`size-box ${isSelected ? 'active' : ''}`}
                                                    style={{
                                                        color: isSelected ? '#fff3f5' : '#1f1216',
                                                        backgroundColor: isSelected ? '#881337' : '#fff6f7'
                                                    }}
                                                    onClick={() => setSelectedSize(sz)}
                                                >
                                                    {sz}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div style={{ display: 'flex', gap: '14px', alignItems: 'center', marginTop: '16px' }}>
                                    <QtyStepper value={quantity} onDec={() => setQuantity(q => Math.max(1, q - 1))} onInc={() => setQuantity(q => q + 1)} />
                                    <button className="btn btn-accent" style={{ padding: '12px 26px', fontSize: '1rem' }} onClick={() => addToCart(activeProduct, selectedSize, quantity)}>
                                        კალათაში დამატება ({activeProduct.price * quantity} ₾)
                                    </button>
                                </div>

                                <table className="specs-table">
                                    <tbody>
                                        <tr><td>კატეგორია</td><td>{activeProduct.gender} — {activeProduct.category}</td></tr>
                                        <tr><td>მატერია</td><td>{activeProduct.material}</td></tr>
                                        <tr><td>სეზონი</td><td>{activeProduct.season}</td></tr>
                                        <tr><td>ხელმისაწვდომი ზომები</td><td>{activeProduct.sizes.join(', ')}</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <hr style={{ border: 'none', borderTop: '1px solid #f4cfd5', margin: '32px 0' }} />
                        <h3 style={{ color: '#1f1216' }}>მომხმარებლების შეფასებები (Feedback & AI Sentiment Analysis)</h3>
                        {activeProduct.reviews.length === 0 && <p style={{ color: '#6b3b44' }}>ამ პროდუქტზე შეფასება ჯერ არ არის. დაწერეთ პირველი!</p>}

                        {activeProduct.reviews.map((rev, i) => (
                            <div className="review-card" key={i}>
                                <div>
                                    <strong>{rev.user}</strong>
                                    <span className={`tag ${rev.sentiment === 'დადებითი' ? 'pos' : rev.sentiment === 'უარყოფითი' ? 'neg' : 'neu'}`}>{rev.sentiment}</span>
                                    <span style={{ fontSize: '0.8rem', color: '#6b3b44', marginLeft: '8px' }}>ასპექტები: {rev.aspects.join(', ')}</span>
                                </div>
                                <p style={{ margin: '6px 0 0' }}>{rev.text}</p>
                            </div>
                        ))}

                        <form onSubmit={handleAddReview} style={{ maxWidth: '600px', display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '18px' }}>
                            {!currentUser && (
                                <input className="input-field" placeholder="თქვენი სახელი" value={reviewForm.user} onChange={e => setReviewForm(r => ({ ...r, user: e.target.value }))} />
                            )}
                            <textarea
                                className="input-field"
                                rows="3"
                                placeholder="დაწერეთ თქვენი შეფასება (მაგ: ზომა ზუსტად მომერგო და ნაჭერი ძალიან ხარისხიანია)"
                                value={reviewForm.text}
                                onChange={e => setReviewForm(r => ({ ...r, text: e.target.value }))}
                            />
                            <button type="submit" className="btn btn-accent" style={{ alignSelf: 'flex-start' }}>შეფასების გამოქვეყნება</button>
                        </form>
                    </div>
                </div>
            )}

            {activeTab === 'cart' && (

                <div className="container">
                    <div className="panel-card" style={{ maxWidth: '860px', margin: '0 auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <h2 style={{ margin: 0, color: '#1f1216' }}>თქვენი კალათა ({totalCartItems} ნივთი)</h2>
                            <button className="btn btn-outline" onClick={() => setActiveTab('shop')}>← კატალოგში დაბრუნება</button>
                        </div>

                        {cart.length === 0 ? (
                            <p style={{ color: '#6b3b44' }}>კალათა ცარიელია. აირჩიეთ სასურველი ტანსაცმელი კატალოგიდან ან ჩატბოტიდან.</p>
                        ) : (
                            <>
                                <table>
                                    <thead>
                                        <tr><th>პროდუქტი</th><th>ზომა</th><th>რაოდენობა</th><th>ფასი</th><th /></tr>
                                    </thead>
                                    <tbody>
                                        {cart.map((item, idx) => (
                                            <tr key={`${item.id}-${item.size}`}>
                                                <td style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                    <img src={item.image} alt="" onError={handleImgError} style={{ width: '48px', height: '56px', objectFit: 'cover', borderRadius: '6px' }} />
                                                    <strong>{item.name}</strong>
                                                </td>
                                                <td>{item.size}</td>
                                                <td><QtyStepper inline value={item.quantity} onDec={() => updateCartQty(idx, -1)} onInc={() => updateCartQty(idx, 1)} /></td>
                                                <td><strong>{item.price * item.quantity} ₾</strong></td>
                                                <td><button className="btn btn-danger" style={{ padding: '5px 10px' }} onClick={() => removeCartItem(idx)}>წაშლა</button></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
                                    <h3 style={{ color: '#1f1216' }}>ჯამური ღირებულება: {totalCartPrice} ₾</h3>
                                    <button
                                        className="btn btn-accent"
                                        onClick={() => {
                                            const parts = (currentUser?.fullName || '').trim().split(/\s+/);
                                            setCheckoutForm({
                                                firstName: parts[0] || '',
                                                lastName: parts.slice(1).join(' ') || '',
                                                email: currentUser?.email || '',
                                                region: currentUser?.region || 'თბილისი'
                                            });
                                            setActiveTab('checkout');
                                        }}
                                    >
                                        შეკვეთის გაფორმება
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
            {activeTab === 'checkout' && (
                <div className="container">
                    <div className="panel-card" style={{ maxWidth: '760px', margin: '0 auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h2 style={{ margin: 0, color: '#1f1216' }}>შეკვეთის გაფორმება</h2>
                            <button className="btn btn-outline" onClick={() => setActiveTab('cart')}>← კალათა</button>
                        </div>

                        <form onSubmit={handleConfirmOrder}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                                <div className="form-group">
                                    <label>სახელი</label>
                                    <input
                                        className="input-field"
                                        required
                                        value={checkoutForm.firstName}
                                        onChange={e => setCheckoutForm(f => ({ ...f, firstName: e.target.value.replace(/[^a-zA-Zა-ჰ]/g, '') }))}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>გვარი</label>
                                    <input
                                        className="input-field"
                                        required
                                        value={checkoutForm.lastName}
                                        onChange={e => setCheckoutForm(f => ({ ...f, lastName: e.target.value.replace(/[^a-zA-Zა-ჰ]/g, '') }))}
                                    />
                                </div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                                <div className="form-group">
                                    <label>ელ-ფოსტა (ქვითრისთვის)</label>
                                    <input
                                        className="input-field"
                                        type="email"
                                        required
                                        value={checkoutForm.email}
                                        onChange={e => setCheckoutForm(f => ({ ...f, email: e.target.value }))}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>რეგიონი</label>
                                    <select
                                        className="input-field"
                                        value={checkoutForm.region}
                                        onChange={e => setCheckoutForm(f => ({ ...f, region: e.target.value }))}
                                    >
                                        {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                                    </select>
                                </div>
                            </div>

                            <hr style={{ border: 'none', borderTop: '1px solid #f4cfd5', margin: '18px 0' }} />
                            <h3 style={{ color: '#1f1216', marginBottom: '12px' }}>თქვენი შეკვეთა ({totalCartItems} ნივთი)</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '18px' }}>
                                {cart.map(item => (
                                    <div key={`${item.id}-${item.size}`} style={{ display: 'flex', alignItems: 'center', gap: '12px', background: '#fff6f7', padding: '10px', borderRadius: '10px' }}>
                                        <img src={item.image} alt={item.name} onError={handleImgError} style={{ width: '54px', height: '64px', objectFit: 'cover', borderRadius: '6px' }} />
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontWeight: 700, color: '#1f1216' }}>{item.name}</div>
                                            <div style={{ fontSize: '0.88rem', color: '#6b3b44' }}>ზომა: {item.size} • რაოდენობა: {item.quantity}</div>
                                        </div>
                                        <strong style={{ color: '#881337' }}>{item.price * item.quantity} ₾</strong>
                                    </div>
                                ))}
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <h3 style={{ color: '#1f1216', margin: 0 }}>ჯამი: {totalCartPrice} ₾</h3>
                                <button type="submit" className="btn btn-accent" disabled={checkoutLoading || cart.length === 0}>
                                    {checkoutLoading ? 'ფორმდება...' : 'შეკვეთის დადასტურება'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {receiptOrder && (
                <div style={{
                    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 99999,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
                }}>
                    <div className="panel-card" style={{ maxWidth: '520px', width: '100%', maxHeight: '88vh', overflowY: 'auto' }}>
                        <h2 style={{ color: '#881337', marginTop: 0 }}>✓ შეკვეთა გაფორმდა!</h2>
                        <p style={{ margin: '4px 0', color: '#4c2c33' }}><strong>მყიდველი:</strong> {receiptOrder.first_name} {receiptOrder.last_name}</p>
                        <p style={{ margin: '4px 0', color: '#4c2c33' }}><strong>მეილი:</strong> {receiptOrder.email}</p>
                        <p style={{ margin: '4px 0', color: '#4c2c33' }}><strong>რეგიონი:</strong> {receiptOrder.region}</p>
                        <p style={{ margin: '4px 0 14px', color: '#4c2c33' }}><strong>თარიღი:</strong> {receiptOrder.date}</p>

                        <hr style={{ border: 'none', borderTop: '1px solid #f4cfd5', margin: '12px 0' }} />
                        {receiptOrder.cartSnapshot.map(item => (
                            <div key={`${item.id}-${item.size}`} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                                <img src={item.image} alt={item.name} onError={handleImgError} style={{ width: '48px', height: '58px', objectFit: 'cover', borderRadius: '6px' }} />
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{item.name}</div>
                                    <div style={{ fontSize: '0.82rem', color: '#6b3b44' }}>ზომა: {item.size} • x{item.quantity} ({item.price} ₾)</div>
                                </div>
                                <strong>{item.price * item.quantity} ₾</strong>
                            </div>
                        ))}
                        <hr style={{ border: 'none', borderTop: '1px solid #f4cfd5', margin: '12px 0' }} />
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <strong style={{ fontSize: '1.15rem', color: '#1f1216' }}>სულ: {receiptOrder.total} ₾</strong>
                            <button className="btn btn-accent" onClick={() => { setReceiptOrder(null); setActiveTab('shop'); }}>დახურვა</button>
                        </div>
                    </div>
                </div>
            )}
            {activeTab === 'auth' && (
                <div className="container">
                    <div className="auth-wrapper">
                        <div className="auth-tabs">
                            {[['login', 'შესვლა'], ['register', 'რეგისტრაცია']].map(([mode, label]) => (
                                <button
                                    key={mode}
                                    className={`auth-tab ${authMode === mode ? 'active' : ''}`}
                                    onClick={() => {
                                        setAuthMode(mode);
                                        setOtp(o => ({ ...o, step: false }));
                                        setAuthMsg({ error: '', success: '', sending: false });
                                    }}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        {authMsg.error && <div className="alert-error">{authMsg.error}</div>}
                        {authMsg.success && <div className="alert-success">{authMsg.success}</div>}

                        {!otp.step ? (
                            <form onSubmit={handleAuthSubmit} noValidate>
                                {authMode === 'register' && (
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                        <div className="form-group">
                                            <label>სახელი</label>
                                            <input
                                                className="input-field"
                                                type="text"
                                                required
                                                maxLength={15}
                                                placeholder="სახელი"
                                                value={authForm.firstName}
                                                onChange={e => setAuthForm(f => ({
                                                    ...f,
                                                    firstName: e.target.value.replace(/[^a-zA-Zა-ჰ]/g, '')
                                                }))}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label>გვარი</label>
                                            <input
                                                className="input-field"
                                                type="text"
                                                required
                                                maxLength={15}
                                                placeholder="გვარი"
                                                value={authForm.lastName}
                                                onChange={e => setAuthForm(f => ({
                                                    ...f,
                                                    lastName: e.target.value.replace(/[^a-zA-Zა-ჰ]/g, '')
                                                }))}
                                            />
                                        </div>
                                    </div>
                                )}

                                <div className="form-group">
                                    <label>ელ-ფოსტა</label>
                                    <input className="input-field" type="email" required value={authForm.email} onChange={e => setAuthForm(f => ({ ...f, email: e.target.value }))} />
                                </div>

                                <div className="form-group">
                                    <label>პაროლი</label>
                                    <input className="input-field" type="password" required value={authForm.password} onChange={e => setAuthForm(f => ({ ...f, password: e.target.value }))} />
                                </div>

                                {authMode === 'register' && (
                                    <>
                                        <div className="form-group">
                                            <label>გაიმეორეთ პაროლი</label>
                                            <input className="input-field" type="password" required value={authForm.confirmPassword} onChange={e => setAuthForm(f => ({ ...f, confirmPassword: e.target.value }))} />
                                        </div>
                                        <div className="form-group">
                                            <label>რეგიონი</label>
                                            <select className="input-field" value={authForm.region} onChange={e => setAuthForm(f => ({ ...f, region: e.target.value }))}>
                                                {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                                            </select>
                                        </div>
                                        <div className="form-group">
                                            <label>სქესი (არასავალდებულო)</label>
                                            <select
                                                className="input-field"
                                                value={authForm.gender}
                                                onChange={e => setAuthForm(f => ({ ...f, gender: e.target.value }))}
                                            >
                                                <option value="">არჩევის გარეშე</option>
                                                <option value="ქალების">ქალი</option>
                                                <option value="მამაკაცების">მამაკაცი</option>
                                            </select>
                                        </div>
                                    </>
                                )}

                                <button className="btn btn-accent" style={{ width: '100%' }} disabled={authMsg.sending}>
                                    {authMsg.sending ? 'მოწმდება...' : 'ერთჯერადი კოდის მიღება მეილზე'}
                                </button>
                            </form>
                        ) : (
                            <form onSubmit={handleVerifyOtp} className="otp-box">
                                <h4 style={{ margin: '0 0 6px' }}>შეიყვანეთ მეილზე მისული კოდი</h4>
                                <div className={`timer-badge ${otp.seconds === 0 ? 'expired' : ''}`}>
                                    {otp.seconds > 0 ? `დარჩენილი დრო: ${otp.seconds} წამი` : 'ვადა ამოიწურა'}
                                </div>
                                <div className="form-group" style={{ marginTop: '10px' }}>
                                    <input
                                        className="input-field"
                                        maxLength={6}
                                        required
                                        placeholder="000000"
                                        style={{ textAlign: 'center', fontSize: '1.3rem', letterSpacing: '6px', fontWeight: 'bold' }}
                                        value={otp.entered}
                                        onChange={e => setOtp(o => ({ ...o, entered: e.target.value }))}
                                    />
                                </div>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                    <button type="submit" className="btn btn-accent" style={{ flex: 1 }} disabled={otp.seconds === 0}>დადასტურება</button>
                                    <button type="button" className="btn btn-outline" onClick={() => sendOtp(authForm.email.trim().toLowerCase(), otp.pending)}>თავიდან გაგზავნა</button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
            {activeTab === 'profile' && currentUser && (
                <div className="container">
                    <div className="panel-card" style={{ maxWidth: '820px', margin: '0 auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h2 style={{ margin: 0, color: '#1f1216' }}>ჩემი პროფილი</h2>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <button className="btn btn-outline" onClick={() => setActiveTab('shop')}>← კატალოგი</button>
                                <button className="btn btn-danger" onClick={() => { setCurrentUser(null); setOnlyMySize(false); setActiveTab('shop'); }}>გასვლა</button>
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '20px' }}>
                            <div className="form-group">
                                <label>სახელი და გვარი</label>
                                <input
                                    className="input-field"
                                    maxLength={31}
                                    value={currentUser.fullName || ''}
                                    onChange={e => updateUserProfile({ fullName: e.target.value.replace(/[^a-zA-Zა-ჰ\s]/g, '') })}
                                />
                            </div>
                            <div className="form-group">
                                <label>ელ-ფოსტა</label>
                                <input className="input-field" value={currentUser.email} disabled />
                            </div>
                            <div className="form-group">
                                <label>რეგიონი</label>
                                <select
                                    className="input-field"
                                    value={currentUser.region || 'თბილისი'}
                                    onChange={e => updateUserProfile({ region: e.target.value })}
                                >
                                    {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                                </select>
                            </div>
                            <div className="form-group">
                                <label>სქესი (არასავალდებულო)</label>
                                <select
                                    className="input-field"
                                    value={currentUser.gender || ''}
                                    onChange={e => updateUserProfile({ gender: e.target.value })}
                                >
                                    <option value="">არჩევის გარეშე</option>
                                    <option value="ქალების">ქალი</option>
                                    <option value="მამაკაცების">მამაკაცი</option>
                                    <option value="საბავშვო">ბავშვი</option>
                                </select>
                            </div>
                        </div>

                        <hr style={{ border: 'none', borderTop: '1px solid #f4cfd5', margin: '20px 0' }} />
                        <h3 style={{ color: '#1f1216' }}>ჩემი ზომები</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '16px' }}>
                            <div className="form-group">
                                <label>ფეხსაცმლის ზომა</label>
                                <select
                                    className="input-field"
                                    value={currentUser.sizes?.shoe || ''}
                                    onChange={e => updateUserProfile({ sizes: { ...(currentUser.sizes || {}), shoe: e.target.value } })}
                                >
                                    <option value="">აირჩიეთ ზომა</option>
                                    {['28', '30', '32', '34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44'].map(sz => (
                                        <option key={sz} value={sz}>{sz}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>ტანსაცმლის ზომა</label>
                                <select
                                    className="input-field"
                                    value={currentUser.sizes?.clothing || ''}
                                    onChange={e => updateUserProfile({ sizes: { ...(currentUser.sizes || {}), clothing: e.target.value } })}
                                >
                                    <option value="">აირჩიეთ ზომა</option>
                                    {['XS', 'S', 'M', 'L', 'XL', '4-5 წ.', '6-7 წ.', '8-9 წ.', '10-11 წ.'].map(sz => (
                                        <option key={sz} value={sz}>{sz}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>შარვლის ზომა</label>
                                <select
                                    className="input-field"
                                    value={currentUser.sizes?.pants || ''}
                                    onChange={e => updateUserProfile({ sizes: { ...(currentUser.sizes || {}), pants: e.target.value } })}
                                >
                                    <option value="">აირჩიეთ ზომა</option>
                                    {['XS', 'S', 'M', 'L', 'XL', '4-5 წ.', '6-7 წ.', '8-9 წ.', '10-11 წ.'].map(sz => (
                                        <option key={sz} value={sz}>{sz}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <button
                            className="btn btn-accent"
                            onClick={() => {
                                setOnlyMySize(true);
                                setSelectedGender('ყველა');
                                setSelectedSubcat('ყველა');
                                setSearchResults(null);
                                setActiveTab('shop');
                            }}
                        >
                            მხოლოდ ჩემი ზომის ნივთების ნახვა
                        </button>

                        <hr style={{ border: 'none', borderTop: '1px solid #f4cfd5', margin: '24px 0' }} />
                        <h3 style={{ color: '#1f1216' }}>შეძენის ისტორია</h3>
                        {(!currentUser.orders || currentUser.orders.length === 0) ? (
                            <p style={{ color: '#6b3b44' }}>შეკვეთები ჯერ არ გაქვთ.</p>
                        ) : (
                            <table>
                                <thead><tr><th>თარიღი</th><th>ნივთები</th><th>ჯამი</th></tr></thead>
                                <tbody>
                                    {currentUser.orders.map((ord, idx) => (
                                        <tr key={idx}>
                                            <td>{ord.date}</td>
                                            <td>{ord.items}</td>
                                            <td><strong>{ord.total} ₾</strong></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            )}
            {activeTab === 'admin' && (
                <div className="container">
                    <div className="admin-grid">
                        <div className="panel-card">
                            <h3 style={{ color: '#1f1216' }}>მომხმარებელთა ქცევის K-Means კლასტერიზაცია</h3>
                            <table>
                                <thead><tr><th>სესია</th><th>დრო (წმ)</th><th>საშ. ფასი</th><th>AI სეგმენტი</th></tr></thead>
                                <tbody>
                                    {clusters.map(c => (
                                        <tr key={c.session_id}>
                                            <td>{c.session_id}</td>
                                            <td>{c.time_spent_sec}</td>
                                            <td>{c.avg_price} ₾</td>
                                            <td><strong>{c.segment}</strong></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="panel-card">
                            <h3 style={{ color: '#1f1216' }}>კიბერუსაფრთხოება და წარმადობა</h3>
                            {securityInfo && (
                                <div style={{ background: '#ffeef1', padding: '14px', borderRadius: '10px', marginBottom: '14px' }}>
                                    <p><strong>სტატუსი:</strong> {securityInfo.status}</p>
                                    <p><strong>ანომალიის ზღვარი:</strong> {securityInfo.anomaly_threshold}</p>
                                    <p><strong>დაბლოკილი IP:</strong> {securityInfo.blocked_ips.length ? securityInfo.blocked_ips.join(', ') : 'არცერთი'}</p>
                                    <button className="btn btn-danger" onClick={simulateBotAttack}>ბოტ-ტრაფიკის სიმულაცია</button>
                                </div>
                            )}
                            <p><strong>Browser ML (MobileNet):</strong> {latency.cv ? `${latency.cv} მწმ` : 'მზადაა'}</p>
                            <p><strong>Backend NLP (TF-IDF):</strong> {latency.api !== null ? `${latency.api} მწმ` : '~2-4 მწმ'}</p>
                        </div>
                    </div>
                </div>
            )}
            <ChatBot
                products={products}
                apiUrl={API_URL}
                chatOpen={chatOpen}
                setChatOpen={setChatOpen}
                addToCart={addToCart}
                openProductPage={openProductPage}
                handleImgError={handleImgError}
            />
        </div>
    );
};

export default App;