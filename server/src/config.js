export const CATS = ['Mattresses', 'Duvets', 'Nets', 'Pillows', 'Bedsheets', 'Blankets', 'Carpets', 'Accessories', 'Bundles'];

export const ZONES = {
  'Nairobi CBD': 200,
  'Westlands / Kilimani / Lavington': 300,
  'Eastlands (Umoja, Donholm, Embakasi)': 300,
  'South B / South C / Industrial Area': 300,
  'Karen / Langata / Ngong Rd': 450,
  'Rongai / Kitengela / Ruiru / Thika Rd': 600,
  'Countrywide (courier, quoted)': 800,
};

export const FREE_DELIVERY_OVER = 15000; // Nairobi zones only
export const ORDER_STATUSES = ['New', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled'];

export const deliveryFee = (zone, subtotal) =>
  subtotal >= FREE_DELIVERY_OVER && !zone.startsWith('Countrywide') ? 0 : ZONES[zone];

// Same rounding the storefront uses, so prices always match
export const unitPrice = (base, hot, off) => Math.round((base * (1 - (hot ? off : 0) / 100)) / 10) * 10;
