// Customer-facing shop text. Business facts confirmed with Ferry on 2026-12-25.
// Online-only boutique florist: no street address is published.

export { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "./shop";

export const welcome = {
  eyebrow: "Seven Petals · Boutique florist, east Singapore",
  heading: "Handcrafted bouquets from an east-Singapore boutique florist",
  body: "Every Seven Petals bouquet is crafted personally by our owner-florist, from the heart and with love. Enjoy free delivery to East Coast, Marine Parade, Siglap, Eunos and Marine Terrace, or S$5–10 off when you self-collect.",
  reassurance: "Made to order · Personalised card free · PayNow / PayLah / PayPal",
  cta: "Tell us who the flowers are for, and our florist will craft something personal.",
};

export const trustPoints = [
  "Handcrafted personally by our owner-florist",
  "Based in east Singapore",
  "Free delivery in selected east-side areas",
  "Personalised card free",
  "Small-batch, never mass-produced",
];

export const occasions = [
  { title: "Birthday bouquets", body: "Joyful, personalised bouquets to make their day feel truly celebrated.", href: "/collections/bouquets" },
  { title: "Anniversary & romance", body: "Thoughtful flowers that say what words sometimes cannot.", href: "/collections/bouquets" },
  { title: "Thank you & congratulations", body: "A graceful way to show appreciation, encouragement or pride.", href: "/collections/arrangements" },
  { title: "Condolences & sympathy", body: "Gentle, dignified arrangements crafted with compassion.", href: "/collections/condolences" },
  { title: "Weddings & church celebrations", body: "Personal floral styling for sacred and joyful occasions, quoted case by case.", href: "/contact" },
  { title: "Seasonal & festive", body: "Christmas wreaths, Valentine’s bouquets, Mother’s Day flowers and limited seasonal designs.", href: "/collections/seasonal" },
];

export const orderingSteps = [
  { title: "Choose or dream", body: "Pick a bouquet from the shop, or WhatsApp us with your occasion, colours, budget and date." },
  { title: "We confirm the details", body: "We confirm delivery or self-collection, timing, your free personalised card message and payment by PayNow, PayLah or PayPal." },
  { title: "Our florist handcrafts your flowers", body: "Your arrangement is made personally to order and delivered with care, or prepared for collection in East Coast at the agreed time." },
];

export const about = {
  home: "Seven Petals is not a warehouse or a production line. It is a small boutique florist where our owner-florist designs and handcrafts every bouquet and arrangement herself, from the heart and with love. She also serves with the florist team at OLPS, arranging flowers for worship and special occasions. That same reverence, patience and attention to detail go into every Seven Petals order.",
  page: "Meet the florist behind Seven Petals. Our owner-florist crafts every bouquet and arrangement personally, from the heart and with love — never mass-produced, never rushed from a shelf.",
  sections: [
    {
      title: "A small boutique florist in east Singapore",
      body: "From her base in east Singapore, our florist creates seasonal, personalised flowers for birthdays, anniversaries, thank-yous, weddings, church celebrations, condolences and the quiet moments in between. Because she makes each arrangement to order, she takes on a limited number at a time. That allows her to choose flowers carefully, consider the person receiving them, and finish every detail properly.",
    },
    {
      title: "Flowers for worship and special occasions",
      body: "Our florist also serves with the florist team at OLPS, where arranging flowers for worship and special occasions has deepened her belief that flowers can comfort, celebrate and say what words sometimes cannot. Whether the arrangement is for a church celebration, a wedding, a farewell or someone you love, she approaches it with the same reverence, patience and care.",
    },
    {
      title: "How we work",
      body: "Tell us the occasion, the colours you love, your budget and when the flowers are needed. Choose a design from the shop as a starting point, or send inspiration for something bespoke. We will confirm delivery or self-collection, your card message and payment, then our florist will handcraft your flowers personally with the freshest seasonal blooms available. Natural flowers vary with the season, so exact stems may differ slightly from photographs; the palette, style and feeling will always be honoured.",
    },
    {
      title: "Delivery and collection",
      body: "We offer free delivery to East Coast, Marine Parade, Siglap, Eunos and Marine Terrace. Islandwide delivery is available outside these areas, with the fee quoted on WhatsApp, and delivery time is arranged individually. Self-collection is in East Coast, by appointment, with S$5–10 off depending on item.",
    },
  ],
  closing: "Thank you for supporting a small, home-based florist. When you order from Seven Petals, you are not buying from a production line — you are entrusting your message to our florist’s hands. She will craft it from the heart and with love.",
};

export const contact = {
  heading: "Contact Seven Petals",
  body: "We are an online-only boutique florist based in east Singapore. Message us on WhatsApp for bespoke bouquets, delivery questions and urgent requests.",
};

export type Testimonial = { quote: string; name: string; photo: string; photoAlt: string };

export const testimonials: { heading: string; subheading: string; items: Testimonial[] } = {
  heading: "Kind words",
  subheading: "What our customers say",
  items: [
    {
      quote: "Thank you very much for the Pretty table flower arrangement... It's lovely. 😍 Thank you also for making an extra table flowers arrangement for us too. 😘 GBU 🙏🏻✝",
      name: "C.",
      photo: "/site/testimonial-1.webp",
      photoAlt: "Table flower arrangement handcrafted by Seven Petals",
    },
    {
      quote: "Tengkyuuu juga buat bunganya yang cantik🙏🏻✝",
      name: "R.",
      photo: "/site/testimonial-2.webp",
      photoAlt: "Pink bouquet handcrafted by Seven Petals in Singapore",
    },
    {
      quote: "Thank you for the flowers! Its beautiful! ❤",
      name: "M.",
      photo: "/site/testimonial-3.webp",
      photoAlt: "Elegant flower bouquet by Seven Petals",
    },
    {
      quote: "Thank youuuu seven petals for the beautiful flowers.. Our hearts always melt whenever we see your lovely creation❤ We know that the flowers are arranged with all your heart and sincerity.. it shows!! Looking forward to seeing more of your creation😘",
      name: "F.A.",
      photo: "/site/testimonial-4.webp",
      photoAlt: "Pink handcrafted bouquet from Seven Petals, east Singapore",
    },
  ],
};

export const faq = {
  heading: "Delivery & ordering FAQ",
  subheading: "Frequently asked questions",
  intro: "Everything you need to know about ordering handcrafted flowers from Seven Petals. If you cannot find your answer, WhatsApp us at +65 8879 7768 during our office hours, Monday–Saturday 9am–5pm (closed on Sundays and Singapore public holidays), and we will reply as soon as we can.",
  items: [
    { q: "How do I order flowers from Seven Petals?", a: ["Choose a bouquet on our website and place your order, or WhatsApp us at +65 8879 7768 with your occasion, preferred colours, budget, delivery or collection date and area. We will confirm the details, card message and payment before our florist handcrafts your arrangement."] },
    { q: "How much notice do you need?", a: ["Please preorder at least 2 days ahead, as every arrangement is handcrafted personally by our owner-florist and flowers are sourced for your order. For urgent requests, WhatsApp us; we may be able to help if flowers are available. Bulk orders need at least 2 weeks’ notice. Wedding and event flowers are quoted case by case; please enquire 1 month ahead."] },
    { q: "Can I customise a bouquet?", a: ["Yes. Tell us the occasion, recipient, colours, favourite flowers, budget and any flowers to avoid. Our florist will advise on seasonal availability and craft something personal within your budget. Bespoke bouquets are quoted according to your budget; there is no published minimum."] },
    { q: "Will my bouquet look exactly like the photo?", a: ["We recreate each design as closely as possible. Because flowers are natural and seasonal, exact blooms, shades and sizes may vary slightly. We will honour the colour palette, style and overall feeling, and contact you if a major substitution is needed."] },
    { q: "Can I include a personalised card message?", a: ["Yes, a personalised card message is free. Add your message when ordering, or WhatsApp or email it to us with your order reference. Please check spelling carefully, as we will copy your message as provided."] },
    { q: "Where do you offer free flower delivery?", a: ["We offer free delivery to East Coast, Marine Parade, Siglap, Eunos and Marine Terrace. Islandwide delivery is available outside these areas, with the delivery fee quoted on WhatsApp."] },
    { q: "When will my flowers be delivered?", a: ["Delivery time is arranged individually on WhatsApp. We will confirm the delivery date and timing with you before payment."] },
    { q: "Do you offer a self-collection discount?", a: ["Yes. Self-collection in East Coast, by appointment, receives S$5–10 off depending on item. Please arrange a collection time with us in advance so we can prepare your flowers freshly."] },
    { q: "What if the recipient is not home?", a: ["Please ensure the recipient’s name, address and mobile number are correct. If the recipient is not home, we will contact the recipient and you to arrange the best next step. Fresh flowers should not be left in heat for long."] },
    { q: "Do you deliver to hospitals, churches, funeral homes and event venues?", a: ["Yes, subject to venue rules and timing. Please WhatsApp us with the venue, recipient or event details, delivery timing and contact person, and we will advise on availability and any delivery fee outside our free-delivery areas."] },
    { q: "What payment methods do you accept?", a: ["We accept PayNow, PayLah and PayPal. Please pay after we confirm your order details and before delivery."] },
    { q: "Can overseas customers order for delivery in Singapore?", a: ["Yes. WhatsApp or email us with the recipient’s Singapore delivery details and your card message. Payment can be arranged by PayPal."] },
    { q: "Do you do wedding and church flowers?", a: ["Our florist serves with the florist team at OLPS. Wedding, church and event flowers are quoted case by case; please enquire 1 month ahead with your date, venue, colours and budget."] },
    { q: "Do you accept bulk or corporate orders?", a: ["Yes, subject to capacity, as every arrangement is handcrafted personally. Please contact us at least 2 weeks ahead with quantity, date, delivery area and budget so we can prepare properly."] },
    { q: "What condolence flowers do you offer?", a: ["We craft condolence bouquets, arrangements and stands with compassion and dignity. Please share the venue, delivery timing, ribbon or card wording and budget. Please preorder at least 2 days ahead; for urgent condolence requests, WhatsApp us and we will do our best to help if flowers are available."] },
    { q: "How do I care for fresh flowers in Singapore’s weather?", a: ["Keep flowers away from direct sunlight, heat and air-conditioning vents. If arranged in water, top up daily and trim stems at an angle every two days. Remove wilting blooms promptly so the rest last longer. Preserved arrangements should be kept dry and dusted gently."] },
    { q: "What if my flowers arrive damaged or wilted?", a: ["Because flowers are perishable and made to order, we do not offer refunds for change of mind. If quality is not right, please contact us promptly on WhatsApp with clear photos so we can review what happened fairly."] },
    { q: "Can I cancel or reschedule?", a: ["As flowers are sourced and handcrafted for your order, please contact us as early as possible if you need to cancel or reschedule. We handle requests case by case, depending on timing and whether flowers have already been sourced or prepared. Peak-season terms will be confirmed before payment."] },
    { q: "How quickly will you reply?", a: ["During our office hours, Monday–Saturday 9am–5pm, we will reply as soon as we can. We are closed on Sundays and Singapore public holidays. WhatsApp +65 8879 7768 is fastest for urgent requests. You can also email seven_petals@outlook.com or message @seven_petals.sg on Instagram."] },
  ] as { q: string; a: string[]; steps?: string[] }[],
  outro: "Can’t find your question?",
};

export const storePolicies = {
  heading: "Our Store Policies",
  // First three sentences kept from the Wix site; the data sentences were
  // replaced by the privacy section below (reviewed 2026-12-23).
  body: "We strive to give our customers a fair, rewarding and enjoyable shopping experience. We conduct business according to the same values, knowing that better service equals loyal customers. Here at Seven Petals we create unique bouquets just for you.",
};

// Privacy notice under Singapore's Personal Data Protection Act 2012 (PDPA).
// It describes what this website actually does: keep it in step with the code.
export const privacy = {
  heading: "Privacy and your personal data",
  intro:
    "Seven Petals follows Singapore's Personal Data Protection Act 2012 (PDPA). This notice explains what personal data we collect, why, and how we look after it.",
  sections: [
    {
      title: "What we collect",
      body: [
        "When you place an order, we collect your name, phone number, email address, delivery address, delivery date and any gift message, together with the bouquets you choose. We do not ask for payment card details on this website.",
      ],
    },
    {
      title: "Why we collect it",
      body: [
        "We use your details only to prepare and deliver your order, to contact you about it, and to arrange payment. We do not use them for marketing, we do not send newsletters, and we do not sell or share your details with anyone for their own marketing.",
      ],
    },
    {
      title: "Your consent",
      body: [
        "By placing an order, you agree to us using your details for these purposes. You can withdraw your consent at any time by contacting us. If you withdraw it before your order is delivered, we may not be able to complete the order.",
      ],
    },
    {
      title: "How this website handles your details",
      body: [
        "The website does not keep a copy of your order. When you place an order, your details are sent by email to our order inbox, with a copy to your email address, and the website does not store them in a database. Your shopping cart is kept only in your own browser. We do not create customer accounts.",
        "We use Google Analytics to understand how visitors use the website, such as which pages and bouquets are viewed and whether visitors tap our WhatsApp or phone links. Google Analytics uses cookies and collects information such as your device, browser and approximate location; it does not receive your name, phone number, email address, delivery address or order details from us. You can block or delete cookies in your browser settings.",
        "Our website records an order reference and technical information for security and troubleshooting, such as the time of a request. These records do not contain your name, phone number, email address or delivery address. Our hosting provider may also keep standard web server logs, which can include your IP address.",
      ],
    },
    {
      title: "Service providers and transfers outside Singapore",
      body: [
        "We use trusted service providers to run the shop: Amazon Web Services hosts the website in Sydney, Australia, and sends order emails from Singapore; Microsoft hosts our email inbox; and Google provides website analytics; and Cloudflare provides the security check on the order form, which may process information about your browser and your IP address to stop automated spam. Some of these providers handle data outside Singapore. We choose providers that protect personal data to a standard comparable to the PDPA.",
      ],
    },
    {
      title: "How long we keep it",
      body: [
        "We keep your order details only as long as we need them to fulfil your order and for our business and legal purposes, such as our accounting records, and then delete them.",
      ],
    },
    {
      title: "Accessing and correcting your data",
      body: [
        "You can ask us what personal data we hold about you, how it has been used, or to correct it. Contact us using the details below and we will respond within 30 days.",
      ],
    },
    {
      title: "Keeping your data safe",
      body: [
        "We protect your data with reasonable security measures, including encrypted connections (HTTPS) and access to our systems for authorised staff only. If a data breach occurs that the PDPA requires us to report, we will notify the Personal Data Protection Commission and, where required, the people affected.",
      ],
    },
  ],
  contactTitle: "Contact our Data Protection Officer",
  contactBody: "For questions or requests about your personal data, please contact our Data Protection Officer:",
};

// Short notice on the checkout form, given before details are collected (PDPA).
export const checkoutPrivacyNotice =
  "We use your details only to fulfil and deliver your order. The website does not store them; they are sent to our order inbox.";
