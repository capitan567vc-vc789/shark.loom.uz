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
const mobileMenuToggle = document.getElementById("mobileMenuToggle");
const headerElement = document.querySelector(".header");
const backToTopButton = document.getElementById("backToTop");
const adminForm = document.getElementById("adminForm");
const adminLoginForm = document.getElementById("adminLoginForm");
const adminManagement = document.getElementById("adminManagement");
const orderNotice = document.getElementById("orderNotice");
const adminNotice = document.getElementById("adminNotice");
const productImageInput = document.getElementById("productImages");
const productImagePreviews = document.getElementById("productImagePreviews");
const toastRegion = document.getElementById("toastRegion");
const seasonBadge = document.getElementById("seasonBadge");
const seasonParticles = document.getElementById("seasonParticles");
let supabaseClient;
let allProducts = [];
let cartProducts = [];
let checkoutProducts = [];
let activeCategory = "Barchasi";
let activeSubcategory = "";
let visibleCount = 12;
const PRODUCTS_PER_PAGE = 12;
const CATEGORY_CONFIG = {
  "Kiyimlar": ["Erkaklar kiyimi", "Ayollar kiyimi", "Bolalar kiyimi", "Ustki kiyimlar", "Futbolkalar", "Shimlar", "Hoodie va svitshotlar"],
  "Poyabzal": ["Erkaklar poyabzali", "Ayollar poyabzali", "Bolalar poyabzali", "Krossovkalar", "Kundalik poyabzallar"],
  "Aksessuarlar": ["Soatlar", "Sumkalar", "Ko‘zoynaklar", "Hamyonlar", "Kamarlar"],
  "Elektronika": ["Smartfonlar", "Quloqchinlar", "Kompyuter aksessuarlari", "Gadjetlar", "Smart qurilmalar", "Robototexnika"],
  "Uy va oshxona": ["Oshxona jihozlari", "Uy dekorlari", "Maishiy buyumlar", "Uy uchun texnika"],
  "Go‘zallik va parvarish": ["Kosmetika", "Teri parvarishi", "Soch parvarishi", "Shaxsiy parvarish"],
  "Sport": ["Sport kiyimlari", "Sport anjomlari", "Fitness aksessuarlari"],
  "Bolalar": ["O‘yinchoqlar", "Bolalar aksessuarlari", "Bolalar uchun kundalik buyumlar"]
};
let isAdmin = false;
let pendingDeleteIds = [];
const selectedProductIds = new Set();
let detailProduct = null;
let selectedDetailSize = "";
let currentLanguage = "uz";
let activeShowcaseSlide = 0;
let showcaseRotationTimer = null;
let showcasePaused = false;
let wishlistIds = new Set();
let supportsEnhancedProductFields = true;
let migrationWarningShown = false;
let detailPhotoUrls = [];
let currentDetailPhotoIndex = 0;
const selectedOrderLocations = new WeakMap();
let activeLocationForm = null;
let locationMap = null;
let locationMarker = null;
let temporaryMapLocation = null;
let mapSelectionConfirmed = false;
const selectedProductFiles = [];
const selectedProductPreviewUrls = new WeakMap();
const SHOWCASE_INTERVAL = 3500;
const translations = {
  uz: {
    pageTitle: "SHARKLOOM", cartOpen: "Savatni ochish", backToTop: "Tepaga chiqish",
    navNote: "Siz uchun tanlangan", openMobileMenu: "Menyuni ochish", closeMobileMenu: "Menyuni yopish",
    heroEyebrow: "SHARKLOOM · YANGI KOLLEKSIYA",
    heroTitle: "Kun uchun qulay va zamonaviy kiyimlar.",
    heroDescription: "Sifatli matolar, zamonaviy uslub va O‘zbekiston bo‘ylab tezkor yetkazib berish.",
    heroCta: "Katalogni ko‘rish", heroContact: "📞 Bog‘lanish",
    showcaseLabel: "SHARKLOOM kiyimlar kolleksiyasi",
    showcaseSlidesLabel: "Slaydlarni tanlang",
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
    serviceStripLabel: "SHARKLOOM xizmatlari",
    serviceTrustTitle: "Ishonchli xarid", serviceDeliveryTitle: "Yetkazib berish",
    serviceConfirmationTitle: "Tezkor tasdiqlash", serviceSupportTitle: "Buyurtma bo‘yicha yordam",
    serviceSupportDetail: "Savol va maslahatlaringiz uchun",
    serviceQuality: "Kundalik foydalanish uchun tanlangan mahsulotlar",
    serviceConfirmation: "Qo‘ng‘iroq orqali tezkor tasdiqlash",
    serviceDelivery: "O‘zbekiston bo‘ylab pochta xizmati", catalogEyebrow: "Bizning tanlov",
    catalogTitle: "Ommabop mahsulotlar", searchPlaceholder: "Mahsulot nomini yozing", searchLabel: "Mahsulotlarni qidirish",
    categoryLabel: "Kategoriyalar", categoryAll: "Barchasi", categoryMen: "Erkaklar",
    categoryWomen: "Ayollar", categoryShoes: "Poyabzal", categoryAccessories: "Aksessuarlar",
    footerNote: "SHARKLOOM. To‘lov va yetkazib berish telefon orqali kelishiladi; uzoq hududlarga pochta xizmati mavjud.",
    socialLabel: "SHARKLOOM aloqa va ijtimoiy tarmoqlari",
    ownerPhoneLabel: "SHARKLOOM telefon raqami: +998 93 115-03-89", cart: "Savat", order: "Buyurtma",
    checkoutTitle: "Buyurtmani rasmiylashtirish", yourSelection: "Tanlovingiz",
    orderNumberNotice: "Buyurtma {} qabul qilindi. Tez orada sizga qo‘ng‘iroq qilamiz.",
    orderReceived: "Buyurtmangiz qabul qilindi!", callSoon: "Tez orada sizga qo‘ng‘iroq qilamiz.",
    continueShopping: "Xaridni davom ettirish", deliveryInfo: "Yetkazib berish: 30 000 so‘mdan (viloyatga qarab pochta orqali)",
    paymentInfo: "To‘lov: Oldindan kelishilgan holda", operatorInfo: "Operator siz bilan bog‘lanib tasdiqlaydi.",
    contactForQuestions: "Savollar uchun: +998 93 115-03-89",
    aboutProduct: "Mahsulot haqida", chooseSize: "Razmerni tanlang", productSize: "Mahsulot razmeri",
    productSpecifications: "Mahsulot xususiyatlari", availableColors: "Ranglar",
    sizeGuide: "📏 Razmer jadvali", sizeGuideEyebrow: "O‘lcham tanlash",
    sizeGuideTitle: "Razmerlar jadvali", sizeGuideSize: "Razmer", sizeGuideHeight: "Bo‘y, sm",
    sizeGuideWeight: "Vazn, kg", sizeGuideChest: "Ko‘krak, sm",
    sizeGuideNote: "Ko‘rsatkichlar taxminiy, razmerlar mahsulotga qarab farq qilishi mumkin.",
    lowStock: "🔥 Omborda kam qoldi (2–4 dona)",
    fullName: "Ism Familiya", phone: "Telefon raqam", namePlaceholder: "Ism va familiyangiz",
    deliveryAddress: "Yetkazib berish manzili", deliveryAddressPlaceholder: "Viloyat, tuman, ko‘cha, uy",
    locationSelectDefault: "📍 Lokatsiyani aniqlash", locationSelected: "✓ Lokatsiya aniqlandi",
    locationChange: "Lokatsiyani o‘zgartirish", locationEyebrow: "Yetkazib berish",
    locationDialogTitle: "Lokatsiyani tanlang",
    locationInstruction: "Xaritani bosing yoki markerini surib, manzilingizni belgilang.",
    locationMapLabel: "OpenStreetMap xaritasi", productImageList: "Mahsulot rasmlari",
    viewOnMap: "Xaritada ko‘rish", useCurrentLocation: "Joriy joylashuvim",
    confirmLocation: "Lokatsiyani tasdiqlash", locationCoordinates: "Koordinatalar",
    gpsLoading: "Joriy joylashuv aniqlanmoqda…",
    gpsUnavailable: "Joriy joylashuvni aniqlab bo‘lmadi. Xaritadan qo‘lda tanlang.",
    mapUnavailable: "Xarita yuklanmadi. Internet ulanishini tekshirib qayta urinib ko‘ring.",
    selectLocationError: "Buyurtma berishdan oldin lokatsiyani xaritadan tanlang.",
    openProductImage: "Mahsulot rasmini kattalashtirish",
    previousProductImage: "Oldingi mahsulot rasmi", nextProductImage: "Keyingi mahsulot rasmi",
    productImageDialog: "Mahsulot rasmlari", productImageIndex: "{} / {}",
    orderNote: "Qo‘shimcha izoh", orderNotePlaceholder: "Ixtiyoriy",
    quantity: "Miqdor", decreaseQuantity: "Miqdorni kamaytirish", increaseQuantity: "Miqdorni oshirish",
    placeOrder: "Buyurtma berish", close: "Yopish", productCount: "{} ta mahsulot",
    loadMore: "Yana ko‘rish (qolgan {} ta)",
    searchEmpty: "Qidiruvingizga mos mahsulot topilmadi.", catalogEmpty: "Hozircha mahsulotlar yo‘q. Yangi kolleksiya tez orada qo‘shiladi.",
    quickOrder: "Tezkor buyurtma", addToCart: "Savatga", inCart: "Savatda ✓",
    saved: "Sevimlilardan olib tashlash", save: "Sevimlilarga qo‘shish",
    cartAdded: "Mahsulot savatga qo‘shildi.", cartEmpty: "Savatingiz hozircha bo‘sh. O‘zingizga yoqqan kiyimlarni qo‘shing.",
    remove: "Olib tashlash", selectSize: "Razmerni tanlang", standardSize: "Razmer: Standart",
    stock: "Ombordagi miqdor buyurtma tasdiqlanganda aniqlanadi", share: "📤 Ulashish",
    shareCopied: "Mahsulot havolasi nusxalandi!", shareSuccess: "Mahsulot ulashildi.",
    shareCopyFailed: "Mahsulot havolasini nusxalab bo‘lmadi.",
    discount: "{}% chegirma", seasonWinter: "❄ Qishki kolleksiya", seasonSpring: "🌸 Bahorgi kolleksiya",
    seasonSummer: "☀️ Yozgi kolleksiya", seasonAutumn: "🍂 Kuzgi kolleksiya", lightMode: "Kunduzgi rejimni yoqish",
    darkMode: "Tungi rejimni yoqish", incompleteOrder: "Ism, to‘liq telefon raqami, lokatsiya va kerakli mahsulot variantini tekshiring.",
    checkOrder: "Ism, telefon, lokatsiya va mahsulot variantlarini tekshiring.", sendingOrder: "Buyurtma yuborilmoqda…",
    orderSendFailed: "Buyurtma yuborilmadi.", orderSuccess: "Buyurtmangiz qabul qilindi! Tez orada sizga qo‘ng‘iroq qilamiz.",
    serviceUnavailable: "Buyurtma xizmati hozircha mavjud emas.", sendOrder: "Buyurtmani yuborish",
    checkoutInfo: "Buyurtma qoldiring — tez orada qo‘ng‘iroq qilib, to‘lov va yetkazib berish shartlarini kelishib olamiz."
  },
  ru: {
    pageTitle: "SHARKLOOM", cartOpen: "Открыть корзину", backToTop: "Наверх",
    navNote: "Выбранное для вас", openMobileMenu: "Открыть меню", closeMobileMenu: "Закрыть меню",
    heroEyebrow: "SHARKLOOM · НОВАЯ КОЛЛЕКЦИЯ",
    heroTitle: "Удобная и современная одежда на каждый день.",
    heroDescription: "Качественные ткани, современный стиль и быстрая доставка по всему Узбекистану.",
    heroCta: "Смотреть каталог", heroContact: "📞 Связаться",
    showcaseLabel: "Коллекция одежды SHARKLOOM",
    showcaseSlidesLabel: "Выбрать слайд",
    showcaseGoToSlide: "Перейти к слайду {}",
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
    serviceStripLabel: "Сервисы SHARKLOOM",
    serviceTrustTitle: "Надёжная покупка", serviceDeliveryTitle: "Доставка",
    serviceConfirmationTitle: "Быстрое подтверждение", serviceSupportTitle: "Помощь с заказом",
    serviceSupportDetail: "Ответим на ваши вопросы",
    serviceQuality: "Качественные отборные ткани",
    serviceConfirmation: "Быстрое подтверждение по телефону",
    serviceDelivery: "Почтовая доставка по Узбекистану",
    catalogEyebrow: "Наш выбор", catalogTitle: "Популярные товары",
    searchPlaceholder: "Название товара", searchLabel: "Поиск товаров", categoryLabel: "Категории",
    categoryAll: "Все", categoryMen: "Мужчинам", categoryWomen: "Женщинам", categoryShoes: "Обувь",
    categoryAccessories: "Аксессуары", footerNote: "SHARKLOOM. Оплата и доставка согласуются по телефону; в отдалённые регионы отправляем почтой.",
    socialLabel: "Контакты и социальные сети SHARKLOOM",
    ownerPhoneLabel: "Телефон SHARKLOOM: +998 93 115-03-89", cart: "Корзина", order: "Заказ",
    checkoutTitle: "Оформление заказа", yourSelection: "Ваш выбор", orderReceived: "Заказ принят!",
    orderNumberNotice: "Заказ {} принят. Скоро мы вам позвоним.",
    callSoon: "Скоро мы вам позвоним.", continueShopping: "Продолжить покупки",
    deliveryInfo: "Доставка: от 30 000 сум (почтой, в зависимости от региона)",
    paymentInfo: "Оплата: по предварительной договорённости", operatorInfo: "Оператор свяжется с вами для подтверждения.",
    contactForQuestions: "По вопросам: +998 93 115-03-89",
    aboutProduct: "О товаре", chooseSize: "Выберите размер", productSize: "Размер товара",
    productSpecifications: "Характеристики товара", availableColors: "Цвета",
    sizeGuide: "📏 Таблица размеров", sizeGuideEyebrow: "Подбор размера",
    sizeGuideTitle: "Таблица размеров", sizeGuideSize: "Размер", sizeGuideHeight: "Рост, см",
    sizeGuideWeight: "Вес, кг", sizeGuideChest: "Обхват груди, см",
    sizeGuideNote: "Значения примерные; размер может отличаться в зависимости от товара.",
    lowStock: "🔥 Осталось мало (2–4 шт.)",
    fullName: "Имя и фамилия", phone: "Номер телефона", namePlaceholder: "Ваше имя и фамилия",
    deliveryAddress: "Адрес доставки", deliveryAddressPlaceholder: "Регион, район, улица, дом",
    locationSelectDefault: "📍 Определить местоположение", locationSelected: "✓ Местоположение определено",
    locationChange: "Изменить местоположение", locationEyebrow: "Доставка",
    locationDialogTitle: "Выберите местоположение",
    locationInstruction: "Нажмите на карту или передвиньте маркер, чтобы отметить адрес.",
    locationMapLabel: "Карта OpenStreetMap", productImageList: "Фотографии товара",
    viewOnMap: "Показать на карте", useCurrentLocation: "Моё местоположение",
    confirmLocation: "Подтвердить местоположение", locationCoordinates: "Координаты",
    gpsLoading: "Определяем ваше местоположение…",
    gpsUnavailable: "Не удалось определить местоположение. Выберите его на карте.",
    mapUnavailable: "Карта не загрузилась. Проверьте подключение к интернету и попробуйте снова.",
    selectLocationError: "Перед заказом выберите местоположение на карте.",
    openProductImage: "Увеличить изображение товара",
    previousProductImage: "Предыдущее фото товара", nextProductImage: "Следующее фото товара",
    productImageDialog: "Фотографии товара", productImageIndex: "{} / {}",
    orderNote: "Дополнительный комментарий", orderNotePlaceholder: "Необязательно",
    quantity: "Количество", decreaseQuantity: "Уменьшить количество", increaseQuantity: "Увеличить количество",
    placeOrder: "Заказать", close: "Закрыть", productCount: "Товаров: {}",
    loadMore: "Показать ещё (осталось {})",
    searchEmpty: "По вашему запросу ничего не найдено.", catalogEmpty: "Товаров пока нет. Новая коллекция скоро появится.",
    quickOrder: "Быстрый заказ", addToCart: "В корзину", inCart: "В корзине ✓",
    saved: "Удалить из избранного", save: "В избранное", cartAdded: "Товар добавлен в корзину.",
    cartEmpty: "Корзина пока пуста. Добавьте понравившиеся товары.", remove: "Убрать",
    selectSize: "Выберите размер", standardSize: "Размер: стандартный", stock: "Наличие уточняется при подтверждении заказа",
    share: "📤 Поделиться",
    shareCopied: "Ссылка на товар скопирована!", shareSuccess: "Товар отправлен.",
    shareCopyFailed: "Не удалось скопировать ссылку на товар.",
    discount: "Скидка {}%", seasonWinter: "❄ Зимняя коллекция", seasonSpring: "🌸 Весенняя коллекция",
    seasonSummer: "☀️ Летняя коллекция", seasonAutumn: "🍂 Осенняя коллекция",
    lightMode: "Включить светлую тему", darkMode: "Включить тёмную тему",
    incompleteOrder: "Укажите имя, полный номер телефона, местоположение и нужный вариант товара.",
    checkOrder: "Проверьте имя, телефон, местоположение и варианты товаров.", sendingOrder: "Отправка заказа…",
    orderSendFailed: "Не удалось отправить заказ.", orderSuccess: "Заказ принят! Скоро мы вам позвоним.",
    serviceUnavailable: "Сервис заказов пока недоступен.", sendOrder: "Отправить заказ",
    checkoutInfo: "Оставьте заказ — скоро мы позвоним и согласуем оплату и доставку."
  },
  en: {
    pageTitle: "SHARKLOOM", cartOpen: "Open cart", backToTop: "Back to top",
    navNote: "A style selected for you", openMobileMenu: "Open menu", closeMobileMenu: "Close menu",
    heroEyebrow: "SHARKLOOM · NEW COLLECTION",
    heroTitle: "Comfortable, modern clothing for every day.",
    heroDescription: "Quality fabrics, modern style, and fast delivery across Uzbekistan.",
    heroCta: "Browse collection", heroContact: "📞 Contact us",
    showcaseLabel: "SHARKLOOM clothing collection",
    showcaseSlidesLabel: "Choose a slide",
    showcaseGoToSlide: "Go to slide {}",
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
    serviceStripLabel: "SHARKLOOM services",
    serviceTrustTitle: "Shop with confidence", serviceDeliveryTitle: "Delivery",
    serviceConfirmationTitle: "Quick confirmation", serviceSupportTitle: "Order assistance",
    serviceSupportDetail: "Here to answer your questions",
    serviceQuality: "Carefully selected quality fabrics",
    serviceConfirmation: "Quick confirmation by phone",
    serviceDelivery: "Postal delivery across Uzbekistan", catalogEyebrow: "Our selection",
    catalogTitle: "Popular products", searchPlaceholder: "Product name", searchLabel: "Search products",
    categoryLabel: "Categories", categoryAll: "All", categoryMen: "Men", categoryWomen: "Women",
    categoryShoes: "Shoes", categoryAccessories: "Accessories",
    footerNote: "SHARKLOOM. Payment and delivery are confirmed by phone; postal delivery is available to remote regions.",
    socialLabel: "SHARKLOOM contacts and social media",
    ownerPhoneLabel: "SHARKLOOM phone: +998 93 115-03-89", cart: "Cart", order: "Order",
    checkoutTitle: "Checkout", yourSelection: "Your selection", orderReceived: "Your order is confirmed!",
    orderNumberNotice: "Order {} received. We'll call you shortly.",
    callSoon: "We'll call you shortly.", continueShopping: "Continue shopping",
    deliveryInfo: "Delivery: from 30,000 UZS (postal delivery varies by region)",
    paymentInfo: "Payment: agreed in advance", operatorInfo: "Our operator will contact you to confirm.",
    contactForQuestions: "Questions? Call: +998 93 115-03-89",
    aboutProduct: "About this product", chooseSize: "Choose a size", productSize: "Product size",
    productSpecifications: "Product details", availableColors: "Available colors",
    sizeGuide: "📏 Size guide", sizeGuideEyebrow: "Find your fit",
    sizeGuideTitle: "Size guide", sizeGuideSize: "Size", sizeGuideHeight: "Height, cm",
    sizeGuideWeight: "Weight, kg", sizeGuideChest: "Chest, cm",
    sizeGuideNote: "Measurements are approximate; fit may vary by product.",
    lowStock: "🔥 Low stock (2–4 left)",
    fullName: "Full name", phone: "Phone number", namePlaceholder: "Your full name",
    deliveryAddress: "Delivery address", deliveryAddressPlaceholder: "Region, district, street, house",
    locationSelectDefault: "📍 Detect location", locationSelected: "✓ Location detected",
    locationChange: "Change location", locationEyebrow: "Delivery",
    locationDialogTitle: "Choose your location",
    locationInstruction: "Tap the map or drag the marker to set your delivery location.",
    locationMapLabel: "OpenStreetMap", productImageList: "Product images",
    viewOnMap: "View on map", useCurrentLocation: "Use my current location",
    confirmLocation: "Confirm location", locationCoordinates: "Coordinates",
    gpsLoading: "Finding your current location…",
    gpsUnavailable: "Could not get your location. Choose it on the map instead.",
    mapUnavailable: "The map could not load. Check your internet connection and try again.",
    selectLocationError: "Choose a location on the map before placing your order.",
    openProductImage: "Enlarge product image", previousProductImage: "Previous product image",
    nextProductImage: "Next product image", productImageDialog: "Product images",
    productImageIndex: "{} / {}",
    orderNote: "Additional note", orderNotePlaceholder: "Optional",
    quantity: "Quantity", decreaseQuantity: "Decrease quantity", increaseQuantity: "Increase quantity",
    placeOrder: "Place order", close: "Close", productCount: "{} products",
    loadMore: "Load more ({} remaining)",
    searchEmpty: "No products match your search.", catalogEmpty: "No products yet. A new collection is coming soon.",
    quickOrder: "Quick order", addToCart: "Add to cart", inCart: "In cart ✓",
    saved: "Remove from wishlist", save: "Add to wishlist", cartAdded: "Product added to cart.",
    cartEmpty: "Your cart is empty. Add something you like.", remove: "Remove",
    selectSize: "Choose a size", standardSize: "Size: Standard", stock: "Availability is confirmed when we call",
    share: "📤 Share",
    shareCopied: "Product link copied!", shareSuccess: "Product shared.",
    shareCopyFailed: "Could not copy the product link.",
    discount: "{}% off", seasonWinter: "❄ Winter collection", seasonSpring: "🌸 Spring collection",
    seasonSummer: "☀️ Summer collection", seasonAutumn: "🍂 Autumn collection",
    lightMode: "Switch to light mode", darkMode: "Switch to dark mode",
    incompleteOrder: "Enter your name, full phone number, location, and any required product option.",
    checkOrder: "Check your name, phone, location, and product options.", sendingOrder: "Sending your order…",
    orderSendFailed: "The order could not be sent.", orderSuccess: "Order received! We'll call you shortly.",
    serviceUnavailable: "The order service is currently unavailable.", sendOrder: "Submit order",
    checkoutInfo: "Place your order and we'll call soon to confirm payment and delivery."
  },
  tr: {
    pageTitle: "SHARKLOOM", cartOpen: "Sepeti aç", backToTop: "Yukarı çık",
    navNote: "Sizin için seçilen tarz", openMobileMenu: "Menüyü aç", closeMobileMenu: "Menüyü kapat",
    heroEyebrow: "SHARKLOOM · YENİ KOLEKSİYON",
    heroTitle: "Her gün için rahat ve modern giyim.",
    heroDescription: "Kaliteli kumaşlar, modern tarz ve Özbekistan genelinde hızlı teslimat.",
    heroCta: "Koleksiyonu gör", heroContact: "📞 Bize ulaşın",
    showcaseLabel: "SHARKLOOM giyim koleksiyonu",
    showcaseSlidesLabel: "Slayt seçin",
    showcaseGoToSlide: "{}. slayta git",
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
    serviceStripLabel: "SHARKLOOM hizmetleri",
    serviceTrustTitle: "Güvenli alışveriş", serviceDeliveryTitle: "Teslimat",
    serviceConfirmationTitle: "Hızlı onay", serviceSupportTitle: "Sipariş desteği",
    serviceSupportDetail: "Sorularınız için destek",
    serviceQuality: "Özenle seçilmiş kaliteli kumaşlar",
    serviceConfirmation: "Telefonla hızlı onay",
    serviceDelivery: "Özbekistan genelinde posta teslimatı", catalogEyebrow: "Seçtiklerimiz",
    catalogTitle: "Popüler ürünler", searchPlaceholder: "Ürün adı", searchLabel: "Ürün ara",
    categoryLabel: "Kategoriler", categoryAll: "Tümü", categoryMen: "Erkek",
    categoryWomen: "Kadın", categoryShoes: "Ayakkabı", categoryAccessories: "Aksesuarlar",
    footerNote: "SHARKLOOM. Ödeme ve teslimat telefonla onaylanır; uzak bölgelere posta gönderimi yapılır.",
    socialLabel: "SHARKLOOM iletişim ve sosyal medya",
    ownerPhoneLabel: "SHARKLOOM telefon: +998 93 115-03-89", cart: "Sepet", order: "Sipariş",
    checkoutTitle: "Siparişi tamamla", yourSelection: "Seçiminiz", orderReceived: "Siparişiniz alındı!",
    orderNumberNotice: "{} numaralı sipariş alındı. Kısa süre içinde sizi arayacağız.",
    callSoon: "Kısa süre içinde sizi arayacağız.", continueShopping: "Alışverişe devam et",
    deliveryInfo: "Teslimat: 30.000 UZS'den (bölgeye göre posta ile)",
    paymentInfo: "Ödeme: Önceden kararlaştırılır", operatorInfo: "Onay için operatörümüz sizinle iletişime geçecek.",
    contactForQuestions: "Sorularınız için: +998 93 115-03-89",
    aboutProduct: "Ürün hakkında", chooseSize: "Beden seçin", productSize: "Ürün bedeni",
    productSpecifications: "Ürün özellikleri", availableColors: "Renkler",
    sizeGuide: "📏 Beden tablosu", sizeGuideEyebrow: "Bedeninizi bulun",
    sizeGuideTitle: "Beden tablosu", sizeGuideSize: "Beden", sizeGuideHeight: "Boy, cm",
    sizeGuideWeight: "Kilo, kg", sizeGuideChest: "Göğüs, cm",
    sizeGuideNote: "Ölçüler yaklaşık değerlerdir; ürünlere göre beden farklılık gösterebilir.",
    lowStock: "🔥 Stokta az kaldı (2–4 adet)",
    fullName: "Ad Soyad", phone: "Telefon numarası", namePlaceholder: "Adınız ve soyadınız",
    deliveryAddress: "Teslimat adresi", deliveryAddressPlaceholder: "Bölge, ilçe, sokak, bina",
    locationSelectDefault: "📍 Konumu belirle", locationSelected: "✓ Konum belirlendi",
    locationChange: "Konumu değiştir", locationEyebrow: "Teslimat",
    locationDialogTitle: "Konumunuzu seçin",
    locationInstruction: "Haritaya dokunun veya teslimat konumunuzu belirlemek için işaretçiyi sürükleyin.",
    locationMapLabel: "OpenStreetMap haritası", productImageList: "Ürün görselleri",
    viewOnMap: "Haritada görüntüle", useCurrentLocation: "Mevcut konumum",
    confirmLocation: "Konumu onayla", locationCoordinates: "Koordinatlar",
    gpsLoading: "Mevcut konumunuz bulunuyor…",
    gpsUnavailable: "Konum alınamadı. Haritadan manuel olarak seçin.",
    mapUnavailable: "Harita yüklenemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.",
    selectLocationError: "Sipariş vermeden önce haritadan konum seçin.",
    openProductImage: "Ürün görselini büyüt", previousProductImage: "Önceki ürün görseli",
    nextProductImage: "Sonraki ürün görseli", productImageDialog: "Ürün görselleri",
    productImageIndex: "{} / {}",
    orderNote: "Ek not", orderNotePlaceholder: "İsteğe bağlı",
    quantity: "Adet", decreaseQuantity: "Adedi azalt", increaseQuantity: "Adedi artır",
    placeOrder: "Sipariş ver", close: "Kapat", productCount: "{} ürün",
    loadMore: "Daha fazla göster ({} kaldı)",
    searchEmpty: "Aramanızla eşleşen ürün bulunamadı.", catalogEmpty: "Henüz ürün yok. Yeni koleksiyon yakında.",
    quickOrder: "Hızlı sipariş", addToCart: "Sepete ekle", inCart: "Sepette ✓",
    saved: "Favorilerden çıkar", save: "Favorilere ekle", cartAdded: "Ürün sepete eklendi.",
    cartEmpty: "Sepetiniz boş. Beğendiğiniz ürünleri ekleyin.", remove: "Kaldır",
    selectSize: "Beden seçin", standardSize: "Beden: Standart", stock: "Stok durumu sipariş onayında telefonla doğrulanır",
    share: "📤 Paylaş",
    shareCopied: "Ürün bağlantısı kopyalandı!", shareSuccess: "Ürün paylaşıldı.",
    shareCopyFailed: "Ürün bağlantısı kopyalanamadı.",
    discount: "%{} indirim", seasonWinter: "❄ Kış koleksiyonu", seasonSpring: "🌸 İlkbahar koleksiyonu",
    seasonSummer: "☀️ Yaz koleksiyonu", seasonAutumn: "🍂 Sonbahar koleksiyonu",
    lightMode: "Aydınlık temaya geç", darkMode: "Koyu temaya geç",
    incompleteOrder: "Adınızı, tam telefon numaranızı, konumu ve gerekli ürün seçeneğini girin.",
    checkOrder: "Adınızı, telefonunuzu, konumu ve ürün seçeneklerini kontrol edin.", sendingOrder: "Sipariş gönderiliyor…",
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
  activeShowcaseSlide = ((index % 4) + 4) % 4;
  const slideNumber = activeShowcaseSlide + 1;
  document.getElementById("showcaseKicker").textContent = t("showcaseKicker" + slideNumber);
  document.getElementById("showcaseTitle").textContent = t("showcaseTitle" + slideNumber);
  document.getElementById("showcaseDescription").textContent = t("showcaseDescription" + slideNumber);
  document.getElementById("showcaseNumber").textContent =
    String(slideNumber).padStart(2, "0") + " / 04";

  const copy = document.getElementById("showcaseCopy");
  playShowcaseAnimation(copy, "is-entering");

  const buttons = document.querySelectorAll(".showcase-progress-button");
  buttons.forEach(function (button, buttonIndex) {
    button.classList.remove("active");
    button.setAttribute("aria-pressed", String(buttonIndex === activeShowcaseSlide));
    button.setAttribute("aria-label", t("showcaseGoToSlide").replace("{}", String(buttonIndex + 1)));
  });
  const activeButton = buttons[activeShowcaseSlide];
  if (activeButton) {
    void activeButton.offsetWidth;
    activeButton.classList.add("active");
  }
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

const showcaseCard = document.querySelector(".hero-showcase-card");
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
  mobileMenuToggle.setAttribute(
    "aria-label",
    t(headerElement.classList.contains("mobile-menu-open") ? "closeMobileMenu" : "openMobileMenu")
  );
  renderShowcaseSlide(activeShowcaseSlide);
  if (seasonBadge && seasonBadge.dataset.seasonKey) {
    seasonBadge.textContent = t(seasonBadge.dataset.seasonKey) + " · " + new Date().getFullYear();
  }
  renderProducts();
  renderCart();
  renderLocationSelection(orderForm);
  renderLocationSelection(document.getElementById("productDetailOrderForm"));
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

function setMobileMenuOpen(open) {
  headerElement.classList.toggle("mobile-menu-open", open);
  mobileMenuToggle.setAttribute("aria-expanded", String(open));
  mobileMenuToggle.setAttribute("aria-label", t(open ? "closeMobileMenu" : "openMobileMenu"));
}

mobileMenuToggle.addEventListener("click", function () {
  setMobileMenuOpen(mobileMenuToggle.getAttribute("aria-expanded") !== "true");
});
document.addEventListener("click", function (event) {
  if (
    headerElement.classList.contains("mobile-menu-open") &&
    event.target instanceof Node &&
    !headerElement.contains(event.target)
  ) setMobileMenuOpen(false);
});
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape" && headerElement.classList.contains("mobile-menu-open")) {
    setMobileMenuOpen(false);
  }
});
window.addEventListener("resize", function () {
  if (window.matchMedia("(min-width: 621px)").matches) setMobileMenuOpen(false);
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
  if (isAdmin) {
    renderAdminList();
  } else {
    selectedProductIds.clear();
    updateAdminSelection();
  }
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

function updateBackToTopVisibility() {
  const isVisible = window.scrollY > 500;
  backToTopButton.classList.toggle("is-visible", isVisible);
  backToTopButton.setAttribute("aria-hidden", String(!isVisible));
  backToTopButton.tabIndex = isVisible ? 0 : -1;
}

window.addEventListener("scroll", updateBackToTopVisibility, { passive: true });
backToTopButton.addEventListener("click", function () {
  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  window.scrollTo({ top: 0, behavior: behavior });
});
updateBackToTopVisibility();

document.querySelectorAll(".overlay").forEach(function (overlay) {
  overlay.addEventListener("click", function (event) {
    if (event.target === overlay) closeOverlay(overlay);
  });
});

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    const openOverlays = document.querySelectorAll(".overlay.open");
    if (openOverlays.length) closeOverlay(openOverlays[openOverlays.length - 1]);
  }
});

function getProductSizeOptions(product) {
  const category = String(product.category || "");
  const subcategory = String(product.subcategory || "");
  if (category === "Kiyimlar" && subcategory === "Bolalar kiyimi") {
    return ["2Y", "4Y", "6Y", "8Y", "10Y", "12Y", "14Y"];
  }
  if (category === "Kiyimlar" || (category === "Sport" && subcategory === "Sport kiyimlari")) {
    return ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
  }
  if (category === "Poyabzal") {
    const firstSize = subcategory === "Bolalar poyabzali" ? 26 : 36;
    const lastSize = subcategory === "Bolalar poyabzali" ? 35 : 46;
    const sizes = [];
    for (let size = firstSize; size <= lastSize; size += 1) sizes.push(String(size));
    return sizes;
  }
  return [];
}

function normalizeProduct(row) {
  const imageUrls = Array.isArray(row.images)
    ? row.images.filter(function (url) { return typeof url === "string" && url.trim(); })
    : Array.isArray(row.image_urls)
      ? row.image_urls.filter(function (url) { return typeof url === "string" && url.trim(); })
    : [];
  const primaryImage = row.image_url || imageUrls[0] || "";
  const images = Array.from(new Set([primaryImage].concat(imageUrls).filter(Boolean))).slice(0, 8);
  const legacyCategory = String(row.category || "").trim();
  const category = legacyCategory === "Erkaklar" || legacyCategory === "Ayollar"
    ? "Kiyimlar"
    : legacyCategory === "Poyabzal" || legacyCategory === "Aksessuarlar"
      ? legacyCategory
      : (Object.prototype.hasOwnProperty.call(CATEGORY_CONFIG, row.category) ? legacyCategory : "Kiyimlar");
  const subcategory = String(row.subcategory || "").trim()
    || (legacyCategory === "Erkaklar" ? "Erkaklar kiyimi"
      : legacyCategory === "Ayollar" ? "Ayollar kiyimi"
      : legacyCategory === "Poyabzal" ? "Krossovkalar"
      : "");
  return {
    id: row.id,
    name: row.name || "",
    category: category,
    subcategory: subcategory,
    stock: Number.isFinite(Number(row.stock)) ? Number(row.stock) : 0,
    colors: Array.isArray(row.colors) ? row.colors : [],
    attributes: row.attributes && typeof row.attributes === "object" ? row.attributes : {},
    price: Number(row.price),
    oldPrice: Number(row.old_price) > Number(row.price) ? Number(row.old_price) : null,
    sizes: getProductSizeOptions({ category: category, subcategory: subcategory }),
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
    const subcategoryMatches = !activeSubcategory || product.subcategory === activeSubcategory;
    const searchableText = [product.name, product.description, product.category, product.subcategory]
      .map(function (value) { return String(value || ""); })
      .join(" ")
      .toLocaleLowerCase("uz");
    const searchMatches = !query || query.split(/\s+/).every(function (term) {
      return searchableText.includes(term);
    });
    return categoryMatches && subcategoryMatches && searchMatches;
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
        image.src = "public/images/product-fallback.svg";
        image.classList.add("missing");
        image.alt = "Rasm mavjud emas";
      }, { once: true });
    } else {
      image.src = "public/images/product-fallback.svg";
      image.classList.add("missing");
      image.alt = "Rasm mavjud emas";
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
    const cartEntry = cartProducts.find(function (item) { return item.product.id === product.id; });
    addToCart.textContent = cartEntry ? t("inCart") + " (" + cartEntry.quantity + ")" : t("addToCart");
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
  const totalQuantity = cartProducts.reduce(function (sum, entry) { return sum + entry.quantity; }, 0);
  const cartButton = document.getElementById("cartOpen");
  document.getElementById("cartCount").textContent = String(totalQuantity);
  if (cartButton) cartButton.classList.toggle("is-empty", totalQuantity === 0);
}

function addToCartProduct(product) {
  const existingEntry = cartProducts.find(function (item) { return item.product.id === product.id; });
  if (existingEntry) {
    existingEntry.quantity = Math.min(99, existingEntry.quantity + 1);
  } else {
    cartProducts.push({ product: product, quantity: 1 });
  }
  updateCartCount();
  renderProducts();
  showToast(t("cartAdded"));
}

function createQuantityControl(quantity, onChange) {
  const control = document.createElement("div");
  control.className = "quantity-control";
  control.setAttribute("aria-label", t("quantity"));
  const decrease = document.createElement("button");
  decrease.type = "button";
  decrease.textContent = "−";
  decrease.setAttribute("aria-label", t("decreaseQuantity"));
  decrease.addEventListener("click", function () { onChange(-1); });
  const value = document.createElement("span");
  value.className = "quantity-value";
  value.textContent = String(quantity);
  const increase = document.createElement("button");
  increase.type = "button";
  increase.textContent = "+";
  increase.setAttribute("aria-label", t("increaseQuantity"));
  increase.addEventListener("click", function () { onChange(1); });
  control.append(decrease, value, increase);
  return { element: control, value: value, decrease: decrease, increase: increase };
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

  cartProducts.forEach(function (entry) {
    const product = entry.product;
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
    price.textContent = formatPrice(product.price * entry.quantity);
    const unitPrice = document.createElement("div");
    unitPrice.className = "cart-row-unit-price";
    unitPrice.textContent = formatPrice(product.price) + " × " + entry.quantity;
    const quantity = createQuantityControl(entry.quantity, function (delta) {
      entry.quantity = Math.max(1, Math.min(99, entry.quantity + delta));
      updateCartCount();
      renderCart();
      renderProducts();
    });
    quantity.decrease.disabled = entry.quantity <= 1;
    quantity.increase.disabled = entry.quantity >= 99;
    info.append(name, unitPrice, quantity.element, price);

    const remove = document.createElement("button");
    remove.className = "cart-remove";
    remove.type = "button";
    remove.textContent = t("remove");
    remove.addEventListener("click", function () {
      cartProducts = cartProducts.filter(function (item) { return item.product.id !== product.id; });
      updateCartCount();
      renderCart();
      renderProducts();
    });
    row.append(image, info, remove);
    list.append(row);
  });

  const total = cartProducts.reduce(function (sum, entry) {
    return sum + entry.product.price * entry.quantity;
  }, 0);
  document.getElementById("cartTotal").textContent = formatPrice(total);
}

function openCheckout(items, initialSizes) {
  checkoutProducts = items.map(function (item, index) {
    const isCartEntry = Boolean(item && item.product);
    return {
      product: isCartEntry ? item.product : item,
      quantity: isCartEntry ? item.quantity : 1,
      size: (initialSizes && initialSizes[index]) || (isCartEntry ? item.size : "") || "",
      cartEntry: isCartEntry ? item : null
    };
  });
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
    price.textContent = formatPrice(product.price * entry.quantity);
    const sizeLabel = document.createElement("div");
    sizeLabel.className = "checkout-size-label";
    sizeLabel.textContent = t("selectSize");
    const sizes = document.createElement("div");
    sizes.className = "checkout-sizes";
    sizes.setAttribute("role", "group");
    sizes.setAttribute("aria-label", product.name + " razmeri");

    const availableSizes = getProductSizeOptions(product);
    const hasSelectableSizes = availableSizes.length > 0;
    sizeLabel.hidden = !hasSelectableSizes;
    if (!hasSelectableSizes) {
      entry.size = "Standart";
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
    const quantity = createQuantityControl(entry.quantity, function (delta) {
      entry.quantity = Math.max(1, Math.min(99, entry.quantity + delta));
      if (entry.cartEntry) entry.cartEntry.quantity = entry.quantity;
      quantity.value.textContent = String(entry.quantity);
      quantity.decrease.disabled = entry.quantity <= 1;
      quantity.increase.disabled = entry.quantity >= 99;
      price.textContent = formatPrice(product.price * entry.quantity);
      if (entry.cartEntry) updateCartCount();
      updateCheckoutTotal();
    });
    quantity.decrease.disabled = entry.quantity <= 1;
    quantity.increase.disabled = entry.quantity >= 99;
    info.append(name, price, sizeLabel, sizes, quantity.element);
    row.append(image, info);
    list.append(row);
  });

  updateCheckoutTotal();
  orderForm.reset();
  setNotice(orderNotice, "", "");
  closeOverlay(document.getElementById("cartOverlay"));
  closeOverlay(document.getElementById("productDetailOverlay"));
  openOverlay(document.getElementById("orderOverlay"));
}

function updateCheckoutTotal() {
  const total = checkoutProducts.reduce(function (sum, entry) {
    return sum + Number(entry.product.price || 0) * entry.quantity;
  }, 0);
  document.getElementById("checkoutTotal").textContent = formatPrice(total);
}

function renderDetailGallery() {
  const image = document.getElementById("productDetailImage");
  const thumbnails = document.getElementById("productDetailThumbnails");
  const gallery = document.querySelector(".detail-gallery");
  const hasImages = detailPhotoUrls.length > 0;
  const hasMultiple = detailPhotoUrls.length > 1;
  currentDetailPhotoIndex = hasImages
    ? ((currentDetailPhotoIndex % detailPhotoUrls.length) + detailPhotoUrls.length) % detailPhotoUrls.length
    : 0;
  image.alt = detailProduct ? detailProduct.name || t("aboutProduct") : "";
  image.hidden = false;
  document.getElementById("productImageOpen").disabled = !hasImages;
  document.getElementById("detailGalleryPrevious").hidden = !hasMultiple;
  document.getElementById("detailGalleryNext").hidden = !hasMultiple;
  document.getElementById("lightboxPrevious").hidden = !hasMultiple;
  document.getElementById("lightboxNext").hidden = !hasMultiple;
  thumbnails.replaceChildren();
  thumbnails.hidden = !hasMultiple;
  gallery.classList.toggle("has-thumbnails", hasMultiple);

  if (hasImages) {
    const activeUrl = detailPhotoUrls[currentDetailPhotoIndex];
    image.onerror = function () {
      if (image.getAttribute("src") !== activeUrl) return;
      detailPhotoUrls.splice(currentDetailPhotoIndex, 1);
      renderDetailGallery();
    };
    image.src = activeUrl;
    document.getElementById("productLightboxImage").src = activeUrl;
    document.getElementById("productLightboxImage").alt = image.alt;
    const caption = t("productImageIndex")
      .replace("{}", String(currentDetailPhotoIndex + 1))
      .replace("{}", String(detailPhotoUrls.length));
    document.getElementById("productLightboxCaption").textContent =
      (detailProduct && detailProduct.name ? detailProduct.name + " · " : "") + caption;
  } else {
    image.onerror = null;
    image.src = "public/images/product-fallback.svg";
    image.alt = "Rasm mavjud emas";
    document.getElementById("productLightboxImage").src = "public/images/product-fallback.svg";
    document.getElementById("productLightboxImage").alt = "Rasm mavjud emas";
    if (document.getElementById("productImageLightboxOverlay").classList.contains("open")) {
      closeOverlay(document.getElementById("productImageLightboxOverlay"));
    }
  }

  detailPhotoUrls.forEach(function (url, index) {
    const thumbnail = document.createElement("button");
    thumbnail.type = "button";
    thumbnail.className = "product-detail-thumbnail" + (index === currentDetailPhotoIndex ? " selected" : "");
    thumbnail.setAttribute("aria-label", (detailProduct.name || t("aboutProduct")) + " — " + (index + 1));
    thumbnail.setAttribute("aria-pressed", String(index === currentDetailPhotoIndex));
    const thumbnailImage = document.createElement("img");
    thumbnailImage.src = url;
    thumbnailImage.alt = "";
    thumbnailImage.loading = "lazy";
    thumbnailImage.addEventListener("error", function () {
      const badIndex = detailPhotoUrls.indexOf(url);
      if (badIndex >= 0) {
        detailPhotoUrls.splice(badIndex, 1);
        if (badIndex < currentDetailPhotoIndex) currentDetailPhotoIndex -= 1;
        renderDetailGallery();
      }
    }, { once: true });
    thumbnail.append(thumbnailImage);
    thumbnail.addEventListener("click", function () {
      currentDetailPhotoIndex = index;
      renderDetailGallery();
    });
    thumbnails.append(thumbnail);
  });
}

function moveDetailGallery(direction) {
  if (detailPhotoUrls.length < 2) return;
  currentDetailPhotoIndex =
    (currentDetailPhotoIndex + direction + detailPhotoUrls.length) % detailPhotoUrls.length;
  renderDetailGallery();
}

function attachGallerySwipe(element) {
  let startX = null;
  element.addEventListener("touchstart", function (event) {
    startX = event.changedTouches.length ? event.changedTouches[0].clientX : null;
  }, { passive: true });
  element.addEventListener("touchend", function (event) {
    if (startX === null || !event.changedTouches.length) return;
    const distance = event.changedTouches[0].clientX - startX;
    startX = null;
    if (Math.abs(distance) >= 45) moveDetailGallery(distance > 0 ? -1 : 1);
  }, { passive: true });
}

function getLocationControls(form) {
  const detail = form.id === "productDetailOrderForm";
  return {
    button: document.getElementById(detail ? "detailLocationButton" : "customerLocationButton"),
    change: document.getElementById(detail ? "detailLocationChange" : "customerLocationChange"),
    summary: document.getElementById(detail ? "detailLocationSummary" : "customerLocationSummary")
  };
}

function renderLocationSelection(form) {
  const controls = getLocationControls(form);
  const location = selectedOrderLocations.get(form);
  controls.button.textContent = t(location ? "locationSelected" : "locationSelectDefault");
  controls.button.classList.toggle("location-is-selected", Boolean(location));
  controls.change.hidden = !location;
  controls.summary.replaceChildren();
  if (location && location.manualAddress) {
    controls.summary.textContent = location.manualAddress;
  } else if (location && Number.isFinite(location.latitude) && Number.isFinite(location.longitude)) {
    const coordinates = document.createElement("span");
    coordinates.textContent = t("locationCoordinates") + ": " +
      location.latitude.toFixed(5) + ", " + location.longitude.toFixed(5);
    const mapLink = document.createElement("a");
    mapLink.href = "https://www.openstreetmap.org/?mlat=" +
      encodeURIComponent(String(location.latitude)) + "&mlon=" +
      encodeURIComponent(String(location.longitude)) + "#map=16/" +
      encodeURIComponent(String(location.latitude)) + "/" +
      encodeURIComponent(String(location.longitude));
    mapLink.target = "_blank";
    mapLink.rel = "noopener noreferrer";
    mapLink.textContent = t("viewOnMap");
    controls.summary.append(coordinates, document.createTextNode(" · "), mapLink);
  }
}

function setLocationMapNotice(message, type) {
  setNotice(document.getElementById("locationMapNotice"), message, type || "");
}

function setTemporaryMapLocation(latitude, longitude) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return;
  temporaryMapLocation = { latitude: latitude, longitude: longitude };
  mapSelectionConfirmed = true;
  locationMarker.setLatLng([latitude, longitude]);
  document.getElementById("confirmLocation").disabled = false;
  setLocationMapNotice(
    t("locationCoordinates") + ": " + latitude.toFixed(5) + ", " + longitude.toFixed(5), "success"
  );
}

function openLocationPicker(form) {
  if (!window.L || typeof window.L.map !== "function") {
    showToast(t("mapUnavailable"), "error");
    return;
  }
  activeLocationForm = form;
  const savedLocation = selectedOrderLocations.get(form);
  const defaultCenter = savedLocation
    ? [savedLocation.latitude, savedLocation.longitude]
    : [41.3111, 69.2797];
  temporaryMapLocation = savedLocation
    ? { latitude: savedLocation.latitude, longitude: savedLocation.longitude }
    : null;
  mapSelectionConfirmed = Boolean(savedLocation);
  setLocationMapNotice("", "");
  const mapOverlay = document.getElementById("locationOverlay");
  openOverlay(mapOverlay);
  try {
    if (!locationMap) {
      locationMap = window.L.map("orderLocationMap", {
        scrollWheelZoom: false,
        tap: true
      }).setView(defaultCenter, savedLocation ? 15 : 6);
      window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; <a href=\"https://www.openstreetmap.org/copyright\" target=\"_blank\" rel=\"noopener noreferrer\">OpenStreetMap</a>"
      }).addTo(locationMap);
      locationMarker = window.L.marker(defaultCenter, { draggable: true }).addTo(locationMap);
      locationMap.on("click", function (event) {
        setTemporaryMapLocation(event.latlng.lat, event.latlng.lng);
      });
      locationMarker.on("dragend", function () {
        const point = locationMarker.getLatLng();
        setTemporaryMapLocation(point.lat, point.lng);
      });
    } else {
      locationMap.setView(defaultCenter, savedLocation ? 15 : 6);
      locationMarker.setLatLng(defaultCenter);
    }
    document.getElementById("confirmLocation").disabled = !mapSelectionConfirmed;
    requestAnimationFrame(function () { locationMap.invalidateSize(); });
  } catch (error) {
    console.error("Could not initialize the delivery location map:", error);
    setLocationMapNotice(t("mapUnavailable"), "error");
  }
}

function openProductDetail(product) {
  detailProduct = product;
  const productTypes = {
    "Kiyimlar": "apparel",
    "Poyabzal": "footwear",
    "Aksessuarlar": "accessories",
    "Elektronika": "electronics",
    "Uy va oshxona": "home",
    "Go‘zallik va parvarish": "beauty",
    "Sport": "sports",
    "Bolalar": "kids"
  };
  document.querySelector(".product-detail-dialog").dataset.productType =
    productTypes[product.category] || "apparel";
  detailPhotoUrls = Array.from(new Set(
    (Array.isArray(product.images) ? product.images : [])
      .concat(product.image_url ? [product.image_url] : [])
      .filter(function (url) { return typeof url === "string" && url.trim(); })
  )).slice(0, 8);
  currentDetailPhotoIndex = 0;
  renderDetailGallery();
  document.getElementById("productDetailCategory").textContent = product.category +
    (product.subcategory ? " · " + product.subcategory : "");
  document.getElementById("productDetailTitle").textContent = product.name;
  const detailPrice = document.getElementById("productDetailPrice");
  detailPrice.replaceChildren();
  const currentPrice = document.createElement("span");
  currentPrice.textContent = formatPrice(product.price);
  detailPrice.append(currentPrice);
  const oldPriceValue = Number(product.oldPrice);
  const currentPriceValue = Number(product.price);
  if (Number.isFinite(oldPriceValue) && Number.isFinite(currentPriceValue) &&
      currentPriceValue > 0 && oldPriceValue > currentPriceValue) {
    const oldPrice = document.createElement("del");
    oldPrice.textContent = formatPrice(product.oldPrice);
    detailPrice.append(oldPrice);
    const discount = document.createElement("span");
    discount.className = "product-detail-discount";
    const percent = Math.round((1 - currentPriceValue / oldPriceValue) * 100);
    if (percent > 0 && percent < 100) {
      discount.textContent = "-" + percent + "%";
      detailPrice.append(discount);
    }
  }
  const availability = document.getElementById("productAvailability");
  availability.classList.toggle("out-of-stock", supportsEnhancedProductFields && product.stock <= 0);
  availability.classList.toggle("stock-unknown", !supportsEnhancedProductFields);
  availability.textContent = !supportsEnhancedProductFields
    ? "Mavjudligini buyurtma tasdiqlanganda tekshiramiz"
    : product.stock > 0 ? "Omborda: " + product.stock + " ta" : "Hozircha mavjud emas";
  const colorsRoot = document.getElementById("productDetailColors");
  const colors = Array.from(new Set((product.colors || []).map(function (color) {
    return String(color).trim();
  }).filter(Boolean)));
  colorsRoot.replaceChildren();
  colors.forEach(function (color) {
    const colorChip = document.createElement("span");
    colorChip.className = "product-detail-color";
    colorChip.textContent = color;
    colorsRoot.append(colorChip);
  });
  document.getElementById("productDetailColorsWrap").hidden = colors.length === 0;
  document.getElementById("detailCustomerName").value = "";
  document.getElementById("detailCustomerPhone").value = "";
  document.getElementById("detailCustomerNote").value = "";
  document.getElementById("detailManualAddress").value = "";
  document.getElementById("detailManualAddress").hidden = true;
  selectedOrderLocations.delete(document.getElementById("productDetailOrderForm"));
  renderLocationSelection(document.getElementById("productDetailOrderForm"));
  setNotice(document.getElementById("detailOrderNotice"), "", "");

  const sizesRoot = document.getElementById("productDetailSizes");
  const sizesWrap = document.getElementById("productDetailSizesWrap");
  sizesRoot.replaceChildren();
  const availableSizes = getProductSizeOptions(product);
  const hasSelectableSizes = availableSizes.length > 0;
  sizesWrap.hidden = !hasSelectableSizes;
  document.getElementById("sizeGuideOpen").hidden =
    (product.category !== "Kiyimlar" || product.subcategory === "Bolalar kiyimi") &&
    !(product.category === "Sport" && product.subcategory === "Sport kiyimlari");
  selectedDetailSize = hasSelectableSizes ? "" : "Standart";
  if (!hasSelectableSizes) {
    openOverlay(document.getElementById("productDetailOverlay"));
    return;
  }
  availableSizes.forEach(function (size) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "product-detail-size";
    button.textContent = size;
    button.setAttribute("aria-pressed", "false");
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

attachGallerySwipe(document.querySelector(".product-detail-image-wrap"));
attachGallerySwipe(document.getElementById("productImageLightboxOverlay"));
document.getElementById("productImageOpen").addEventListener("click", function () {
  if (!detailPhotoUrls.length) return;
  openOverlay(document.getElementById("productImageLightboxOverlay"));
});
document.getElementById("detailGalleryPrevious").addEventListener("click", function () {
  moveDetailGallery(-1);
});
document.getElementById("detailGalleryNext").addEventListener("click", function () {
  moveDetailGallery(1);
});
document.getElementById("lightboxPrevious").addEventListener("click", function () {
  moveDetailGallery(-1);
});
document.getElementById("lightboxNext").addEventListener("click", function () {
  moveDetailGallery(1);
});
document.addEventListener("keydown", function (event) {
  if (!document.getElementById("productImageLightboxOverlay").classList.contains("open")) return;
  if (event.key === "ArrowLeft") moveDetailGallery(-1);
  if (event.key === "ArrowRight") moveDetailGallery(1);
});

document.getElementById("customerLocationButton").addEventListener("click", function () {
  openLocationPicker(orderForm);
});
document.getElementById("customerLocationChange").addEventListener("click", function () {
  openLocationPicker(orderForm);
});
function detectDetailLocation() {
  const form = document.getElementById("productDetailOrderForm");
  const button = document.getElementById("detailLocationButton");
  const manualAddress = document.getElementById("detailManualAddress");
  const summary = document.getElementById("detailLocationSummary");
  if (!navigator.geolocation) {
    manualAddress.hidden = false;
    summary.textContent = "Geolokatsiya ishlamayapti. Manzilni qo‘lda kiriting.";
    return;
  }
  button.disabled = true;
  button.textContent = "Lokatsiya aniqlanmoqda…";
  navigator.geolocation.getCurrentPosition(function (position) {
    const latitude = Number(position.coords.latitude);
    const longitude = Number(position.coords.longitude);
    selectedOrderLocations.set(form, { latitude: latitude, longitude: longitude });
    manualAddress.hidden = true;
    manualAddress.value = "";
    renderLocationSelection(form);
    button.disabled = false;
  }, function () {
    manualAddress.hidden = false;
    button.disabled = false;
    button.textContent = "Lokatsiyani qayta aniqlash";
    summary.textContent = "Ruxsat berilmadi yoki lokatsiya aniqlanmadi. Manzilni qo‘lda kiriting.";
  }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
}

document.getElementById("detailLocationButton").addEventListener("click", detectDetailLocation);
document.getElementById("detailLocationChange").addEventListener("click", detectDetailLocation);
document.getElementById("detailManualAddress").addEventListener("input", function (event) {
  const form = document.getElementById("productDetailOrderForm");
  const value = event.target.value.trim();
  if (value.length >= 5) {
    selectedOrderLocations.set(form, { manualAddress: value });
  } else {
    selectedOrderLocations.delete(form);
  }
  renderLocationSelection(form);
});
document.getElementById("useCurrentLocation").addEventListener("click", function (event) {
  if (!navigator.geolocation) {
    setLocationMapNotice(t("gpsUnavailable"), "error");
    return;
  }
  const button = event.currentTarget;
  button.disabled = true;
  setLocationMapNotice(t("gpsLoading"), "");
  navigator.geolocation.getCurrentPosition(function (position) {
    setTemporaryMapLocation(position.coords.latitude, position.coords.longitude);
    locationMap.setView([position.coords.latitude, position.coords.longitude], 16);
    button.disabled = false;
  }, function (error) {
    console.warn("Could not get the user's current location:", error.message);
    setLocationMapNotice(t("gpsUnavailable"), "error");
    button.disabled = false;
  }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
});
document.getElementById("confirmLocation").addEventListener("click", function () {
  if (!activeLocationForm || !mapSelectionConfirmed || !temporaryMapLocation) return;
  selectedOrderLocations.set(activeLocationForm, {
    latitude: temporaryMapLocation.latitude,
    longitude: temporaryMapLocation.longitude
  });
  renderLocationSelection(activeLocationForm);
  closeOverlay(document.getElementById("locationOverlay"));
  activeLocationForm = null;
});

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

function copyTextFallback(text) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.append(textarea);
  let copied = false;
  try {
    textarea.select();
    copied = document.execCommand("copy");
  } finally {
    textarea.remove();
  }
  if (!copied) throw new Error(t("shareCopyFailed"));
}

function copyProductShareText(text) {
  function useFallbackCopy(initialError) {
    try {
      copyTextFallback(text);
      showToast(t("shareCopied"));
    } catch (fallbackError) {
      console.error("Could not copy product link:", initialError, fallbackError);
      showToast(t("shareCopyFailed"), "error");
    }
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      Promise.resolve(navigator.clipboard.writeText(text)).then(function () {
        showToast(t("shareCopied"));
      }).catch(useFallbackCopy);
    } catch (error) {
      useFallbackCopy(error);
    }
    return;
  }

  useFallbackCopy(null);
}

function shareProductDetail() {
  if (!detailProduct) return;
  const shareUrl = new URL(window.location.href);
  shareUrl.hash = "product=" + encodeURIComponent(String(detailProduct.id));
  const productInfo = detailProduct.name + " — " + formatPrice(detailProduct.price);
  const shareData = { title: detailProduct.name, text: productInfo, url: shareUrl.toString() };
  const clipboardText = productInfo + "\n" + shareData.url;
  if (typeof navigator.share === "function") {
    function handleShareError(error) {
      if (error && error.name === "AbortError") return;
      copyProductShareText(clipboardText);
    }
    try {
      Promise.resolve(navigator.share(shareData)).then(function () {
        showToast(t("shareSuccess"));
      }).catch(handleShareError);
    } catch (error) {
      handleShareError(error);
    }
    return;
  }
  copyProductShareText(clipboardText);
}

let detailOrderSubmitting = false;
document.getElementById("productDetailOrderForm").addEventListener("submit", async function (event) {
  event.preventDefault();
  if (!detailProduct || detailOrderSubmitting) return;
  detailOrderSubmitting = true;
  const formData = new FormData(event.currentTarget);
  const name = String(formData.get("name") || "").trim();
  const phone = document.getElementById("detailCustomerPhone").value;
  const location = selectedOrderLocations.get(event.currentTarget);
  const note = String(formData.get("note") || "");
  const submit = document.getElementById("detailOrderSubmit");
  submit.disabled = true;
  try {
    await submitOrderRequest(name, phone, location, note,
      [{ product: detailProduct, size: selectedDetailSize, quantity: 1 }],
      submit,
      document.getElementById("detailOrderNotice"), false);
  } finally {
    detailOrderSubmitting = false;
    submit.disabled = false;
  }
});
document.getElementById("sizeGuideOpen").addEventListener("click", function () {
  openOverlay(document.getElementById("sizeGuideOverlay"));
});

document.getElementById("cartOpen").addEventListener("click", function () {
  renderCart();
  openOverlay(document.getElementById("cartOverlay"));
});

document.getElementById("checkoutCart").addEventListener("click", function () {
  if (cartProducts.length) openCheckout(cartProducts.slice());
});

function formatPhoneInput(event) {
  const input = event.target;
  const hasCountryCode = input.value.trimStart().startsWith("+");
  const digits = input.value.replace(/\D/g, "").slice(0, 15);
  input.value = (hasCountryCode ? "+" : "") + digits;
}

function normalizePhoneNumber(value) {
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+")) return "+" + digits;
  if (digits.length === 9) return "+998" + digits;
  if (digits.startsWith("998") && digits.length === 12) return "+" + digits;
  return "";
}
document.getElementById("customerPhone").addEventListener("input", formatPhoneInput);
document.getElementById("detailCustomerPhone").addEventListener("input", formatPhoneInput);

function populateCategorySubmenus() {
  document.querySelectorAll(".category-group").forEach(function (group) {
    const toggle = group.querySelector("[data-category]");
    const list = group.querySelector(".subcategory-list");
    if (!toggle || !list) return;
    const category = toggle.dataset.category;
    list.replaceChildren();
    (CATEGORY_CONFIG[category] || []).forEach(function (subcategory) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "subcategory-button";
      button.dataset.subcategory = subcategory;
      button.textContent = subcategory;
      list.append(button);
    });
  });
}

populateCategorySubmenus();

const categoryDrawerOpen = document.getElementById("categoryDrawerOpen");
const categoryDrawerClose = document.getElementById("categoryDrawerClose");
const categorySidebar = document.getElementById("categorySidebar");
const categorySidebarBackdrop = document.getElementById("categorySidebarBackdrop");

function setCategoryDrawer(open) {
  if (!categorySidebar || !categoryDrawerOpen || !categorySidebarBackdrop) return;
  categorySidebar.classList.toggle("open", open);
  categorySidebarBackdrop.hidden = !open;
  categoryDrawerOpen.setAttribute("aria-expanded", String(open));
  document.body.classList.toggle("category-drawer-open", open);
}

if (categoryDrawerOpen) categoryDrawerOpen.addEventListener("click", function () { setCategoryDrawer(true); });
if (categoryDrawerClose) categoryDrawerClose.addEventListener("click", function () { setCategoryDrawer(false); });
if (categorySidebarBackdrop) categorySidebarBackdrop.addEventListener("click", function () { setCategoryDrawer(false); });

document.getElementById("filters").addEventListener("click", function (event) {
  const subcategoryButton = event.target.closest("[data-subcategory]");
  if (subcategoryButton) {
    activeSubcategory = activeSubcategory === subcategoryButton.dataset.subcategory
      ? ""
      : subcategoryButton.dataset.subcategory;
    document.querySelectorAll(".subcategory-button").forEach(function (button) {
      button.classList.toggle("active", button.dataset.subcategory === activeSubcategory);
    });
    visibleCount = PRODUCTS_PER_PAGE;
    renderProducts();
    if (window.matchMedia("(max-width: 620px)").matches) setCategoryDrawer(false);
    return;
  }

  const button = event.target.closest("[data-category]");
  if (!button) return;
  const shouldExpand = button.classList.contains("category-toggle") &&
    button.getAttribute("aria-expanded") !== "true";
  activeCategory = button.dataset.category;
  activeSubcategory = "";
  visibleCount = PRODUCTS_PER_PAGE;
  document.querySelectorAll(".filter").forEach(function (filter) {
    filter.classList.toggle("active", filter === button);
  });
  document.querySelectorAll(".category-toggle").forEach(function (toggle) {
    toggle.setAttribute("aria-expanded", String(toggle === button && shouldExpand));
  });
  document.querySelectorAll(".subcategory-button").forEach(function (item) {
    item.classList.remove("active");
  });
  renderProducts();
  if (window.matchMedia("(max-width: 620px)").matches) setCategoryDrawer(false);
});

const itemCategory = document.getElementById("itemCategory");
const itemSubcategory = document.getElementById("itemSubcategory");
const subcategoryHint = document.getElementById("subcategoryHint");
function updateAdminSubcategories() {
  const subcategories = CATEGORY_CONFIG[itemCategory.value] || [];
  itemSubcategory.replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = subcategories.length ? "Kichik kategoriyani tanlang" : "Avval yuqoridagi kategoriyani tanlang";
  itemSubcategory.append(placeholder);
  subcategories.forEach(function (subcategory) {
    const option = document.createElement("option");
    option.value = subcategory;
    option.textContent = subcategory;
    itemSubcategory.append(option);
  });
  itemSubcategory.disabled = subcategories.length === 0;
  subcategoryHint.textContent = subcategories.length
    ? "Endi shu ro‘yxatdan mos kichik kategoriyani tanlang."
    : "Avval yuqoridagi “Kategoriya” maydonidan tanlang.";
}

if (itemCategory && itemSubcategory) {
  itemCategory.addEventListener("change", updateAdminSubcategories);
  adminForm.addEventListener("reset", function () {
    window.setTimeout(updateAdminSubcategories, 0);
  });
  updateAdminSubcategories();
}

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
    .select("id,name,category,subcategory,stock,colors,attributes,price,old_price,sizes,description,image_url,images,created_at")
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
  cartProducts = cartProducts.filter(function (entry) { return availableIds.has(entry.product.id); });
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
  pendingDeleteIds = [id];
  document.getElementById("deleteConfirmTitle").textContent = "Mahsulot o‘chirilsinmi?";
  openOverlay(document.getElementById("deleteConfirmOverlay"));
}

function updateAdminSelection() {
  const selectedCount = selectedProductIds.size;
  const selectAll = document.getElementById("selectAllProducts");
  document.getElementById("adminSelectedCount").textContent = selectedCount + " ta tanlandi";
  document.getElementById("deleteSelectedProducts").disabled = selectedCount === 0;
  selectAll.checked = allProducts.length > 0 && selectedCount === allProducts.length;
  selectAll.indeterminate = selectedCount > 0 && selectedCount < allProducts.length;
}

document.getElementById("selectAllProducts").addEventListener("change", function (event) {
  selectedProductIds.clear();
  if (event.currentTarget.checked) {
    allProducts.forEach(function (product) { selectedProductIds.add(product.id); });
  }
  document.querySelectorAll(".admin-product-select").forEach(function (checkbox) {
    checkbox.checked = event.currentTarget.checked;
  });
  updateAdminSelection();
});

document.getElementById("deleteSelectedProducts").addEventListener("click", function () {
  if (!isAdmin || selectedProductIds.size === 0) return;
  pendingDeleteIds = Array.from(selectedProductIds);
  document.getElementById("deleteConfirmTitle").textContent = pendingDeleteIds.length + " ta mahsulot o‘chirilsinmi?";
  openOverlay(document.getElementById("deleteConfirmOverlay"));
});

document.getElementById("cancelDelete").addEventListener("click", function () {
  pendingDeleteIds = [];
  closeOverlay(document.getElementById("deleteConfirmOverlay"));
});

document.getElementById("confirmDelete").addEventListener("click", async function () {
  const ids = pendingDeleteIds;
  pendingDeleteIds = [];
  closeOverlay(document.getElementById("deleteConfirmOverlay"));
  if (ids.length) await deleteProducts(ids);
});

async function deleteProducts(ids) {
  if (!isAdmin || !supabaseClient) return;
  try {
    const query = supabaseClient.from("products").delete();
    const { error } = ids.length === 1
      ? await query.eq("id", ids[0])
      : await query.in("id", ids);
    if (error) throw error;
    selectedProductIds.clear();
    document.querySelectorAll(".admin-product-select").forEach(function (checkbox) {
      checkbox.checked = false;
    });
    const deletedIds = new Set(ids);
    allProducts = allProducts.filter(function (product) { return !deletedIds.has(product.id); });
    cartProducts = cartProducts.filter(function (entry) { return !deletedIds.has(entry.product.id); });
    updateCartCount();
    renderProducts();
    renderCart();
    renderAdminList();
    updateAdminSelection();
    showToast(ids.length === 1 ? "Mahsulot o‘chirildi." : ids.length + " ta mahsulot o‘chirildi.");
  } catch (error) {
    console.error("Supabase product deletion failed:", error);
    showToast(await getErrorMessage(error, "Mahsulotlarni o‘chirib bo‘lmadi."), "error");
  }
}

function renderAdminList() {
  const list = document.getElementById("adminList");
  list.replaceChildren();
  const availableIds = new Set(allProducts.map(function (product) { return product.id; }));
  selectedProductIds.forEach(function (id) {
    if (!availableIds.has(id)) selectedProductIds.delete(id);
  });
  if (!allProducts.length) {
    const empty = document.createElement("p");
    empty.className = "notice";
    empty.textContent = "Hozircha mahsulot yo‘q.";
    list.append(empty);
    updateAdminSelection();
    return;
  }
  allProducts.forEach(function (product) {
    const row = document.createElement("div");
    row.className = "admin-row";
    const checkbox = document.createElement("input");
    checkbox.className = "admin-product-select";
    checkbox.type = "checkbox";
    checkbox.checked = selectedProductIds.has(product.id);
    checkbox.setAttribute("aria-label", product.name + " tanlash");
    checkbox.addEventListener("change", function () {
      if (checkbox.checked) selectedProductIds.add(product.id);
      else selectedProductIds.delete(product.id);
      updateAdminSelection();
    });
    const label = document.createElement("span");
    label.textContent = product.name + " · " + formatPrice(product.price);
    const remove = document.createElement("button");
    remove.className = "delete-button";
    remove.type = "button";
    remove.textContent = "O‘chirish";
    remove.addEventListener("click", function () { requestProductDelete(product.id); });
    row.append(checkbox, label, remove);
    list.append(row);
  });
  updateAdminSelection();
}

function renderProductImagePreviews() {
  productImagePreviews.replaceChildren();
  selectedProductFiles.forEach(function (file, index) {
    let previewUrl = selectedProductPreviewUrls.get(file);
    if (!previewUrl) {
      previewUrl = URL.createObjectURL(file);
      selectedProductPreviewUrls.set(file, previewUrl);
    }

    const preview = document.createElement("div");
    preview.className = "product-image-preview";
    const image = document.createElement("img");
    image.src = previewUrl;
    image.alt = "Mahsulot rasmi " + (index + 1);
    image.loading = "lazy";
    preview.append(image);

    if (index === 0) {
      const primaryBadge = document.createElement("span");
      primaryBadge.className = "product-image-primary";
      primaryBadge.textContent = "1-rasm (Asosiy)";
      preview.append(primaryBadge);
    }

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "product-image-remove";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", (index + 1) + "-rasmni olib tashlash");
    removeButton.addEventListener("click", function () {
      const removedFile = selectedProductFiles.splice(index, 1)[0];
      const removedUrl = selectedProductPreviewUrls.get(removedFile);
      if (removedUrl) URL.revokeObjectURL(removedUrl);
      selectedProductPreviewUrls.delete(removedFile);
      renderProductImagePreviews();
    });
    preview.append(removeButton);
    productImagePreviews.append(preview);
  });
}

function resetProductImagePreviews() {
  selectedProductFiles.forEach(function (file) {
    const previewUrl = selectedProductPreviewUrls.get(file);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    selectedProductPreviewUrls.delete(file);
  });
  selectedProductFiles.length = 0;
  productImageInput.value = "";
  renderProductImagePreviews();
}

productImageInput.addEventListener("change", function () {
  const newlySelectedFiles = Array.from(productImageInput.files || []);
  const availableSlots = Math.max(0, 8 - selectedProductFiles.length);
  selectedProductFiles.push.apply(selectedProductFiles, newlySelectedFiles.slice(0, availableSlots));
  productImageInput.value = "";
  renderProductImagePreviews();
  if (newlySelectedFiles.length > availableSlots) {
    showToast("Ko‘pi bilan 8 ta rasm tanlash mumkin.", "error");
  }
});

function compressProductImage(file) {
  return new Promise(function (resolve, reject) {
    const sourceUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = function () {
      URL.revokeObjectURL(sourceUrl);
      try {
        if (!image.naturalWidth || !image.naturalHeight) {
          throw new Error("Rasmni o‘qib bo‘lmadi.");
        }

        const scale = Math.min(1, 1200 / image.naturalWidth);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.naturalWidth * scale);
        canvas.height = Math.round(image.naturalHeight * scale);
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Rasmni siqish uchun canvas yaratib bo‘lmadi.");

        context.fillStyle = "#fff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(function (blob) {
          try {
            if (!blob) throw new Error("Rasmni JPEG formatiga o‘tkazib bo‘lmadi.");
            const baseName = file.name.replace(/\.[^.]+$/, "");
            resolve(new File([blob], baseName + ".jpg", {
              type: "image/jpeg",
              lastModified: file.lastModified
            }));
          } catch (error) {
            reject(error);
          }
        }, "image/jpeg", 0.82);
      } catch (error) {
        reject(error);
      }
    };
    image.onerror = function () {
      URL.revokeObjectURL(sourceUrl);
      reject(new Error("Tanlangan rasmni ochib bo‘lmadi."));
    };
    image.src = sourceUrl;
  });
}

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
    const subcategory = String(data.get("subcategory") || "");
    const stock = Number(data.get("stock") || 0);
    const colors = String(data.get("colors") || "")
      .split(",")
      .map(function (color) { return color.trim(); })
      .filter(Boolean);
    const attributesText = String(data.get("attributes") || "").trim();
    let attributes = {};
    if (attributesText) {
      attributesText.split(/\n|;/).forEach(function (line) {
        const parts = line.split(":");
        if (parts.length >= 2) attributes[parts.shift().trim()] = parts.join(":").trim();
      });
    }
    const price = Number(data.get("price"));
    const oldPriceRaw = String(data.get("oldPrice") || "").trim();
    const oldPrice = oldPriceRaw ? Number(oldPriceRaw) : null;
    const description = String(data.get("description") || "").trim();

    if (!name || !category || !subcategory || !Number.isSafeInteger(price) || price < 1) {
      throw new Error("Nom, asosiy kategoriya, kichik kategoriya va butun narxni kiriting.");
    }
    if (!Object.prototype.hasOwnProperty.call(CATEGORY_CONFIG, category)) {
      throw new Error("Noto‘g‘ri asosiy kategoriya.");
    }
    if (!CATEGORY_CONFIG[category].includes(subcategory)) {
      throw new Error("Tanlangan kichik kategoriya asosiy kategoriya bilan mos kelishi kerak.");
    }
    if (!Number.isSafeInteger(stock) || stock < 0) {
      throw new Error("Ombordagi miqdor 0 yoki undan katta butun son bo‘lishi kerak.");
    }

    if (oldPrice !== null && (!Number.isSafeInteger(oldPrice) || oldPrice <= price)) {
      throw new Error("Eski narx joriy narxdan yuqori bo‘lishi kerak.");
    }

    const files = selectedProductFiles.slice();
    if (files.length > 8) {
      throw new Error("Ko‘pi bilan 8 ta rasm tanlash mumkin.");
    }
    if (!supportsEnhancedProductFields && (oldPrice !== null || files.length > 1)) {
      throw new Error("Eski narx va ko‘p rasmlar uchun avval supabase-setup.sql orqali bazani yangilang.");
    }
    const imageUrls = [];
    for (const file of files) {
      if (file.size > 5 * 1024 * 1024 || !file.type.startsWith("image/")) {
        throw new Error("Har bir rasm 5 MB dan kichik va rasm formatida bo‘lishi kerak.");
      }
      const compressedFile = await compressProductImage(file);
      const safeName = compressedFile.name.replace(/[^\w.-]/g, "_");
      const uniqueName = typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : String(Date.now()) + "-" + imageUrls.length;
      const path = uniqueName + "-" + safeName;
      const { error: uploadError } = await supabaseClient.storage
        .from("products")
        .upload(path, compressedFile, { cacheControl: "3600", upsert: false, contentType: "image/jpeg" });
      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabaseClient.storage.from("products").getPublicUrl(path);
      imageUrls.push(publicUrlData.publicUrl);
    }

    const productPayload = {
      name: name,
      category: category,
      price: price,
      sizes: getProductSizeOptions({ category: category, subcategory: subcategory }),
      description: description,
      image_url: imageUrls[0] || null
    };
    if (supportsEnhancedProductFields) {
      productPayload.subcategory = subcategory;
      productPayload.stock = stock;
      productPayload.colors = colors;
      productPayload.attributes = attributes;
      productPayload.old_price = oldPrice;
      productPayload.images = imageUrls;
    }
    const { error } = await supabaseClient.from("products").insert(productPayload);
    if (error) throw error;

    adminForm.reset();
    updateAdminSubcategories();
    resetProductImagePreviews();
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

let pendingOrderRequestId = "";
let pendingOrderFingerprint = "";

function createOrderRequestId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  if (typeof crypto.getRandomValues !== "function") {
    throw new Error("Xavfsiz buyurtma identifikatori yaratilmadi. HTTPS orqali qayta urinib ko‘ring.");
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, function (byte) { return byte.toString(16).padStart(2, "0"); }).join("");
  return hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-" + hex.slice(12, 16) + "-" +
    hex.slice(16, 20) + "-" + hex.slice(20);
}

async function sendGuestOrder(payload) {
  const response = await fetch(SUPABASE_URL + "/functions/v1/send-telegram-order", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": SUPABASE_ANON_KEY,
      "Authorization": "Bearer " + SUPABASE_ANON_KEY
    },
    body: JSON.stringify(payload)
  });
  const responseText = await response.text();
  let data;
  try {
    data = responseText ? JSON.parse(responseText) : null;
  } catch (error) {
    console.error("Order Edge Function returned invalid JSON:", error);
    throw new Error("Buyurtma xizmatidan noto‘g‘ri javob olindi (HTTP " + response.status + ").");
  }
  if (!response.ok || !data || data.ok !== true || typeof data.order_number !== "string") {
    const message = data && typeof data.error === "string"
      ? data.error
      : "HTTP " + response.status;
    throw new Error("Buyurtmani yuborib bo‘lmadi: " + message);
  }
  return data;
}

async function submitOrderRequest(name, phone, location, note, items, submit, notice, clearCart) {
  const normalizedPhone = normalizePhoneNumber(phone);
  const latitude = location && Number.isFinite(Number(location.latitude)) ? Number(location.latitude) : null;
  const longitude = location && Number.isFinite(Number(location.longitude)) ? Number(location.longitude) : null;
  const normalizedAddress = location && location.manualAddress
    ? String(location.manualAddress).trim()
    : (latitude !== null && longitude !== null
    ? "Koordinatalar: " + latitude.toFixed(6) + ", " + longitude.toFixed(6)
    : "");
  const normalizedNote = note.trim();
  if (!location) {
    setNotice(notice, t("selectLocationError"), "error");
    showToast(t("selectLocationError"), "error");
    return false;
  }
  if (
    name.length < 2 ||
    name.length > 100 ||
    !/^\+[1-9]\d{6,14}$/.test(normalizedPhone) ||
    normalizedAddress.length < 5 ||
    normalizedAddress.length > 500 ||
    (latitude !== null && (latitude < -90 || latitude > 90)) ||
    (longitude !== null && (longitude < -180 || longitude > 180)) ||
    normalizedNote.length > 1000 ||
    !items.length ||
    items.length > 20 ||
    items.some(function (entry) {
      return !entry.product.id || !entry.size || !Number.isInteger(entry.quantity) ||
        entry.quantity < 1 || entry.quantity > 99;
    })
  ) {
    setNotice(notice, t("incompleteOrder"), "error");
    showToast(t("checkOrder"), "error");
    return false;
  }
  submit.disabled = true;
  setNotice(notice, t("sendingOrder"), "");
  try {
    const orderPayload = {
      name: name,
      phone: normalizedPhone,
      address: normalizedAddress,
      latitude: latitude,
      longitude: longitude,
      note: normalizedNote,
      items: items.map(function (entry) {
        return {
          product_id: String(entry.product.id),
          size: entry.size,
          quantity: entry.quantity
        };
      })
    };
    const fingerprint = JSON.stringify(orderPayload);
    if (!pendingOrderRequestId || fingerprint !== pendingOrderFingerprint) {
      pendingOrderRequestId = createOrderRequestId();
      pendingOrderFingerprint = fingerprint;
    }
    orderPayload.request_id = pendingOrderRequestId;
    const result = await sendGuestOrder(orderPayload);
    pendingOrderRequestId = "";
    pendingOrderFingerprint = "";

    closeOverlay(document.getElementById("orderOverlay"));
    closeOverlay(document.getElementById("productDetailOverlay"));
    if (clearCart) {
      cartProducts = [];
      updateCartCount();
      renderCart();
      renderProducts();
      orderForm.reset();
      selectedOrderLocations.delete(orderForm);
      renderLocationSelection(orderForm);
    } else {
      const detailForm = document.getElementById("productDetailOrderForm");
      selectedOrderLocations.delete(detailForm);
      renderLocationSelection(detailForm);
    }
    document.getElementById("productDetailOrderForm").reset();
    showToast(t("orderNumberNotice").replace("{}", result.order_number));
    openOverlay(document.getElementById("confirmationOverlay"));
    return true;
  } catch (error) {
    console.error("Guest order submission failed:", error);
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
  const formData = new FormData(orderForm);
  const name = String(formData.get("name") || "").trim();
  const phone = document.getElementById("customerPhone").value;
  const location = selectedOrderLocations.get(orderForm);
  const note = String(formData.get("note") || "");
  const submit = orderForm.querySelector('button[type="submit"]');
  await submitOrderRequest(name, phone, location, note, checkoutProducts, submit, orderNotice, true);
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
