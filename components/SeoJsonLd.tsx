const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://theweddingdreams.co.in'
).replace(/\/$/, '');

export function SeoJsonLd() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': ['EventPlanner', 'LocalBusiness'],
    name: 'The Wedding Dreams by Varun Rathor',
    alternateName: 'The Wedding Dreams',
    slogan: 'A complete event solution',
    description:
      'A complete event solution — Luxury Indian destination weddings, heritage palace venues across Delhi NCR, Udaipur, Jaipur & Goa, bespoke ambience design, and turnkey celebration hospitality.',
    url: SITE_URL,
    image: `${SITE_URL}/images/hero-destination-palace.jpg`,
    logo: `${SITE_URL}/images/elephant-logo.png`,
    telephone: '+91 98712 11995',
    email: 'theweddingdreams2004@gmail.com',
    priceRange: '₹₹₹₹',
    foundingDate: '1982',
    address: {
      '@type': 'PostalAddress',
      streetAddress: '1/202/35, Sadar Bazar Road, Near Gurudwara, Delhi Cantt',
      addressLocality: 'New Delhi',
      addressRegion: 'DL',
      postalCode: '110010',
      addressCountry: 'IN',
    },
    areaServed: [
      { '@type': 'AdministrativeArea', name: 'Delhi NCR' },
      { '@type': 'City', name: 'Udaipur' },
      { '@type': 'City', name: 'Jaipur' },
      { '@type': 'AdministrativeArea', name: 'Goa' },
      { '@type': 'City', name: 'Dehradun' },
      { '@type': 'City', name: 'Nainital' },
    ],
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
      ],
      opens: '10:00',
      closes: '18:00',
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '5.0',
      reviewCount: '191',
      bestRating: '5',
      worstRating: '1',
    },
    sameAs: [
      'https://www.instagram.com/theweddingdreamsbyvarunrathor',
      'https://youtu.be/s6Rl-T_6oSg',
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}
