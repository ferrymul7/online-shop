// Shop text, copied from the Wix site (www.sevenpetals.shop) on 2026-12-23 and
// kept as written there. Edit here to change it on the site.

export const INSTAGRAM_URL = "https://www.instagram.com/seven_petals.sg";
export const INSTAGRAM_HANDLE = "@seven_petals.sg";
export const SHOP_LOCATION = "363 East Coast Road, Infini at East Coast, Singapore";

export const welcome = {
  heading: "Personalized Blooms:",
  subheading: "A Floral Experience Crafted with Love",
  body: "Welcome to our online flower shop, born from a deep passion for blooms! We offer personalized flower arrangements with an exceptional selection of quality products, ensuring a seamless shopping experience. Each bouquet is crafted with care, perfect for celebrating those special moments in life. Explore our unique domes and fresh arrangements, and remember to preorder for the best quality. Every day is a great day to brighten someone's life with flowers!",
  cta: "Feel free to reach out for more information.",
};

export const about = {
  // Home page "About" section
  home: "At Seven Petals, we believe that every flower tells a story. Founded by a passionate florist, our online store specializes in crafting seasonal bouquets that beautifully convey your heartfelt messages to those you cherish. Each is lovingly handcrafted with meticulous attention, ensuring that it reflects the emotion behind every occasion. We invite you to explore our collection and reach out with any questions or concerns—because your loved ones deserve nothing less than the love and care we pour into every arrangement.",
  // About Us page
  page: "Our passion for flowers has brought My Mother and I to starting this online store. At Seven Petals, we guarantee that every single purchase you make will be a seamless process from start to finish. Take a look at our site and get in touch with questions or concerns.",
};

export const contact = {
  heading: "Contact Us",
  body: "Please don’t hesitate to contact us with any comments, questions, or requests.",
};

export type Testimonial = { quote: string; name: string; photo?: string; photoAlt?: string };

export const testimonials: { heading: string; subheading: string; items: Testimonial[] } = {
  heading: "Success Stories",
  subheading: "Don’t Take Our Word For It",
  items: [
    {
      quote:
        "The most perfect bouquet!!! Thank you @Seven Petals florist Singapore for this beautiful arrangement and excellent service 💖 Looks Like I found myself a new go-to flower shop ; I will definitely be back !!  💖 💖 💖",
      name: "S.",
    },
    {
      quote:
        "Heny thank you very much for the Pretty table flower arrangement... It's lovely. 😍 Thank you also for making an extra table flowers arrangement for us too. 😘 GBU 🙏🏻✝",
      name: "C.",
      photo: "/site/testimonial-1.webp",
      photoAlt: "Flower bouquet",
    },
    {
      quote: "Tengkyuuu juga buat bunganya yang cantik🙏🏻✝",
      name: "R.",
      photo: "/site/testimonial-2.webp",
      photoAlt: "Pink flower bouquet",
    },
    {
      quote: "Thank you for the flowers! Its beautiful! ❤",
      name: "M.",
      photo: "/site/testimonial-3.webp",
      photoAlt: "Elegant and bold flower bouquet",
    },
    {
      quote:
        "Thank youuuu seven petals for the beautiful flowers.. Our hearts always melt whenever we see your lovely creation❤ We know that the flowers are arranged with all your heart and sincerity.. it shows!! Looking forward to seeing more of your creation😘",
      name: "F.A.",
      photo: "/site/testimonial-4.webp",
      photoAlt: "Pink flower bouquet",
    },
  ],
};

export const faq = {
  heading: "Help Center",
  subheading: "Everything You Need to Know",
  intro:
    "As part of our ongoing commitment to excellent customer services, we’ve compiled a list of frequently asked questions with their accompanying answers. If you’re looking for additional information - get in touch today.",
  items: [
    {
      q: "What is your return policy?",
      a: ["All bouquets are made at your request however, they are non returnable and non refundable."],
    },
    {
      q: "Do you offer personalised cards?",
      a: [
        "Yes! You may leave a message for us when u drop your order or proceed to drop us an email with a screen shot of your order. We will discuss with you on what you would prefer with your bouquet!",
      ],
    },
    {
      q: "What are the payment options?",
      a: ["Payment can be made via Paynow, Paylah, Paypal, please do contact us for anymore queries !"],
    },
    {
      q: "How do you order?",
      steps: [
        "All bouquets are designed like the picture. However they are not always identical. We strive to try our best to create it as close as possible to the picture.",
        "Please do state what occasion it is and if you would like a special card with it.",
        "Quantity, if you are buying bulk please do inform us at least a week before in order for us to prepare for you promptly.",
        "Please state if it is for delivery or to be picked up and location to be delivered. Special discount for self collections, please do arrange a time with us :) . Delivery fee included in prices stated",
        "Do give us enough lead time, and we ask for your patience as We are small business. We do appreciate if we can discuss when you may need the bouquet by.",
      ],
      a: [
        "Most of all, thank you for buying from us! We do hope you come again! If there are any more queries, please don't hesitate to contact us!",
      ],
    },
  ] as { q: string; a: string[]; steps?: string[] }[],
  outro: "Can’t find your question? Have feedback or special requests?",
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
        "The website does not keep a copy of your order. When you place an order, your details are sent by email to our order inbox, and the website does not store them in a database. Your shopping cart is kept only in your own browser. We do not create customer accounts.",
        "Our website records an order reference and technical information for security and troubleshooting, such as the time of a request. These records do not contain your name, phone number, email address or delivery address. Our hosting provider may also keep standard web server logs, which can include your IP address.",
      ],
    },
    {
      title: "Service providers and transfers outside Singapore",
      body: [
        "We use trusted service providers to run the shop: Amazon Web Services hosts the website in Sydney, Australia, and sends order emails from Singapore; Microsoft hosts our email inbox; and Cloudflare provides the security check on the order form, which may process information about your browser and your IP address to stop automated spam. Some of these providers handle data outside Singapore. We choose providers that protect personal data to a standard comparable to the PDPA.",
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
