const env = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const PlatformSetting = require('../models/PlatformSetting');
const ServiceCategory = require('../models/ServiceCategory');
const Service = require('../models/Service');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Wallet = require('../models/Wallet');
const VerificationRequest = require('../models/VerificationRequest');
const { normalizePakistaniPhone, maskCNIC, hashSensitiveValue } = require('../utils/formatters');

const SEED_CATEGORIES = [
  {
    slug: 'home-cleaning',
    name: 'Home Cleaning',
    tagline: 'Deep sanitization, marble & kitchen care',
    iconName: 'Sparkles',
    activeProvidersCount: 1,
    startingPrice: 2200,
    accentColor: 'emerald',
  },
  {
    slug: 'plumbing',
    name: 'Plumbing',
    tagline: 'Leak diagnostics, fixtures & motor pumps',
    iconName: 'Wrench',
    activeProvidersCount: 1,
    startingPrice: 1500,
    accentColor: 'royal',
  },
  {
    slug: 'electrical',
    name: 'Electrical',
    tagline: 'UPS wiring, breaker boards & smart lighting',
    iconName: 'Zap',
    activeProvidersCount: 1,
    startingPrice: 1400,
    accentColor: 'gold',
  },
  {
    slug: 'ac-repair',
    name: 'AC Repair',
    tagline: 'Inverter servicing, gas refill & installation',
    iconName: 'Wind',
    activeProvidersCount: 1,
    startingPrice: 2500,
    accentColor: 'emerald',
  },
  {
    slug: 'painting',
    name: 'Painting',
    tagline: 'Interior emulsions, damp proofing & touch-ups',
    iconName: 'Paintbrush',
    activeProvidersCount: 1,
    startingPrice: 4500,
    accentColor: 'gold',
  },
  {
    slug: 'beauty-wellness',
    name: 'Beauty & Wellness',
    tagline: 'Salon-at-home grooming & botanical skincare',
    iconName: 'Flower2',
    activeProvidersCount: 1,
    startingPrice: 2800,
    accentColor: 'emerald',
  },
  {
    slug: 'appliance-repair',
    name: 'Appliance Repair',
    tagline: 'Washer, fridge & microwave technicians',
    iconName: 'Cpu',
    activeProvidersCount: 2,
    startingPrice: 1800,
    accentColor: 'royal',
  },
  {
    slug: 'moving-services',
    name: 'Moving Services',
    tagline: 'Insured packing, crating & home shifting',
    iconName: 'Truck',
    activeProvidersCount: 1,
    startingPrice: 8500,
    accentColor: 'gold',
  },
];

const SEED_SERVICES = [
  {
    slug: 'split-inverter-ac-master-service',
    categorySlug: 'ac-repair',
    categoryName: 'AC Repair',
    title: 'Split & Inverter AC Master Service',
    shortDescription: 'Complete indoor/outdoor pressure wash, drain flush, and airflow calibration.',
    description:
      'Designed for Pakistani summers, our Master AC Service thoroughly cleans evaporator coils, jet-washes condenser fins with water-catch jackets, clears drain lines, checks amp draw, and inspects refrigerant pressure.',
    basePrice: 2800,
    priceUnit: 'per unit',
    estimatedDuration: '60 - 75 mins',
    popularCities: ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi'],
    includes: [
      'Jet-pressure indoor & outdoor coil wash',
      'Waterproofing sheet protection for walls',
      'Drain pipe vacuum unclogging & filter sanitization',
      '14-day workmanship guarantee',
    ],
    rating: 4.9,
    reviewsCount: 412,
    bookingsCount: 1640,
    isFeatured: true,
    isActive: true,
  },
  {
    slug: 'full-residence-deep-cleaning',
    categorySlug: 'home-cleaning',
    categoryName: 'Home Cleaning',
    title: 'Full Residence Deep Cleaning',
    shortDescription: 'Room-by-room floor scrubbing, kitchen degreasing, and bathroom descaling.',
    description:
      'Trained 2-person Sahulat concierge crew arrives with eco-safe disinfectants, steam tools, and microfiber kits to restore bedrooms, kitchens, washrooms, and glass partitions.',
    basePrice: 6500,
    priceUnit: 'up to 10 Marla',
    estimatedDuration: '3 - 4 hours',
    popularCities: ['Lahore', 'Karachi', 'Islamabad'],
    includes: [
      'Kitchen hood, stove & cabinet exterior degreasing',
      'Washroom limescale & tile grout treatment',
      'Window tracks, fans & switchboard detailing',
      'Hospital-grade non-toxic surface sanitization',
    ],
    rating: 4.8,
    reviewsCount: 289,
    bookingsCount: 980,
    isFeatured: true,
    isActive: true,
  },
  {
    slug: 'ups-inverter-breaker-diagnostics',
    categorySlug: 'electrical',
    categoryName: 'Electrical',
    title: 'UPS, Inverter & Breaker Diagnostics',
    shortDescription: 'Safe load distribution, changeover switch installation, and fault tracing.',
    description:
      'Certified electricians inspect phase balancing, battery terminals, distribution board breakers, and earth leakage to eliminate tripping during load-shedding switchovers.',
    basePrice: 1800,
    priceUnit: 'inspection & setup',
    estimatedDuration: '60 - 90 mins',
    popularCities: ['Lahore', 'Karachi', 'Islamabad', 'Faisalabad'],
    includes: [
      'Load segregation for UPS/Solar circuits',
      'Thermal hotspot check on main DB box',
      'Voltage & earthing safety report',
      'Standard safety gear & insulated tooling',
    ],
    rating: 4.9,
    reviewsCount: 215,
    bookingsCount: 840,
    isFeatured: true,
    isActive: true,
  },
  {
    slug: 'precision-leak-water-motor-repair',
    categorySlug: 'plumbing',
    categoryName: 'Plumbing',
    title: 'Precision Leak & Water Motor Repair',
    shortDescription: 'Concealed pipe diagnostics, geyser thermostat service, and pressure pump fixes.',
    description:
      'Resolve low water pressure, concealed bathroom seepage, noisy donkey pumps, or faulty instant geysers with transparent upfront spare-part quotes.',
    basePrice: 1600,
    priceUnit: 'visit + diagnostics',
    estimatedDuration: '45 - 90 mins',
    popularCities: ['Lahore', 'Rawalpindi', 'Islamabad', 'Karachi'],
    includes: [
      'Pressure gauge & acoustic leak check',
      'Mixer cartridge / valve replacement',
      'Water pump capacitor & non-return valve check',
      'Clean work-area guarantee',
    ],
    rating: 4.7,
    reviewsCount: 194,
    bookingsCount: 720,
    isFeatured: true,
    isActive: true,
  },
  {
    slug: 'executive-salon-facial-concierge',
    categorySlug: 'beauty-wellness',
    categoryName: 'Beauty & Wellness',
    title: 'Executive Salon & Facial Concierge',
    shortDescription: 'Verified female beauticians with sealed single-use kits at your doorstep.',
    description:
      'Relax in privacy with certified estheticians bringing sanitized tools, branded skincare ampoules, manicure/pedicure stations, and organic waxing kits.',
    basePrice: 3500,
    priceUnit: 'per session',
    estimatedDuration: '90 mins',
    popularCities: ['Lahore', 'Karachi', 'Islamabad'],
    includes: [
      'Female-only verified specialist guarantee',
      'Sealed single-use hygiene kit',
      'Hydra-glow botanical facial & hand care',
      'Flexible morning or evening slots',
    ],
    rating: 4.95,
    reviewsCount: 348,
    bookingsCount: 1210,
    isFeatured: true,
    isActive: true,
  },
  {
    slug: 'signature-room-accent-wall-finish',
    categorySlug: 'painting',
    categoryName: 'Painting',
    title: 'Signature Room & Accent Wall Finish',
    shortDescription: 'Dust-free sanding, wall putty repair, and weather-shield or matte emulsion.',
    description:
      'Refresh bedrooms or drawing rooms without mess. Our painters mask all trim and floors, patch hairline cracks, and apply two uniform coats.',
    basePrice: 7500,
    priceUnit: 'per room labor',
    estimatedDuration: '1 day',
    popularCities: ['Lahore', 'Karachi', 'Islamabad'],
    includes: [
      'Floor & trim masking protection',
      'Crack filling & damp-primer spot treatment',
      'Two smooth coats with roller & cut-in finish',
      'End-of-day cleanup',
    ],
    rating: 4.8,
    reviewsCount: 126,
    bookingsCount: 410,
    isFeatured: false,
    isActive: true,
  },
  {
    slug: 'automatic-washer-inverter-fridge-care',
    categorySlug: 'appliance-repair',
    categoryName: 'Appliance Repair',
    title: 'Automatic Washer & Inverter Fridge Care',
    shortDescription: 'PCB diagnostics, drain pump clearing, and cooling sensor calibration.',
    description:
      'Specialized appliance technicians experienced with Haier, Dawlance, LG, Samsung, and Pel inverter models.',
    basePrice: 2000,
    priceUnit: 'diagnostics + tune-up',
    estimatedDuration: '60 mins',
    popularCities: ['Lahore', 'Karachi', 'Rawalpindi', 'Multan'],
    includes: [
      'Error code & PCB sensor diagnostics',
      'Inlet valve & drum drain filter flush',
      'Compressor relay & gas check',
      '30-day service warranty',
    ],
    rating: 4.8,
    reviewsCount: 173,
    bookingsCount: 650,
    isFeatured: false,
    isActive: true,
  },
  {
    slug: 'white-glove-home-shifting-packing',
    categorySlug: 'moving-services',
    categoryName: 'Moving Services',
    title: 'White-Glove Home Shifting & Packing',
    shortDescription: 'Bubble-wrap crating, furniture disassembly, and GPS-tracked transport.',
    description:
      'Stress-free intra-city relocation handled by vetted movers and a dedicated carpenter for beds, wardrobes, and AC unmounting.',
    basePrice: 12500,
    priceUnit: '2-bed apartment',
    estimatedDuration: 'Half day',
    popularCities: ['Lahore', 'Karachi', 'Islamabad'],
    includes: [
      '5-ply boxes, stretch wrap & foam corners',
      'Bed & wardrobe dismantling + reassembly',
      'Dedicated move supervisor',
      'Damage protection coverage',
    ],
    rating: 4.85,
    reviewsCount: 92,
    bookingsCount: 310,
    isFeatured: false,
    isActive: true,
  },
];

async function upsertDevUserWithWallet({
  fullName,
  email,
  phone,
  password,
  role,
  city,
  area,
  isVerified,
  verificationStatus,
  initialBalance = 0,
}) {
  const normalizedPhone = normalizePakistaniPhone(phone);
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) return existing;

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    fullName,
    email: email.toLowerCase(),
    phone: normalizedPhone,
    passwordHash,
    role,
    city,
    area,
    isActive: true,
    isVerified,
    verificationStatus,
  });

  await Wallet.findOneAndUpdate(
    { userId: user._id },
    {
      $setOnInsert: {
        userId: user._id,
        balance: initialBalance,
        pendingBalance: 0,
        totalSpent: 0,
        totalTopUps: initialBalance,
        totalEarned: 0,
        currency: 'PKR',
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  return user;
}

async function seedDatabase() {
  await connectDB();

  await PlatformSetting.findOneAndUpdate(
    { key: 'global' },
    {
      $setOnInsert: {
        key: 'global',
        customerPlatformFeePercent: 5,
        providerCommissionPercent: 8,
        freeCancelCutoffHours: 2,
        supportEmail: 'concierge@sahulat.pk',
        supportHotline: '+92 (42) 111-724-852',
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  const categoryBySlug = new Map();
  for (const cat of SEED_CATEGORIES) {
    const doc = await ServiceCategory.findOneAndUpdate(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true, returnDocument: 'after' }
    );
    categoryBySlug.set(cat.slug, doc);
  }

  const serviceBySlug = new Map();
  for (const srv of SEED_SERVICES) {
    const categoryDoc = categoryBySlug.get(srv.categorySlug);
    const { categorySlug: _ignored, ...serviceFields } = srv;
    const doc = await Service.findOneAndUpdate(
      { slug: srv.slug },
      {
        $setOnInsert: {
          ...serviceFields,
          categoryId: categoryDoc._id,
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
    serviceBySlug.set(srv.slug, doc);
  }

  // Bootstrap admin from explicit environment variables if supplied (safe for production too)
  if (process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
    await upsertDevUserWithWallet({
      fullName: process.env.SEED_ADMIN_NAME || 'Sahulat Administrator',
      email: process.env.SEED_ADMIN_EMAIL,
      phone: process.env.SEED_ADMIN_PHONE || '+92 333 5112098',
      password: process.env.SEED_ADMIN_PASSWORD,
      role: 'admin',
      city: 'Islamabad',
      area: 'F-7 Markaz',
      isVerified: true,
    });
  }

  // Seed development accounts only outside production
  if (!env.isProduction) {
    const devPassword = process.env.SEED_DEMO_PASSWORD || 'Sahulat@2026';

    await upsertDevUserWithWallet({
      fullName: 'Zainab Qureshi',
      email: 'zainab.admin@sahulat.demo',
      phone: '+92 333 5112098',
      password: devPassword,
      role: 'admin',
      city: 'Islamabad',
      area: 'F-7 Markaz',
      isVerified: true,
    });

    await upsertDevUserWithWallet({
      fullName: 'Ayesha Siddiqui',
      email: 'ayesha.siddiqui@sahulat.demo',
      phone: '+92 300 8421904',
      password: devPassword,
      role: 'customer',
      city: 'Lahore',
      area: 'DHA Phase 5',
      isVerified: true,
      initialBalance: 14850,
    });

    const devProviders = [
      {
        slug: 'prov-tariq',
        fullName: 'Tariq Mahmood',
        email: 'tariq.mahmood@sahulat.demo',
        phone: '+92 321 4908123',
        city: 'Lahore',
        area: 'Gulberg III',
        cnic: '35202-4908418-1',
        headline: 'Master HVAC & Inverter AC Specialist',
        bio: '11+ years servicing residential and corporate inverter HVAC units across Lahore.',
        primaryCategory: 'AC Repair',
        categories: ['AC Repair', 'Appliance Repair'],
        serviceAreas: ['DHA Phase 5', 'Gulberg III', 'Model Town', 'Cantt', 'Johar Town'],
        experienceYears: 11,
        rating: 4.94,
        reviewsCount: 248,
        completedJobs: 612,
        startingPrice: 2200,
        verificationStatus: 'verified',
        badges: ['CNIC Verified', 'Top Rated 2026', '100% On-Time'],
        serviceSlugs: [
          { slug: 'split-inverter-ac-master-service', price: 2800, duration: '65 mins' },
          { slug: 'automatic-washer-inverter-fridge-care', price: 2200, duration: '60 mins' },
        ],
      },
      {
        slug: 'prov-sana',
        fullName: 'Sana Farooq',
        email: 'sana.farooq@sahulat.demo',
        phone: '+92 321 2093314',
        city: 'Karachi',
        area: 'Clifton Block 4',
        cnic: '42301-8812902-4',
        headline: 'Lead Wellness & Bridal Esthetician',
        bio: 'CIDESCO-trained home salon specialist offering hygienic, private skincare and grooming sessions across DHA and Clifton Karachi.',
        primaryCategory: 'Beauty & Wellness',
        categories: ['Beauty & Wellness'],
        serviceAreas: ['Clifton Block 4', 'DHA Phase 6', 'PECHS', 'Bahadurabad'],
        experienceYears: 8,
        rating: 4.97,
        reviewsCount: 312,
        completedJobs: 740,
        startingPrice: 3500,
        verificationStatus: 'verified',
        badges: ['CNIC Verified', 'Hygiene Gold', 'Female Specialist'],
        serviceSlugs: [{ slug: 'executive-salon-facial-concierge', price: 3500, duration: '90 mins' }],
      },
      {
        slug: 'prov-kamran',
        fullName: 'Kamran Raza',
        email: 'kamran.raza@sahulat.demo',
        phone: '+92 333 9801421',
        city: 'Islamabad',
        area: 'F-7 Markaz',
        cnic: '61101-7712334-7',
        headline: 'Licensed Electrical & Solar/UPS Engineer',
        bio: 'PEC-certified technician specializing in hybrid solar changeover panels, three-phase home DB balancing, and smart home surge protection.',
        primaryCategory: 'Electrical',
        categories: ['Electrical', 'Appliance Repair'],
        serviceAreas: ['F-7 Markaz', 'F-10', 'E-11', 'G-11', 'DHA Phase 2'],
        experienceYears: 9,
        rating: 4.89,
        reviewsCount: 184,
        completedJobs: 455,
        startingPrice: 1800,
        verificationStatus: 'verified',
        badges: ['CNIC Verified', 'Safety Certified'],
        serviceSlugs: [{ slug: 'ups-inverter-breaker-diagnostics', price: 1800, duration: '75 mins' }],
      },
      {
        slug: 'prov-bilal',
        fullName: 'Bilal Ahmed & Crew',
        email: 'bilal.ahmed@sahulat.demo',
        phone: '+92 302 7781920',
        city: 'Lahore',
        area: 'DHA Phase 5',
        cnic: '35201-6620719-3',
        headline: 'Eco-Sanitization & Residence Care Lead',
        bio: 'Supervisor-led deep cleaning team using German steam scrubbers and non-abrasive stone sealants.',
        primaryCategory: 'Home Cleaning',
        categories: ['Home Cleaning', 'Painting'],
        serviceAreas: ['DHA Phase 5', 'Bahria Town', 'Johar Town', 'Gulberg III'],
        experienceYears: 7,
        rating: 4.86,
        reviewsCount: 207,
        completedJobs: 528,
        startingPrice: 6500,
        verificationStatus: 'verified',
        badges: ['CNIC Verified', 'Insured Crew'],
        serviceSlugs: [{ slug: 'full-residence-deep-cleaning', price: 6500, duration: '3.5 hours' }],
      },
      {
        slug: 'prov-fahad',
        fullName: 'Fahad Mansoor',
        email: 'fahad.appliance@example.pk',
        phone: '+92 306 7718821',
        city: 'Faisalabad',
        area: 'Peoples Colony',
        cnic: '33100-4410819-7',
        headline: 'Smart Appliance & PCB Repair Specialist',
        bio: 'Component-level repair for front-load washing machines, inverter refrigerators, and built-in kitchen ovens.',
        primaryCategory: 'Appliance Repair',
        categories: ['Appliance Repair', 'Electrical'],
        serviceAreas: ['Peoples Colony', 'D Ground', 'Madina Town', 'Canal Road'],
        experienceYears: 6,
        rating: 4.65,
        reviewsCount: 54,
        completedJobs: 142,
        startingPrice: 2000,
        verificationStatus: 'pending',
        badges: ['Verification Pending'],
        serviceSlugs: [{ slug: 'automatic-washer-inverter-fridge-care', price: 2000, duration: '60 mins' }],
      },
    ];

    for (const item of devProviders) {
      const user = await upsertDevUserWithWallet({
        fullName: item.fullName,
        email: item.email,
        phone: item.phone,
        password: devPassword,
        role: 'provider',
        city: item.city,
        area: item.area,
        isVerified: item.verificationStatus === 'verified',
        verificationStatus: item.verificationStatus,
      });

      const offerings = item.serviceSlugs
        .map((s) => {
          const srvDoc = serviceBySlug.get(s.slug);
          if (!srvDoc) return null;
          return {
            serviceId: String(srvDoc._id),
            serviceTitle: srvDoc.title,
            categoryName: srvDoc.categoryName,
            price: s.price,
            duration: s.duration,
            isActive: true,
          };
        })
        .filter(Boolean);

      const providerDoc = await ProviderProfile.findOneAndUpdate(
        { userId: user._id },
        {
          $setOnInsert: {
            userId: user._id,
            slug: item.slug,
            fullName: item.fullName,
            headline: item.headline,
            bio: item.bio,
            primaryCategory: item.primaryCategory,
            categories: item.categories,
            city: item.city,
            serviceAreas: item.serviceAreas,
            experienceYears: item.experienceYears,
            rating: item.rating,
            reviewsCount: item.reviewsCount,
            completedJobs: item.completedJobs,
            startingPrice: item.startingPrice,
            verificationStatus: item.verificationStatus,
            cnicMasked: maskCNIC(item.cnic),
            cnicHash: hashSensitiveValue(item.cnic),
            badges: item.badges,
            offerings,
          },
        },
        { upsert: true, returnDocument: 'after' }
      );

      if (item.verificationStatus === 'pending') {
        await VerificationRequest.findOneAndUpdate(
          { providerId: providerDoc._id },
          {
            $setOnInsert: {
              providerId: providerDoc._id,
              userId: user._id,
              providerName: item.fullName,
              email: item.email,
              phone: normalizePakistaniPhone(item.phone),
              city: item.city,
              primaryCategory: item.primaryCategory,
              experienceYears: item.experienceYears,
              cnicMasked: maskCNIC(item.cnic),
              documents: [
                { label: 'CNIC Front & Back' },
                { label: 'TEVTA Diploma Certificate' },
              ],
              status: 'pending',
              submittedAt: new Date(),
            },
          },
          { upsert: true, returnDocument: 'after' }
        );
      }
    }
  }

  const [catCount, srvCount, userCount, provCount] = await Promise.all([
    ServiceCategory.countDocuments(),
    Service.countDocuments(),
    User.countDocuments(),
    ProviderProfile.countDocuments(),
  ]);

  console.log(
    `[Seed] Complete | Categories=${catCount} | Services=${srvCount} | Users=${userCount} | Providers=${provCount}`
  );
}

if (require.main === module) {
  seedDatabase()
    .then(async () => {
      await disconnectDB();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error(`[Seed Error] ${err.message}`);
      await disconnectDB();
      process.exit(1);
    });
}

module.exports = { seedDatabase };
