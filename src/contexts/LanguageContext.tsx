import { createContext, useContext, useState, useEffect, ReactNode } from "react";

type Lang = "he" | "en";

interface LanguageContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
  isRTL: boolean;
}

const translations: Record<string, Record<Lang, string>> = {
  // Landing
  "landing.title": { he: "אנדרגראונד", en: "UNDERGROUND" },
  "landing.subtitle1": { he: "רשת מוצפנת. גישה בהזמנה בלבד.", en: "Encrypted network. Invite only." },
  "landing.subtitle2": { he: "קבל את הלינק שלך. היכנס לחנות. בצע את ההזמנה.", en: "Get your link. Enter the store. Place your order." },
  "landing.encrypted": { he: "מוצפן", en: "Encrypted" },
  "landing.anonymous": { he: "אנונימי", en: "Anonymous" },
  "landing.secure": { he: "מאובטח", en: "Secure" },
  "landing.openStore": { he: "פתח חנות ברשת", en: "Open a Store" },
  "landing.howItWorks": { he: "איך זה עובד", en: "How It Works" },
  "landing.step1Title": { he: "פתח חנות", en: "Open a Store" },
  "landing.step1Desc": { he: "הירשם, בחר שם, שלם בקריפטו. החנות שלך תאושר תוך דקות.", en: "Sign up, choose a name, pay with crypto. Your store will be approved within minutes." },
  "landing.step2Title": { he: "שתף את הלינק", en: "Share the Link" },
  "landing.step2Desc": { he: "כל חנות מקבלת כתובת ייחודית. שתף רק עם מי שאתה רוצה.", en: "Each store gets a unique address. Share only with who you want." },
  "landing.step3Title": { he: "קבל הזמנות", en: "Receive Orders" },
  "landing.step3Desc": { he: "הלקוחות מזמינים ישירות. תשלום במזומן. פשוט ומאובטח.", en: "Customers order directly. Cash payment. Simple and secure." },

  // Dropdown / Nav
  "nav.myProfile": { he: "הפרופיל שלי", en: "My Profile" },
  "nav.openNewStore": { he: "פתח חנות חדשה", en: "Open New Store" },
  "nav.adminPanel": { he: "פאנל אדמין", en: "Admin Panel" },
  "nav.logout": { he: "יציאה", en: "Logout" },
  "nav.login": { he: "התחברות", en: "Login" },
  "nav.register": { he: "הרשמה", en: "Register" },
  "nav.language": { he: "English", en: "עברית" },

  // Login
  "login.title": { he: "התחברות מאובטחת", en: "Secure Login" },
  "login.username": { he: "שם משתמש", en: "Username" },
  "login.password": { he: "סיסמה", en: "Password" },
  "login.submit": { he: "התחבר", en: "Log In" },
  "login.loading": { he: "מתחבר...", en: "Logging in..." },
  "login.noAccount": { he: "אין לך חשבון?", en: "Don't have an account?" },
  "login.blocked": { he: "נחסם זמנית", en: "Temporarily blocked" },
  "login.tryAgain": { he: "נסה שוב בעוד", en: "Try again in" },
  "login.seconds": { he: "שניות", en: "seconds" },
  "login.tooMany": { he: "יותר מדי ניסיונות", en: "Too many attempts" },
  "login.tooManyDesc": { he: "החשבון נחסם לדקה. נסה שוב מאוחר יותר.", en: "Account locked for one minute. Try again later." },
  "login.error": { he: "שגיאה", en: "Error" },
  "login.errorDesc": { he: "שם משתמש או סיסמה שגויים", en: "Invalid username or password" },

  // Register
  "register.title": { he: "הרשמה מאובטחת", en: "Secure Registration" },
  "register.username": { he: "שם משתמש (באנגלית)", en: "Username (English)" },
  "register.displayName": { he: "שם תצוגה (אופציונלי)", en: "Display Name (optional)" },
  "register.phone": { he: "טלפון (אופציונלי)", en: "Phone (optional)" },
  "register.password": { he: "סיסמה (8+ תווים, אותיות, מספרים, סימנים)", en: "Password (8+ chars, letters, numbers, symbols)" },
  "register.submit": { he: "צור חשבון מאובטח", en: "Create Secure Account" },
  "register.loading": { he: "נרשם...", en: "Registering..." },
  "register.hasAccount": { he: "כבר יש לך חשבון?", en: "Already have an account?" },
  "register.success": { he: "נרשמת בהצלחה!", en: "Registered successfully!" },
  "register.welcome": { he: "ברוך הבא לאנדרגראונד", en: "Welcome to Underground" },
  "register.passwordStrength": { he: "חוזק סיסמה:", en: "Password strength:" },
  "register.usernameExists": { he: "שם משתמש כבר קיים", en: "Username already exists" },
  "register.errorGeneric": { he: "שגיאה בהרשמה", en: "Registration error" },

  // Profile
  "profile.title": { he: "פרופיל", en: "Profile" },
  "profile.back": { he: "חזרה", en: "Back" },
  "profile.phone": { he: "טלפון", en: "Phone" },
  "profile.notSet": { he: "לא הוגדר", en: "Not set" },
  "profile.joinDate": { he: "תאריך הצטרפות", en: "Join Date" },
  "profile.security": { he: "אבטחה", en: "Security" },
  "profile.securityDesc": { he: "החשבון שלך מוגן בהצפנה מקצה לקצה. כל הנתונים מאוחסנים בצורה מוצפנת עם גישה מבוססת תפקידים.", en: "Your account is protected with end-to-end encryption. All data is stored encrypted with role-based access." },
  "profile.signOut": { he: "התנתק", en: "Sign Out" },
  "profile.loading": { he: "טוען...", en: "Loading..." },

  // Store
  "store.products": { he: "מוצרים", en: "Products" },
  "store.categories": { he: "קטגוריות", en: "Categories" },
  "store.posts": { he: "פוסטים", en: "Posts" },
  "store.noDescription": { he: "אין תיאור", en: "No description" },
  "store.editStore": { he: "ערוך חנות", en: "Edit Store" },
  "store.orderNow": { he: "הזמן עכשיו", en: "Order Now" },
  "store.share": { he: "שתף", en: "Share" },
  "store.linkCopied": { he: "הלינק הועתק!", en: "Link copied!" },
  "store.all": { he: "הכל", en: "All" },
  "store.noProducts": { he: "אין מוצרים עדיין", en: "No products yet" },
  "store.addFirstProduct": { he: "+ הוסף מוצר ראשון", en: "+ Add first product" },
  "store.adminWillAdd": { he: "המנהל יוסיף מוצרים בקרוב", en: "Admin will add products soon" },
  "store.noContent": { he: "אין תוכן עדיין", en: "No content yet" },
  "store.about": { he: "אודות", en: "About" },
  "store.contact": { he: "יצירת קשר", en: "Contact" },
  "store.delivery": { he: "משלוח", en: "Delivery" },
  "store.deliveryFee": { he: "דמי משלוח:", en: "Delivery fee:" },
  "store.minOrder": { he: "הזמנה מינימלית:", en: "Minimum order:" },
  "store.home": { he: "בית", en: "Home" },
  "store.store": { he: "חנות", en: "Store" },
  "store.cart": { he: "עגלה", en: "Cart" },
  "store.orders": { he: "הזמנות", en: "Orders" },
  "store.searchProducts": { he: "חפש מוצרים...", en: "Search products..." },
  "store.categoryImageUpdated": { he: "תמונת קטגוריה עודכנה", en: "Category image updated" },
  "store.imageUploadError": { he: "שגיאה בהעלאת תמונה", en: "Error uploading image" },

  // Strain types
  "strain.indica": { he: "אינדיקה", en: "Indica" },
  "strain.sativa": { he: "סאטיבה", en: "Sativa" },
  "strain.hybrid": { he: "היברידי", en: "Hybrid" },

  // Product detail
  "product.priceList": { he: "מחירון", en: "Price List" },
  "product.quantity": { he: "כמות:", en: "Quantity:" },
  "product.addToCart": { he: "הוסף לעגלה", en: "Add to Cart" },
  "product.addedToCart": { he: "נוסף לעגלה", en: "Added to cart" },
  "product.notFound": { he: "מוצר לא נמצא", en: "Product not found" },

  // Cart
  "cart.title": { he: "עגלת קניות", en: "Shopping Cart" },
  "cart.empty": { he: "העגלה ריקה", en: "Cart is empty" },
  "cart.backToStore": { he: "חזרה לחנות", en: "Back to store" },
  "cart.subtotal": { he: "סה\"כ מוצרים", en: "Subtotal" },
  "cart.deliveryFee": { he: "משלוח", en: "Delivery" },
  "cart.total": { he: "סה\"כ", en: "Total" },
  "cart.checkout": { he: "המשך לתשלום", en: "Proceed to Checkout" },
  "cart.perUnit": { he: "ליחידה", en: "per unit" },

  // Checkout
  "checkout.title": { he: "תשלום", en: "Checkout" },
  "checkout.paymentMethod": { he: "💰 אמצעי תשלום", en: "💰 Payment Method" },
  "checkout.cashOnly": { he: "💵 תשלום במזומן בלבד", en: "💵 Cash Payment Only" },
  "checkout.cashDesc": { he: "התשלום יתבצע בעת קבלת המשלוח", en: "Payment upon delivery" },
  "checkout.transferDesc": { he: "העבר את הסכום לכתובת הארנק ושלח הזמנה", en: "Transfer the amount to the wallet address and submit order" },
  "checkout.selectPayment": { he: "יש לבחור אמצעי תשלום", en: "Please select a payment method" },
  "checkout.address": { he: "כתובת למשלוח", en: "Delivery address" },
  "checkout.phone": { he: "טלפון", en: "Phone" },
  "checkout.notes": { he: "הערות להזמנה (אופציונלי)", en: "Order notes (optional)" },
  "checkout.totalToPay": { he: "סה\"כ לתשלום", en: "Total to Pay" },
  "checkout.submit": { he: "אשר הזמנה", en: "Confirm Order" },
  "checkout.submitting": { he: "שולח הזמנה...", en: "Submitting order..." },
  "checkout.loginFirst": { he: "יש להתחבר תחילה", en: "Please log in first" },
  "checkout.minOrder": { he: "הזמנה מינימלית", en: "Minimum order" },
  "checkout.minOrderDesc": { he: "הזמנה מינימלית בחנות זו היא", en: "Minimum order in this store is" },
  "checkout.success": { he: "ההזמנה נשלחה!", en: "Order submitted!" },
  "checkout.successDesc": { he: "נעדכן אותך כשהיא בדרך", en: "We'll update you when it's on the way" },
  "checkout.errorSubmit": { he: "שגיאה בשליחת ההזמנה", en: "Error submitting order" },
  "checkout.phoneRequired": { he: "מספר טלפון נדרש", en: "Phone number required" },

  // Orders
  "orders.title": { he: "ההזמנות שלי", en: "My Orders" },
  "orders.loginRequired": { he: "יש להתחבר כדי לצפות בהזמנות", en: "Please log in to view orders" },
  "orders.none": { he: "אין הזמנות עדיין", en: "No orders yet" },

  // Order status
  "status.received": { he: "התקבלה", en: "Received" },
  "status.preparing": { he: "בהכנה", en: "Preparing" },
  "status.en_route": { he: "בדרך", en: "On the Way" },
  "status.delivered": { he: "נמסרה", en: "Delivered" },
  "status.cancelled": { he: "בוטלה", en: "Cancelled" },

  // Order tracking
  "tracking.title": { he: "מעקב הזמנה", en: "Order Tracking" },
  "tracking.cancelled": { he: "ההזמנה בוטלה", en: "Order cancelled" },
  "tracking.details": { he: "פרטי הזמנה", en: "Order Details" },
  "tracking.address": { he: "כתובת:", en: "Address:" },
  "tracking.phone": { he: "טלפון:", en: "Phone:" },
  "tracking.notes": { he: "הערות:", en: "Notes:" },
  "tracking.date": { he: "תאריך:", en: "Date:" },
  "tracking.items": { he: "פריטים", en: "Items" },
  "tracking.loadingItems": { he: "טוען פריטים...", en: "Loading items..." },
  "tracking.notFound": { he: "הזמנה לא נמצאה", en: "Order not found" },
  "tracking.onTheWay": { he: "בדרך אליך", en: "On the way" },
  "tracking.product": { he: "מוצר", en: "Product" },

  // Admin Dashboard
  "admin.backToStore": { he: "← חזרה לחנות", en: "← Back to Store" },
  "admin.manage": { he: "ניהול", en: "Manage" },
  "admin.todayOrders": { he: "הזמנות היום", en: "Today's Orders" },
  "admin.todayRevenue": { he: "הכנסות היום", en: "Today's Revenue" },
  "admin.pending": { he: "ממתינות", en: "Pending" },
  "admin.products": { he: "מוצרים", en: "Products" },
  "admin.productsDesc": { he: "ניהול מוצרים ומחירים", en: "Manage products & pricing" },
  "admin.categoriesDesc": { he: "ניהול קטגוריות", en: "Manage categories" },
  "admin.ordersDesc": { he: "ניהול הזמנות ומשלוחים", en: "Manage orders & delivery" },
  "admin.content": { he: "תוכן", en: "Content" },
  "admin.contentDesc": { he: "פוסטים, סטוריז ומבצעים", en: "Posts, stories & promotions" },
  "admin.settings": { he: "הגדרות", en: "Settings" },
  "admin.settingsDesc": { he: "הגדרות חנות ועיצוב", en: "Store settings & design" },
  "admin.noPermission": { he: "אין לך הרשאה לצפות בדף זה", en: "You don't have permission to view this page" },

  // Admin Products
  "adminProducts.title": { he: "ניהול מוצרים", en: "Manage Products" },
  "adminProducts.newProduct": { he: "מוצר חדש", en: "New Product" },
  "adminProducts.editProduct": { he: "עריכת מוצר", en: "Edit Product" },
  "adminProducts.images": { he: "תמונות", en: "Images" },
  "adminProducts.addImage": { he: "הוסף תמונה", en: "Add image" },
  "adminProducts.nameHe": { he: "שם המוצר (עברית)", en: "Product name (Hebrew)" },
  "adminProducts.nameEn": { he: "שם באנגלית", en: "Name in English" },
  "adminProducts.description": { he: "תיאור המוצר", en: "Product description" },
  "adminProducts.strainType": { he: "סוג זן", en: "Strain type" },
  "adminProducts.category": { he: "קטגוריה", en: "Category" },
  "adminProducts.noCategory": { he: "ללא קטגוריה", en: "No category" },
  "adminProducts.priceTiers": { he: "מחירון (לפי כמות)", en: "Price tiers (by quantity)" },
  "adminProducts.addTier": { he: "+ הוסף דרגת מחיר", en: "+ Add price tier" },
  "adminProducts.deleteProduct": { he: "מחק מוצר", en: "Delete product" },
  "adminProducts.deleteConfirm": { he: "למחוק את המוצר?", en: "Delete this product?" },
  "adminProducts.updated": { he: "המוצר עודכן", en: "Product updated" },
  "adminProducts.created": { he: "המוצר נוצר", en: "Product created" },
  "adminProducts.deleted": { he: "המוצר הוסר", en: "Product removed" },
  "adminProducts.noProducts": { he: "אין מוצרים", en: "No products" },
  "adminProducts.addFirst": { he: "הוסף מוצר ראשון", en: "Add first product" },
  "adminProducts.save": { he: "שמור", en: "Save" },
  "adminProducts.saving": { he: "שומר...", en: "Saving..." },

  // Admin Categories
  "adminCategories.title": { he: "ניהול קטגוריות", en: "Manage Categories" },
  "adminCategories.editCategory": { he: "עריכת קטגוריה", en: "Edit Category" },
  "adminCategories.newSubCategory": { he: "תת-קטגוריה חדשה", en: "New Sub-category" },
  "adminCategories.newMainCategory": { he: "קטגוריה ראשית חדשה", en: "New Main Category" },
  "adminCategories.categoryType": { he: "סוג קטגוריה", en: "Category type" },
  "adminCategories.mainCategory": { he: "קטגוריה ראשית (עצמאית)", en: "Main category (standalone)" },
  "adminCategories.subOf": { he: "תת-קטגוריה של:", en: "Sub-category of:" },
  "adminCategories.nameHe": { he: "שם הקטגוריה (עברית)", en: "Category name (Hebrew)" },
  "adminCategories.nameEn": { he: "שם באנגלית", en: "Name in English" },
  "adminCategories.image": { he: "תמונת קטגוריה", en: "Category image" },
  "adminCategories.changeImage": { he: "החלף תמונה", en: "Change image" },
  "adminCategories.addImage": { he: "הוסף תמונה", en: "Add image" },
  "adminCategories.deleteConfirm": { he: "למחוק את הקטגוריה?", en: "Delete this category?" },
  "adminCategories.updated": { he: "הקטגוריה עודכנה", en: "Category updated" },
  "adminCategories.created": { he: "הקטגוריה נוצרה", en: "Category created" },
  "adminCategories.deleted": { he: "הקטגוריה הוסרה", en: "Category removed" },
  "adminCategories.mainLabel": { he: "קטגוריה ראשית", en: "Main category" },
  "adminCategories.subCategories": { he: "תת-קטגוריות", en: "sub-categories" },
  "adminCategories.standalone": { he: "קטגוריות עצמאיות", en: "Standalone categories" },
  "adminCategories.none": { he: "אין קטגוריות", en: "No categories" },
  "adminCategories.addFirst": { he: "הוסף קטגוריה ראשונה", en: "Add first category" },
  "adminCategories.update": { he: "עדכן", en: "Update" },
  "adminCategories.create": { he: "צור", en: "Create" },

  // Admin Orders
  "adminOrders.title": { he: "ניהול הזמנות", en: "Manage Orders" },
  "adminOrders.all": { he: "הכל", en: "All" },
  "adminOrders.showItems": { he: "הצג פריטים", en: "Show items" },
  "adminOrders.hideItems": { he: "הסתר פריטים", en: "Hide items" },
  "adminOrders.cancel": { he: "ביטול", en: "Cancel" },
  "adminOrders.cancelConfirm": { he: "לבטל את ההזמנה?", en: "Cancel this order?" },
  "adminOrders.cancelled": { he: "ההזמנה בוטלה", en: "Order cancelled" },
  "adminOrders.statusUpdated": { he: "הסטטוס עודכן ל", en: "Status updated to" },
  "adminOrders.noOrders": { he: "אין הזמנות", en: "No orders" },
  "adminOrders.noOrdersInStatus": { he: "אין הזמנות בסטטוס", en: "No orders with status" },

  // Admin Content
  "adminContent.title": { he: "ניהול תוכן", en: "Manage Content" },
  "adminContent.newContent": { he: "תוכן חדש", en: "New Content" },
  "adminContent.post": { he: "פוסט", en: "Post" },
  "adminContent.story": { he: "סטורי", en: "Story" },
  "adminContent.highlight": { he: "היילייט", en: "Highlight" },
  "adminContent.reel": { he: "ריל", en: "Reel" },
  "adminContent.addMedia": { he: "הוסף מדיה", en: "Add media" },
  "adminContent.contentTitle": { he: "כותרת", en: "Title" },
  "adminContent.caption": { he: "כיתוב...", en: "Caption..." },
  "adminContent.publish": { he: "פרסם", en: "Publish" },
  "adminContent.created": { he: "התוכן נוצר", en: "Content created" },
  "adminContent.deleted": { he: "התוכן הוסר", en: "Content removed" },
  "adminContent.none": { he: "אין תוכן", en: "No content" },
  "adminContent.createFirst": { he: "צור תוכן ראשון", en: "Create first content" },

  // Admin Settings
  "adminSettings.title": { he: "הגדרות חנות", en: "Store Settings" },
  "adminSettings.storeDetails": { he: "פרטי חנות", en: "Store Details" },
  "adminSettings.storeName": { he: "שם החנות", en: "Store Name" },
  "adminSettings.bio": { he: "ביו / תיאור", en: "Bio / Description" },
  "adminSettings.contactPhone": { he: "טלפון ליצירת קשר", en: "Contact Phone" },
  "adminSettings.logo": { he: "לוגו", en: "Logo" },
  "adminSettings.changeLogo": { he: "החלף לוגו", en: "Change Logo" },
  "adminSettings.coverImage": { he: "תמונת כיסוי", en: "Cover Image" },
  "adminSettings.changeCover": { he: "החלף כיסוי", en: "Change Cover" },
  "adminSettings.addCover": { he: "הוסף כיסוי", en: "Add Cover" },
  "adminSettings.empty": { he: "ריק", en: "Empty" },
  "adminSettings.channels": { he: "ערוצי תקשורת", en: "Communication Channels" },
  "adminSettings.whatsappNumber": { he: "מספר WhatsApp (עם קידומת, לדוג׳ 972501234567)", en: "WhatsApp number (with country code, e.g. 972501234567)" },
  "adminSettings.telegramUser": { he: "שם משתמש טלגרם (בלי @) או מספר", en: "Telegram username (without @) or number" },
  "adminSettings.deliveryTitle": { he: "משלוח", en: "Delivery" },
  "adminSettings.deliveryFee": { he: "דמי משלוח (₪)", en: "Delivery fee (₪)" },
  "adminSettings.minOrder": { he: "הזמנה מינימלית (₪)", en: "Minimum order (₪)" },
  "adminSettings.deliveryZones": { he: "אזורי משלוח", en: "Delivery Zones" },
  "adminSettings.addZone": { he: "הוסף אזור (לדוג׳: תל אביב)", en: "Add zone (e.g. Tel Aviv)" },
  "adminSettings.cryptoPayments": { he: "אפשרויות תשלום קריפטו", en: "Crypto Payment Options" },
  "adminSettings.addNewOption": { he: "הוסף אפשרות חדשה", en: "Add New Option" },
  "adminSettings.coinPlaceholder": { he: "מטבע (BTC, ETH...)", en: "Coin (BTC, ETH...)" },
  "adminSettings.networkPlaceholder": { he: "רשת (TRC20, ERC20...)", en: "Network (TRC20, ERC20...)" },
  "adminSettings.walletPlaceholder": { he: "כתובת ארנק", en: "Wallet address" },
  "adminSettings.add": { he: "הוסף", en: "Add" },
  "adminSettings.theme": { he: "ערכת נושא", en: "Theme" },
  "adminSettings.primaryColor": { he: "צבע ראשי (HSL)", en: "Primary color (HSL)" },
  "adminSettings.accentColor": { he: "צבע אקסנט (HSL)", en: "Accent color (HSL)" },
  "adminSettings.bgColor": { he: "צבע רקע (HSL)", en: "Background color (HSL)" },
  "adminSettings.save": { he: "שמור הגדרות", en: "Save Settings" },
  "adminSettings.saving": { he: "שומר...", en: "Saving..." },
  "adminSettings.saved": { he: "ההגדרות נשמרו", en: "Settings saved" },
  "adminSettings.paymentAdded": { he: "אפשרות תשלום נוספה", en: "Payment option added" },
  "adminSettings.paymentDeleted": { he: "אפשרות תשלום נמחקה", en: "Payment option removed" },

  // Onboard
  "onboard.title": { he: "פתיחת חנות", en: "Open a Store" },
  "onboard.back": { he: "חזרה", en: "Back" },
  "onboard.cancel": { he: "ביטול", en: "Cancel" },
  "onboard.step1": { he: "פרטי חנות", en: "Store Details" },
  "onboard.step2": { he: "תשלום", en: "Payment" },
  "onboard.step3": { he: "סיכום", en: "Summary" },
  "onboard.storeDetails": { he: "פרטי החנות", en: "Store Details" },
  "onboard.tellUs": { he: "ספר לנו על החנות שלך", en: "Tell us about your store" },
  "onboard.storeName": { he: "שם החנות *", en: "Store Name *" },
  "onboard.storeNamePlaceholder": { he: "למשל: Cannabis Club", en: "e.g. Cannabis Club" },
  "onboard.slugLabel": { he: "כתובת חנות (slug) *", en: "Store URL (slug) *" },
  "onboard.descriptionLabel": { he: "תיאור", en: "Description" },
  "onboard.descriptionPlaceholder": { he: "ספר על החנות שלך...", en: "Tell us about your store..." },
  "onboard.telegramLabel": { he: "יוזר טלגרם", en: "Telegram Username" },
  "onboard.whatsappLabel": { he: "מספר וואטסאפ", en: "WhatsApp Number" },
  "onboard.logoLabel": { he: "לוגו", en: "Logo" },
  "onboard.logoUpload": { he: "העלה לוגו (אופציונלי)", en: "Upload logo (optional)" },
  "onboard.continueToPayment": { he: "המשך לתשלום", en: "Continue to Payment" },
  "onboard.cryptoPayment": { he: "תשלום קריפטו", en: "Crypto Payment" },
  "onboard.selectCoin": { he: "בחר מטבע ושלח את התשלום", en: "Select a coin and send payment" },
  "onboard.selectCoinLabel": { he: "בחר מטבע ורשת:", en: "Select coin & network:" },
  "onboard.noPayment": { he: "אין אפשרויות תשלום זמינות כרגע. פנה לתמיכה.", en: "No payment options available. Contact support." },
  "onboard.walletAddress": { he: "כתובת ארנק", en: "Wallet Address" },
  "onboard.sendAmount": { he: "שלח את הסכום הנדרש לכתובת הזו ולאחר מכן הזן את ה-TX Hash", en: "Send the required amount to this address and enter the TX Hash" },
  "onboard.txHash": { he: "TX Hash *", en: "TX Hash *" },
  "onboard.proofLabel": { he: "צילום מסך אישור (אופציונלי)", en: "Payment screenshot (optional)" },
  "onboard.proofUpload": { he: "העלה צילום מסך", en: "Upload screenshot" },
  "onboard.summaryTitle": { he: "סיכום", en: "Summary" },
  "onboard.checkDetails": { he: "בדוק את הפרטים ושלח", en: "Review details and submit" },
  "onboard.storeDetailsSection": { he: "פרטי חנות", en: "Store Details" },
  "onboard.paymentDetails": { he: "פרטי תשלום", en: "Payment Details" },
  "onboard.coin": { he: "מטבע", en: "Coin" },
  "onboard.proofImage": { he: "צילום אישור:", en: "Payment proof:" },
  "onboard.submitApplication": { he: "שלח בקשה לפתיחת חנות", en: "Submit Store Application" },
  "onboard.submitting": { he: "שולח בקשה...", en: "Submitting..." },
  "onboard.successTitle": { he: "הבקשה נשלחה!", en: "Application Submitted!" },
  "onboard.successNote": { he: "לאחר אישור התשלום, החנות שלך תיפתח אוטומטית", en: "After payment verification, your store will be opened automatically" },
  "onboard.backToHome": { he: "חזרה לדף הבית", en: "Back to Home" },
  "onboard.pendingTitle": { he: "הבקשה שלך בבדיקה", en: "Your Application is Under Review" },
  "onboard.pendingDesc1": { he: "הגשת בקשה לפתיחת חנות בשם", en: "You submitted an application for a store named" },
  "onboard.pendingDesc2": { he: ". נאשר בהקדם לאחר אימות התשלום.", en: ". We'll approve soon after verifying payment." },
  "onboard.submittedOn": { he: "הוגש ב-", en: "Submitted on " },
  "onboard.sendTelegram": { he: "שלח הודעה ב-Telegram", en: "Send Message on Telegram" },
  "onboard.summaryAndSubmit": { he: "סיכום והגשה", en: "Summary & Submit" },
  "onboard.name": { he: "שם", en: "Name" },
  "onboard.address": { he: "כתובת", en: "Address" },
  "onboard.description": { he: "תיאור", en: "Description" },
  "onboard.telegram": { he: "טלגרם", en: "Telegram" },
  "onboard.whatsapp": { he: "וואטסאפ", en: "WhatsApp" },
  "onboard.successSent": { he: "הבקשה נשלחה בהצלחה!", en: "Application submitted successfully!" },

  // Admin Applications (platform admin)
  "platformAdmin.title": { he: "פאנל אדמין", en: "Admin Panel" },
  "platformAdmin.back": { he: "חזרה", en: "Back" },
  "platformAdmin.pendingWaiting": { he: "ממתינות", en: "pending" },
  "platformAdmin.applications": { he: "בקשות", en: "Applications" },
  "platformAdmin.stores": { he: "חנויות", en: "Stores" },
  "platformAdmin.payments": { he: "תשלומים", en: "Payments" },
  "platformAdmin.settings": { he: "הגדרות", en: "Settings" },
  "platformAdmin.noApplications": { he: "אין בקשות עדיין", en: "No applications yet" },
  "platformAdmin.pendingApproval": { he: "ממתינות לאישור", en: "Pending Approval" },
  "platformAdmin.approved": { he: "אושרו", en: "Approved" },
  "platformAdmin.rejected": { he: "נדחו", en: "Rejected" },
  "platformAdmin.noStores": { he: "אין חנויות עדיין", en: "No stores yet" },
  "platformAdmin.active": { he: "פעיל", en: "Active" },
  "platformAdmin.inactive": { he: "לא פעיל", en: "Inactive" },
  "platformAdmin.cryptoOptions": { he: "אפשרויות תשלום קריפטו", en: "Crypto Payment Options" },
  "platformAdmin.addCrypto": { he: "הוסף", en: "Add" },
  "platformAdmin.cryptoAdded": { he: "אפשרות תשלום נוספה", en: "Payment option added" },
  "platformAdmin.noCrypto": { he: "אין אפשרויות תשלום.", en: "No payment options." },
  "platformAdmin.addOneAtLeast": { he: "הוסף לפחות אחת כדי לאפשר הרשמת חנויות.", en: "Add at least one to enable store registration." },
  "platformAdmin.deleteCrypto": { he: "למחוק אפשרות תשלום זו?", en: "Delete this payment option?" },
  "platformAdmin.settingsTitle": { he: "הגדרות יצירת קשר לאישור", en: "Approval Contact Settings" },
  "platformAdmin.telegramUser": { he: "יוזר טלגרם לאישור", en: "Telegram user for approval" },
  "platformAdmin.messageLabel": { he: "הודעה שתוצג למשתמש", en: "Message displayed to user" },
  "platformAdmin.saveSettings": { he: "שמור הגדרות", en: "Save Settings" },
  "platformAdmin.settingsSaved": { he: "הגדרות נשמרו", en: "Settings saved" },
  "platformAdmin.noPermission": { he: "אין לך הרשאה לצפות בדף זה", en: "You don't have permission to view this page" },
  "platformAdmin.approve": { he: "אשר וצור חנות", en: "Approve & Create Store" },
  "platformAdmin.reject": { he: "דחה", en: "Reject" },
  "platformAdmin.adminNotes": { he: "הערות מנהל (אופציונלי)", en: "Admin notes (optional)" },
  "platformAdmin.storeApproved": { he: "חנות אושרה!", en: "Store approved!" },
  "platformAdmin.createdSuccess": { he: "נוצרה בהצלחה", en: "Created successfully" },
  "platformAdmin.requestRejected": { he: "הבקשה נדחתה", en: "Application rejected" },
  "platformAdmin.coinPlaceholder": { he: "שם מטבע (e.g. USDT, BTC)", en: "Coin name (e.g. USDT, BTC)" },
  "platformAdmin.networkPlaceholder": { he: "רשת (e.g. TRC20, ERC20)", en: "Network (e.g. TRC20, ERC20)" },
  "platformAdmin.walletPlaceholder": { he: "כתובת ארנק", en: "Wallet address" },
  "platformAdmin.save": { he: "שמור", en: "Save" },
  "platformAdmin.cancelBtn": { he: "ביטול", en: "Cancel" },
  "platformAdmin.userId": { he: "מזהה משתמש", en: "User ID" },
  "platformAdmin.storeName": { he: "שם חנות", en: "Store Name" },
  "platformAdmin.whatsapp": { he: "וואטסאפ", en: "WhatsApp" },
  "platformAdmin.telegramLabel": { he: "טלגרם", en: "Telegram" },
  "platformAdmin.submittedDate": { he: "תאריך הגשה", en: "Submission Date" },
  "platformAdmin.paymentDetails": { he: "פרטי תשלום", en: "Payment Details" },
  "platformAdmin.paymentProof": { he: "צילום אישור תשלום", en: "Payment proof screenshot" },
  "platformAdmin.adminNotesLabel": { he: "הערות מנהל", en: "Admin Notes" },
  "platformAdmin.statusPending": { he: "ממתין", en: "Pending" },
  "platformAdmin.statusApproved": { he: "אושר", en: "Approved" },
  "platformAdmin.statusRejected": { he: "נדחה", en: "Rejected" },

  // Common
  "common.error": { he: "שגיאה", en: "Error" },
  "common.loading": { he: "טוען...", en: "Loading..." },
  "common.save": { he: "שמור", en: "Save" },
  "common.saving": { he: "שומר...", en: "Saving..." },
  "common.cancel": { he: "ביטול", en: "Cancel" },
  "common.back": { he: "חזרה", en: "Back" },
  "common.confirm": { he: "אישור", en: "Confirm" },

  // Validation (these remain Hebrew in validation.ts, but UI labels change)
  "validation.passwordWeak": { he: "חלשה מאוד", en: "Very Weak" },
  "validation.passwordFair": { he: "חלשה", en: "Weak" },
  "validation.passwordMedium": { he: "בינונית", en: "Medium" },
  "validation.passwordStrong": { he: "חזקה", en: "Strong" },
  "validation.passwordVeryStrong": { he: "חזקה מאוד", en: "Very Strong" },

  // Theme presets
  "theme.blackGold": { he: "שחור וזהב", en: "Black & Gold" },
  "theme.darkBlue": { he: "כחול כהה", en: "Dark Blue" },
  "theme.cannabisGreen": { he: "ירוק קנאביס", en: "Cannabis Green" },
  "theme.royalPurple": { he: "סגול רויאלי", en: "Royal Purple" },
  "theme.deepRed": { he: "אדום עמוק", en: "Deep Red" },
  "theme.cleanWhite": { he: "לבן נקי", en: "Clean White" },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem("app_lang");
    return (saved === "en" || saved === "he") ? saved : "he";
  });

  const setLang = (newLang: Lang) => {
    setLangState(newLang);
    localStorage.setItem("app_lang", newLang);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "he" ? "rtl" : "ltr";
  }, [lang]);

  const t = (key: string): string => {
    return translations[key]?.[lang] ?? key;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, isRTL: lang === "he" }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
};
