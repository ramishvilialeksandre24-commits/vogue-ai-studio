import { useState } from 'react';

// --- Intent ლექსიკონები ---
const GREETINGS = ['გამარჯობა', 'სალამი', 'გაუმარჯოს', 'საღამო მშვიდობის', 'დილა მშვიდობის', 'დღე მშვიდობის', 'hi', 'hello', 'hey', 'gamarjoba', 'salami'];
const THANKS = ['მადლობა', 'გმადლობ', 'დიდი მადლობა', 'გაიხარე', 'thanks', 'thank you', 'madloba'];
const BYE = ['ნახვამდის', 'კარგად', 'აბა ჰე', 'დროებით', 'bye', 'goodbye'];
const HELP_KEYS = ['დამეხმარ', 'როგორ მუშაობ', 'რა შეგიძლია', 'ინფორმაცია', 'დახმარებ'];
const DELIVERY_KEYS = ['მიწოდებ', 'კურიერ', 'ჩამოტან', 'მიტან', 'ვადა', 'რამდენ ხანში', 'ფოსტ'];
const RETURN_KEYS = ['დაბრუნებ', 'გაცვლ', 'ზომა არ', 'უკან დაბრუნ'];
const PAYMENT_KEYS = ['გადახდ', 'ბარათ', 'ნაღდ', 'განვადებ'];

const CHEAP_KEYS = ['იაფ', 'ბიუჯეტ', 'დაბალ ფას', 'ყველაზე იაფ'];
const EXPENSIVE_KEYS = ['ძვირ', 'პრემიუმ', 'ლუქს', 'ყველაზე ძვირ'];

// --- კატალოგის Slot Filling ლექსიკონები ---
const GENDER_MAP = [
    { value: 'საბავშვო', keys: ['ბავშვ', 'საბავშვ', 'პატარ', 'ბიჭუნ', 'გოგონ', 'სკოლ'] },
    { value: 'ქალების', keys: ['ქალ', 'გოგო', 'მანდილოსნ', 'ქალურ'] },
    { value: 'კაცების', keys: ['კაც', 'მამაკაც', 'ბიჭ'] }
];

const CATEGORY_MAP = [
    { value: 'ფეხსაცმელები', keys: ['ფეხსაცმ', 'ბოტას', 'კედ', 'სარბენ', 'სპორტულ'] },
    { value: 'მოსაცმელი', keys: ['მოსაცმ', 'ქურთუკ', 'პარკ', 'ლაბად', 'პიჯაკ', 'კურტკ', 'ჟაკეტ', 'trench'] },
    { value: 'შარვლები', keys: ['შარვ', 'ჯინს', 'დენიმ', 'ჩინო'] },
    { value: 'მაიკები', keys: ['მაიკ', 'მაისურ', 'პოლო', 'oversize', 'ზედ'] }
];

const SEASON_MAP = [
    { value: 'ზამთარი', keys: ['ზამთრ', 'თბილ', 'ყინვ', 'ცივ'] },
    { value: 'ზაფხული', keys: ['ზაფხულ', 'ცხელ', 'მსუბუქ', 'საზაფხულ'] },
    { value: 'გაზაფხული', keys: ['გაზაფხულ'] },
    { value: 'შემოდგომა', keys: ['შემოდგომ', 'საშემოდგომ', 'წვიმ'] }
];

// კონკრეტული ფერები + ღია/მუქი ფერების ჯგუფები
const COLOR_MAP = [
    { label: 'ღია ფერის', keys: ['ღია', 'ნათელ', 'პასტელ', 'თეთრ', 'კრემისფერ', 'სადა', 'ბაცი'] },
    { label: 'მუქი ფერის', keys: ['მუქ', 'შავ', 'ყავისფერ'] },
    { label: 'შავი', keys: ['შავ'] },
    { label: 'თეთრი', keys: ['თეთრ'] },
    { label: 'ლურჯი', keys: ['ლურჯ', 'ჯინს', 'დენიმ'] },
    { label: 'კრემისფერი', keys: ['კრემისფერ'] },
    { label: 'ყავისფერი', keys: ['ყავისფერ'] },
    { label: 'ნაცრისფერი', keys: ['ნაცრისფერ'] },
    { label: 'ფერადი', keys: ['ფერად', 'პასტელ', 'ზოლებიან'] }
];

// მატერია და ალერგია / მგრძნობიარე კანი
const MATERIAL_MAP = [
    {
        label: 'ჰიპოალერგიული / ნატურალური ბამბის',
        triggerKeys: ['ალერგ', 'ჰიპოალერგ', 'მგრძნობიარე', 'ეგზემ', 'კანისთვის', 'ქავილ', 'ორგანულ', 'ნატურალურ'],
        productKeys: ['ჰიპოალერგ', 'ორგანულ', '100%', 'ბამბ']
    },
    {
        label: 'ბამბის',
        triggerKeys: ['ბამბ', 'სუნთქვად'],
        productKeys: ['ბამბ', 'სუნთქვად']
    },
    {
        label: 'დენიმის',
        triggerKeys: ['დენიმ', 'ჯინს'],
        productKeys: ['დენიმ', 'ჯინს']
    },
    {
        label: 'ტყავის',
        triggerKeys: ['ტყავ'],
        productKeys: ['ტყავ']
    },
    {
        label: 'შალის',
        triggerKeys: ['შალ'],
        productKeys: ['შალ']
    },
    {
        label: 'ვისკოზის',
        triggerKeys: ['ვისკოზ'],
        productKeys: ['ვისკოზ']
    },
    {
        label: 'წყალგაუმტარი',
        triggerKeys: ['წყალგაუმტ', 'საწვიმარ', 'წვიმ'],
        productKeys: ['წყალგაუმტ', 'წვიმიან']
    }
];

const LIGHT_COLOR_PRODUCT_KEYS = ['კრემისფერ', 'თეთრ', 'პასტელ', 'ზოლებიან', 'ნაცრისფერ'];
const DARK_COLOR_PRODUCT_KEYS = ['შავ', 'ყავისფერ', 'ლურჯ'];

const hasAny = (text, list) => list.some(k => text.includes(k));

const matchFromMap = (text, mapList) => {
    for (const item of mapList) {
        const keys = item.triggerKeys || item.keys;
        if (keys.some(k => text.includes(k))) return item;
    }
    return null;
};

const extractMaxPrice = (text) => {
    const match = text.match(/(\d+)\s*(?:ლარ|₾|gel)?/);
    return match ? Number(match[1]) : null;
};

const runSmartRag = (query, products) => {
    const lower = query.toLowerCase().trim();

    const genderObj = matchFromMap(lower, GENDER_MAP);
    const categoryObj = matchFromMap(lower, CATEGORY_MAP);
    const seasonObj = matchFromMap(lower, SEASON_MAP);
    const materialObj = matchFromMap(lower, MATERIAL_MAP);
    const maxPrice = extractMaxPrice(lower);
    const wantsCheap = hasAny(lower, CHEAP_KEYS);
    const wantsExpensive = hasAny(lower, EXPENSIVE_KEYS);

    // ღია/მუქი ფერისა და კონკრეტული ფერის ცალ-ცალკე შემოწმება
    const wantsLightColor = hasAny(lower, ['ღია', 'ნათელ', 'პასტელ', 'ბაცი', 'სადა']);
    const wantsDarkColor = !wantsLightColor && hasAny(lower, ['მუქ']);
    const colorObj = matchFromMap(lower, COLOR_MAP.filter(c => c.label !== 'ღია ფერის' && c.label !== 'მუქი ფერის'));

    const hasProductIntent =
        genderObj || categoryObj || seasonObj || materialObj ||
        colorObj || wantsLightColor || wantsDarkColor ||
        maxPrice !== null || wantsCheap || wantsExpensive;

    // 1. სალაპარაკო განზრახვების შემოწმება
    if (!hasProductIntent) {
        if (hasAny(lower, GREETINGS)) {
            return {
                isConversational: true,
                reply: 'გამარჯობა! 👋 რით შემიძლია დაგეხმაროთ? მომწერეთ რა სამოსს ეძებთ — მაგალითად: „ღია ფერის მამაკაცის შარვალი“, „ალერგიული ბავშვის ტანსაცმელი“ ან „ქალის ზამთრის მოსაცმელი“.',
                products: []
            };
        }
        if (hasAny(lower, THANKS)) {
            return {
                isConversational: true,
                reply: 'არაფრის, ყოველთვის სიამოვნებით! 😊 თუ კიდევ რამე დაგჭირდებათ, მომწერეთ.',
                products: []
            };
        }
        if (hasAny(lower, BYE)) {
            return {
                isConversational: true,
                reply: 'ნახვამდის! კარგ დღეს და სასიამოვნო შოპინგს გისურვებთ! ✨',
                products: []
            };
        }
        if (hasAny(lower, DELIVERY_KEYS)) {
            return {
                isConversational: true,
                reply: '🚚 მიწოდება ხდება მთელი საქართველოს მასშტაბით: თბილისში 1-2 სამუშაო დღეში, რეგიონებში 2-4 დღეში.',
                products: []
            };
        }
        if (hasAny(lower, RETURN_KEYS)) {
            return {
                isConversational: true,
                reply: '🔄 შეძენილი ნივთის გაცვლა ან დაბრუნება შესაძლებელია მიღებიდან 14 დღის განმავლობაში.',
                products: []
            };
        }
        if (hasAny(lower, PAYMENT_KEYS)) {
            return {
                isConversational: true,
                reply: '💳 გადახდა შესაძლებელია საბანკო ბარათით ონლაინ ან კურიერთან ნაღდი ანგარიშსწორებით.',
                products: []
            };
        }
        if (hasAny(lower, HELP_KEYS)) {
            return {
                isConversational: true,
                reply: 'მე ვარ VOGUE AI კონსულტანტი. შემიძლია მოგიძებნოთ სამოსი სქესის, ფერის (მათ შორის ღია/მუქი), მატერიის, ალერგიულობის, სეზონისა და ფასის მიხედვით.',
                products: []
            };
        }

        return {
            isConversational: true,
            reply: 'ზუსტად ვერ გავიგე რას ეძებთ 🙂 სცადეთ მიუთითოთ კატეგორია, ფერი, მატერია ან ფასი — მაგ.: „ღია ფერის მამაკაცის შარვალი“ ან „ბამბის საბავშვო მაისური“.',
            products: []
        };
    }

    // 2. RAG ფილტრაცია პროდუქტების კატალოგში
    const gender = genderObj?.value || null;
    const category = categoryObj?.value || null;
    const season = seasonObj?.value || null;
    const colorLabel = wantsLightColor ? 'ღია ფერის' : wantsDarkColor ? 'მუქი ფერის' : (colorObj?.label || null);
    const materialLabel = materialObj?.label || null;

    const getHaystack = p => `${p.name} ${p.gender} ${p.category} ${p.season} ${p.material} ${p.description}`.toLowerCase();

    let pool = gender ? products.filter(p => p.gender === gender) : [...products];
    let exactMatch = true;

    if (category) {
        const byCat = pool.filter(p => p.category === category);
        if (byCat.length > 0) pool = byCat;
        else exactMatch = false;
    }

    if (materialObj) {
        const byMat = pool.filter(p => hasAny(getHaystack(p), materialObj.productKeys));
        if (byMat.length > 0) pool = byMat;
        else exactMatch = false;
    }

    if (wantsLightColor) {
        const byLight = pool.filter(p => hasAny(getHaystack(p), LIGHT_COLOR_PRODUCT_KEYS));
        if (byLight.length > 0) {
            pool = byLight;
        } else {
            exactMatch = false;
            // საწინააღმდეგო (შავი/ყავისფერი) მოდელები გამოვრიცხოთ fallback-იდანაც!
            pool = pool.filter(p => !hasAny(getHaystack(p), ['შავ', 'ყავისფერ']));
        }
    } else if (wantsDarkColor) {
        const byDark = pool.filter(p => hasAny(getHaystack(p), DARK_COLOR_PRODUCT_KEYS));
        if (byDark.length > 0) {
            pool = byDark;
        } else {
            exactMatch = false;
            // საწინააღმდეგო (თეთრი/კრემისფერი) მოდელები გამოვრიცხოთ fallback-იდანაც!
            pool = pool.filter(p => !hasAny(getHaystack(p), ['თეთრ', 'კრემისფერ', 'პასტელ']));
        }
    } else if (colorObj) {
        const byColor = pool.filter(p => hasAny(getHaystack(p), colorObj.keys));
        if (byColor.length > 0) pool = byColor;
        else exactMatch = false;
    }

    if (maxPrice !== null) {
        const byPrice = pool.filter(p => p.price <= maxPrice);
        if (byPrice.length > 0) pool = byPrice;
        else exactMatch = false;
    }

    const scored = pool.map(p => {
        const hay = getHaystack(p);
        let score = 0;
        if (gender && p.gender === gender) score += 5;
        if (category && p.category === category) score += 5;
        if (season && p.season === season) score += 3;
        if (materialObj && hasAny(hay, materialObj.productKeys)) score += 6;
        if (hay.includes('ჰიპოალერგ') && materialLabel?.includes('ჰიპოალერგ')) score += 10;
        if (wantsLightColor && hasAny(hay, LIGHT_COLOR_PRODUCT_KEYS)) score += 5;
        if (wantsDarkColor && hasAny(hay, DARK_COLOR_PRODUCT_KEYS)) score += 5;
        if (colorObj && hasAny(hay, colorObj.keys)) score += 4;
        return { product: p, score };
    });

    if (wantsCheap) scored.sort((a, b) => a.product.price - b.product.price);
    else if (wantsExpensive) scored.sort((a, b) => b.product.price - a.product.price);
    else scored.sort((a, b) => b.score - a.score);

    const recs = scored.slice(0, 3).map(s => s.product);

    // 3. კონტექსტური პასუხის გენერირება (ფერისა და მატერიის დადასტურებით)
    const descParts = [];
    if (wantsCheap) descParts.push('ყველაზე ხელმისაწვდომი');
    if (wantsExpensive) descParts.push('პრემიუმ');
    if (colorLabel) descParts.push(colorLabel);
    if (materialLabel) descParts.push(materialLabel);
    if (gender) descParts.push(gender.toLowerCase());
    if (season) descParts.push(`${season.toLowerCase()}ს`);
    if (category) descParts.push(category.toLowerCase());
    if (maxPrice) descParts.push(`(${maxPrice} ₾-მდე)`);

    const summary = descParts.join(' ');
    let reply = exactMatch
        ? `კატალოგში ვიპოვე ${recs.length} მოდელი — ${summary}:`
        : `ზუსტად ყველა პირობით (${summary}) მოდელი ვერ მოიძებნა, თუმცა გთავაზობთ ყველაზე ახლოს მდგომ ვარიანტებს:`;

    if (materialLabel?.includes('ჰიპოალერგ') && exactMatch) {
        reply = `ალერგიული/მგრძნობიარე კანისთვის გირჩევთ ამ ${recs.length} ${gender ? gender.toLowerCase() + ' ' : ''}მოდელს — ისინი დამზადებულია 100% ბუნებრივი/ორგანული ბამბისა და ჰიპოალერგიული ქსოვილისგან:`;
    } else if (wantsLightColor && exactMatch) {
        reply = `დიახ, გვაქვს! კატალოგში ვიპოვე ${recs.length} ${summary}:`;
    }

    return { isConversational: false, reply, products: recs };
};

export default function ChatBot({
    products,
    apiUrl,
    chatOpen,
    setChatOpen,
    addToCart,
    openProductPage,
    handleImgError
}) {
    const [chatInput, setChatInput] = useState('');
    const [messages, setMessages] = useState([{
        sender: 'bot',
        text: 'გამარჯობა! მკითხეთ სასურველ ტანსაცმელზე (მაგ: „ღია ფერის მამაკაცის შარვალი“, „ალერგიული ბავშვის ტანსაცმელი“), ასევე მიწოდებასა და გადახდაზე.',
        products: []
    }]);

    const handleSendChat = async (e) => {
        e.preventDefault();
        if (!chatInput.trim()) return;

        const userMsg = chatInput.trim();
        setMessages(prev => [...prev, { sender: 'user', text: userMsg, products: [] }]);
        setChatInput('');

        const localResult = runSmartRag(userMsg, products);

        if (localResult.isConversational) {
            setMessages(prev => [...prev, { sender: 'bot', text: localResult.reply, products: [] }]);
            return;
        }

        try {
            const res = await fetch(`${apiUrl}/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: userMsg })
            });
            const data = await res.json();
            const lower = userMsg.toLowerCase();
            const hasStrictFilter =
                matchFromMap(lower, GENDER_MAP) ||
                matchFromMap(lower, MATERIAL_MAP) ||
                hasAny(lower, ['ღია', 'ნათელ', 'პასტელ', 'ბაცი', 'სადა', 'მუქ']) ||
                extractMaxPrice(lower) ||
                matchFromMap(lower, COLOR_MAP) ||
                hasAny(lower, CHEAP_KEYS) ||
                hasAny(lower, EXPENSIVE_KEYS);

            if (hasStrictFilter || !data.recommended_products?.length) {
                setMessages(prev => [...prev, { sender: 'bot', text: localResult.reply, products: localResult.products }]);
            } else {
                const recs = data.recommended_products.map(r => products.find(p => p.id === r.id) || r);
                setMessages(prev => [...prev, { sender: 'bot', text: data.reply || localResult.reply, products: recs }]);
            }
        } catch {
            setMessages(prev => [...prev, { sender: 'bot', text: localResult.reply, products: localResult.products }]);
        }
    };

    return (
        <>
            <button className="chat-fab" onClick={() => setChatOpen(o => !o)}>
                {chatOpen ? 'დახურვა' : 'AI კონსულტანტი'}
            </button>

            {chatOpen && (
                <div className="chat-panel">
                    <div className="chat-head">
                        <span>VOGUE AI კონსულტანტი</span>
                        <span style={{ fontSize: '0.75rem', opacity: 0.85 }}>RAG + კალათა</span>
                    </div>
                    <div className="chat-body">
                        {messages.map((m, idx) => (
                            <div key={idx} className={`bubble ${m.sender}`}>
                                <div>{m.text}</div>
                                {m.products?.length > 0 && (
                                    <div style={{ marginTop: '8px' }}>
                                        {m.products.map(prod => (
                                            <div className="chat-product-card" key={prod.id}>
                                                <img src={prod.image} alt={prod.name} onError={handleImgError} />
                                                <div className="chat-product-info">
                                                    <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#1f1216' }}>{prod.name}</div>
                                                    <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#be123c' }}>{prod.price} ₾</div>
                                                    <div className="chat-product-actions">
                                                        <button
                                                            type="button"
                                                            className="chat-mini-btn"
                                                            style={{ background: '#1f1216', color: '#fff3f5', whiteSpace: 'nowrap' }}
                                                            onClick={() => addToCart(prod)}
                                                        >
                                                            + კალათაში
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="chat-mini-btn"
                                                            style={{ background: '#ffe4e8', color: '#9f1239', whiteSpace: 'nowrap' }}
                                                            onClick={() => { setChatOpen(false); openProductPage(prod); }}
                                                        >
                                                            ნახვა
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                    <form className="chat-foot" onSubmit={handleSendChat}>
                        <input
                            className="input-field"
                            placeholder="მაგ: ღია ფერის შარვალი, ალერგიული ბავშვი..."
                            value={chatInput}
                            onChange={e => setChatInput(e.target.value)}
                        />
                        <button type="submit" className="btn btn-accent">→</button>
                    </form>
                </div>
            )}
        </>
    );
}