import type {
  BlogPost,
  BusinessSettings,
  DigitalProduct,
  DownloadCategory,
  DownloadFile,
  EmployeeProfile,
  GalleryCategory,
  GalleryImage,
  IndustryItem,
  MessageTemplate,
  PageDocument,
  PhysicalProduct,
  ServiceItem,
} from "../types/domain";

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
  "businessName": "LAKSHMI PRINTERS",
  "legalName": "LAKSHMI PRINTERS",
  "businessType": "Multi-Colour Designing & Printing Solutions",
  "businessStructure": "Sole Proprietorship",
  "proprietor": "Budidha Ashok Goud",
  "gstin": "36BDZPL4407M1ZT",
  "stateCode": "36",
  "stateName": "Telangana",
  "address": "Shop No. 2, 1st Floor, Plot No. 12-93, Medchal Checkpost, Kistapur Road, Near NH-44, Medchal, Medchal-Malkajgiri Dist., Telangana – 501401, India.",
  "phone": "8985827977",
  "whatsappNumber": "918985827977",
  "email": "lakshmiprinters7977@gmail.com",
  "website": "https://lakshmiprinters.in",
  "workingHours": "8:30 AM to 10:00 PM, Seven Days a Week",
  "logoUrl": "/assets/aistudio/Lakshmi_Printers_Logo_99f7f1b0.jpeg",
  "visitingCardUrl": "/assets/aistudio/Lakshmi_Printers_Visiting_Card_ae787b40.jpeg",
  "mapsEmbedUrl": "https://www.google.com/maps?q=12-93,+Medchal+Checkpost,+Kistapur+Road,+Near+NH-44,+Medchal,+Telangana+501401&output=embed",
  "mapsDirectionsUrl": "https://www.google.com/maps/search/?api=1&query=Lakshmi+Printers+Medchal+Checkpost+Kistapur+Road+Telangana+501401",
  "serviceAreas": [
    "Medchal",
    "Medchal-Malkajgiri",
    "Hyderabad",
    "Kompally",
    "Shamirpet",
    "Kistapur",
    "Selected locations in Medak District"
  ],
  "socialLinks": {},
  "invoicePrefix": "LP",
  "nextInvoiceSequence": 1,
  "defaultDigitalGstRate": 18,
  "defaultPhysicalGstRate": 18,
  "defaultDigitalHsnSac": "",
  "defaultPhysicalHsnSac": "",
  "bankAccountName": "LAKSHMI PRINTERS",
  "bankAccountNumber": "",
  "bankBranch": "Medchal",
  "bankIfscCode": "",
  "abandonedCheckout": {
    "enabled": false,
    "reminderDelayMinutes": 60,
    "maxReminders": 2,
    "followUpIntervalHours": 24,
    "emailTemplateId": "tpl-email-abandoned",
    "whatsappTemplateId": "tpl-wa-abandoned"
  },
  "paymentsEnabled": false,
  "updatedAt": "2026-12-15T08:00:00.000Z"
};

export const INITIAL_PAGES: PageDocument[] = [
  {
    "id": "page-home",
    "title": "Homepage",
    "slug": "/",
    "status": "published",
    "seoTitle": "Lakshmi Printers – Multi-Colour Designing & Printing Solutions | Medchal, Telangana",
    "metaDescription": "Complete commercial, digital, offset, and industrial printing solutions in Medchal, Hyderabad, and Telangana. Request a quote or explore our digital templates.",
    "isSystemPage": true,
    "updatedAt": "2026-12-15T08:00:00.000Z",
    "sections": [
      {
        "id": "sec-hero",
        "type": "hero",
        "enabled": true,
        "order": 1,
        "heading": "Precision Multi-Colour Designing & Printing in Medchal",
        "subheading": "Commercial offset & digital printing, corporate stationery, industrial signage, bulk institutional supply, and ready-to-edit digital templates.",
        "ctaLabel": "Request a Quote",
        "ctaLink": "/request-quote",
        "secondaryCtaLabel": "Explore Digital Store",
        "secondaryCtaLink": "/store",
        "imageUrl": "/assets/aistudio/Lakshmi_Printers_Visiting_Card_ae787b40.jpeg",
        "backgroundColor": "#FFFFFF"
      },
      {
        "id": "sec-intro",
        "type": "intro",
        "enabled": true,
        "order": 2,
        "heading": "Your Complete Printing & Branding Partner Across Medchal & Hyderabad",
        "body": "Founded and led by Budidha Ashok Goud at Medchal Checkpost near NH-44, Lakshmi Printers delivers dependable commercial, industrial, institutional, and promotional printing. Open 8:30 AM to 10:00 PM seven days a week, we handle both single urgent jobs and recurring bulk corporate requirements."
      },
      {
        "id": "sec-services",
        "type": "services",
        "enabled": true,
        "order": 3,
        "heading": "Comprehensive Printing & Design Services",
        "subheading": "From visiting cards and GST bill books to large-format flex signage and industrial printing — custom quoted to your exact specifications.",
        "ctaLabel": "View All 33 Services",
        "ctaLink": "/services"
      },
      {
        "id": "sec-products",
        "type": "products",
        "enabled": true,
        "order": 4,
        "heading": "Featured Physical Print Products",
        "subheading": "Explore paper stocks, sizes, and finishing options. Physical print orders are custom quoted based on quantity, paper GSM, and finishing.",
        "ctaLabel": "Browse Product Catalogue",
        "ctaLink": "/products"
      },
      {
        "id": "sec-why",
        "type": "why-choose",
        "enabled": true,
        "order": 5,
        "heading": "Why Organizations Choose Lakshmi Printers",
        "items": [
          {
            "title": "Calibrated CMYK Multi-Colour Output",
            "description": "Consistent brand colour accuracy across offset and digital print runs."
          },
          {
            "title": "Individual & Bulk Capacity",
            "description": "Equally equipped for urgent short runs and high-volume factory or institutional supply."
          },
          {
            "title": "GST-Compliant B2B Billing",
            "description": "Registered supplier (GSTIN: 36BDZPL4407M1ZT) providing clear tax invoices for corporate procurement."
          },
          {
            "title": "Open 7 Days a Week",
            "description": "Operating 8:30 AM to 10:00 PM daily at Medchal Checkpost near NH-44."
          }
        ]
      },
      {
        "id": "sec-industries",
        "type": "industries",
        "enabled": true,
        "order": 6,
        "heading": "Industries & Institutions We Serve",
        "subheading": "Tailored print workflows for factories, schools, hospitals, retail businesses, government offices, and event organizers.",
        "ctaLabel": "Explore Industries",
        "ctaLink": "/industries"
      },
      {
        "id": "sec-clients",
        "type": "clients",
        "enabled": true,
        "order": 7,
        "heading": "Serving Medchal, Medchal-Malkajgiri, Hyderabad & Beyond",
        "subheading": "Trusted by manufacturing units, educational institutions, clinics, and commercial enterprises. Authorized client showcases are managed directly by our team.",
        "ctaLabel": "Our Clients",
        "ctaLink": "/clients"
      },
      {
        "id": "sec-portfolio",
        "type": "portfolio",
        "enabled": true,
        "order": 8,
        "heading": "Print Craftsmanship & Portfolio Highlights",
        "subheading": "Structured pre-press execution, clean finishing, and dependable turnaround across every print format.",
        "ctaLabel": "View Portfolio",
        "ctaLink": "/portfolio"
      },
      {
        "id": "sec-gallery",
        "type": "gallery",
        "enabled": true,
        "order": 9,
        "heading": "Visual Gallery & Brand Specimens",
        "ctaLabel": "Open Full Gallery",
        "ctaLink": "/gallery"
      },
      {
        "id": "sec-industrial",
        "type": "industrial",
        "enabled": true,
        "order": 10,
        "heading": "Dedicated Industrial & Factory Printing Solutions",
        "body": "Manufacturing units and industrial estates around Medchal, Kistapur, Kompally, and Medak rely on durable, compliant printing: weatherproof safety signage, QC stickers, shift registers, employee PVC ID cards, and sequentially numbered GST challan books.",
        "ctaLabel": "Request Industrial Quote",
        "ctaLink": "/request-quote?service=Industrial+Printing"
      },
      {
        "id": "sec-bulk",
        "type": "bulk",
        "enabled": true,
        "order": 11,
        "heading": "Bulk Commercial & Institutional Printing",
        "body": "Planning annual school ID batches, college admission brochures, hospital record forms, or high-volume promotional pamphlets? Submit your artwork and delivery schedule for a structured corporate quotation.",
        "ctaLabel": "Schedule Bulk Consultation",
        "ctaLink": "/appointments"
      },
      {
        "id": "sec-marketplace",
        "type": "marketplace",
        "enabled": true,
        "order": 12,
        "heading": "Digital Design Templates Marketplace",
        "subheading": "Purchase and instantly download print-ready editable templates in CDR, AI, PSD, and PDF formats with automated GST tax invoicing.",
        "ctaLabel": "Visit Digital Store",
        "ctaLink": "/store"
      },
      {
        "id": "sec-downloads",
        "type": "downloads",
        "enabled": true,
        "order": 13,
        "heading": "Free Printing Resources & Downloads",
        "subheading": "Access our company profile, CMYK bleed guides, paper GSM reference charts, and order worksheets — completely free, no login required.",
        "ctaLabel": "Browse Free Downloads",
        "ctaLink": "/downloads"
      },
      {
        "id": "sec-reviews",
        "type": "reviews",
        "enabled": true,
        "order": 14,
        "heading": "Customer Feedback & Verified Reviews",
        "subheading": "We publish only genuine, moderated customer reviews submitted by clients.",
        "ctaLabel": "Read or Submit a Review",
        "ctaLink": "/reviews"
      },
      {
        "id": "sec-cta",
        "type": "cta",
        "enabled": true,
        "order": 15,
        "heading": "Have Artwork Ready or Need Print Specifications?",
        "subheading": "Upload your PDF, CDR, PSD, AI, JPG, or PNG file and receive a tailored quotation from Lakshmi Printers.",
        "ctaLabel": "Request a Custom Quote",
        "ctaLink": "/request-quote",
        "secondaryCtaLabel": "Book an Appointment",
        "secondaryCtaLink": "/appointments"
      },
      {
        "id": "sec-contact-map",
        "type": "map",
        "enabled": true,
        "order": 16,
        "heading": "Visit Lakshmi Printers in Medchal",
        "subheading": "Shop No. 2, 1st Floor, Plot No. 12-93, Medchal Checkpost, Kistapur Road, Near NH-44, Medchal, Telangana – 501401."
      }
    ]
  },
  {
    "id": "page-dg-computers",
    "title": "DG Computers",
    "slug": "/dg-computers",
    "status": "published",
    "seoTitle": "DG Computers – A Complete Solution | Technology & Computing Services",
    "metaDescription": "DG Computers — A Complete Solution for computer hardware, systems, accessories, maintenance, and IT support.",
    "isSystemPage": true,
    "updatedAt": "2026-12-15T08:00:00.000Z",
    "sections": [
      {
        "id": "dg-hero",
        "type": "hero",
        "enabled": true,
        "order": 1,
        "heading": "DG Computers",
        "subheading": "A Complete Solution — Reliable computer sales, desktop & laptop servicing, peripherals, networking, and dependable IT support for offices, institutions, and individuals.",
        "ctaLabel": "Contact DG Computers",
        "ctaLink": "/contact"
      },
      {
        "id": "dg-services",
        "type": "custom",
        "enabled": true,
        "order": 2,
        "heading": "Core Computing & Hardware Solutions",
        "items": [
          {
            "title": "Desktop & Laptop Systems",
            "description": "Custom workstations, office PCs, and business laptops configured for everyday productivity and design workloads."
          },
          {
            "title": "Hardware Repairs & Upgrades",
            "description": "Diagnostics, SSD & RAM upgrades, component replacement, and preventive system maintenance."
          },
          {
            "title": "Office Peripherals & Printers",
            "description": "Printers, scanners, UPS backup units, cables, and genuine office computer accessories."
          },
          {
            "title": "Software & Networking Setup",
            "description": "OS setup, driver configuration, office LAN/Wi-Fi setup, and reliable workstation support."
          }
        ]
      }
    ]
  },
  {
    "id": "page-snatak-dev",
    "title": "snãtak.dev",
    "slug": "/snatak-dev",
    "status": "published",
    "seoTitle": "snãtak.dev – Modern Software Engineering & Digital Product Studio",
    "metaDescription": "snãtak.dev builds full-stack web platforms, business software, cloud applications, and digital experiences.",
    "isSystemPage": true,
    "updatedAt": "2026-12-15T08:00:00.000Z",
    "sections": [
      {
        "id": "snatak-hero",
        "type": "hero",
        "enabled": true,
        "order": 1,
        "heading": "snãtak.dev",
        "subheading": "A technology startup engineering dependable web platforms, commerce systems, cloud applications, and custom business software for modern enterprises.",
        "ctaLabel": "Start a Technology Conversation",
        "ctaLink": "/contact"
      },
      {
        "id": "snatak-offerings",
        "type": "custom",
        "enabled": true,
        "order": 2,
        "heading": "Identity, Vision & Engineering Capabilities",
        "items": [
          {
            "title": "Full-Stack Web Platforms",
            "description": "Production-grade React, TypeScript, and cloud-backed web applications built for speed and maintainability."
          },
          {
            "title": "E-Commerce & Operational Systems",
            "description": "Custom storefronts, payment gateway integration, automated invoicing, and CRM workflows."
          },
          {
            "title": "Cloud Architecture & Security",
            "description": "Disciplined data modelling, role-based access controls, and scalable Google Cloud & Firebase deployments."
          },
          {
            "title": "Product Design & Technical SEO",
            "description": "Clean editorial interfaces paired with structured data, Core Web Vitals optimization, and high conversion clarity."
          }
        ]
      }
    ]
  }
];

export const INITIAL_SERVICES: ServiceItem[] = [
  {
    "id": "srv-visiting-cards",
    "name": "Visiting Cards",
    "slug": "visiting-cards",
    "category": "Corporate Stationery",
    "shortDescription": "Matte, gloss, textured, velvet, and spot-UV business cards for professionals and enterprises.",
    "description": "Matte, gloss, textured, velvet, and spot-UV business cards for professionals and enterprises. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "300–400 GSM premium stocks",
      "Single & double-sided multi-colour printing",
      "Matte, gloss, velvet & foil lamination"
    ],
    "applications": [
      "Executives",
      "Small Businesses",
      "Corporate Teams"
    ],
    "relatedSlugs": [
      "letterheads",
      "envelopes"
    ],
    "seoTitle": "Visiting Cards in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Matte, gloss, textured, velvet, and spot-UV business cards for professionals and enterprises. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 1,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-id-cards",
    "name": "ID Cards",
    "slug": "id-cards",
    "category": "Corporate & Institutional",
    "shortDescription": "Durable PVC employee, student, and visitor ID cards with custom lanyards and holders.",
    "description": "Durable PVC employee, student, and visitor ID cards with custom lanyards and holders. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "CR80 thermal & digital PVC cards",
      "Variable data, barcodes & QR printing",
      "Printed satin lanyards & card holders"
    ],
    "applications": [
      "Schools & Colleges",
      "Factories & Industries",
      "Hospitals & Corporates"
    ],
    "relatedSlugs": [
      "certificates"
    ],
    "seoTitle": "ID Cards in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Durable PVC employee, student, and visitor ID cards with custom lanyards and holders. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 2,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-brochures",
    "name": "Brochures",
    "slug": "brochures",
    "category": "Marketing Print",
    "shortDescription": "Bi-fold, tri-fold, Z-fold, and multi-page corporate brochures with crisp CMYK colour fidelity.",
    "description": "Bi-fold, tri-fold, Z-fold, and multi-page corporate brochures with crisp CMYK colour fidelity. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "130–300 GSM art paper & art card",
      "Precision creasing & folding",
      "Matte or gloss aqueous coating"
    ],
    "applications": [
      "Product Launches",
      "Educational Admissions",
      "Industrial Catalogues"
    ],
    "relatedSlugs": [
      "pamphlets",
      "flyers",
      "leaflets"
    ],
    "seoTitle": "Brochures in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Bi-fold, tri-fold, Z-fold, and multi-page corporate brochures with crisp CMYK colour fidelity. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 3,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-pamphlets",
    "name": "Pamphlets",
    "slug": "pamphlets",
    "category": "Marketing Print",
    "shortDescription": "High-volume promotional pamphlets engineered for local outreach and bulk distribution.",
    "description": "High-volume promotional pamphlets engineered for local outreach and bulk distribution. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Offset & digital runs",
      "A5, A4 and custom trim sizes",
      "Fast bulk turnaround"
    ],
    "applications": [
      "Retail Promotions",
      "Local Campaigns",
      "Institutions"
    ],
    "relatedSlugs": [
      "brochures",
      "flyers",
      "leaflets"
    ],
    "seoTitle": "Pamphlets in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "High-volume promotional pamphlets engineered for local outreach and bulk distribution. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 4,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-flyers",
    "name": "Flyers",
    "slug": "flyers",
    "category": "Marketing Print",
    "shortDescription": "Sharp full-colour single-sheet flyers for events, retail offers, and announcements.",
    "description": "Sharp full-colour single-sheet flyers for events, retail offers, and announcements. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Vibrant 4-colour printing",
      "Multiple paper GSM choices",
      "Individual & bulk quantities"
    ],
    "applications": [
      "Events",
      "Showrooms",
      "Clinics & Hospitals"
    ],
    "relatedSlugs": [
      "brochures",
      "pamphlets",
      "leaflets"
    ],
    "seoTitle": "Flyers in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Sharp full-colour single-sheet flyers for events, retail offers, and announcements. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 5,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-leaflets",
    "name": "Leaflets",
    "slug": "leaflets",
    "category": "Marketing Print",
    "shortDescription": "Economical commercial leaflets for widespread brand visibility across Medchal and Hyderabad.",
    "description": "Economical commercial leaflets for widespread brand visibility across Medchal and Hyderabad. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Crisp text legibility",
      "High-speed offset production",
      "Custom paper finishes"
    ],
    "applications": [
      "Pharma & Healthcare",
      "Retail Chains",
      "Real Estate"
    ],
    "relatedSlugs": [
      "brochures",
      "pamphlets",
      "flyers"
    ],
    "seoTitle": "Leaflets in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Economical commercial leaflets for widespread brand visibility across Medchal and Hyderabad. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 6,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-posters",
    "name": "Posters",
    "slug": "posters",
    "category": "Marketing Print",
    "shortDescription": "High-impact indoor and outdoor promotional posters in A3, A2, A1 and custom dimensions.",
    "description": "High-impact indoor and outdoor promotional posters in A3, A2, A1 and custom dimensions. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Rich colour saturation",
      "Art paper, gloss & weather-resistant options",
      "Small batch or bulk runs"
    ],
    "applications": [
      "Events",
      "Factory Safety Notices",
      "Retail Displays"
    ],
    "relatedSlugs": [
      "brochures",
      "pamphlets",
      "flyers"
    ],
    "seoTitle": "Posters in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "High-impact indoor and outdoor promotional posters in A3, A2, A1 and custom dimensions. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 7,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-offset-printing",
    "name": "Offset Printing",
    "slug": "offset-printing",
    "category": "Commercial Presses",
    "shortDescription": "Precision sheet-fed multi-colour offset printing for high-volume commercial consistency.",
    "description": "Precision sheet-fed multi-colour offset printing for high-volume commercial consistency. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Uniform colour calibration across thousands of copies",
      "Cost-effective bulk runs",
      "Wide paper & board compatibility"
    ],
    "applications": [
      "Catalogues",
      "Bill Books",
      "Bulk Pamphlets & Boxes"
    ],
    "relatedSlugs": [
      "digital-printing",
      "colour-printing",
      "black-and-white-printing"
    ],
    "seoTitle": "Offset Printing in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Precision sheet-fed multi-colour offset printing for high-volume commercial consistency. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 8,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-digital-printing",
    "name": "Digital Printing",
    "slug": "digital-printing",
    "category": "Commercial Presses",
    "shortDescription": "On-demand high-resolution digital printing with rapid turnaround and variable data support.",
    "description": "On-demand high-resolution digital printing with rapid turnaround and variable data support. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Same-day short-run capability",
      "Sharp photo & vector detail",
      "Personalization & numbering"
    ],
    "applications": [
      "Urgent Corporate Decks",
      "Certificates",
      "Short-Run Cards"
    ],
    "relatedSlugs": [
      "offset-printing",
      "colour-printing",
      "black-and-white-printing"
    ],
    "seoTitle": "Digital Printing in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "On-demand high-resolution digital printing with rapid turnaround and variable data support. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 9,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-colour-printing",
    "name": "Colour Printing",
    "slug": "colour-printing",
    "category": "Commercial Presses",
    "shortDescription": "Accurate full-spectrum multi-colour document, presentation, and graphic printing.",
    "description": "Accurate full-spectrum multi-colour document, presentation, and graphic printing. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Calibrated CMYK reproduction",
      "A4, A3 & SRA3 media",
      "Clean binding & lamination add-ons"
    ],
    "applications": [
      "Presentations",
      "Architectural Drawings",
      "Academic Reports"
    ],
    "relatedSlugs": [
      "offset-printing",
      "digital-printing",
      "black-and-white-printing"
    ],
    "seoTitle": "Colour Printing in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Accurate full-spectrum multi-colour document, presentation, and graphic printing. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 10,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-black-and-white-printing",
    "name": "Black and White Printing",
    "slug": "black-and-white-printing",
    "category": "Commercial Presses",
    "shortDescription": "Crisp, economical monochrome document, manual, and bulk photocopying services.",
    "description": "Crisp, economical monochrome document, manual, and bulk photocopying services. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "High-speed duplex printing",
      "Clear fine-print sharpness",
      "Spiral & soft-bound finishing"
    ],
    "applications": [
      "Training Manuals",
      "Government Forms",
      "Bulk Xerox & Study Material"
    ],
    "relatedSlugs": [
      "offset-printing",
      "digital-printing",
      "colour-printing"
    ],
    "seoTitle": "Black and White Printing in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Crisp, economical monochrome document, manual, and bulk photocopying services. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 11,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-large-format-printing",
    "name": "Large-Format Printing",
    "slug": "large-format-printing",
    "category": "Signage & Display",
    "shortDescription": "Wide-format banners, standees, backdrops, and signage built for high visibility.",
    "description": "Wide-format banners, standees, backdrops, and signage built for high visibility. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Weather-resistant inks",
      "High-resolution wide rolls",
      "Eyeleting, framing & mounting"
    ],
    "applications": [
      "Trade Shows",
      "Factory Entrances",
      "Storefronts"
    ],
    "relatedSlugs": [
      "flex-and-vinyl-printing"
    ],
    "seoTitle": "Large-Format Printing in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Wide-format banners, standees, backdrops, and signage built for high visibility. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 12,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-flex-and-vinyl-printing",
    "name": "Flex and Vinyl Printing",
    "slug": "flex-and-vinyl-printing",
    "category": "Signage & Display",
    "shortDescription": "Durable flex banners, glow sign boards, backlit displays, and adhesive vinyl graphics.",
    "description": "Durable flex banners, glow sign boards, backlit displays, and adhesive vinyl graphics. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Star flex, normal flex & vinyl media",
      "UV & outdoor weather durability",
      "Sunboard & frame mounting"
    ],
    "applications": [
      "Shop Signboards",
      "Highway & Retail Hoardings",
      "Glass Branding"
    ],
    "relatedSlugs": [
      "large-format-printing"
    ],
    "seoTitle": "Flex and Vinyl Printing in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Durable flex banners, glow sign boards, backlit displays, and adhesive vinyl graphics. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 13,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-letterheads",
    "name": "Letterheads",
    "slug": "letterheads",
    "category": "Corporate Stationery",
    "shortDescription": "Official bond and executive paper letterheads carrying your brand and GST credentials.",
    "description": "Official bond and executive paper letterheads carrying your brand and GST credentials. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "100–120 GSM executive bond paper",
      "Sharp logo & micro-text clarity",
      "Laser & inkjet printer safe"
    ],
    "applications": [
      "Corporate Correspondence",
      "Clinics & Hospitals",
      "Factories"
    ],
    "relatedSlugs": [
      "visiting-cards",
      "envelopes"
    ],
    "seoTitle": "Letterheads in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Official bond and executive paper letterheads carrying your brand and GST credentials. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 14,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-envelopes",
    "name": "Envelopes",
    "slug": "envelopes",
    "category": "Corporate Stationery",
    "shortDescription": "Custom branded DL, A5, A4, and window envelopes matched to your corporate identity.",
    "description": "Custom branded DL, A5, A4, and window envelopes matched to your corporate identity. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Maplitho, kraft & art paper options",
      "Peel-and-seal or gummed flaps",
      "Matching letterhead sets"
    ],
    "applications": [
      "Invoices & Statements",
      "Official Mailers",
      "Invitations"
    ],
    "relatedSlugs": [
      "visiting-cards",
      "letterheads"
    ],
    "seoTitle": "Envelopes in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Custom branded DL, A5, A4, and window envelopes matched to your corporate identity. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 15,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-bill-books",
    "name": "Bill Books",
    "slug": "bill-books",
    "category": "Business Forms",
    "shortDescription": "GST-compliant carbonless and NCR bill books, tax invoice books, and delivery challans.",
    "description": "GST-compliant carbonless and NCR bill books, tax invoice books, and delivery challans. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Duplicate & triplicate sets",
      "Sequential numbering & perforation",
      "Custom GST & company layout"
    ],
    "applications": [
      "Traders & Wholesalers",
      "Manufacturing Units",
      "Service Centres"
    ],
    "relatedSlugs": [
      "receipt-books"
    ],
    "seoTitle": "Bill Books in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "GST-compliant carbonless and NCR bill books, tax invoice books, and delivery challans. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 16,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-receipt-books",
    "name": "Receipt Books",
    "slug": "receipt-books",
    "category": "Business Forms",
    "shortDescription": "Numbered cash receipts, fee books, and voucher books for institutions and businesses.",
    "description": "Numbered cash receipts, fee books, and voucher books for institutions and businesses. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Sturdy hardbound or pad binding",
      "Perforated tear-off counterfoils",
      "Custom numbering series"
    ],
    "applications": [
      "Schools & Colleges",
      "Hospitals",
      "Associations"
    ],
    "relatedSlugs": [
      "bill-books"
    ],
    "seoTitle": "Receipt Books in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Numbered cash receipts, fee books, and voucher books for institutions and businesses. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 17,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-certificates",
    "name": "Certificates",
    "slug": "certificates",
    "category": "Corporate & Institutional",
    "shortDescription": "Prestigious textured, ivory, and metallic-accent certificates for awards and training.",
    "description": "Prestigious textured, ivory, and metallic-accent certificates for awards and training. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "250–300 GSM textured & ivory cards",
      "Variable recipient name printing",
      "Foil seal & lamination options"
    ],
    "applications": [
      "Schools & Colleges",
      "Corporate Awards",
      "Workshops"
    ],
    "relatedSlugs": [
      "id-cards"
    ],
    "seoTitle": "Certificates in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Prestigious textured, ivory, and metallic-accent certificates for awards and training. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 18,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-wedding-cards",
    "name": "Wedding Cards",
    "slug": "wedding-cards",
    "category": "Cards & Invitations",
    "shortDescription": "Traditional, contemporary, and custom-designed wedding invitation suites.",
    "description": "Traditional, contemporary, and custom-designed wedding invitation suites. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Multi-colour, gold foil & embossing",
      "Matching inserts & envelopes",
      "Telugu, English & Hindi typesetting"
    ],
    "applications": [
      "Weddings",
      "Receptions",
      "Family Celebrations"
    ],
    "relatedSlugs": [
      "invitation-cards"
    ],
    "seoTitle": "Wedding Cards in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Traditional, contemporary, and custom-designed wedding invitation suites. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 19,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-invitation-cards",
    "name": "Invitation Cards",
    "slug": "invitation-cards",
    "category": "Cards & Invitations",
    "shortDescription": "Custom invitations for inaugurations, housewarmings, corporate milestones, and events.",
    "description": "Custom invitations for inaugurations, housewarmings, corporate milestones, and events. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Bespoke graphic layout",
      "Premium card stocks",
      "Fast short-run or bulk delivery"
    ],
    "applications": [
      "Store Openings",
      "Annual Days",
      "Private Functions"
    ],
    "relatedSlugs": [
      "wedding-cards"
    ],
    "seoTitle": "Invitation Cards in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Custom invitations for inaugurations, housewarmings, corporate milestones, and events. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 20,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-stickers",
    "name": "Stickers",
    "slug": "stickers",
    "category": "Labels & Packaging",
    "shortDescription": "Die-cut paper, transparent, waterproof PVC, and vinyl stickers in custom shapes.",
    "description": "Die-cut paper, transparent, waterproof PVC, and vinyl stickers in custom shapes. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Kiss-cut & die-cut sheets or rolls",
      "Waterproof & oil-resistant vinyl",
      "Strong industrial adhesive"
    ],
    "applications": [
      "Product Branding",
      "Equipment Marking",
      "Promotional Giveaways"
    ],
    "relatedSlugs": [
      "labels"
    ],
    "seoTitle": "Stickers in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Die-cut paper, transparent, waterproof PVC, and vinyl stickers in custom shapes. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 21,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-labels",
    "name": "Labels",
    "slug": "labels",
    "category": "Labels & Packaging",
    "shortDescription": "Commercial product, barcode, packaging, and compliance labels for factories and retail.",
    "description": "Commercial product, barcode, packaging, and compliance labels for factories and retail. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Chromo, synthetic & thermal stocks",
      "Batch, MRP & barcode printing",
      "Bulk industrial supply"
    ],
    "applications": [
      "Manufacturing & Factories",
      "Food & Pharma Packaging",
      "Logistics"
    ],
    "relatedSlugs": [
      "stickers"
    ],
    "seoTitle": "Labels in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Commercial product, barcode, packaging, and compliance labels for factories and retail. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 22,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-photo-printing",
    "name": "Photo Printing",
    "slug": "photo-printing",
    "category": "Photo & Sublimation",
    "shortDescription": "High-clarity photographic prints on gloss, lustre, and matte photo paper.",
    "description": "High-clarity photographic prints on gloss, lustre, and matte photo paper. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "True-to-life skin tones",
      "Passport, album & frame sizes",
      "Fade-resistant photo media"
    ],
    "applications": [
      "Personal Memories",
      "Corporate Events",
      "Official IDs"
    ],
    "relatedSlugs": [
      "sublimation-printing"
    ],
    "seoTitle": "Photo Printing in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "High-clarity photographic prints on gloss, lustre, and matte photo paper. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 23,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-rubber-stamps",
    "name": "Rubber Stamps",
    "slug": "rubber-stamps",
    "category": "Stamps & Office",
    "shortDescription": "Precision polymer rubber stamps for company seals, dates, and official endorsements.",
    "description": "Precision polymer rubber stamps for company seals, dates, and official endorsements. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Sharp impression lines",
      "Wooden & acrylic handles",
      "Custom round & rectangular seals"
    ],
    "applications": [
      "Offices",
      "Accounts Departments",
      "Government Desks"
    ],
    "relatedSlugs": [
      "pre-ink-stamps"
    ],
    "seoTitle": "Rubber Stamps in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Precision polymer rubber stamps for company seals, dates, and official endorsements. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 24,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-pre-ink-stamps",
    "name": "Pre-Ink Stamps",
    "slug": "pre-ink-stamps",
    "category": "Stamps & Office",
    "shortDescription": "Self-inking flash pre-ink stamps delivering thousands of crisp impressions without an ink pad.",
    "description": "Self-inking flash pre-ink stamps delivering thousands of crisp impressions without an ink pad. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Clean refillable ink reservoir",
      "Pocket & heavy-duty mounts",
      "Logo + signature stamp support"
    ],
    "applications": [
      "Doctors & Clinics",
      "Proprietors & Managers",
      "Warehouses"
    ],
    "relatedSlugs": [
      "rubber-stamps"
    ],
    "seoTitle": "Pre-Ink Stamps in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Self-inking flash pre-ink stamps delivering thousands of crisp impressions without an ink pad. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 25,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-t-shirt-printing",
    "name": "T-Shirt Printing",
    "slug": "t-shirt-printing",
    "category": "Apparel & Merchandise",
    "shortDescription": "Custom corporate, event, and team T-shirt printing with vibrant, wash-resistant finishes.",
    "description": "Custom corporate, event, and team T-shirt printing with vibrant, wash-resistant finishes. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Sublimation, DTF & vinyl transfer",
      "Cotton & polyester polos/tees",
      "Individual & bulk team orders"
    ],
    "applications": [
      "Corporate Outings",
      "Factory Staff Uniforms",
      "College Events"
    ],
    "relatedSlugs": [
      "mugs",
      "caps",
      "promotional-merchandise"
    ],
    "seoTitle": "T-Shirt Printing in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Custom corporate, event, and team T-shirt printing with vibrant, wash-resistant finishes. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 26,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-sublimation-printing",
    "name": "Sublimation Printing",
    "slug": "sublimation-printing",
    "category": "Photo & Sublimation",
    "shortDescription": "Full-colour permanent dye-sublimation printing on coated giftware and textiles.",
    "description": "Full-colour permanent dye-sublimation printing on coated giftware and textiles. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Scratch & fade resistant transfer",
      "Edge-to-edge photographic vibrancy",
      "Single gift or corporate bulk"
    ],
    "applications": [
      "Corporate Gifting",
      "Personalized Keepsakes",
      "Promotional Campaigns"
    ],
    "relatedSlugs": [
      "photo-printing"
    ],
    "seoTitle": "Sublimation Printing in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Full-colour permanent dye-sublimation printing on coated giftware and textiles. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 27,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-mugs",
    "name": "Mugs",
    "slug": "mugs",
    "category": "Apparel & Merchandise",
    "shortDescription": "Personalized ceramic, magic, and corporate logo-printed coffee mugs.",
    "description": "Personalized ceramic, magic, and corporate logo-printed coffee mugs. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Dishwasher-safe sublimation coating",
      "Full-wrap logo & photo printing",
      "Individual box packaging"
    ],
    "applications": [
      "Employee Onboarding",
      "Client Gifts",
      "Events"
    ],
    "relatedSlugs": [
      "t-shirt-printing",
      "caps",
      "promotional-merchandise"
    ],
    "seoTitle": "Mugs in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Personalized ceramic, magic, and corporate logo-printed coffee mugs. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 28,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-caps",
    "name": "Caps",
    "slug": "caps",
    "category": "Apparel & Merchandise",
    "shortDescription": "Branded promotional caps for field staff, industrial teams, and outdoor campaigns.",
    "description": "Branded promotional caps for field staff, industrial teams, and outdoor campaigns. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Durable heat-transfer & emblem print",
      "Multiple cap colours & fabrics",
      "Bulk event supply"
    ],
    "applications": [
      "Field Sales Teams",
      "Marathons & Events",
      "Promotional Drives"
    ],
    "relatedSlugs": [
      "t-shirt-printing",
      "mugs",
      "promotional-merchandise"
    ],
    "seoTitle": "Caps in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Branded promotional caps for field staff, industrial teams, and outdoor campaigns. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 29,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-promotional-merchandise",
    "name": "Promotional Merchandise",
    "slug": "promotional-merchandise",
    "category": "Apparel & Merchandise",
    "shortDescription": "Curated branded corporate giveaways including pens, diaries, badges, and welcome kits.",
    "description": "Curated branded corporate giveaways including pens, diaries, badges, and welcome kits. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Consistent brand colour matching",
      "Bundled onboarding & event kits",
      "Flexible bulk quantities"
    ],
    "applications": [
      "Conferences",
      "Dealer Meets",
      "Festive Corporate Gifting"
    ],
    "relatedSlugs": [
      "t-shirt-printing",
      "mugs",
      "caps"
    ],
    "seoTitle": "Promotional Merchandise in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Curated branded corporate giveaways including pens, diaries, badges, and welcome kits. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 30,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-industrial-printing",
    "name": "Industrial Printing",
    "slug": "industrial-printing",
    "category": "Industrial Solutions",
    "shortDescription": "Dedicated B2B printing for factories and plants: safety boards, SOP manuals, tags, and registers.",
    "description": "Dedicated B2B printing for factories and plants: safety boards, SOP manuals, tags, and registers. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Weatherproof safety & hazard signage",
      "Shift registers, job cards & QC labels",
      "Scheduled recurring bulk supply"
    ],
    "applications": [
      "Manufacturing Plants",
      "Automobile Units",
      "Warehouses in Medchal & Medak"
    ],
    "relatedSlugs": [],
    "seoTitle": "Industrial Printing in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "Dedicated B2B printing for factories and plants: safety boards, SOP manuals, tags, and registers. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 31,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-graphic-designing",
    "name": "Graphic Designing",
    "slug": "graphic-designing",
    "category": "Design & Branding",
    "shortDescription": "In-house pre-press and creative graphic design ensuring every file prints cleanly.",
    "description": "In-house pre-press and creative graphic design ensuring every file prints cleanly. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Print-ready CMYK & bleed setup",
      "Logo refinement & layout design",
      "Brochures, packaging & signage design"
    ],
    "applications": [
      "New Businesses",
      "Rebranding",
      "Marketing Collateral"
    ],
    "relatedSlugs": [
      "custom-branding"
    ],
    "seoTitle": "Graphic Designing in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "In-house pre-press and creative graphic design ensuring every file prints cleanly. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 32,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "srv-custom-branding",
    "name": "Custom Branding",
    "slug": "custom-branding",
    "category": "Design & Branding",
    "shortDescription": "End-to-end visual branding across stationery, signage, uniforms, packaging, and merchandise.",
    "description": "End-to-end visual branding across stationery, signage, uniforms, packaging, and merchandise. Produced at Lakshmi Printers, Medchal with strict colour calibration, clean finishing, and flexible individual or bulk order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "features": [
      "Unified multi-format colour consistency",
      "Complete launch kits",
      "Dedicated proprietor consultation"
    ],
    "applications": [
      "Startups & Retail",
      "Schools & Hospitals",
      "Industrial Campuses"
    ],
    "relatedSlugs": [
      "graphic-designing"
    ],
    "seoTitle": "Custom Branding in Medchal & Hyderabad | Lakshmi Printers",
    "metaDescription": "End-to-end visual branding across stationery, signage, uniforms, packaging, and merchandise. Request a custom printing quote from Lakshmi Printers, Medchal, Telangana.",
    "status": "published",
    "sortOrder": 33,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  }
];

export const INITIAL_PHYSICAL_PRODUCTS: PhysicalProduct[] = [
  {
    "id": "pp-visiting-cards",
    "name": "Executive Multi-Colour Visiting Cards",
    "slug": "executive-visiting-cards",
    "category": "Corporate Stationery",
    "description": "Precision-cut corporate business cards printed on heavy art board and textured specialty papers with optional matte, velvet, or spot-UV finishes.",
    "mainImage": "/assets/aistudio/Lakshmi_Printers_Visiting_Card_ae787b40.jpeg",
    "materials": [
      "350 GSM Art Card",
      "400 GSM Velvet Matte",
      "Textured Ivory Board",
      "Non-Tearable Synthetic"
    ],
    "sizes": [
      "90mm × 54mm (Standard)",
      "89mm × 51mm (US Standard)",
      "Custom Die-Cut"
    ],
    "finishes": [
      "Matte Lamination",
      "Gloss Lamination",
      "Spot UV",
      "Rounded Corners"
    ],
    "customizations": [
      "Single or Double-Sided",
      "QR Code Integration",
      "Bulk Multi-Employee Batches"
    ],
    "minOrderNote": "Available for individual boxes and bulk corporate runs.",
    "featured": true,
    "status": "published",
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "pp-pvc-id-cards",
    "name": "Employee & Student PVC ID Cards",
    "slug": "employee-student-pvc-id-cards",
    "category": "Corporate & Institutional",
    "description": "High-durability fused PVC identification cards with custom satin lanyards, metal hooks, and rigid badge holders for industries, schools, and hospitals.",
    "materials": [
      "800 Micron Fused PVC",
      "RFID / Smart Card Blank",
      "Satin Lanyard (16mm / 20mm)"
    ],
    "sizes": [
      "CR80 (85.6mm × 54mm)",
      "Portrait or Landscape"
    ],
    "finishes": [
      "Gloss Protective Overlay",
      "Matte Anti-Glare",
      "Slot Punch + Holder"
    ],
    "customizations": [
      "Variable Photo & Employee Data",
      "Barcode / QR Code",
      "Multi-Colour Printed Lanyard"
    ],
    "minOrderNote": "Accepted for single replacements and bulk institutional batches.",
    "featured": true,
    "status": "published",
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "pp-gst-bill-books",
    "name": "Custom GST Tax Invoice & Bill Books",
    "slug": "custom-gst-bill-books",
    "category": "Business Forms",
    "description": "Sequentially numbered GST tax invoice books, delivery challans, and receipt pads printed cleanly with your GSTIN, HSN columns, and company header.",
    "materials": [
      "60 GSM Maplitho",
      "Carbonless NCR Paper (White/Pink/Yellow)",
      "Hardboard Cover"
    ],
    "sizes": [
      "A4",
      "A5",
      "1/4 Demy",
      "1/8 Demy"
    ],
    "finishes": [
      "Center Pin & Cloth Binding",
      "Micro-Perforation",
      "Sequential Red Numbering"
    ],
    "customizations": [
      "Original / Duplicate / Triplicate",
      "Custom Terms & Bank Footer",
      "Multi-Colour Header"
    ],
    "minOrderNote": "Tailored to your billing format and quantity.",
    "featured": true,
    "status": "published",
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "pp-corporate-brochures",
    "name": "Tri-Fold & Multi-Page Corporate Brochures",
    "slug": "corporate-brochures",
    "category": "Marketing Print",
    "description": "High-definition marketing brochures and product catalogues engineered for industrial manufacturers, educational campuses, and healthcare centres.",
    "materials": [
      "170 GSM Art Paper",
      "250 GSM Art Card",
      "300 GSM Cover + 130 GSM Inner"
    ],
    "sizes": [
      "A4 Tri-Fold",
      "A4 Bi-Fold",
      "A4 Saddle-Stitched Catalogue",
      "Custom"
    ],
    "finishes": [
      "Matte Lamination",
      "Gloss Lamination",
      "Precision Machine Creasing"
    ],
    "customizations": [
      "4 to 48 Pages",
      "Perfect Binding or Center Pinning",
      "Pre-Press Layout Support"
    ],
    "featured": true,
    "status": "published",
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "pp-industrial-labels",
    "name": "Industrial Vinyl Stickers & Product Labels",
    "slug": "industrial-stickers-labels",
    "category": "Labels & Packaging",
    "description": "Weatherproof vinyl stickers, machinery warning decals, and packaging labels engineered for Medchal industrial estates and commercial warehouses.",
    "materials": [
      "Waterproof White Vinyl",
      "Clear Transparent Vinyl",
      "Chromo Paper Adhesive",
      "Silver Polyester"
    ],
    "sizes": [
      "Custom Die-Cut",
      "Sheet or Roll Supply"
    ],
    "finishes": [
      "UV-Resistant Coating",
      "Gloss or Matte Over-Laminate",
      "Kiss-Cut Backing"
    ],
    "customizations": [
      "Serial & Batch Coding",
      "Chemical/Safety Icons",
      "Bulk Production Runs"
    ],
    "featured": true,
    "status": "published",
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "pp-sublimation-gifts",
    "name": "Branded T-Shirts, Mugs & Promotional Kits",
    "slug": "branded-tshirts-mugs-merchandise",
    "category": "Apparel & Merchandise",
    "description": "Custom corporate polo T-shirts, sublimation coffee mugs, caps, and pre-ink stamps assembled for company events and employee kits.",
    "materials": [
      "Cotton & Dry-Fit Tees",
      "11oz Sublimation Ceramic Mugs",
      "Twill Cotton Caps"
    ],
    "sizes": [
      "S to XXL Apparel",
      "Standard 325ml Mugs",
      "Free-Size Adjustable Caps"
    ],
    "finishes": [
      "Full-Colour Sublimation",
      "DTF Crisp Logo Print",
      "Individual Gift Packaging"
    ],
    "customizations": [
      "Company Logo + Employee Names",
      "Event Branding",
      "Bulk Factory & School Orders"
    ],
    "featured": true,
    "status": "published",
    "updatedAt": "2026-12-15T08:00:00.000Z"
  }
];

export const INITIAL_DIGITAL_PRODUCTS: DigitalProduct[] = [
  {
    "id": "dp-corp-visiting-pack",
    "name": "Corporate Visiting Card Template Suite (20 Editable Layouts)",
    "slug": "corporate-visiting-card-template-suite",
    "category": "Business card designs",
    "description": "Print-ready 300 DPI CMYK visiting card designs with 3mm bleed guides, editable vector typography, and clean double-sided corporate layouts for agencies, clinics, and industries.",
    "formats": [
      "CDR",
      "AI",
      "PDF",
      "PSD"
    ],
    "pricePaise": 49900,
    "discountPricePaise": 34900,
    "gstRatePercent": 18,
    "hsnSac": "998314",
    "downloadLimit": 5,
    "fileCount": 4,
    "featured": true,
    "status": "published",
    "seoTitle": "Corporate Visiting Card Design Templates (CDR, AI, PSD, PDF) | Lakshmi Printers",
    "metaDescription": "Download 20 print-ready CMYK corporate visiting card templates in CDR, AI, PSD, and PDF formats.",
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "dp-telugu-wedding-suite",
    "name": "South Indian Wedding Invitation Vector Bundle (CDR & PDF)",
    "slug": "south-indian-wedding-invitation-bundle",
    "category": "Wedding designs",
    "description": "Layered traditional and modern South Indian wedding invitation layouts with decorative borders, Shubham motifs, and print-ready envelope templates.",
    "formats": [
      "CDR",
      "PDF",
      "PNG"
    ],
    "pricePaise": 79900,
    "discountPricePaise": 59900,
    "gstRatePercent": 18,
    "hsnSac": "998314",
    "downloadLimit": 5,
    "fileCount": 3,
    "featured": true,
    "status": "published",
    "seoTitle": "South Indian Wedding Invitation Templates (CDR & PDF) | Lakshmi Printers",
    "metaDescription": "Editable wedding invitation design bundle in CorelDRAW and print-ready PDF formats.",
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "dp-gst-stationery-kit",
    "name": "Complete Business Stationery Kit (Letterhead, Envelope & Bill Layout)",
    "slug": "complete-business-stationery-kit",
    "category": "Business stationery",
    "description": "Coordinated corporate letterhead, DL/A4 envelope, and GST tax invoice layout templates prepared for Indian businesses with clean CMYK print margins.",
    "formats": [
      "CDR",
      "AI",
      "PDF"
    ],
    "pricePaise": 64900,
    "gstRatePercent": 18,
    "hsnSac": "998314",
    "downloadLimit": 5,
    "fileCount": 3,
    "featured": true,
    "status": "published",
    "seoTitle": "Indian Business Stationery Design Kit | Lakshmi Printers Store",
    "metaDescription": "Editable letterhead, envelope, and invoice stationery templates for Indian businesses.",
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "dp-school-certificate-pack",
    "name": "Institutional & Academic Certificate Design Pack (15 Borders)",
    "slug": "institutional-certificate-design-pack",
    "category": "Certificates",
    "description": "High-resolution guilloché-style borders and editable certificate layouts built for schools, colleges, coaching institutes, and corporate training programmes.",
    "formats": [
      "CDR",
      "PSD",
      "PDF",
      "JPG"
    ],
    "pricePaise": 39900,
    "discountPricePaise": 29900,
    "gstRatePercent": 18,
    "hsnSac": "998314",
    "downloadLimit": 5,
    "fileCount": 4,
    "featured": true,
    "status": "published",
    "seoTitle": "School & Corporate Certificate Templates | Lakshmi Printers",
    "metaDescription": "15 print-ready editable certificate templates for schools, colleges, and corporate awards.",
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "dp-trifold-brochure-set",
    "name": "Industrial & Healthcare Tri-Fold Brochure Templates",
    "slug": "industrial-healthcare-trifold-brochures",
    "category": "Brochure templates",
    "description": "A4 tri-fold brochure layouts engineered for manufacturing plants, clinics, hospitals, and corporate service firms with fold marks and bleed setup.",
    "formats": [
      "AI",
      "CDR",
      "PDF"
    ],
    "pricePaise": 54900,
    "gstRatePercent": 18,
    "hsnSac": "998314",
    "downloadLimit": 5,
    "fileCount": 3,
    "featured": false,
    "status": "published",
    "seoTitle": "Tri-Fold Brochure Print Templates | Lakshmi Printers",
    "metaDescription": "Editable CMYK tri-fold brochure templates for healthcare and industrial companies.",
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "dp-wall-desk-calendar-2027",
    "name": "2027 Corporate Wall & Desk Calendar Layout Set",
    "slug": "2027-corporate-wall-desk-calendar-set",
    "category": "Calendars",
    "description": "Complete 12-month 2027 Indian holiday calendar templates for spiral desk calendars and multi-sheet corporate wall calendars with customizable branding strip.",
    "formats": [
      "CDR",
      "PDF",
      "ZIP"
    ],
    "pricePaise": 44900,
    "gstRatePercent": 18,
    "hsnSac": "998314",
    "downloadLimit": 5,
    "fileCount": 2,
    "featured": false,
    "status": "published",
    "seoTitle": "2027 Corporate Calendar Print Templates | Lakshmi Printers",
    "metaDescription": "Download editable 2027 Indian desk and wall calendar layouts ready for offset printing.",
    "updatedAt": "2026-12-15T08:00:00.000Z"
  }
];

export const INITIAL_DOWNLOAD_CATEGORIES: DownloadCategory[] = [
  {
    "id": "dc-samples",
    "name": "Product Samples",
    "slug": "product-samples",
    "description": "Print finish reference sheets and sample specifications.",
    "sortOrder": 1,
    "status": "published"
  },
  {
    "id": "dc-catalogues",
    "name": "Catalogues",
    "slug": "catalogues",
    "description": "Lakshmi Printers service capabilities and corporate print catalogues.",
    "sortOrder": 2,
    "status": "published"
  },
  {
    "id": "dc-calendars",
    "name": "Calendars",
    "slug": "calendars",
    "description": "Complimentary printable reference calendars.",
    "sortOrder": 3,
    "status": "published"
  },
  {
    "id": "dc-templates",
    "name": "Templates",
    "slug": "templates",
    "description": "Free artwork size & bleed guide templates for print submission.",
    "sortOrder": 4,
    "status": "published"
  },
  {
    "id": "dc-brochures",
    "name": "Brochures",
    "slug": "brochures",
    "description": "Downloadable company and service brochures.",
    "sortOrder": 5,
    "status": "published"
  },
  {
    "id": "dc-profiles",
    "name": "Company Profiles",
    "slug": "company-profiles",
    "description": "Official Lakshmi Printers company profile for procurement & vendor registration.",
    "sortOrder": 6,
    "status": "published"
  },
  {
    "id": "dc-forms",
    "name": "Forms",
    "slug": "forms",
    "description": "Bulk order specification sheets and vendor onboarding forms.",
    "sortOrder": 7,
    "status": "published"
  },
  {
    "id": "dc-resources",
    "name": "Printing Resources",
    "slug": "printing-resources",
    "description": "Paper GSM charts, CMYK colour guides, and pre-press checklists.",
    "sortOrder": 8,
    "status": "published"
  },
  {
    "id": "dc-special",
    "name": "Special Collections",
    "slug": "special-collections",
    "description": "Seasonal print checklists and industrial signage guides.",
    "sortOrder": 9,
    "status": "published"
  }
];

export const INITIAL_DOWNLOAD_FILES: DownloadFile[] = [
  {
    "id": "df-company-profile",
    "title": "Lakshmi Printers – Official Company Profile & Capabilities",
    "description": "Complete overview of our Medchal printing facility, commercial services, GST credentials, and bulk order process for corporate and institutional procurement.",
    "categorySlug": "company-profiles",
    "fileUrl": "/api/downloads/df-company-profile/file",
    "format": "PDF",
    "sizeLabel": "180 KB",
    "downloadCount": 0,
    "status": "published",
    "uploadedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "df-prepress-checklist",
    "title": "Print-Ready Artwork & CMYK Bleed Guide",
    "description": "Essential pre-press checklist covering 300 DPI resolution, 3mm bleed margins, font outlining, and accepted formats (PDF, CDR, PSD, AI) before uploading artwork.",
    "categorySlug": "printing-resources",
    "fileUrl": "/api/downloads/df-prepress-checklist/file",
    "format": "PDF",
    "sizeLabel": "140 KB",
    "downloadCount": 0,
    "status": "published",
    "uploadedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "df-visiting-card-bleed",
    "title": "Visiting Card (90×54mm) & ID Card (CR80) Die-Line Template",
    "description": "Exact trim, safe-zone, and bleed dimensions for standard visiting cards and employee PVC ID cards.",
    "categorySlug": "templates",
    "fileUrl": "/api/downloads/df-visiting-card-bleed/file",
    "format": "PDF",
    "sizeLabel": "110 KB",
    "downloadCount": 0,
    "status": "published",
    "uploadedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "df-paper-gsm-guide",
    "title": "Paper GSM, Board & Lamination Reference Sheet",
    "description": "Practical guide comparing 70–400 GSM paper stocks, NCR carbonless sets, matte vs. gloss lamination, and vinyl media.",
    "categorySlug": "product-samples",
    "fileUrl": "/api/downloads/df-paper-gsm-guide/file",
    "format": "PDF",
    "sizeLabel": "125 KB",
    "downloadCount": 0,
    "status": "published",
    "uploadedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "df-bulk-order-spec",
    "title": "Institutional & Industrial Bulk Printing Specification Form",
    "description": "Printable enquiry worksheet for factories, schools, colleges, and hospitals planning recurring print orders.",
    "categorySlug": "forms",
    "fileUrl": "/api/downloads/df-bulk-order-spec/file",
    "format": "PDF",
    "sizeLabel": "95 KB",
    "downloadCount": 0,
    "status": "published",
    "uploadedAt": "2026-12-15T08:00:00.000Z"
  }
];

export const INITIAL_EMPLOYEES: EmployeeProfile[] = [
  {
    "id": "emp-proprietor",
    "name": "Budidha Ashok Goud",
    "designation": "Founder & Proprietor",
    "department": "Leadership & Client Operations",
    "biography": "Founder and Proprietor of Lakshmi Printers, Medchal. Leads print production standards, corporate and industrial client partnerships, pre-press quality control, and timely order fulfilment across Medchal-Malkajgiri, Hyderabad, and Telangana.",
    "skills": [
      "Commercial Print Management",
      "Offset & Digital Production",
      "Industrial & Bulk Print Consultation",
      "Client Relations"
    ],
    "responsibilities": [
      "Overall Operations",
      "Quality Assurance",
      "Corporate & Bulk Quotations",
      "Client Consultations"
    ],
    "contactEmail": "lakshmiprinters7977@gmail.com",
    "contactPhone": "8985827977",
    "sortOrder": 1,
    "active": true
  }
];

export const INITIAL_INDUSTRIES: IndustryItem[] = [
  {
    "id": "ind-manufacturing",
    "name": "Manufacturing",
    "slug": "manufacturing",
    "description": "SOP manuals, safety signage, QC labels, shift registers, and dispatch challans for plants.",
    "commonPrintItems": [
      "Industrial Printing",
      "Labels",
      "Bill Books",
      "ID Cards"
    ],
    "sortOrder": 1
  },
  {
    "id": "ind-factories",
    "name": "Factories",
    "slug": "factories",
    "description": "Bulk employee ID cards, gate passes, safety display boards, and carbonless log books.",
    "commonPrintItems": [
      "ID Cards",
      "Flex and Vinyl Printing",
      "Stickers",
      "T-Shirt Printing"
    ],
    "sortOrder": 2
  },
  {
    "id": "ind-automobile",
    "name": "Automobile",
    "slug": "automobile",
    "description": "Service job cards, showroom brochures, vehicle stickers, and dealer stationery.",
    "commonPrintItems": [
      "Bill Books",
      "Brochures",
      "Stickers",
      "Visiting Cards"
    ],
    "sortOrder": 3
  },
  {
    "id": "ind-education",
    "name": "Education",
    "slug": "education",
    "description": "Prospectuses, admission pamphlets, certificates, and institutional forms.",
    "commonPrintItems": [
      "Brochures",
      "Certificates",
      "Pamphlets",
      "ID Cards"
    ],
    "sortOrder": 4
  },
  {
    "id": "ind-schools",
    "name": "Schools",
    "slug": "schools",
    "description": "Student ID cards with printed lanyards, progress cards, fee receipt books, and event banners.",
    "commonPrintItems": [
      "ID Cards",
      "Receipt Books",
      "Certificates",
      "Posters"
    ],
    "sortOrder": 5
  },
  {
    "id": "ind-colleges",
    "name": "Colleges",
    "slug": "colleges",
    "description": "Academic handbooks, seminar banners, degree folders, and placement brochures.",
    "commonPrintItems": [
      "Brochures",
      "ID Cards",
      "Large-Format Printing",
      "Certificates"
    ],
    "sortOrder": 6
  },
  {
    "id": "ind-healthcare",
    "name": "Healthcare",
    "slug": "healthcare",
    "description": "Diagnostic report folders, prescription pads, pre-ink doctor stamps, and clinic signage.",
    "commonPrintItems": [
      "Letterheads",
      "Envelopes",
      "Pre-Ink Stamps",
      "Leaflets"
    ],
    "sortOrder": 7
  },
  {
    "id": "ind-hospitals",
    "name": "Hospitals",
    "slug": "hospitals",
    "description": "Patient case sheets, OP/IP receipt books, ward directional signage, and staff ID cards.",
    "commonPrintItems": [
      "Receipt Books",
      "ID Cards",
      "Flex and Vinyl Printing",
      "Bill Books"
    ],
    "sortOrder": 8
  },
  {
    "id": "ind-government",
    "name": "Government Organizations",
    "slug": "government-organizations",
    "description": "Official letterheads, registers, rubber & pre-ink seals, and public awareness posters.",
    "commonPrintItems": [
      "Letterheads",
      "Rubber Stamps",
      "Posters",
      "Black and White Printing"
    ],
    "sortOrder": 9
  },
  {
    "id": "ind-corporate",
    "name": "Corporate Businesses",
    "slug": "corporate-businesses",
    "description": "Unified brand stationery, executive visiting cards, onboarding kits, and promotional merchandise.",
    "commonPrintItems": [
      "Visiting Cards",
      "Letterheads",
      "Custom Branding",
      "Promotional Merchandise"
    ],
    "sortOrder": 10
  },
  {
    "id": "ind-retail",
    "name": "Retail",
    "slug": "retail",
    "description": "Storefront glow sign boards, promotional flyers, product stickers, and branded packaging labels.",
    "commonPrintItems": [
      "Flex and Vinyl Printing",
      "Flyers",
      "Stickers",
      "Bill Books"
    ],
    "sortOrder": 11
  },
  {
    "id": "ind-events",
    "name": "Event Management",
    "slug": "event-management",
    "description": "Stage backdrops, invitation suites, event passes, standees, and custom printed T-shirts.",
    "commonPrintItems": [
      "Large-Format Printing",
      "Invitation Cards",
      "T-Shirt Printing",
      "Caps"
    ],
    "sortOrder": 12
  }
];

export const INITIAL_GALLERY_CATEGORIES: GalleryCategory[] = [
  {
    "id": "gc-brand",
    "name": "Official Brand & Stationery",
    "slug": "official-brand",
    "sortOrder": 1
  },
  {
    "id": "gc-commercial",
    "name": "Commercial Printing",
    "slug": "commercial-printing",
    "sortOrder": 2
  },
  {
    "id": "gc-industrial",
    "name": "Industrial & Signage",
    "slug": "industrial-signage",
    "sortOrder": 3
  },
  {
    "id": "gc-merch",
    "name": "Merchandise & Sublimation",
    "slug": "merchandise-sublimation",
    "sortOrder": 4
  }
];

export const INITIAL_GALLERY_IMAGES: GalleryImage[] = [
  {
    "id": "gal-visiting-card",
    "title": "Lakshmi Printers Official Multi-Colour Visiting Card",
    "description": "Authoritative corporate visiting card featuring the LP CMYK mark, brand red typography, and deep navy service footer.",
    "categorySlug": "official-brand",
    "imageUrl": "/assets/aistudio/Lakshmi_Printers_Visiting_Card_ae787b40.jpeg",
    "featured": true,
    "sortOrder": 1,
    "status": "published",
    "uploadedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "gal-lp-logo",
    "title": "Official LP Multi-Colour Identity Mark",
    "description": "Signature Cyan, Magenta, Yellow, and Key curved print strokes paired with the LP emblem.",
    "categorySlug": "official-brand",
    "imageUrl": "/assets/aistudio/Lakshmi_Printers_Logo_99f7f1b0.jpeg",
    "featured": true,
    "sortOrder": 2,
    "status": "published",
    "uploadedAt": "2026-12-15T08:00:00.000Z"
  }
];

export const INITIAL_BLOG_POSTS: BlogPost[] = [
  {
    "id": "blog-cmyk-prepress-guide",
    "title": "How to Prepare Print-Ready Files for Commercial Offset & Digital Printing",
    "slug": "prepare-print-ready-files-commercial-printing",
    "category": "Pre-Press Guides",
    "tags": [
      "CMYK",
      "Bleed",
      "Offset Printing",
      "Medchal"
    ],
    "excerpt": "Avoid colour shifts and trimmed text with our practical checklist covering CMYK colour profiles, 3mm bleeds, 300 DPI images, and outlined fonts.",
    "content": "Preparing your artwork correctly before sending it to press saves turnaround time and guarantees sharp, true-to-brand results.\n\n1. Use CMYK Colour Mode: Screens display RGB light, while commercial presses print Cyan, Magenta, Yellow, and Black inks. Convert all artwork to CMYK prior to export.\n\n2. Include 3mm Bleed on All Sides: Extend background colours and photos 3mm past the final trim line so no white slivers appear after guillotine cutting.\n\n3. Keep Critical Text 5mm Inside the Safe Zone: Logos, phone numbers, and GSTIN details should sit comfortably away from edges and folds.\n\n4. Export at 300 DPI & Outline Fonts: Convert text to curves/outlines in CorelDRAW or Illustrator and export press-ready PDF/X files. Need pre-press help? Our Medchal studio team inspects every file before production.",
    "author": "Lakshmi Printers Editorial",
    "seoTitle": "Print-Ready File Preparation Guide | Lakshmi Printers Medchal",
    "metaDescription": "Learn how to set up CMYK colours, bleeds, resolution, and fonts for crisp commercial printing in Medchal and Hyderabad.",
    "status": "published",
    "publishedAt": "2026-12-15T08:00:00.000Z",
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "blog-industrial-printing-medchal",
    "title": "Essential Printing & Compliance Collateral for Factories in Medchal & Medak",
    "slug": "industrial-printing-guide-medchal-hyderabad",
    "category": "Industrial Printing",
    "tags": [
      "Industrial Printing",
      "Medchal",
      "Hyderabad",
      "Factories"
    ],
    "excerpt": "From weatherproof safety signage and QC stickers to numbered GST delivery challans and PVC employee ID cards — a procurement checklist for manufacturing units.",
    "content": "Manufacturing units and warehouses operating along NH-44 in Medchal, Kistapur, Kompally, and Medak district depend on durable, standardized print supplies.\n\nKey industrial print essentials include:\n- Weatherproof safety, PPE, and hazard display boards on rigid sunboard or metal frames.\n- Sequentially numbered GST tax invoice books, delivery challan books, and gate pass registers.\n- High-adhesion vinyl QC stickers, serial labels, and barcode packaging labels.\n- CR80 fused PVC employee and contractor ID cards with branded lanyards.\n\nLakshmi Printers offers scheduled bulk production and GST-compliant invoicing for factories and corporate buyers across Medchal-Malkajgiri and Hyderabad.",
    "author": "Lakshmi Printers Editorial",
    "seoTitle": "Industrial & Factory Printing Solutions in Medchal & Hyderabad",
    "metaDescription": "Complete guide to industrial signage, GST challan books, QC labels, and employee ID cards for factories in Medchal and Hyderabad.",
    "status": "published",
    "publishedAt": "2026-12-15T08:00:00.000Z",
    "updatedAt": "2026-12-15T08:00:00.000Z"
  }
];

export const INITIAL_EMAIL_TEMPLATES: MessageTemplate[] = [
  {
    "id": "tpl-email-register",
    "key": "registration",
    "name": "Customer Registration Welcome",
    "channel": "email",
    "subject": "Welcome to Lakshmi Printers",
    "body": "Hello {{customerName}}, thank you for creating your Lakshmi Printers customer account.",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "tpl-email-verify",
    "key": "email_verification",
    "name": "Email Verification",
    "channel": "email",
    "subject": "Verify your Lakshmi Printers email",
    "body": "Please verify your email address to activate full access to orders and downloads.",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "tpl-email-reset",
    "key": "password_reset",
    "name": "Password Reset",
    "channel": "email",
    "subject": "Reset your Lakshmi Printers password",
    "body": "Use the secure Firebase reset link to update your account password.",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "tpl-email-order",
    "key": "order_confirmation",
    "name": "Order Confirmation",
    "channel": "email",
    "subject": "Order Confirmed – {{orderNumber}}",
    "body": "Thank you {{customerName}}. Your order {{orderNumber}} for {{totalAmount}} has been confirmed.",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "tpl-email-payment",
    "key": "payment_confirmation",
    "name": "Payment Confirmation",
    "channel": "email",
    "subject": "Payment Received – {{orderNumber}}",
    "body": "We have verified your payment ({{paymentId}}) of {{totalAmount}} for order {{orderNumber}}.",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "tpl-email-invoice",
    "key": "invoice_delivery",
    "name": "Tax Invoice Delivery",
    "channel": "email",
    "subject": "Official Tax Invoice {{invoiceNumber}} – Lakshmi Printers",
    "body": "Attached is your official GST Tax Invoice {{invoiceNumber}} from Lakshmi Printers (GSTIN: 36BDZPL4407M1ZT).",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "tpl-email-digital",
    "key": "digital_delivery",
    "name": "Digital Product Delivery",
    "channel": "email",
    "subject": "Your Digital Files Are Ready – {{orderNumber}}",
    "body": "Your purchased digital templates are unlocked in your Lakshmi Printers customer dashboard with secure download links.",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "tpl-email-quote",
    "key": "quotation",
    "name": "Printing Quotation",
    "channel": "email",
    "subject": "Quotation {{quotationNumber}} – Lakshmi Printers",
    "body": "Dear {{customerName}}, please review your custom printing quotation {{quotationNumber}} for {{totalAmount}}.",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "tpl-email-appointment",
    "key": "appointment",
    "name": "Appointment Update",
    "channel": "email",
    "subject": "Appointment {{bookingRef}} – Lakshmi Printers",
    "body": "Your {{appointmentType}} appointment on {{date}} at {{timeSlot}} is currently {{status}}.",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "tpl-email-order-update",
    "key": "order_update",
    "name": "Order Status Update",
    "channel": "email",
    "subject": "Order {{orderNumber}} Status: {{status}}",
    "body": "Your order {{orderNumber}} has moved to status: {{status}}.",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "tpl-email-abandoned",
    "key": "abandoned_checkout",
    "name": "Abandoned Checkout Reminder",
    "channel": "email",
    "subject": "Complete your Lakshmi Printers digital order",
    "body": "Hello {{customerName}}, the digital templates in your checkout are still saved when you are ready to complete your purchase.",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "tpl-email-contact",
    "key": "contact_enquiry",
    "name": "Contact & Quote Enquiry Alert",
    "channel": "email",
    "subject": "New Printing Enquiry {{referenceNumber}}",
    "body": "A new enquiry ({{referenceNumber}}) was submitted by {{customerName}} ({{mobile}}).",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  }
];

export const INITIAL_WHATSAPP_TEMPLATES: MessageTemplate[] = [
  {
    "id": "tpl-wa-order",
    "key": "order_confirmation",
    "name": "Order Confirmation",
    "channel": "whatsapp",
    "body": "Lakshmi Printers: Order {{orderNumber}} confirmed ({{totalAmount}}). Thank you!",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "tpl-wa-payment",
    "key": "payment_confirmation",
    "name": "Payment Confirmation",
    "channel": "whatsapp",
    "body": "Lakshmi Printers: Payment of {{totalAmount}} received for order {{orderNumber}}.",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "tpl-wa-invoice",
    "key": "invoice_notification",
    "name": "Invoice Notification",
    "channel": "whatsapp",
    "body": "Lakshmi Printers: Official Tax Invoice {{invoiceNumber}} is ready in your account and email.",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "tpl-wa-digital",
    "key": "digital_download",
    "name": "Digital Download Ready",
    "channel": "whatsapp",
    "body": "Lakshmi Printers: Your digital templates for order {{orderNumber}} are unlocked in your dashboard.",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "tpl-wa-quote",
    "key": "quotation_delivery",
    "name": "Quotation Delivery",
    "channel": "whatsapp",
    "body": "Lakshmi Printers: Quotation {{quotationNumber}} ({{totalAmount}}) for your printing enquiry is ready to review.",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "tpl-wa-appt",
    "key": "appointment_reminder",
    "name": "Appointment Reminder",
    "channel": "whatsapp",
    "body": "Lakshmi Printers: Reminder for your {{appointmentType}} appointment on {{date}} at {{timeSlot}} (Medchal Checkpost).",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "tpl-wa-update",
    "key": "order_update",
    "name": "Order Status Update",
    "channel": "whatsapp",
    "body": "Lakshmi Printers: Order {{orderNumber}} is now {{status}}.",
    "enabled": true,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  },
  {
    "id": "tpl-wa-abandoned",
    "key": "abandoned_checkout",
    "name": "Abandoned Checkout (Opt-In Only)",
    "channel": "whatsapp",
    "body": "Lakshmi Printers: You left digital templates in your checkout. Return anytime to complete your purchase.",
    "enabled": false,
    "updatedAt": "2026-12-15T08:00:00.000Z"
  }
];

export const FAQ_ITEMS: Array<{ q: string; a: string }> = [
  {
    "q": "Do physical printing services have fixed prices online?",
    "a": "Physical printing and custom commercial jobs are quoted based on quantity, paper GSM, size, finishing (lamination, die-cutting, binding), and delivery schedule. Use Request a Quote to upload your artwork and receive a tailored GST quotation."
  },
  {
    "q": "Which artwork file formats are accepted for custom print quotes?",
    "a": "You can upload PDF, CDR, PSD, AI, JPG, or PNG files up to 25 MB each. For best results, prepare artwork in CMYK colour mode at 300 DPI with 3 mm bleed and fonts converted to curves or outlines."
  },
  {
    "q": "Do I receive an official GST Tax Invoice for purchases and print orders?",
    "a": "Yes. Lakshmi Printers (GSTIN: 36BDZPL4407M1ZT) issues sequential GST Tax Invoices with intra-state CGST + SGST for Telangana buyers or IGST for inter-state orders."
  },
  {
    "q": "How do Digital Store downloads work after payment?",
    "a": "Once Razorpay payment is verified, your digital templates unlock automatically inside your Customer Account Dashboard and checkout receipt with signed, time-limited download links."
  },
  {
    "q": "Do Free Downloads require registration or payment?",
    "a": "No. All resources in the Free Downloads Library can be downloaded directly without registration or checkout."
  },
  {
    "q": "Where is Lakshmi Printers located and what are your working hours?",
    "a": "We are located at Shop No. 2, 1st Floor, Plot No. 12-93, Medchal Checkpost, Kistapur Road, Near NH-44, Medchal, Medchal-Malkajgiri Dist., Telangana - 501401, open 8:30 AM to 10:00 PM seven days a week."
  }
];
