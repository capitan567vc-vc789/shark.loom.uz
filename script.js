"use strict";

// Supabase project settings: use the public anon key here, never a service-role key.
const SUPABASE_URL = "https://qkfpjtwehqwkqeitiygd.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Up2eshrnzZwUPbHe1Do6lQ_HD-7Vdm3";

const ADMIN_EMAIL = "admin@sharkloom.uz";

const productRoot = document.getElementById("products");
const resultCount = document.getElementById("resultCount");
const loadMoreButton = document.getElementById("loadMoreProducts");
const searchInput = document.getElementById("searchInput");
const orderForm = document.getElementById("orderForm");
const adminForm = document.getElementById("adminForm");
const adminLoginForm = document.getElementById("adminLoginForm");
const adminManagement = document.getElementById("adminManagement");
const orderNotice = document.getElementById("orderNotice");
const adminNotice = document.getElementById("adminNotice");
const toastRegion = document.getElementById("toastRegion");
const seasonBadge = document.getElementById("seasonBadge");
const seasonParticles = document.getElementById("seasonParticles");
let supabaseClient;
let allProducts = [];
let cartProducts = [];
let checkoutProducts = [];
let activeCategory = "Barchasi";
let visibleCount = 12;
const PRODUCTS_PER_PAGE = 12;
let isAdmin = false;
let pendingDeleteId = null;
let detailProduct = null;
let selectedDetailSize = "";
let currentLanguage = "uz";
let wishlistIds = new Set();
let supportsEnhancedProductFields = true;
let migrationWarningShown = false;
let activeShowcaseSlide = 0;
let showcaseRotationTimer = null;
let showcasePaused = false;
const SHOWCASE_INTERVAL = 3500;
const translations = {
  uz: {
    pageTitle: "SHARKLOOM — tanlangan kiyimlar", cartOpen: "Savatni ochish",
    navNote: "Siz uchun tanlangan uslub", heroTitle: "O‘z uslubingizni yarating.",
    heroDescription: "Har kun uchun nafis va qulay tanlovlar. Yoqqan kiyimingizga buyurtma bering — o‘zimiz qo‘ng‘iroq qilib, barchasini kelishib olamiz.",
    heroTag: "● Tezkor buyurtma · Telefon orqali kelishuv",
    showcaseLabel: "SHARKLOOM kolleksiyasi", showcaseSlidesLabel: "Slaydlarni tanlang",
    showcaseGoToSlide: "{}-slaydga o‘tish",
    showcaseKicker1: "TANLANGAN KOLLEKSIYA",
    showcaseTitle1: "Kundalik uslub. Yangi qiyofa.",
    showcaseDescription1: "Sodda siluetlar, puxta tanlangan matolar va har kun uchun qulaylik.",
    showcaseKicker2: "TEZKOR XARID",
    showcaseTitle2: "Ro‘yxatdan o‘tishsiz buyurtma.",
    showcaseDescription2: "Yoqqan kiyimingizni tanlang — o‘zimiz qo‘ng‘iroq qilib barchasini kelishib olamiz.",
    showcaseKicker3: "YETKAZIB BERISH",
    showcaseTitle3: "O‘zbekiston bo‘ylab pochta.",
    showcaseDescription3: "Toshkent va barcha viloyatlarga tez va ishonchli yetkazib berish xizmati.",
    showcaseKicker4: "BEVOSITA ALOQA",
    showcaseTitle4: "Savollar bormi? Qo‘ng‘iroq qiling.",
    showcaseDescription4: "Yagona sotuvchi bilan to‘g‘ridan-to‘g‘ri bog‘lanish: +998 93 115-03-89",
    showcaseFooter: "STUDIO COLLECTION · UZBEKISTAN", serviceStripLabel: "SHARKLOOM xizmatlari",
    serviceQuality: "Saralangan sifatli matolar",
    serviceConfirmation: "Qo‘ng‘iroq orqali tezkor tasdiqlash",
    serviceDelivery: "O‘zbekiston bo‘ylab pochta xizmati", catalogEyebrow: "Bizning tanlov",
    catalogTitle: "Kolleksiya", searchPlaceholder: "Kiyim nomini yozing...", searchLabel: "Kiyim nomini qidirish",
    categoryLabel: "Mahsulot kategoriyalari", categoryAll: "Barchasi", categoryMen: "Erkaklar",
    categoryWomen: "Ayollar", categoryShoes: "Poyabzal", categoryAccessories: "Aksessuarlar",
    footerNote: "SHARKLOOM. To‘lov va yetkazib berish telefon orqali kelishiladi; uzoq hududlarga pochta xizmati mavjud.",
    socialLabel: "SHARKLOOM aloqa va ijtimoiy tarmoqlari",
    ownerPhoneLabel: "SHARKLOOM telefon raqami: +998 93 115-03-89", cart: "Savat", order: "Buyurtma",
    checkoutTitle: "Buyurtmani rasmiylashtirish", yourSelection: "Tanlovingiz",
    orderReceived: "Buyurtmangiz qabul qilindi!", callSoon: "Tez orada sizga qo‘ng‘iroq qilamiz.",
    continueShopping: "Xaridni davom ettirish", deliveryInfo: "Yetkazib berish: 30 000 so‘mdan (viloyatga qarab pochta orqali)",
    paymentInfo: "To‘lov: Oldindan kelishilgan holda", operatorInfo: "Operator siz bilan bog‘lanib tasdiqlaydi.",
    contactForQuestions: "Savollar uchun: +998 93 115-03-89",
    aboutProduct: "Mahsulot haqida", chooseSize: "Razmerni tanlang", productSize: "Mahsulot razmeri",
    fullName: "Ism Familiya", phone: "Telefon raqam", namePlaceholder: "Ism va familiyangiz",
    placeOrder: "Buyurtma berish", close: "Yopish", productCount: "{} ta mahsulot",
    loadMore: "Yana ko‘rish (qolgan {} ta)",
    searchEmpty: "Qidiruvingizga mos mahsulot topilmadi.", catalogEmpty: "Hozircha mahsulotlar yo‘q. Yangi kolleksiya tez orada qo‘shiladi.",
    quickOrder: "Tezkor buyurtma", addToCart: "Savatga", inCart: "Savatda ✓",
    saved: "Sevimlilardan olib tashlash", save: "Sevimlilarga qo‘shish",
    cartAdded: "Mahsulot savatga qo‘shildi.", cartEmpty: "Savatingiz hozircha bo‘sh. O‘zingizga yoqqan kiyimlarni qo‘shing.",
    remove: "Olib tashlash", selectSize: "Razmerni tanlang", standardSize: "Razmer: Standart",
    stock: "Sotuvda bor", share: "↗ Ulashish",
    discount: "{}% chegirma", seasonWinter: "❄ Qishki kolleksiya", seasonSpring: "🌸 Bahorgi kolleksiya",
    seasonSummer: "☀️ Yozgi kolleksiya", seasonAutumn: "🍂 Kuzgi kolleksiya", lightMode: "Kunduzgi rejimni yoqish",
    darkMode: "Tungi rejimni yoqish", incompleteOrder: "Ism Familiya, to‘liq telefon raqam va har bir mahsulot uchun razmerni tanlang.",
    checkOrder: "Ism, to‘liq telefon va har bir razmerni tekshiring.", sendingOrder: "Buyurtma yuborilmoqda…",
    orderSendFailed: "Buyurtma yuborilmadi.", orderSuccess: "Buyurtmangiz qabul qilindi! Tez orada sizga qo‘ng‘iroq qilamiz.",
    serviceUnavailable: "Buyurtma xizmati hozircha mavjud emas.", sendOrder: "Buyurtmani yuborish",
    checkoutInfo: "Buyurtma qoldiring — tez orada qo‘ng‘iroq qilib, to‘lov va yetkazib berish shartlarini kelishib olamiz."
  },
  ru: {
    pageTitle: "SHARKLOOM — одежда для вашего стиля", cartOpen: "Открыть корзину",
    navNote: "Стиль, выбранный для вас", heroTitle: "Создайте свой стиль.",
    heroDescription: "Элегантная и удобная одежда на каждый день. Оформите заказ — мы позвоним и согласуем детали.",
    heroTag: "● Быстрый заказ · По телефону", showcaseLabel: "Коллекция SHARKLOOM",
    showcaseSlidesLabel: "Выбрать слайд", showcaseGoToSlide: "Перейти к слайду {}",
    showcaseKicker1: "ИЗБРАННАЯ КОЛЛЕКЦИЯ",
    showcaseTitle1: "Повседневный стиль. Новый образ.",
    showcaseDescription1: "Лаконичные силуэты, тщательно подобранные ткани и комфорт на каждый день.",
    showcaseKicker2: "БЫСТРАЯ ПОКУПКА",
    showcaseTitle2: "Заказ без регистрации.",
    showcaseDescription2: "Выберите понравившуюся одежду — мы позвоним и согласуем все детали.",
    showcaseKicker3: "ДОСТАВКА",
    showcaseTitle3: "Почта по всему Узбекистану.",
    showcaseDescription3: "Быстрая и надёжная доставка в Ташкент и все регионы.",
    showcaseKicker4: "ПРЯМАЯ СВЯЗЬ",
    showcaseTitle4: "Есть вопросы? Позвоните.",
    showcaseDescription4: "Свяжитесь напрямую с продавцом: +998 93 115-03-89",
    showcaseFooter: "STUDIO COLLECTION · UZBEKISTAN", serviceStripLabel: "Сервисы SHARKLOOM",
    serviceQuality: "Качественные отборные ткани",
    serviceConfirmation: "Быстрое подтверждение по телефону",
    serviceDelivery: "Почтовая доставка по Узбекистану",
    catalogEyebrow: "Наш выбор", catalogTitle: "Коллекция",
    searchPlaceholder: "Название товара...", searchLabel: "Поиск одежды", categoryLabel: "Категории товаров",
    categoryAll: "Все", categoryMen: "Мужчинам", categoryWomen: "Женщинам", categoryShoes: "Обувь",
    categoryAccessories: "Аксессуары", footerNote: "SHARKLOOM. Оплата и доставка согласуются по телефону; в отдалённые регионы отправляем почтой.",
    socialLabel: "Контакты и социальные сети SHARKLOOM",
    ownerPhoneLabel: "Телефон SHARKLOOM: +998 93 115-03-89", cart: "Корзина", order: "Заказ",
    checkoutTitle: "Оформление заказа", yourSelection: "Ваш выбор", orderReceived: "Заказ принят!",
    callSoon: "Скоро мы вам позвоним.", continueShopping: "Продолжить покупки",
    deliveryInfo: "Доставка: от 30 000 сум (почтой, в зависимости от региона)",
    paymentInfo: "Оплата: по предварительной договорённости", operatorInfo: "Оператор свяжется с вами для подтверждения.",
    contactForQuestions: "По вопросам: +998 93 115-03-89",
    aboutProduct: "О товаре", chooseSize: "Выберите размер", productSize: "Размер товара",
    fullName: "Имя и фамилия", phone: "Номер телефона", namePlaceholder: "Ваше имя и фамилия",
    placeOrder: "Заказать", close: "Закрыть", productCount: "Товаров: {}",
    loadMore: "Показать ещё (осталось {})",
    searchEmpty: "По вашему запросу ничего не найдено.", catalogEmpty: "Товаров пока нет. Новая коллекция скоро появится.",
    quickOrder: "Быстрый заказ", addToCart: "В корзину", inCart: "В корзине ✓",
    saved: "Удалить из избранного", save: "В избранное", cartAdded: "Товар добавлен в корзину.",
    cartEmpty: "Корзина пока пуста. Добавьте понравившиеся товары.", remove: "Убрать",
    selectSize: "Выберите размер", standardSize: "Размер: стандартный", stock: "В наличии",
    share: "↗ Поделиться",
    discount: "Скидка {}%", seasonWinter: "❄ Зимняя коллекция", seasonSpring: "🌸 Весенняя коллекция",
    seasonSummer: "☀️ Летняя коллекция", seasonAutumn: "🍂 Осенняя коллекция",
    lightMode: "Включить светлую тему", darkMode: "Включить тёмную тему",
    incompleteOrder: "Укажите имя, полный номер телефона и размер каждого товара.",
    checkOrder: "Проверьте имя, полный номер телефона и размеры.", sendingOrder: "Отправка заказа…",
    orderSendFailed: "Не удалось отправить заказ.", orderSuccess: "Заказ принят! Скоро мы вам позвоним.",
    serviceUnavailable: "Сервис заказов пока недоступен.", sendOrder: "Отправить заказ",
    checkoutInfo: "Оставьте заказ — скоро мы позвоним и согласуем оплату и доставку."
  },
  en: {
    pageTitle: "SHARKLOOM — selected clothing", cartOpen: "Open cart",
    navNote: "A style selected for you", heroTitle: "Create your own style.",
    heroDescription: "Elegant, comfortable pieces for every day. Place an order and we'll call to confirm the details.",
    heroTag: "● Quick orders · Confirmed by phone", showcaseLabel: "SHARKLOOM collection",
    showcaseSlidesLabel: "Choose a slide", showcaseGoToSlide: "Go to slide {}",
    showcaseKicker1: "CURATED COLLECTION",
    showcaseTitle1: "Everyday style. A fresh perspective.",
    showcaseDescription1: "Clean silhouettes, considered fabrics, and comfort for every day.",
    showcaseKicker2: "QUICK SHOPPING",
    showcaseTitle2: "Order without signing up.",
    showcaseDescription2: "Choose an outfit you like — we’ll call to confirm all the details.",
    showcaseKicker3: "DELIVERY",
    showcaseTitle3: "Postal delivery across Uzbekistan.",
    showcaseDescription3: "Fast, reliable delivery to Tashkent and every region.",
    showcaseKicker4: "DIRECT CONTACT",
    showcaseTitle4: "Questions? Give us a call.",
    showcaseDescription4: "Speak directly with the seller: +998 93 115-03-89",
    showcaseFooter: "STUDIO COLLECTION · UZBEKISTAN", serviceStripLabel: "SHARKLOOM services",
    serviceQuality: "Carefully selected quality fabrics",
    serviceConfirmation: "Quick confirmation by phone",
    serviceDelivery: "Postal delivery across Uzbekistan", catalogEyebrow: "Our selection",
    catalogTitle: "Collection", searchPlaceholder: "Search clothing...", searchLabel: "Search products",
    categoryLabel: "Product categories", categoryAll: "All", categoryMen: "Men", categoryWomen: "Women",
    categoryShoes: "Shoes", categoryAccessories: "Accessories",
    footerNote: "SHARKLOOM. Payment and delivery are confirmed by phone; postal delivery is available to remote regions.",
    socialLabel: "SHARKLOOM contacts and social media",
    ownerPhoneLabel: "SHARKLOOM phone: +998 93 115-03-89", cart: "Cart", order: "Order",
    checkoutTitle: "Checkout", yourSelection: "Your selection", orderReceived: "Your order is confirmed!",
    callSoon: "We'll call you shortly.", continueShopping: "Continue shopping",
    deliveryInfo: "Delivery: from 30,000 UZS (postal delivery varies by region)",
    paymentInfo: "Payment: agreed in advance", operatorInfo: "Our operator will contact you to confirm.",
    contactForQuestions: "Questions? Call: +998 93 115-03-89",
    aboutProduct: "About this product", chooseSize: "Choose a size", productSize: "Product size",
    fullName: "Full name", phone: "Phone number", namePlaceholder: "Your full name",
    placeOrder: "Place order", close: "Close", productCount: "{} products",
    loadMore: "Load more ({} remaining)",
    searchEmpty: "No products match your search.", catalogEmpty: "No products yet. A new collection is coming soon.",
    quickOrder: "Quick order", addToCart: "Add to cart", inCart: "In cart ✓",
    saved: "Remove from wishlist", save: "Add to wishlist", cartAdded: "Product added to cart.",
    cartEmpty: "Your cart is empty. Add something you like.", remove: "Remove",
    selectSize: "Choose a size", standardSize: "Size: Standard", stock: "In stock",
    share: "↗ Share",
    discount: "{}% off", seasonWinter: "❄ Winter collection", seasonSpring: "🌸 Spring collection",
    seasonSummer: "☀️ Summer collection", seasonAutumn: "🍂 Autumn collection",
    lightMode: "Switch to light mode", darkMode: "Switch to dark mode",
    incompleteOrder: "Enter your name, full phone number, and a size for every product.",
    checkOrder: "Check your name, full phone number, and sizes.", sendingOrder: "Sending your order…",
    orderSendFailed: "The order could not be sent.", orderSuccess: "Order received! We'll call you shortly.",
    serviceUnavailable: "The order service is currently unavailable.", sendOrder: "Submit order",
    checkoutInfo: "Place your order and we'll call soon to confirm payment and delivery."
  },
  tr: {
    pageTitle: "SHARKLOOM — seçkin giyim", cartOpen: "Sepeti aç",
    navNote: "Sizin için seçilen tarz", heroTitle: "Kendi tarzınızı yaratın.",
    heroDescription: "Her gün için şık ve rahat seçimler. Sipariş verin, detayları onaylamak için sizi arayalım.",
    heroTag: "● Hızlı sipariş · Telefonla onay", showcaseLabel: "SHARKLOOM koleksiyonu",
    showcaseSlidesLabel: "Slayt seçin", showcaseGoToSlide: "{}. slayta git",
    showcaseKicker1: "ÖZENLE SEÇİLMİŞ KOLEKSİYON",
    showcaseTitle1: "Günlük tarz. Yeni bir görünüm.",
    showcaseDescription1: "Sade silüetler, özenle seçilmiş kumaşlar ve her gün için konfor.",
    showcaseKicker2: "HIZLI ALIŞVERİŞ",
    showcaseTitle2: "Kayıt olmadan sipariş verin.",
    showcaseDescription2: "Beğendiğiniz kıyafeti seçin — sizi arayıp tüm detayları netleştirelim.",
    showcaseKicker3: "TESLİMAT",
    showcaseTitle3: "Özbekistan’ın her yerine posta.",
    showcaseDescription3: "Taşkent ve tüm bölgelere hızlı ve güvenilir teslimat.",
    showcaseKicker4: "DOĞRUDAN İLETİŞİM",
    showcaseTitle4: "Sorunuz mu var? Bizi arayın.",
    showcaseDescription4: "Satıcıyla doğrudan iletişim kurun: +998 93 115-03-89",
    showcaseFooter: "STUDIO COLLECTION · UZBEKISTAN", serviceStripLabel: "SHARKLOOM hizmetleri",
    serviceQuality: "Özenle seçilmiş kaliteli kumaşlar",
    serviceConfirmation: "Telefonla hızlı onay",
    serviceDelivery: "Özbekistan genelinde posta teslimatı", catalogEyebrow: "Seçtiklerimiz",
    catalogTitle: "Koleksiyon", searchPlaceholder: "Ürün adı...", searchLabel: "Ürün ara",
    categoryLabel: "Ürün kategorileri", categoryAll: "Tümü", categoryMen: "Erkek",
    categoryWomen: "Kadın", categoryShoes: "Ayakkabı", categoryAccessories: "Aksesuarlar",
    footerNote: "SHARKLOOM. Ödeme ve teslimat telefonla onaylanır; uzak bölgelere posta gönderimi yapılır.",
    socialLabel: "SHARKLOOM iletişim ve sosyal medya",
    ownerPhoneLabel: "SHARKLOOM telefon: +998 93 115-03-89", cart: "Sepet", order: "Sipariş",
    checkoutTitle: "Siparişi tamamla", yourSelection: "Seçiminiz", orderReceived: "Siparişiniz alındı!",
    callSoon: "Kısa süre içinde sizi arayacağız.", continueShopping: "Alışverişe devam et",
    deliveryInfo: "Teslimat: 30.000 UZS'den (bölgeye göre posta ile)",
    paymentInfo: "Ödeme: Önceden kararlaştırılır", operatorInfo: "Onay için operatörümüz sizinle iletişime geçecek.",
    contactForQuestions: "Sorularınız için: +998 93 115-03-89",
    aboutProduct: "Ürün hakkında", chooseSize: "Beden seçin", productSize: "Ürün bedeni",
    fullName: "Ad Soyad", phone: "Telefon numarası", namePlaceholder: "Adınız ve soyadınız",
    placeOrder: "Sipariş ver", close: "Kapat", productCount: "{} ürün",
    loadMore: "Daha fazla göster ({} kaldı)",
    searchEmpty: "Aramanızla eşleşen ürün bulunamadı.", catalogEmpty: "Henüz ürün yok. Yeni koleksiyon yakında.",
    quickOrder: "Hızlı sipariş", addToCart: "Sepete ekle", inCart: "Sepette ✓",
    saved: "Favorilerden çıkar", save: "Favorilere ekle", cartAdded: "Ürün sepete eklendi.",
    cartEmpty: "Sepetiniz boş. Beğendiğiniz ürünleri ekleyin.", remove: "Kaldır",
    selectSize: "Beden seçin", standardSize: "Beden: Standart", stock: "Stokta",
    share: "↗ Paylaş",
    discount: "%{} indirim", seasonWinter: "❄ Kış koleksiyonu", seasonSpring: "🌸 İlkbahar koleksiyonu",
    seasonSummer: "☀️ Yaz koleksiyonu", seasonAutumn: "🍂 Sonbahar koleksiyonu",
    lightMode: "Aydınlık temaya geç", darkMode: "Koyu temaya geç",
    incompleteOrder: "Adınızı, tam telefon numaranızı ve her ürün için bedeni girin.",
    checkOrder: "Adınızı, tam telefon numaranızı ve bedenleri kontrol edin.", sendingOrder: "Sipariş gönderiliyor…",
    orderSendFailed: "Sipariş gönderilemedi.", orderSuccess: "Siparişiniz alındı! Kısa süre içinde sizi arayacağız.",
    serviceUnavailable: "Sipariş hizmeti şu anda kullanılamıyor.", sendOrder: "Siparişi gönder",
    checkoutInfo: "Siparişinizi bırakın, ödeme ve teslimat detaylarını onaylamak için sizi arayalım."
  }
};

function t(key) {
  const dictionary = translations[currentLanguage] || translations.uz;
  return dictionary[key] || translations.uz[key] || key;
}

function translateCategory(category) {
  const keys = {
    "Erkaklar": "categoryMen",
    "Ayollar": "categoryWomen",
    "Poyabzal": "categoryShoes",
    "Aksessuarlar": "categoryAccessories"
  };
  return keys[category] ? t(keys[category]) : category;
}

function playShowcaseAnimation(element, className) {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
}

function renderShowcaseSlide(index) {
  activeShowcaseSlide = (index + 4) % 4;
  const slideNumber = activeShowcaseSlide + 1;
  document.getElementById("showcaseKicker").textContent = t("showcaseKicker" + slideNumber);
  document.getElementById("showcaseTitle").textContent = t("showcaseTitle" + slideNumber);
  document.getElementById("showcaseDescription").textContent = t("showcaseDescription" + slideNumber);
  document.getElementById("showcaseNumber").textContent =
    String(slideNumber).padStart(2, "0") + " / 04";

  const copy = document.getElementById("showcaseCopy");
  playShowcaseAnimation(copy, "is-entering");
  playShowcaseAnimation(document.getElementById("showcaseNumber"), "is-entering");

  const buttons = document.querySelectorAll(".showcase-progress-button");
  buttons.forEach(function (button, buttonIndex) {
    button.classList.remove("active");
    button.setAttribute("aria-pressed", String(buttonIndex === activeShowcaseSlide));
    button.setAttribute("aria-label", t("showcaseGoToSlide").replace("{}", String(buttonIndex + 1)));
  });
  const activeButton = buttons[activeShowcaseSlide];
  void activeButton.offsetWidth;
  activeButton.classList.add("active");
}

function restartShowcaseProgress() {
  const activeButton = document.querySelector(".showcase-progress-button.active");
  if (!activeButton) return;
  activeButton.classList.remove("active");
  void activeButton.offsetWidth;
  activeButton.classList.add("active");
}

function scheduleShowcaseRotation() {
  window.clearTimeout(showcaseRotationTimer);
  if (showcasePaused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  showcaseRotationTimer = window.setTimeout(function () {
    renderShowcaseSlide(activeShowcaseSlide + 1);
    scheduleShowcaseRotation();
  }, SHOWCASE_INTERVAL);
}

const showcaseCard = document.querySelector(".hero-glass-card");
showcaseCard.addEventListener("pointerenter", function () {
  showcasePaused = true;
  window.clearTimeout(showcaseRotationTimer);
});
showcaseCard.addEventListener("pointerleave", function () {
  showcasePaused = false;
  restartShowcaseProgress();
  scheduleShowcaseRotation();
});
showcaseCard.addEventListener("focusin", function () {
  showcasePaused = true;
  window.clearTimeout(showcaseRotationTimer);
});
showcaseCard.addEventListener("focusout", function (event) {
  if (!showcaseCard.contains(event.relatedTarget)) {
    showcasePaused = false;
    restartShowcaseProgress();
    scheduleShowcaseRotation();
  }
});
document.querySelectorAll(".showcase-progress-button").forEach(function (button) {
  button.addEventListener("click", function () {
    renderShowcaseSlide(Number(button.dataset.slide));
    scheduleShowcaseRotation();
  });
});

function applyTranslations() {
  document.documentElement.lang = currentLanguage === "en" ? "en" : currentLanguage;
  document.title = t("pageTitle");
  document.querySelectorAll("[data-i18n]").forEach(function (element) {
    const key = element.dataset.i18n;
    element.textContent = t(key);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(function (element) {
    element.placeholder = t(element.dataset.i18nPlaceholder);
  });
  document.querySelectorAll("[data-i18n-aria-label]").forEach(function (element) {
    element.setAttribute("aria-label", t(element.dataset.i18nAriaLabel));
  });
  renderShowcaseSlide(activeShowcaseSlide);
  if (seasonBadge && seasonBadge.dataset.seasonKey) {
    seasonBadge.textContent = t(seasonBadge.dataset.seasonKey) + " · " + new Date().getFullYear();
  }
  renderProducts();
  renderCart();
}

function initializePreferences() {
  try {
    const storedLanguage = localStorage.getItem("sharkloom-language");
    if (storedLanguage && translations[storedLanguage]) currentLanguage = storedLanguage;
    const storedTheme = localStorage.getItem("sharkloom-theme");
    const theme = storedTheme === "dark" ? "dark" : "light";
    document.body.dataset.theme = theme;
    const savedWishlist = JSON.parse(localStorage.getItem("sharkloom-wishlist") || "[]");
    if (Array.isArray(savedWishlist)) wishlistIds = new Set(savedWishlist.map(String));
    document.getElementById("languageSelect").value = currentLanguage;
  } catch (error) {
    console.error("Could not load storefront preferences:", error);
  }
  applyTranslations();
  updateThemeToggle();
}

function updateThemeToggle() {
  const button = document.getElementById("themeToggle");
  if (!button) return;
  const dark = document.body.dataset.theme === "dark";
  button.textContent = dark ? "☀️" : "🌙";
  button.setAttribute("aria-label", t(dark ? "lightMode" : "darkMode"));
  button.title = t(dark ? "lightMode" : "darkMode");
}

function toggleWishlist(productId) {
  const id = String(productId);
  if (wishlistIds.has(id)) wishlistIds.delete(id);
  else wishlistIds.add(id);
  try {
    localStorage.setItem("sharkloom-wishlist", JSON.stringify(Array.from(wishlistIds)));
  } catch (error) {
    console.error("Could not save wishlist:", error);
    showToast("Sevimlilarni saqlab bo‘lmadi.", "error");
  }
  renderProducts();
}

document.getElementById("languageSelect").addEventListener("change", function (event) {
  currentLanguage = event.target.value;
  try {
    localStorage.setItem("sharkloom-language", currentLanguage);
  } catch (error) {
    console.error("Could not save language preference:", error);
  }
  applyTranslations();
});

document.getElementById("themeToggle").addEventListener("click", function () {
  const theme = document.body.dataset.theme === "dark" ? "light" : "dark";
  document.body.dataset.theme = theme;
  updateThemeToggle();
  try {
    localStorage.setItem("sharkloom-theme", theme);
  } catch (error) {
    console.error("Could not save theme preference:", error);
  }
});

document.getElementById("year").textContent = new Date().getFullYear();

function applySeasonalTheme(date) {
  const month = date.getMonth();
  const day = date.getDate();
  let season;
  let label;
  let particle;

  if ((month === 10 && day >= 25) || month === 11 || month === 0 || month === 1) {
    season = "winter";
    label = "seasonWinter";
    particle = "❄";
  } else if (month >= 2 && month <= 4) {
    season = "spring";
    label = "seasonSpring";
    particle = "🌸";
  } else if (month >= 5 && month <= 7) {
    season = "summer";
    label = "seasonSummer";
    particle = "";
  } else if (month >= 8 && (month <= 9 || (month === 10 && day <= 24))) {
    season = "autumn";
    label = "seasonAutumn";
    particle = "🍂";
  }

  document.body.dataset.season = season;
  seasonBadge.dataset.seasonKey = label;
  seasonBadge.textContent = t(label) + " · " + date.getFullYear();
  seasonParticles.replaceChildren();

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const isMobile = window.matchMedia("(max-width: 620px)").matches;
  const count = isMobile ? 8 : 16;
  for (let index = 0; index < count; index += 1) {
    const element = document.createElement("span");
    const isSummer = season === "summer";
    element.className = "season-particle" + (isSummer ? " sun-mote" : "");
    element.textContent = particle;
    element.style.setProperty("--particle-left", (Math.random() * 100).toFixed(2) + "%");
    element.style.setProperty("--particle-size", isSummer
      ? (4 + Math.random() * 7).toFixed(1) + "px"
      : (12 + Math.random() * 11).toFixed(1) + "px");
    element.style.setProperty("--particle-duration", (10 + Math.random() * 12).toFixed(1) + "s");
    element.style.setProperty("--particle-delay", (-Math.random() * 20).toFixed(1) + "s");
    element.style.setProperty("--particle-drift", ((Math.random() - 0.5) * 100).toFixed(0) + "px");
    element.style.setProperty("--particle-spin", ((Math.random() - 0.5) * 420).toFixed(0) + "deg");
    if (isSummer) element.style.setProperty("--particle-top", (8 + Math.random() * 78).toFixed(1) + "%");
    seasonParticles.append(element);
  }
}

applySeasonalTheme(new Date());
initializePreferences();
scheduleShowcaseRotation();

function setNotice(element, message, kind) {
  element.textContent = message || "";
  element.className = "notice" + (kind ? " " + kind : "");
}

function showToast(message, kind) {
  const toast = document.createElement("div");
  toast.className = "toast" + (kind === "error" ? " error" : "");
  toast.setAttribute("role", kind === "error" ? "alert" : "status");
  toast.textContent = message;
  toastRegion.append(toast);
  requestAnimationFrame(function () { toast.classList.add("visible"); });
  window.setTimeout(function () {
    toast.classList.remove("visible");
    window.setTimeout(function () { toast.remove(); }, 240);
  }, 3600);
}

async function getErrorMessage(error, fallback) {
  const context = error && error.context;
  if (context && typeof context.clone === "function") {
    try {
      const responseText = await context.clone().text();
      if (responseText) {
        try {
          const responseBody = JSON.parse(responseText);
          if (responseBody && typeof responseBody.error === "string") return responseBody.error;
          if (responseBody && typeof responseBody.message === "string") return responseBody.message;
        } catch (parseError) {
          if (parseError instanceof SyntaxError) return responseText;
          throw parseError;
        }
      }
    } catch (readError) {
      console.error("Could not read the error response:", readError);
    }
  }
  return error && typeof error.message === "string" && error.message
    ? error.message
    : fallback;
}

function formatPrice(price) {
  return new Intl.NumberFormat("uz-UZ").format(Number(price)) + " so‘m";
}

function closeOverlay(overlay) {
  if (overlay.id === "productDetailOverlay") detailProduct = null;
  overlay.classList.remove("open");
  overlay.style.zIndex = "";
  if (!document.querySelector(".overlay.open")) document.body.classList.remove("modal-open");
}

function openOverlay(overlay) {
  overlay.style.zIndex = "60";
  overlay.classList.add("open");
  document.body.classList.add("modal-open");
}

function isAdminUser(user) {
  return Boolean(
    user &&
    typeof user.email === "string" &&
    user.email.trim().toLowerCase() === ADMIN_EMAIL
  );
}

function setAdminState(user) {
  isAdmin = isAdminUser(user);
  adminLoginForm.hidden = isAdmin;
  adminManagement.hidden = !isAdmin;
  renderProducts();
  if (isAdmin) renderAdminList();
}

document.querySelectorAll("[data-close]").forEach(function (button) {
  button.addEventListener("click", function () {
    closeOverlay(document.getElementById(button.dataset.close));
  });
});

document.getElementById("brandHome").addEventListener("click", function (event) {
  event.preventDefault();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

document.querySelectorAll(".overlay").forEach(function (overlay) {
  overlay.addEventListener("click", function (event) {
    if (event.target === overlay) closeOverlay(overlay);
  });
});

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") document.querySelectorAll(".overlay.open").forEach(closeOverlay);
});

function normalizeSizes(sizes) {
  let values = Array.isArray(sizes) ? sizes : [];
  if (typeof sizes === "string") {
    try {
      const parsed = JSON.parse(sizes);
      values = Array.isArray(parsed) ? parsed : sizes.split(",");
    } catch {
      values = sizes.split(",");
    }
  }
  return values.flatMap(function (size) {
    let value = String(size).trim();
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.map(function (item) {
        return String(item).trim().replace(/^["']+|["']+$/g, "").trim();
      }).filter(Boolean);
    } catch {
      // Plain text sizes are expected when the stored value is not JSON.
    }
    return value.replace(/^["']+|["']+$/g, "").trim();
  }).filter(Boolean);
}

function normalizeProduct(row) {
  const imageUrls = Array.isArray(row.images)
    ? row.images.filter(function (url) { return typeof url === "string" && url.trim(); })
    : Array.isArray(row.image_urls)
      ? row.image_urls.filter(function (url) { return typeof url === "string" && url.trim(); })
    : [];
  const primaryImage = row.image_url || imageUrls[0] || "";
  const images = Array.from(new Set([primaryImage].concat(imageUrls).filter(Boolean))).slice(0, 4);
  return {
    id: row.id,
    name: row.name || "",
    category: row.category || "",
    price: Number(row.price),
    oldPrice: Number(row.old_price) > Number(row.price) ? Number(row.old_price) : null,
    sizes: normalizeSizes(row.sizes),
    description: row.description || "",
    imageUrl: primaryImage,
    image_url: primaryImage,
    images: images,
    imageUrls: images,
    createdAt: row.created_at
  };
}

function visibleProducts() {
  const query = searchInput.value.trim().toLocaleLowerCase("uz");
  return allProducts.filter(function (product) {
    const categoryMatches = activeCategory === "Barchasi" || product.category === activeCategory;
    const searchableText = [product.name, product.description, product.category]
      .map(function (value) { return String(value || ""); })
      .join(" ")
      .toLocaleLowerCase("uz");
    const searchMatches = !query || query.split(/\s+/).every(function (term) {
      return searchableText.includes(term);
    });
    return categoryMatches && searchMatches;
  });
}

function renderProducts(append) {
  const list = visibleProducts();
  const productsToRender = list.slice(0, visibleCount);
  const startIndex = append ? Math.min(visibleCount - PRODUCTS_PER_PAGE, list.length) : 0;
  if (!append) productRoot.replaceChildren();
  productRoot.setAttribute("aria-busy", "false");
  resultCount.textContent = t("productCount").replace("{}", String(list.length));
  const remainingCount = Math.max(0, list.length - productsToRender.length);
  loadMoreButton.hidden = remainingCount === 0;
  loadMoreButton.parentElement.hidden = remainingCount === 0;
  loadMoreButton.textContent = t("loadMore").replace("{}", String(remainingCount));
  if (!list.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = allProducts.length
      ? t("searchEmpty")
      : t("catalogEmpty");
    productRoot.append(empty);
    return;
  }
  productsToRender.slice(startIndex).forEach(function (product) {
    const card = document.createElement("article");
    card.className = "card product-card";
    card.addEventListener("click", function (event) {
      if (event.target.closest("button, a, input, select, textarea")) return;
      openProductDetail(product);
    });

    const imageWrap = document.createElement("div");
    imageWrap.className = "image-wrap";
    const image = document.createElement("img");
    image.className = "product-image" + (product.imageUrl ? "" : " missing");
    image.alt = product.name || "Kiyim rasmi";
    image.loading = "lazy";
    image.decoding = "async";
    if (product.imageUrl) {
      image.src = product.imageUrl;
      image.addEventListener("error", function () {
        image.removeAttribute("src");
        image.classList.add("missing");
        image.alt = "Rasm mavjud emas";
      }, { once: true });
    }
    imageWrap.append(image);

    const detailTrigger = document.createElement("button");
    detailTrigger.type = "button";
    detailTrigger.className = "image-detail-trigger";
    detailTrigger.setAttribute("aria-label", product.name + " — tafsilotlarni ko‘rish");
    detailTrigger.addEventListener("click", function () { openProductDetail(product); });
    imageWrap.append(detailTrigger);

    const wishlistButton = document.createElement("button");
    wishlistButton.type = "button";
    wishlistButton.className = "wishlist-button";
    wishlistButton.textContent = wishlistIds.has(String(product.id)) ? "♥" : "♡";
    wishlistButton.setAttribute("aria-pressed", String(wishlistIds.has(String(product.id))));
    wishlistButton.setAttribute("aria-label", t(wishlistIds.has(String(product.id)) ? "saved" : "save"));
    wishlistButton.addEventListener("click", function () { toggleWishlist(product.id); });
    imageWrap.append(wishlistButton);

    if (product.oldPrice) {
      const discount = Math.round((1 - product.price / product.oldPrice) * 100);
      if (discount > 0) {
        const badge = document.createElement("span");
        badge.className = "discount-badge";
        badge.textContent = t("discount").replace("{}", String(discount));
        imageWrap.append(badge);
      }
    }

    if (isAdmin) {
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "delete-card";
      deleteButton.textContent = "O‘chirish";
      deleteButton.addEventListener("click", function () { requestProductDelete(product.id); });
      imageWrap.append(deleteButton);
    }

    const info = document.createElement("div");
    info.className = "card-info";
    const name = document.createElement("h3");
    name.className = "product-name";
    const nameTrigger = document.createElement("button");
    nameTrigger.type = "button";
    nameTrigger.className = "product-name-trigger";
    nameTrigger.textContent = product.name;
    nameTrigger.addEventListener("click", function () { openProductDetail(product); });
    name.append(nameTrigger);
    const description = document.createElement("p");
    description.className = "product-description";
    description.textContent = product.description;
    const meta = document.createElement("div");
    meta.className = "product-meta";
    const category = document.createElement("span");
    category.className = "category-pill";
    category.textContent = translateCategory(product.category);
    const price = document.createElement("span");
    price.className = "product-price";
    const currentPrice = document.createElement("span");
    currentPrice.textContent = formatPrice(product.price);
    price.append(currentPrice);
    if (product.oldPrice) {
      const oldPrice = document.createElement("del");
      oldPrice.textContent = formatPrice(product.oldPrice);
      price.append(oldPrice);
    }
    meta.append(category, price);

    const buy = document.createElement("button");
    buy.type = "button";
    buy.className = "buy";
    buy.textContent = t("quickOrder");
    buy.addEventListener("click", function () { openProductDetail(product); });

    const addToCart = document.createElement("button");
    addToCart.type = "button";
    addToCart.className = "add-to-cart";
    const alreadyAdded = cartProducts.some(function (item) { return item.id === product.id; });
    addToCart.textContent = alreadyAdded ? t("inCart") : t("addToCart");
    addToCart.disabled = alreadyAdded;
    addToCart.addEventListener("click", function () { addToCartProduct(product); });

    const actions = document.createElement("div");
    actions.className = "card-actions";
    actions.append(buy, addToCart);
    info.append(name);
    if (product.description) info.append(description);
    info.append(meta, actions);
    card.append(imageWrap, info);
    productRoot.append(card);
  });
}

function updateCartCount() {
  document.getElementById("cartCount").textContent = cartProducts.length;
}

function addToCartProduct(product) {
  if (cartProducts.some(function (item) { return item.id === product.id; })) return;
  cartProducts.push(product);
  updateCartCount();
  renderProducts();
  showToast(t("cartAdded"));
}

function renderCart() {
  const list = document.getElementById("cartItems");
  list.replaceChildren();
  document.getElementById("checkoutCart").disabled = cartProducts.length === 0;
  if (!cartProducts.length) {
    const empty = document.createElement("p");
    empty.className = "notice";
    empty.textContent = t("cartEmpty");
    list.append(empty);
  }

  cartProducts.forEach(function (product) {
    const row = document.createElement("div");
    row.className = "cart-row";
    const image = document.createElement("img");
    image.alt = product.name;
    image.loading = "lazy";
    image.decoding = "async";
    if (product.imageUrl) image.src = product.imageUrl;
    const info = document.createElement("div");
    const name = document.createElement("div");
    name.className = "cart-row-name";
    name.textContent = product.name;
    const price = document.createElement("div");
    price.className = "cart-row-price";
    price.textContent = formatPrice(product.price);
    info.append(name, price);

    const remove = document.createElement("button");
    remove.className = "cart-remove";
    remove.type = "button";
    remove.textContent = t("remove");
    remove.addEventListener("click", function () {
      cartProducts = cartProducts.filter(function (item) { return item.id !== product.id; });
      updateCartCount();
      renderCart();
      renderProducts();
    });
    row.append(image, info, remove);
    list.append(row);
  });

  const total = cartProducts.reduce(function (sum, product) { return sum + product.price; }, 0);
  document.getElementById("cartTotal").textContent = formatPrice(total);
}

function openCheckout(items, initialSizes) {
  checkoutProducts = items.map(function (product) { return { product: product, size: "" }; });
  const list = document.getElementById("checkoutItems");
  list.replaceChildren();

  checkoutProducts.forEach(function (entry, index) {
    const product = entry.product;
    const row = document.createElement("div");
    row.className = "checkout-line";
    const image = document.createElement("img");
    image.alt = product.name;
    image.loading = "lazy";
    image.decoding = "async";
    if (product.imageUrl) image.src = product.imageUrl;

    const info = document.createElement("div");
    const name = document.createElement("div");
    name.className = "checkout-line-name";
    name.textContent = product.name;
    const price = document.createElement("div");
    price.className = "checkout-line-price";
    price.textContent = formatPrice(product.price);
    const sizeLabel = document.createElement("div");
    sizeLabel.className = "checkout-size-label";
    sizeLabel.textContent = t("selectSize");
    const sizes = document.createElement("div");
    sizes.className = "checkout-sizes";
    sizes.setAttribute("role", "group");
    sizes.setAttribute("aria-label", product.name + " razmeri");

    const availableSizes = normalizeSizes(product.sizes);
    const hasSelectableSizes = availableSizes.length > 0 &&
      !(availableSizes.length === 1 && availableSizes[0].toLocaleLowerCase("uz") === "standart");
    if (!hasSelectableSizes) {
      entry.size = "Standart";
      sizeLabel.textContent = t("standardSize");
      sizes.hidden = true;
    } else {
      sizeLabel.textContent = t("selectSize");
      availableSizes.forEach(function (size, sizeIndex) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "size-choice";
        button.textContent = size;
        const preferredSize = initialSizes && initialSizes[index];
        const selected = preferredSize
          ? size === preferredSize
          : sizeIndex === 0;
        button.setAttribute("aria-pressed", String(selected));
        if (selected) {
          button.classList.add("selected");
          entry.size = size;
        }
        button.addEventListener("click", function () {
          sizes.querySelectorAll(".size-choice").forEach(function (choice) {
            choice.classList.remove("selected");
            choice.setAttribute("aria-pressed", "false");
          });
          button.classList.add("selected");
          button.setAttribute("aria-pressed", "true");
          checkoutProducts[index].size = size;
        });
        sizes.append(button);
      });
    }
    info.append(name, price, sizeLabel, sizes);
    row.append(image, info);
    list.append(row);
  });

  const total = checkoutProducts.reduce(function (sum, entry) { return sum + entry.product.price; }, 0);
  document.getElementById("checkoutTotal").textContent = formatPrice(total);
  orderForm.reset();
  setNotice(orderNotice, "", "");
  closeOverlay(document.getElementById("cartOverlay"));
  closeOverlay(document.getElementById("productDetailOverlay"));
  openOverlay(document.getElementById("orderOverlay"));
}

function openProductDetail(product) {
  detailProduct = product;
  const image = document.getElementById("productDetailImage");
  image.alt = product.name || "Kiyim rasmi";
  image.removeAttribute("src");
  image.hidden = false;
  image.onerror = function () {
    image.removeAttribute("src");
    image.hidden = true;
  };
  const photoList = (Array.isArray(product.images) && product.images.length > 0)
    ? product.images
    : (product.image_url ? [product.image_url] : []);
  image.hidden = photoList.length === 0;
  if (photoList.length >= 1) image.src = photoList[0];
  const gallery = document.querySelector(".detail-gallery");
  gallery.classList.toggle("has-thumbnails", photoList.length > 1);
  const thumbnails = document.getElementById("productDetailThumbnails");
  thumbnails.replaceChildren();
  thumbnails.hidden = photoList.length <= 1;
  photoList.forEach(function (url, index) {
    const thumbnail = document.createElement("button");
    thumbnail.type = "button";
    thumbnail.className = "product-detail-thumbnail" + (index === 0 ? " selected" : "");
    thumbnail.setAttribute("aria-label", product.name + " — " + (index + 1));
    thumbnail.setAttribute("aria-pressed", String(index === 0));
    const thumbnailImage = document.createElement("img");
    thumbnailImage.src = url;
    thumbnailImage.alt = "";
    thumbnailImage.loading = "lazy";
    thumbnailImage.addEventListener("error", function () {
      thumbnail.remove();
    }, { once: true });
    thumbnail.append(thumbnailImage);
    thumbnail.addEventListener("click", function () {
      image.src = url;
      thumbnails.querySelectorAll(".product-detail-thumbnail").forEach(function (item) {
        item.classList.remove("selected");
        item.setAttribute("aria-pressed", "false");
      });
      thumbnail.classList.add("selected");
      thumbnail.setAttribute("aria-pressed", "true");
    });
    thumbnails.append(thumbnail);
  });
  document.getElementById("productDetailCategory").textContent = translateCategory(product.category);
  document.getElementById("productDetailTitle").textContent = product.name;
  const detailPrice = document.getElementById("productDetailPrice");
  detailPrice.replaceChildren();
  const currentPrice = document.createElement("span");
  currentPrice.textContent = formatPrice(product.price);
  detailPrice.append(currentPrice);
  if (product.oldPrice) {
    const oldPrice = document.createElement("del");
    oldPrice.textContent = formatPrice(product.oldPrice);
    detailPrice.append(oldPrice);
  }
  document.getElementById("productDetailDescription").textContent =
    product.description || " ";
  document.getElementById("detailCustomerName").value = "";
  document.getElementById("detailCustomerPhone").value = "";
  setNotice(document.getElementById("detailOrderNotice"), "", "");

  const sizesRoot = document.getElementById("productDetailSizes");
  sizesRoot.replaceChildren();
  const availableSizes = normalizeSizes(product.sizes);
  const hasSelectableSizes = availableSizes.length > 0 &&
    !(availableSizes.length === 1 && availableSizes[0].toLocaleLowerCase("uz") === "standart");
  selectedDetailSize = hasSelectableSizes ? availableSizes[0] : "Standart";
  const sizeOptions = hasSelectableSizes ? availableSizes : ["Standart"];
  sizeOptions.forEach(function (size, index) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "product-detail-size" + (index === 0 ? " selected" : "");
    button.textContent = size;
    button.setAttribute("aria-pressed", String(index === 0));
    if (!hasSelectableSizes) button.disabled = true;
    button.addEventListener("click", function () {
      sizesRoot.querySelectorAll(".product-detail-size").forEach(function (option) {
        option.classList.remove("selected");
        option.setAttribute("aria-pressed", "false");
      });
      button.classList.add("selected");
      button.setAttribute("aria-pressed", "true");
      selectedDetailSize = size;
    });
    sizesRoot.append(button);
  });
  openOverlay(document.getElementById("productDetailOverlay"));
}

function openSharedProduct() {
  if (!window.location.hash.startsWith("#product=")) return;
  const rawId = window.location.hash.slice("#product=".length);
  let productId = rawId;
  try {
    productId = decodeURIComponent(rawId);
  } catch (error) {
    productId = rawId;
  }
  const product = allProducts.find(function (item) {
    return String(item.id) === String(productId);
  });
  if (product) openProductDetail(product);
}

window.addEventListener("hashchange", openSharedProduct);

function shareProductDetail() {
  if (!detailProduct) return;
  const shareUrl = new URL(window.location.href);
  shareUrl.hash = "product=" + encodeURIComponent(String(detailProduct.id));
  const shareData = { title: detailProduct.name, url: shareUrl.toString() };
  if (navigator.share) {
    navigator.share(shareData).catch(function (error) {
      if (error && error.name !== "AbortError") showToast(error.message, "error");
    });
    return;
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(shareData.url).then(function () {
      showToast("Mahsulot havolasi nusxalandi.");
    }).catch(function (error) {
      showToast(error.message || "Havolani nusxalab bo‘lmadi.", "error");
    });
  } else {
    showToast("Ulashish bu brauzerda qo‘llab-quvvatlanmaydi.", "error");
  }
}

document.getElementById("productDetailOrderForm").addEventListener("submit", function (event) {
  event.preventDefault();
  if (!detailProduct) return;
  const formData = new FormData(event.currentTarget);
  const name = String(formData.get("name") || "").trim();
  const phone = document.getElementById("detailCustomerPhone").value;
  submitOrderRequest(name, phone, [{ product: detailProduct, size: selectedDetailSize }],
    event.currentTarget.querySelector('button[type="submit"]'),
    document.getElementById("detailOrderNotice"), false);
});
document.getElementById("productDetailShare").addEventListener("click", shareProductDetail);

document.getElementById("cartOpen").addEventListener("click", function () {
  renderCart();
  openOverlay(document.getElementById("cartOverlay"));
});

document.getElementById("checkoutCart").addEventListener("click", function () {
  if (cartProducts.length) openCheckout(cartProducts.slice());
});

function formatPhoneInput(event) {
  let digits = event.target.value.replace(/\D/g, "");
  if (digits.startsWith("998")) digits = digits.slice(3);
  digits = digits.slice(0, 9);
  let formatted = "+998";
  if (digits.length) formatted += " " + digits.slice(0, 2);
  if (digits.length > 2) formatted += " " + digits.slice(2, 5);
  if (digits.length > 5) formatted += "-" + digits.slice(5, 7);
  if (digits.length > 7) formatted += "-" + digits.slice(7, 9);
  event.target.value = formatted;
}
document.getElementById("customerPhone").addEventListener("input", formatPhoneInput);
document.getElementById("detailCustomerPhone").addEventListener("input", formatPhoneInput);

document.getElementById("filters").addEventListener("click", function (event) {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  visibleCount = PRODUCTS_PER_PAGE;
  document.querySelectorAll(".filter").forEach(function (filter) {
    filter.classList.toggle("active", filter === button);
  });
  renderProducts();
});

searchInput.addEventListener("input", function () {
  visibleCount = PRODUCTS_PER_PAGE;
  renderProducts();
});

loadMoreButton.addEventListener("click", function () {
  visibleCount += PRODUCTS_PER_PAGE;
  renderProducts(true);
});

function showLoadError(message) {
  productRoot.replaceChildren();
  productRoot.setAttribute("aria-busy", "false");
  const error = document.createElement("div");
  error.className = "error-state";
  error.textContent = message;
  productRoot.append(error);
}

function showSkeletons(count) {
  const fragment = document.createDocumentFragment();
  for (let index = 0; index < count; index += 1) {
    const card = document.createElement("div");
    card.className = "skeleton-card";
    card.setAttribute("aria-hidden", "true");
    ["skeleton-image", "skeleton-title", "skeleton-meta", "skeleton-action"].forEach(function (className) {
      const block = document.createElement("div");
      block.className = "skeleton " + className;
      card.append(block);
    });
    fragment.append(card);
  }
  productRoot.replaceChildren(fragment);
  productRoot.setAttribute("aria-busy", "true");
}

async function loadProducts() {
  let { data, error } = await supabaseClient
    .from("products")
    .select("id,name,category,price,old_price,sizes,description,image_url,images,created_at")
    .order("created_at", { ascending: false });
  if (error && error.code === "42703") {
    supportsEnhancedProductFields = false;
    if (!migrationWarningShown) {
      migrationWarningShown = true;
      console.warn("Product gallery/discount fields are not in the database; run supabase-setup.sql to enable them.");
      showToast("Eski katalog ko‘rsatilmoqda. Galereya va chegirmalar uchun supabase-setup.sql ni ishga tushiring.", "error");
    }
    const legacyResult = await supabaseClient
      .from("products")
      .select("id,name,category,price,sizes,description,image_url,created_at")
      .order("created_at", { ascending: false });
    data = legacyResult.data;
    error = legacyResult.error;
  } else if (!error) {
    supportsEnhancedProductFields = true;
  }
  if (error) throw error;

  allProducts = (data || []).map(normalizeProduct);
  const availableIds = new Set(allProducts.map(function (product) { return product.id; }));
  cartProducts = cartProducts.filter(function (product) { return availableIds.has(product.id); });
  updateCartCount();
  renderProducts();
  renderCart();
  if (isAdmin) renderAdminList();
  openSharedProduct();
}

document.getElementById("adminOpen").addEventListener("click", function () {
  if (!supabaseClient) {
    showToast("Avval script.js ichida Supabase sozlamalarini kiriting.", "error");
    return;
  }
  adminLoginForm.hidden = isAdmin;
  adminManagement.hidden = !isAdmin;
  adminLoginForm.reset();
  setNotice(adminNotice, "", "");
  openOverlay(document.getElementById("adminOverlay"));
});

adminLoginForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  if (!supabaseClient) {
    showToast("Supabase hali sozlanmagan.", "error");
    return;
  }

  const submit = adminLoginForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  try {
    const formData = new FormData(adminLoginForm);
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: String(formData.get("email") || "").trim().toLowerCase(),
      password: String(formData.get("password") || "")
    });
    if (error) throw error;

    if (!isAdminUser(data.user)) {
      const { error: signOutError } = await supabaseClient.auth.signOut();
      if (signOutError) throw signOutError;
      showToast("Admin paneli faqat " + ADMIN_EMAIL + " hisobiga ochiq.", "error");
      return;
    }

    setAdminState(data.user);
    adminLoginForm.reset();
    showToast("Admin sifatida tizimga kirdingiz.");
  } catch (error) {
    console.error("Supabase admin sign-in failed:", error);
    const message = await getErrorMessage(error, "Admin tizimiga kirishda xatolik.");
    setNotice(adminNotice, message, "error");
    showToast(message, "error");
  } finally {
    submit.disabled = false;
  }
});

document.getElementById("adminSignOut").addEventListener("click", async function () {
  if (!supabaseClient) return;
  try {
    const { error } = await supabaseClient.auth.signOut();
    if (error) throw error;
    setAdminState(null);
    adminLoginForm.reset();
    closeOverlay(document.getElementById("adminOverlay"));
    showToast("Admin tizimidan chiqdingiz.");
  } catch (error) {
    console.error("Supabase sign-out failed:", error);
    showToast(await getErrorMessage(error, "Tizimdan chiqib bo‘lmadi."), "error");
  }
});

function requestProductDelete(id) {
  if (!isAdmin) return;
  pendingDeleteId = id;
  openOverlay(document.getElementById("deleteConfirmOverlay"));
}

document.getElementById("cancelDelete").addEventListener("click", function () {
  pendingDeleteId = null;
  closeOverlay(document.getElementById("deleteConfirmOverlay"));
});

document.getElementById("confirmDelete").addEventListener("click", async function () {
  const id = pendingDeleteId;
  pendingDeleteId = null;
  closeOverlay(document.getElementById("deleteConfirmOverlay"));
  if (id) await deleteProduct(id);
});

async function deleteProduct(id) {
  if (!isAdmin || !supabaseClient) return;
  try {
    const { error } = await supabaseClient.from("products").delete().eq("id", id);
    if (error) throw error;
    showToast("Mahsulot o‘chirildi.");
  } catch (error) {
    console.error("Supabase product deletion failed:", error);
    showToast(await getErrorMessage(error, "Mahsulotni o‘chirib bo‘lmadi."), "error");
  }
}

function renderAdminList() {
  const list = document.getElementById("adminList");
  list.replaceChildren();
  if (!allProducts.length) {
    const empty = document.createElement("p");
    empty.className = "notice";
    empty.textContent = "Hozircha mahsulot yo‘q.";
    list.append(empty);
    return;
  }

  allProducts.forEach(function (product) {
    const row = document.createElement("div");
    row.className = "admin-row";
    const label = document.createElement("span");
    label.textContent = product.name + " · " + formatPrice(product.price);
    const remove = document.createElement("button");
    remove.className = "delete-button";
    remove.type = "button";
    remove.textContent = "O‘chirish";
    remove.addEventListener("click", function () { requestProductDelete(product.id); });
    row.append(label, remove);
    list.append(row);
  });
}

function resetImageSlotPreviews() {
  document.querySelectorAll(".image-slot input[type='file']").forEach(function (input) {
    input.value = "";
    const preview = input.closest(".image-slot").querySelector(".image-preview");
    const image = preview.querySelector("img");
    if (image.dataset.previewUrl) URL.revokeObjectURL(image.dataset.previewUrl);
    image.removeAttribute("src");
    delete image.dataset.previewUrl;
    image.hidden = true;
    preview.querySelector("span").hidden = false;
  });
}

document.querySelectorAll(".image-slot input[type='file']").forEach(function (input) {
  input.addEventListener("change", function () {
    const preview = input.closest(".image-slot").querySelector(".image-preview");
    const image = preview.querySelector("img");
    const file = input.files && input.files[0];
    if (image.dataset.previewUrl) URL.revokeObjectURL(image.dataset.previewUrl);
    delete image.dataset.previewUrl;
    if (!file) {
      image.removeAttribute("src");
      image.hidden = true;
      preview.querySelector("span").hidden = false;
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    image.dataset.previewUrl = previewUrl;
    image.src = previewUrl;
    image.hidden = false;
    preview.querySelector("span").hidden = true;
  });
});

document.querySelectorAll("[data-clear-image]").forEach(function (button) {
  button.addEventListener("click", function () {
    const input = document.getElementById(button.dataset.clearImage);
    input.value = "";
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
});

adminForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  if (!isAdmin || !supabaseClient) {
    setNotice(adminNotice, "Mahsulot qo‘shish uchun admin sifatida kiring.", "error");
    return;
  }

  const submit = adminForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  setNotice(adminNotice, "Mahsulot saqlanmoqda…", "");
  try {
    const data = new FormData(adminForm);
    const name = String(data.get("name") || "").trim();
    const category = String(data.get("category") || "");
    const price = Number(data.get("price"));
    const oldPriceRaw = String(data.get("oldPrice") || "").trim();
    const oldPrice = oldPriceRaw ? Number(oldPriceRaw) : null;
    const sizes = String(data.get("sizes") || "")
      .split(",")
      .map(function (size) { return size.trim(); })
      .filter(Boolean);
    const description = String(data.get("description") || "").trim();

    if (!name || !category || !Number.isSafeInteger(price) || price < 1) {
      throw new Error("Nom, kategoriya va butun narxni kiriting.");
    }

    if (oldPrice !== null && (!Number.isSafeInteger(oldPrice) || oldPrice <= price)) {
      throw new Error("Eski narx joriy narxdan yuqori bo‘lishi kerak.");
    }

    const files = ["imageSlot1", "imageSlot2", "imageSlot3", "imageSlot4"]
      .map(function (fieldName) { return data.get(fieldName); })
      .filter(function (file) { return file && file.size; });
    if (!supportsEnhancedProductFields && (oldPrice !== null || files.length > 1)) {
      throw new Error("Eski narx va ko‘p rasmlar uchun avval supabase-setup.sql orqali bazani yangilang.");
    }
    const imageUrls = [];
    for (const file of files) {
      if (file.size > 5 * 1024 * 1024 || !file.type.startsWith("image/")) {
        throw new Error("Har bir rasm 5 MB dan kichik va rasm formatida bo‘lishi kerak.");
      }
      const safeName = file.name.replace(/[^\w.-]/g, "_");
      const uniqueName = typeof crypto.randomUUID === "function" ? crypto.randomUUID() : String(Date.now());
      const path = uniqueName + "-" + safeName;
      const { error: uploadError } = await supabaseClient.storage
        .from("products")
        .upload(path, file, { cacheControl: "3600", upsert: false, contentType: file.type });
      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabaseClient.storage.from("products").getPublicUrl(path);
      imageUrls.push(publicUrlData.publicUrl);
    }

    const productPayload = {
      name: name,
      category: category,
      price: price,
      sizes: sizes,
      description: description,
      image_url: imageUrls[0] || null
    };
    if (supportsEnhancedProductFields) {
      productPayload.old_price = oldPrice;
      productPayload.images = imageUrls;
    }
    const { error } = await supabaseClient.from("products").insert(productPayload);
    if (error) throw error;

    adminForm.reset();
    resetImageSlotPreviews();
    try {
      await loadProducts();
    } catch (refreshError) {
      console.error("Product was saved, but refreshing the catalog failed:", refreshError);
      const message = await getErrorMessage(refreshError, "Mahsulotlar ro‘yxatini yangilab bo‘lmadi.");
      setNotice(adminNotice, "Mahsulot saqlandi, ammo ro‘yxat yangilanmadi: " + message, "error");
      showToast("Mahsulot saqlandi, ammo ro‘yxat yangilanmadi: " + message, "error");
      return;
    }
    setNotice(adminNotice, "Mahsulot Supabase bazasiga qo‘shildi.", "success");
    showToast("Mahsulot muvaffaqiyatli qo‘shildi.");
  } catch (error) {
    console.error("Supabase product save failed:", error);
    const message = await getErrorMessage(error, "Mahsulotni saqlab bo‘lmadi.");
    setNotice(adminNotice, message, "error");
    showToast(message, "error");
  } finally {
    submit.disabled = false;
  }
});

function escapeTelegramHtml(value) {
  return String(value).replace(/[&<>"']/g, function (character) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[character];
  });
}

function createTelegramOrderMessage(name, phone, items) {
  const phoneDigits = phone.replace(/\D/g, "");
  const lines = items.map(function (entry) {
    return "• <b>" + escapeTelegramHtml(entry.product.name) + "</b> — razmer: <b>" +
      escapeTelegramHtml(entry.size) + "</b> — " + formatPrice(entry.product.price);
  }).join("\n");
  const total = items.reduce(function (sum, entry) { return sum + entry.product.price; }, 0);
  return "🛍 <b>SHARKLOOM — YANGI BUYURTMA!</b>\n\n" +
    "👤 <b>Mijoz:</b> " + escapeTelegramHtml(name) + "\n" +
    "📞 <b>Telefon:</b> <a href=\"tel:+" + phoneDigits + "\">+" + phoneDigits + "</a>\n\n" +
    "<b>Buyurtma:</b>\n" + lines + "\n\n" +
    "💰 <b>Jami:</b> " + formatPrice(total);
}

async function sendTelegramOrderMessage(message) {
  try {
    const res = await fetch(
      SUPABASE_URL + "/functions/v1/send-telegram-order",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_ANON_KEY
        },
        body: JSON.stringify({ message: message })
      }
    );
    const responseText = await res.text();
    let data = null;
    if (responseText) {
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error("Telegram order Edge Function returned invalid JSON:", {
          status: res.status,
          response: responseText,
          error: parseError
        });
        showToast("Telegram xabari yuborilmadi: HTTP " + res.status, "error");
        return;
      }
    }
    if (!res.ok || !data || data.ok !== true) {
      const errorMessage = data && typeof data.error === "string"
        ? data.error
        : "HTTP " + res.status;
      console.error("Telegram order Edge Function failed:", {
        status: res.status,
        statusText: res.statusText,
        response: data || responseText
      });
      showToast("Telegram xabari yuborilmadi: " + errorMessage, "error");
      return;
    }
  } catch (error) {
    console.error("Telegram order notification failed; customer confirmation will continue:", error);
    const message = error && typeof error.message === "string" ? error.message : String(error);
    showToast("Telegram xabari yuborilmadi: " + message, "error");
  }
}

async function submitOrderRequest(name, phone, items, submit, notice, clearCart) {
  const phoneDigits = phone.replace(/\D/g, "");
  if (!name || phoneDigits.length !== 12 || items.some(function (entry) { return !entry.size; })) {
    setNotice(notice, t("incompleteOrder"), "error");
    showToast(t("checkOrder"), "error");
    return false;
  }
  submit.disabled = true;
  setNotice(notice, t("sendingOrder"), "");
  try {
    const message = createTelegramOrderMessage(name, phone, items);
    sendTelegramOrderMessage(message);

    closeOverlay(document.getElementById("orderOverlay"));
    closeOverlay(document.getElementById("productDetailOverlay"));
    if (clearCart) {
      cartProducts = [];
      updateCartCount();
      renderCart();
      renderProducts();
      orderForm.reset();
    }
    document.getElementById("productDetailOrderForm").reset();
    showToast("Buyurtmangiz qabul qilindi! Tez orada sizga qo‘ng‘iroq qilamiz.");
    openOverlay(document.getElementById("confirmationOverlay"));
    return true;
  } catch (error) {
    console.error("Could not prepare the order notification:", error);
    const errorMessage = await getErrorMessage(error, t("orderSendFailed"));
    setNotice(notice, errorMessage, "error");
    showToast(errorMessage, "error");
    return false;
  } finally {
    submit.disabled = false;
  }
}

orderForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  if (!checkoutProducts.length) return;
  const name = String(new FormData(orderForm).get("name") || "").trim();
  const phone = document.getElementById("customerPhone").value;
  const submit = orderForm.querySelector('button[type="submit"]');
  await submitOrderRequest(name, phone, checkoutProducts, submit, orderNotice, true);
});

async function initializeSupabase() {
  const configured = SUPABASE_URL.startsWith("https://") &&
    !SUPABASE_URL.includes("YOUR_PROJECT_ID") &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_ANON_KEY.includes("YOUR_SUPABASE_ANON_KEY");
  if (!configured) {
    showLoadError("Supabase sozlanmagan. script.js ichidagi SUPABASE_URL va SUPABASE_ANON_KEY qiymatlarini kiriting.");
    return;
  }
  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    showLoadError("Supabase kutubxonasi yuklanmadi. Internet ulanishini tekshiring.");
    return;
  }

  showSkeletons(8);
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  supabaseClient.auth.onAuthStateChange(function (_event, session) {
    setAdminState(session ? session.user : null);
  });

  try {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) throw error;
    setAdminState(data.session ? data.session.user : null);
  } catch (error) {
    console.error("Supabase session check failed:", error);
    showToast(await getErrorMessage(error, "Admin sessiyasini tekshirib bo‘lmadi."), "error");
  }

  try {
    await loadProducts();
  } catch (error) {
    console.error("Supabase product load failed:", error);
    const message = await getErrorMessage(error, "Mahsulotlarni yuklab bo‘lmadi.");
    showLoadError(message);
    showToast(message, "error");
  }

  supabaseClient
    .channel("products-realtime")
    .on("postgres_changes", { event: "*", schema: "public", table: "products" }, function () {
      loadProducts().catch(function (error) {
        console.error("Realtime product refresh failed:", error);
        getErrorMessage(error, "Mahsulotlar ro‘yxatini yangilab bo‘lmadi.")
          .then(function (message) { showToast(message, "error"); });
      });
    })
    .subscribe(function (status, error) {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        console.error("Supabase realtime subscription failed:", error || status);
        showToast(error && error.message ? error.message : status, "error");
      }
    });
}

initializeSupabase();
