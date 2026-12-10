import type { AppointmentStatus, AppointmentUrgency } from '../types.ts';

export type AppLanguage = 'fr' | 'en' | 'ar' | 'zh' | 'es';

export interface LanguageMetadata {
  code: AppLanguage;
  nativeLabel: string;
  englishLabel: string;
  locale: string;
  mapsLanguage: string;
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: LanguageMetadata[] = [
  {
    code: 'fr',
    nativeLabel: 'Français',
    englishLabel: 'French',
    locale: 'fr-FR',
    mapsLanguage: 'fr',
    dir: 'ltr',
  },
  {
    code: 'en',
    nativeLabel: 'English',
    englishLabel: 'English',
    locale: 'en-US',
    mapsLanguage: 'en',
    dir: 'ltr',
  },
  {
    code: 'ar',
    nativeLabel: 'العربية',
    englishLabel: 'Arabic',
    locale: 'ar-SA',
    mapsLanguage: 'ar',
    dir: 'rtl',
  },
  {
    code: 'zh',
    nativeLabel: '中文 (普通话)',
    englishLabel: 'Mandarin Chinese',
    locale: 'zh-CN',
    mapsLanguage: 'zh-CN',
    dir: 'ltr',
  },
  {
    code: 'es',
    nativeLabel: 'Español',
    englishLabel: 'Spanish',
    locale: 'es-ES',
    mapsLanguage: 'es',
    dir: 'ltr',
  },
];

export interface InternationalCurrencyOption {
  code: string; // 3-6 chars to comply with firestore.rules isValidString(data.currency, 3, 6)
  label: string;
  symbol: string;
}

export const INTERNATIONAL_CURRENCIES: InternationalCurrencyOption[] = [
  { code: 'EUR', label: 'Euro (EUR)', symbol: '€' },
  { code: 'USD', label: 'US Dollar (USD)', symbol: '$' },
  { code: 'GBP', label: 'British Pound (GBP)', symbol: '£' },
  { code: 'CAD', label: 'Canadian Dollar (CAD)', symbol: 'CA$' },
  { code: 'CHF', label: 'Swiss Franc (CHF)', symbol: 'CHF' },
  { code: 'FCFA', label: 'Franc CFA (FCFA)', symbol: 'FCFA' },
  { code: 'XAF', label: 'Franc CFA CEMAC (XAF)', symbol: 'XAF' },
  { code: 'XOF', label: 'Franc CFA UEMOA (XOF)', symbol: 'XOF' },
  { code: 'MAD', label: 'Moroccan Dirham (MAD)', symbol: 'MAD' },
  { code: 'DZD', label: 'Algerian Dinar (DZD)', symbol: 'DZD' },
  { code: 'TND', label: 'Tunisian Dinar (TND)', symbol: 'TND' },
  { code: 'EGP', label: 'Egyptian Pound (EGP)', symbol: 'EGP' },
  { code: 'NGN', label: 'Nigerian Naira (NGN)', symbol: '₦' },
  { code: 'GHS', label: 'Ghanaian Cedi (GHS)', symbol: 'GHS' },
  { code: 'KES', label: 'Kenyan Shilling (KES)', symbol: 'KES' },
  { code: 'ZAR', label: 'South African Rand (ZAR)', symbol: 'ZAR' },
  { code: 'CDF', label: 'Congolese Franc (CDF)', symbol: 'CDF' },
  { code: 'GNF', label: 'Guinean Franc (GNF)', symbol: 'GNF' },
  { code: 'RWF', label: 'Rwandan Franc (RWF)', symbol: 'RWF' },
  { code: 'ETB', label: 'Ethiopian Birr (ETB)', symbol: 'ETB' },
  { code: 'TZS', label: 'Tanzanian Shilling (TZS)', symbol: 'TZS' },
  { code: 'UGX', label: 'Ugandan Shilling (UGX)', symbol: 'UGX' },
  { code: 'MGA', label: 'Malagasy Ariary (MGA)', symbol: 'MGA' },
  { code: 'MUR', label: 'Mauritian Rupee (MUR)', symbol: 'MUR' },
  { code: 'MRU', label: 'Mauritanian Ouguiya (MRU)', symbol: 'MRU' },
  { code: 'KMF', label: 'Comorian Franc (KMF)', symbol: 'KMF' },
  { code: 'DJF', label: 'Djiboutian Franc (DJF)', symbol: 'DJF' },
  { code: 'CNY', label: 'Chinese Yuan (CNY)', symbol: '¥' },
  { code: 'JPY', label: 'Japanese Yen (JPY)', symbol: '¥' },
  { code: 'KRW', label: 'South Korean Won (KRW)', symbol: '₩' },
  { code: 'INR', label: 'Indian Rupee (INR)', symbol: '₹' },
  { code: 'IDR', label: 'Indonesian Rupiah (IDR)', symbol: 'IDR' },
  { code: 'MYR', label: 'Malaysian Ringgit (MYR)', symbol: 'MYR' },
  { code: 'SGD', label: 'Singapore Dollar (SGD)', symbol: 'SGD' },
  { code: 'THB', label: 'Thai Baht (THB)', symbol: 'THB' },
  { code: 'VND', label: 'Vietnamese Dong (VND)', symbol: 'VND' },
  { code: 'PHP', label: 'Philippine Peso (PHP)', symbol: 'PHP' },
  { code: 'PKR', label: 'Pakistani Rupee (PKR)', symbol: 'PKR' },
  { code: 'BDT', label: 'Bangladeshi Taka (BDT)', symbol: 'BDT' },
  { code: 'TWD', label: 'Taiwan Dollar (TWD)', symbol: 'NT$' },
  { code: 'SAR', label: 'Saudi Riyal (SAR)', symbol: 'SAR' },
  { code: 'AED', label: 'UAE Dirham (AED)', symbol: 'AED' },
  { code: 'QAR', label: 'Qatari Riyal (QAR)', symbol: 'QAR' },
  { code: 'KWD', label: 'Kuwaiti Dinar (KWD)', symbol: 'KWD' },
  { code: 'BHD', label: 'Bahraini Dinar (BHD)', symbol: 'BHD' },
  { code: 'OMR', label: 'Omani Rial (OMR)', symbol: 'OMR' },
  { code: 'JOD', label: 'Jordanian Dinar (JOD)', symbol: 'JOD' },
  { code: 'LBP', label: 'Lebanese Pound (LBP)', symbol: 'LBP' },
  { code: 'ILS', label: 'Israeli Shekel (ILS)', symbol: '₪' },
  { code: 'TRY', label: 'Turkish Lira (TRY)', symbol: '₺' },
  { code: 'BRL', label: 'Brazilian Real (BRL)', symbol: 'R$' },
  { code: 'MXN', label: 'Mexican Peso (MXN)', symbol: 'MX$' },
  { code: 'ARS', label: 'Argentine Peso (ARS)', symbol: 'ARS' },
  { code: 'CLP', label: 'Chilean Peso (CLP)', symbol: 'CLP' },
  { code: 'COP', label: 'Colombian Peso (COP)', symbol: 'COP' },
  { code: 'PEN', label: 'Peruvian Sol (PEN)', symbol: 'PEN' },
  { code: 'HTG', label: 'Haitian Gourde (HTG)', symbol: 'HTG' },
  { code: 'DOP', label: 'Dominican Peso (DOP)', symbol: 'DOP' },
  { code: 'AUD', label: 'Australian Dollar (AUD)', symbol: 'A$' },
  { code: 'NZD', label: 'New Zealand Dollar (NZD)', symbol: 'NZ$' },
  { code: 'SEK', label: 'Swedish Krona (SEK)', symbol: 'SEK' },
  { code: 'NOK', label: 'Norwegian Krone (NOK)', symbol: 'NOK' },
  { code: 'DKK', label: 'Danish Krone (DKK)', symbol: 'DKK' },
  { code: 'PLN', label: 'Polish Zloty (PLN)', symbol: 'PLN' },
  { code: 'CZK', label: 'Czech Koruna (CZK)', symbol: 'CZK' },
  { code: 'HUF', label: 'Hungarian Forint (HUF)', symbol: 'HUF' },
  { code: 'RON', label: 'Romanian Leu (RON)', symbol: 'RON' },
  { code: 'RUB', label: 'Russian Ruble (RUB)', symbol: 'RUB' },
  { code: 'UAH', label: 'Ukrainian Hryvnia (UAH)', symbol: 'UAH' },
  { code: 'KZT', label: 'Kazakhstani Tenge (KZT)', symbol: 'KZT' },
];

export interface InternationalCountryPreset {
  code: string;
  name: string;
  defaultCity: string;
  defaultLat: number;
  defaultLng: number;
  phonePrefix: string;
  defaultCurrency: string;
}

export const INTERNATIONAL_COUNTRIES: InternationalCountryPreset[] = [
  { code: 'FR', name: 'France', defaultCity: 'Paris', defaultLat: 48.8566, defaultLng: 2.3522, phonePrefix: '+33', defaultCurrency: 'EUR' },
  { code: 'US', name: 'États-Unis', defaultCity: 'New York', defaultLat: 40.7128, defaultLng: -74.006, phonePrefix: '+1', defaultCurrency: 'USD' },
  { code: 'CA', name: 'Canada', defaultCity: 'Montréal', defaultLat: 45.5017, defaultLng: -73.5673, phonePrefix: '+1', defaultCurrency: 'CAD' },
  { code: 'GB', name: 'Royaume-Uni', defaultCity: 'London', defaultLat: 51.5074, defaultLng: -0.1278, phonePrefix: '+44', defaultCurrency: 'GBP' },
  { code: 'ES', name: 'Espagne', defaultCity: 'Madrid', defaultLat: 40.4168, defaultLng: -3.7038, phonePrefix: '+34', defaultCurrency: 'EUR' },
  { code: 'MA', name: 'Maroc', defaultCity: 'Casablanca', defaultLat: 33.5731, defaultLng: -7.5898, phonePrefix: '+212', defaultCurrency: 'MAD' },
  { code: 'SA', name: 'Arabie saoudite', defaultCity: 'Riyadh', defaultLat: 24.7136, defaultLng: 46.6753, phonePrefix: '+966', defaultCurrency: 'SAR' },
  { code: 'AE', name: 'Émirats arabes unis', defaultCity: 'Dubai', defaultLat: 25.2048, defaultLng: 55.2708, phonePrefix: '+971', defaultCurrency: 'AED' },
  { code: 'CN', name: 'Chine', defaultCity: 'Shanghai', defaultLat: 31.2304, defaultLng: 121.4737, phonePrefix: '+86', defaultCurrency: 'CNY' },
  { code: 'CH', name: 'Suisse', defaultCity: 'Genève', defaultLat: 46.2044, defaultLng: 6.1432, phonePrefix: '+41', defaultCurrency: 'CHF' },
  { code: 'BE', name: 'Belgique', defaultCity: 'Bruxelles', defaultLat: 50.8503, defaultLng: 4.3517, phonePrefix: '+32', defaultCurrency: 'EUR' },
  { code: 'GA', name: 'Gabon', defaultCity: 'Libreville', defaultLat: 0.4162, defaultLng: 9.4673, phonePrefix: '+241', defaultCurrency: 'FCFA' },
  { code: 'SN', name: 'Sénégal', defaultCity: 'Dakar', defaultLat: 14.7167, defaultLng: -17.4677, phonePrefix: '+221', defaultCurrency: 'XOF' },
  { code: 'CI', name: "Côte d'Ivoire", defaultCity: 'Abidjan', defaultLat: 5.3599, defaultLng: -4.0083, phonePrefix: '+225', defaultCurrency: 'XOF' },
  { code: 'CM', name: 'Cameroun', defaultCity: 'Douala', defaultLat: 4.0511, defaultLng: 9.7679, phonePrefix: '+237', defaultCurrency: 'XAF' },
  { code: 'DE', name: 'Allemagne', defaultCity: 'Berlin', defaultLat: 52.52, defaultLng: 13.405, phonePrefix: '+49', defaultCurrency: 'EUR' },
  { code: 'IT', name: 'Italie', defaultCity: 'Roma', defaultLat: 41.9028, defaultLng: 12.4964, phonePrefix: '+39', defaultCurrency: 'EUR' },
  { code: 'PT', name: 'Portugal', defaultCity: 'Lisboa', defaultLat: 38.7223, defaultLng: -9.1393, phonePrefix: '+351', defaultCurrency: 'EUR' },
  { code: 'TN', name: 'Tunisie', defaultCity: 'Tunis', defaultLat: 36.8065, defaultLng: 10.1815, phonePrefix: '+216', defaultCurrency: 'MAD' },
  { code: 'CG', name: 'République du Congo', defaultCity: 'Brazzaville', defaultLat: -4.2634, defaultLng: 15.2429, phonePrefix: '+242', defaultCurrency: 'XAF' },
  // Afrique
  { code: 'ZA', name: 'Afrique du Sud', defaultCity: 'Johannesburg', defaultLat: -26.2041, defaultLng: 28.0473, phonePrefix: '+27', defaultCurrency: 'ZAR' },
  { code: 'DZ', name: 'Algérie', defaultCity: 'Alger', defaultLat: 36.7538, defaultLng: 3.0588, phonePrefix: '+213', defaultCurrency: 'DZD' },
  { code: 'AO', name: 'Angola', defaultCity: 'Luanda', defaultLat: -8.839, defaultLng: 13.2894, phonePrefix: '+244', defaultCurrency: 'USD' },
  { code: 'BJ', name: 'Bénin', defaultCity: 'Cotonou', defaultLat: 6.3703, defaultLng: 2.3912, phonePrefix: '+229', defaultCurrency: 'XOF' },
  { code: 'BW', name: 'Botswana', defaultCity: 'Gaborone', defaultLat: -24.6282, defaultLng: 25.9231, phonePrefix: '+267', defaultCurrency: 'USD' },
  { code: 'BF', name: 'Burkina Faso', defaultCity: 'Ouagadougou', defaultLat: 12.3714, defaultLng: -1.5197, phonePrefix: '+226', defaultCurrency: 'XOF' },
  { code: 'BI', name: 'Burundi', defaultCity: 'Bujumbura', defaultLat: -3.3614, defaultLng: 29.3599, phonePrefix: '+257', defaultCurrency: 'USD' },
  { code: 'CV', name: 'Cap-Vert', defaultCity: 'Praia', defaultLat: 14.933, defaultLng: -23.5133, phonePrefix: '+238', defaultCurrency: 'EUR' },
  { code: 'KM', name: 'Comores', defaultCity: 'Moroni', defaultLat: -11.7022, defaultLng: 43.2551, phonePrefix: '+269', defaultCurrency: 'KMF' },
  { code: 'DJ', name: 'Djibouti', defaultCity: 'Djibouti', defaultLat: 11.5721, defaultLng: 43.1456, phonePrefix: '+253', defaultCurrency: 'DJF' },
  { code: 'EG', name: 'Égypte', defaultCity: 'Le Caire', defaultLat: 30.0444, defaultLng: 31.2357, phonePrefix: '+20', defaultCurrency: 'EGP' },
  { code: 'ER', name: 'Érythrée', defaultCity: 'Asmara', defaultLat: 15.3229, defaultLng: 38.9251, phonePrefix: '+291', defaultCurrency: 'USD' },
  { code: 'SZ', name: 'Eswatini', defaultCity: 'Mbabane', defaultLat: -26.3054, defaultLng: 31.1367, phonePrefix: '+268', defaultCurrency: 'ZAR' },
  { code: 'ET', name: 'Éthiopie', defaultCity: 'Addis-Abeba', defaultLat: 9.032, defaultLng: 38.7469, phonePrefix: '+251', defaultCurrency: 'ETB' },
  { code: 'GM', name: 'Gambie', defaultCity: 'Banjul', defaultLat: 13.4549, defaultLng: -16.579, phonePrefix: '+220', defaultCurrency: 'USD' },
  { code: 'GH', name: 'Ghana', defaultCity: 'Accra', defaultLat: 5.6037, defaultLng: -0.187, phonePrefix: '+233', defaultCurrency: 'GHS' },
  { code: 'GN', name: 'Guinée', defaultCity: 'Conakry', defaultLat: 9.6412, defaultLng: -13.5784, phonePrefix: '+224', defaultCurrency: 'GNF' },
  { code: 'GQ', name: 'Guinée équatoriale', defaultCity: 'Malabo', defaultLat: 3.7504, defaultLng: 8.7371, phonePrefix: '+240', defaultCurrency: 'XAF' },
  { code: 'GW', name: 'Guinée-Bissau', defaultCity: 'Bissau', defaultLat: 11.8817, defaultLng: -15.6178, phonePrefix: '+245', defaultCurrency: 'XOF' },
  { code: 'KE', name: 'Kenya', defaultCity: 'Nairobi', defaultLat: -1.2921, defaultLng: 36.8219, phonePrefix: '+254', defaultCurrency: 'KES' },
  { code: 'LS', name: 'Lesotho', defaultCity: 'Maseru', defaultLat: -29.3151, defaultLng: 27.4869, phonePrefix: '+266', defaultCurrency: 'ZAR' },
  { code: 'LR', name: 'Liberia', defaultCity: 'Monrovia', defaultLat: 6.3156, defaultLng: -10.8074, phonePrefix: '+231', defaultCurrency: 'USD' },
  { code: 'LY', name: 'Libye', defaultCity: 'Tripoli', defaultLat: 32.8872, defaultLng: 13.1913, phonePrefix: '+218', defaultCurrency: 'USD' },
  { code: 'MG', name: 'Madagascar', defaultCity: 'Antananarivo', defaultLat: -18.8792, defaultLng: 47.5079, phonePrefix: '+261', defaultCurrency: 'MGA' },
  { code: 'MW', name: 'Malawi', defaultCity: 'Lilongwe', defaultLat: -13.9626, defaultLng: 33.7741, phonePrefix: '+265', defaultCurrency: 'USD' },
  { code: 'ML', name: 'Mali', defaultCity: 'Bamako', defaultLat: 12.6392, defaultLng: -8.0029, phonePrefix: '+223', defaultCurrency: 'XOF' },
  { code: 'MU', name: 'Maurice', defaultCity: 'Port-Louis', defaultLat: -20.1609, defaultLng: 57.5012, phonePrefix: '+230', defaultCurrency: 'MUR' },
  { code: 'MR', name: 'Mauritanie', defaultCity: 'Nouakchott', defaultLat: 18.0735, defaultLng: -15.9582, phonePrefix: '+222', defaultCurrency: 'MRU' },
  { code: 'MZ', name: 'Mozambique', defaultCity: 'Maputo', defaultLat: -25.9692, defaultLng: 32.5732, phonePrefix: '+258', defaultCurrency: 'USD' },
  { code: 'NA', name: 'Namibie', defaultCity: 'Windhoek', defaultLat: -22.5609, defaultLng: 17.0658, phonePrefix: '+264', defaultCurrency: 'ZAR' },
  { code: 'NE', name: 'Niger', defaultCity: 'Niamey', defaultLat: 13.5116, defaultLng: 2.1254, phonePrefix: '+227', defaultCurrency: 'XOF' },
  { code: 'NG', name: 'Nigeria', defaultCity: 'Lagos', defaultLat: 6.5244, defaultLng: 3.3792, phonePrefix: '+234', defaultCurrency: 'NGN' },
  { code: 'UG', name: 'Ouganda', defaultCity: 'Kampala', defaultLat: 0.3476, defaultLng: 32.5825, phonePrefix: '+256', defaultCurrency: 'UGX' },
  { code: 'CF', name: 'République centrafricaine', defaultCity: 'Bangui', defaultLat: 4.3947, defaultLng: 18.5582, phonePrefix: '+236', defaultCurrency: 'XAF' },
  { code: 'CD', name: 'République démocratique du Congo', defaultCity: 'Kinshasa', defaultLat: -4.4419, defaultLng: 15.2663, phonePrefix: '+243', defaultCurrency: 'CDF' },
  { code: 'RW', name: 'Rwanda', defaultCity: 'Kigali', defaultLat: -1.9441, defaultLng: 30.0619, phonePrefix: '+250', defaultCurrency: 'RWF' },
  { code: 'ST', name: 'Sao Tomé-et-Principe', defaultCity: 'São Tomé', defaultLat: 0.3302, defaultLng: 6.7333, phonePrefix: '+239', defaultCurrency: 'EUR' },
  { code: 'SC', name: 'Seychelles', defaultCity: 'Victoria', defaultLat: -4.6191, defaultLng: 55.4513, phonePrefix: '+248', defaultCurrency: 'USD' },
  { code: 'SL', name: 'Sierra Leone', defaultCity: 'Freetown', defaultLat: 8.4657, defaultLng: -13.2317, phonePrefix: '+232', defaultCurrency: 'USD' },
  { code: 'SO', name: 'Somalie', defaultCity: 'Mogadiscio', defaultLat: 2.0469, defaultLng: 45.3182, phonePrefix: '+252', defaultCurrency: 'USD' },
  { code: 'SD', name: 'Soudan', defaultCity: 'Khartoum', defaultLat: 15.5007, defaultLng: 32.5599, phonePrefix: '+249', defaultCurrency: 'USD' },
  { code: 'SS', name: 'Soudan du Sud', defaultCity: 'Djouba', defaultLat: 4.8594, defaultLng: 31.5713, phonePrefix: '+211', defaultCurrency: 'USD' },
  { code: 'TZ', name: 'Tanzanie', defaultCity: 'Dar es Salam', defaultLat: -6.7924, defaultLng: 39.2083, phonePrefix: '+255', defaultCurrency: 'TZS' },
  { code: 'TD', name: 'Tchad', defaultCity: "N'Djaména", defaultLat: 12.1348, defaultLng: 15.0557, phonePrefix: '+235', defaultCurrency: 'XAF' },
  { code: 'TG', name: 'Togo', defaultCity: 'Lomé', defaultLat: 6.1375, defaultLng: 1.2123, phonePrefix: '+228', defaultCurrency: 'XOF' },
  { code: 'ZM', name: 'Zambie', defaultCity: 'Lusaka', defaultLat: -15.3875, defaultLng: 28.3228, phonePrefix: '+260', defaultCurrency: 'USD' },
  { code: 'ZW', name: 'Zimbabwe', defaultCity: 'Harare', defaultLat: -17.8252, defaultLng: 31.0335, phonePrefix: '+263', defaultCurrency: 'USD' },
  // Europe
  { code: 'AL', name: 'Albanie', defaultCity: 'Tirana', defaultLat: 41.3275, defaultLng: 19.8187, phonePrefix: '+355', defaultCurrency: 'EUR' },
  { code: 'AD', name: 'Andorre', defaultCity: 'Andorre-la-Vieille', defaultLat: 42.5063, defaultLng: 1.5218, phonePrefix: '+376', defaultCurrency: 'EUR' },
  { code: 'AT', name: 'Autriche', defaultCity: 'Vienne', defaultLat: 48.2082, defaultLng: 16.3738, phonePrefix: '+43', defaultCurrency: 'EUR' },
  { code: 'BY', name: 'Biélorussie', defaultCity: 'Minsk', defaultLat: 53.9006, defaultLng: 27.559, phonePrefix: '+375', defaultCurrency: 'EUR' },
  { code: 'BA', name: 'Bosnie-Herzégovine', defaultCity: 'Sarajevo', defaultLat: 43.8563, defaultLng: 18.4131, phonePrefix: '+387', defaultCurrency: 'EUR' },
  { code: 'BG', name: 'Bulgarie', defaultCity: 'Sofia', defaultLat: 42.6977, defaultLng: 23.3219, phonePrefix: '+359', defaultCurrency: 'EUR' },
  { code: 'CY', name: 'Chypre', defaultCity: 'Nicosie', defaultLat: 35.1856, defaultLng: 33.3823, phonePrefix: '+357', defaultCurrency: 'EUR' },
  { code: 'HR', name: 'Croatie', defaultCity: 'Zagreb', defaultLat: 45.815, defaultLng: 15.9819, phonePrefix: '+385', defaultCurrency: 'EUR' },
  { code: 'DK', name: 'Danemark', defaultCity: 'Copenhague', defaultLat: 55.6761, defaultLng: 12.5683, phonePrefix: '+45', defaultCurrency: 'DKK' },
  { code: 'EE', name: 'Estonie', defaultCity: 'Tallinn', defaultLat: 59.437, defaultLng: 24.7536, phonePrefix: '+372', defaultCurrency: 'EUR' },
  { code: 'FI', name: 'Finlande', defaultCity: 'Helsinki', defaultLat: 60.1699, defaultLng: 24.9384, phonePrefix: '+358', defaultCurrency: 'EUR' },
  { code: 'GR', name: 'Grèce', defaultCity: 'Athènes', defaultLat: 37.9838, defaultLng: 23.7275, phonePrefix: '+30', defaultCurrency: 'EUR' },
  { code: 'HU', name: 'Hongrie', defaultCity: 'Budapest', defaultLat: 47.4979, defaultLng: 19.0402, phonePrefix: '+36', defaultCurrency: 'HUF' },
  { code: 'IE', name: 'Irlande', defaultCity: 'Dublin', defaultLat: 53.3498, defaultLng: -6.2603, phonePrefix: '+353', defaultCurrency: 'EUR' },
  { code: 'IS', name: 'Islande', defaultCity: 'Reykjavik', defaultLat: 64.1466, defaultLng: -21.9426, phonePrefix: '+354', defaultCurrency: 'EUR' },
  { code: 'XK', name: 'Kosovo', defaultCity: 'Pristina', defaultLat: 42.6629, defaultLng: 21.1655, phonePrefix: '+383', defaultCurrency: 'EUR' },
  { code: 'LV', name: 'Lettonie', defaultCity: 'Riga', defaultLat: 56.9496, defaultLng: 24.1052, phonePrefix: '+371', defaultCurrency: 'EUR' },
  { code: 'LI', name: 'Liechtenstein', defaultCity: 'Vaduz', defaultLat: 47.141, defaultLng: 9.5209, phonePrefix: '+423', defaultCurrency: 'CHF' },
  { code: 'LT', name: 'Lituanie', defaultCity: 'Vilnius', defaultLat: 54.6872, defaultLng: 25.2797, phonePrefix: '+370', defaultCurrency: 'EUR' },
  { code: 'LU', name: 'Luxembourg', defaultCity: 'Luxembourg', defaultLat: 49.6116, defaultLng: 6.1319, phonePrefix: '+352', defaultCurrency: 'EUR' },
  { code: 'MK', name: 'Macédoine du Nord', defaultCity: 'Skopje', defaultLat: 41.9981, defaultLng: 21.4254, phonePrefix: '+389', defaultCurrency: 'EUR' },
  { code: 'MT', name: 'Malte', defaultCity: 'La Valette', defaultLat: 35.8989, defaultLng: 14.5146, phonePrefix: '+356', defaultCurrency: 'EUR' },
  { code: 'MD', name: 'Moldavie', defaultCity: 'Chișinău', defaultLat: 47.0105, defaultLng: 28.8638, phonePrefix: '+373', defaultCurrency: 'EUR' },
  { code: 'MC', name: 'Monaco', defaultCity: 'Monaco', defaultLat: 43.7384, defaultLng: 7.4246, phonePrefix: '+377', defaultCurrency: 'EUR' },
  { code: 'ME', name: 'Monténégro', defaultCity: 'Podgorica', defaultLat: 42.4304, defaultLng: 19.2594, phonePrefix: '+382', defaultCurrency: 'EUR' },
  { code: 'NO', name: 'Norvège', defaultCity: 'Oslo', defaultLat: 59.9139, defaultLng: 10.7522, phonePrefix: '+47', defaultCurrency: 'NOK' },
  { code: 'NL', name: 'Pays-Bas', defaultCity: 'Amsterdam', defaultLat: 52.3676, defaultLng: 4.9041, phonePrefix: '+31', defaultCurrency: 'EUR' },
  { code: 'PL', name: 'Pologne', defaultCity: 'Varsovie', defaultLat: 52.2297, defaultLng: 21.0122, phonePrefix: '+48', defaultCurrency: 'PLN' },
  { code: 'CZ', name: 'République tchèque', defaultCity: 'Prague', defaultLat: 50.0755, defaultLng: 14.4378, phonePrefix: '+420', defaultCurrency: 'CZK' },
  { code: 'RO', name: 'Roumanie', defaultCity: 'Bucarest', defaultLat: 44.4268, defaultLng: 26.1025, phonePrefix: '+40', defaultCurrency: 'RON' },
  { code: 'RU', name: 'Russie', defaultCity: 'Moscou', defaultLat: 55.7558, defaultLng: 37.6173, phonePrefix: '+7', defaultCurrency: 'RUB' },
  { code: 'SM', name: 'Saint-Marin', defaultCity: 'Saint-Marin', defaultLat: 43.9424, defaultLng: 12.4578, phonePrefix: '+378', defaultCurrency: 'EUR' },
  { code: 'RS', name: 'Serbie', defaultCity: 'Belgrade', defaultLat: 44.7866, defaultLng: 20.4489, phonePrefix: '+381', defaultCurrency: 'EUR' },
  { code: 'SK', name: 'Slovaquie', defaultCity: 'Bratislava', defaultLat: 48.1486, defaultLng: 17.1077, phonePrefix: '+421', defaultCurrency: 'EUR' },
  { code: 'SI', name: 'Slovénie', defaultCity: 'Ljubljana', defaultLat: 46.0569, defaultLng: 14.5058, phonePrefix: '+386', defaultCurrency: 'EUR' },
  { code: 'SE', name: 'Suède', defaultCity: 'Stockholm', defaultLat: 59.3293, defaultLng: 18.0686, phonePrefix: '+46', defaultCurrency: 'SEK' },
  { code: 'UA', name: 'Ukraine', defaultCity: 'Kiev', defaultLat: 50.4501, defaultLng: 30.5234, phonePrefix: '+380', defaultCurrency: 'UAH' },
  { code: 'VA', name: 'Vatican', defaultCity: 'Cité du Vatican', defaultLat: 41.9029, defaultLng: 12.4534, phonePrefix: '+379', defaultCurrency: 'EUR' },
  // Amériques & Caraïbes
  { code: 'AG', name: 'Antigua-et-Barbuda', defaultCity: "Saint John's", defaultLat: 17.1274, defaultLng: -61.8468, phonePrefix: '+1268', defaultCurrency: 'USD' },
  { code: 'AR', name: 'Argentine', defaultCity: 'Buenos Aires', defaultLat: -34.6037, defaultLng: -58.3816, phonePrefix: '+54', defaultCurrency: 'ARS' },
  { code: 'BS', name: 'Bahamas', defaultCity: 'Nassau', defaultLat: 25.0443, defaultLng: -77.3504, phonePrefix: '+1242', defaultCurrency: 'USD' },
  { code: 'BB', name: 'Barbade', defaultCity: 'Bridgetown', defaultLat: 13.0969, defaultLng: -59.6145, phonePrefix: '+1246', defaultCurrency: 'USD' },
  { code: 'BZ', name: 'Belize', defaultCity: 'Belmopan', defaultLat: 17.251, defaultLng: -88.759, phonePrefix: '+501', defaultCurrency: 'USD' },
  { code: 'BO', name: 'Bolivie', defaultCity: 'La Paz', defaultLat: -16.4897, defaultLng: -68.1193, phonePrefix: '+591', defaultCurrency: 'USD' },
  { code: 'BR', name: 'Brésil', defaultCity: 'São Paulo', defaultLat: -23.5505, defaultLng: -46.6333, phonePrefix: '+55', defaultCurrency: 'BRL' },
  { code: 'CL', name: 'Chili', defaultCity: 'Santiago', defaultLat: -33.4489, defaultLng: -70.6693, phonePrefix: '+56', defaultCurrency: 'CLP' },
  { code: 'CO', name: 'Colombie', defaultCity: 'Bogota', defaultLat: 4.711, defaultLng: -74.0721, phonePrefix: '+57', defaultCurrency: 'COP' },
  { code: 'CR', name: 'Costa Rica', defaultCity: 'San José', defaultLat: 9.9281, defaultLng: -84.0907, phonePrefix: '+506', defaultCurrency: 'USD' },
  { code: 'CU', name: 'Cuba', defaultCity: 'La Havane', defaultLat: 23.1136, defaultLng: -82.3666, phonePrefix: '+53', defaultCurrency: 'USD' },
  { code: 'DM', name: 'Dominique', defaultCity: 'Roseau', defaultLat: 15.3092, defaultLng: -61.3794, phonePrefix: '+1767', defaultCurrency: 'USD' },
  { code: 'EC', name: 'Équateur', defaultCity: 'Quito', defaultLat: -0.1807, defaultLng: -78.4678, phonePrefix: '+593', defaultCurrency: 'USD' },
  { code: 'GD', name: 'Grenade', defaultCity: 'Saint-Georges', defaultLat: 12.0561, defaultLng: -61.7488, phonePrefix: '+1473', defaultCurrency: 'USD' },
  { code: 'GT', name: 'Guatemala', defaultCity: 'Guatemala', defaultLat: 14.6349, defaultLng: -90.5069, phonePrefix: '+502', defaultCurrency: 'USD' },
  { code: 'GY', name: 'Guyana', defaultCity: 'Georgetown', defaultLat: 6.8013, defaultLng: -58.1551, phonePrefix: '+592', defaultCurrency: 'USD' },
  { code: 'HT', name: 'Haïti', defaultCity: 'Port-au-Prince', defaultLat: 18.5944, defaultLng: -72.3074, phonePrefix: '+509', defaultCurrency: 'HTG' },
  { code: 'HN', name: 'Honduras', defaultCity: 'Tegucigalpa', defaultLat: 14.0723, defaultLng: -87.1921, phonePrefix: '+504', defaultCurrency: 'USD' },
  { code: 'JM', name: 'Jamaïque', defaultCity: 'Kingston', defaultLat: 18.0179, defaultLng: -76.8099, phonePrefix: '+1876', defaultCurrency: 'USD' },
  { code: 'MX', name: 'Mexique', defaultCity: 'Mexico', defaultLat: 19.4326, defaultLng: -99.1332, phonePrefix: '+52', defaultCurrency: 'MXN' },
  { code: 'NI', name: 'Nicaragua', defaultCity: 'Managua', defaultLat: 12.115, defaultLng: -86.2362, phonePrefix: '+505', defaultCurrency: 'USD' },
  { code: 'PA', name: 'Panama', defaultCity: 'Panama', defaultLat: 8.9824, defaultLng: -79.5199, phonePrefix: '+507', defaultCurrency: 'USD' },
  { code: 'PY', name: 'Paraguay', defaultCity: 'Asuncion', defaultLat: -25.2637, defaultLng: -57.5759, phonePrefix: '+595', defaultCurrency: 'USD' },
  { code: 'PE', name: 'Pérou', defaultCity: 'Lima', defaultLat: -12.0464, defaultLng: -77.0428, phonePrefix: '+51', defaultCurrency: 'PEN' },
  { code: 'DO', name: 'République dominicaine', defaultCity: 'Saint-Domingue', defaultLat: 18.4861, defaultLng: -69.9312, phonePrefix: '+1809', defaultCurrency: 'DOP' },
  { code: 'KN', name: 'Saint-Christophe-et-Niévès', defaultCity: 'Basseterre', defaultLat: 17.3026, defaultLng: -62.7177, phonePrefix: '+1869', defaultCurrency: 'USD' },
  { code: 'LC', name: 'Sainte-Lucie', defaultCity: 'Castries', defaultLat: 14.0101, defaultLng: -60.9875, phonePrefix: '+1758', defaultCurrency: 'USD' },
  { code: 'VC', name: 'Saint-Vincent-et-les-Grenadines', defaultCity: 'Kingstown', defaultLat: 13.1579, defaultLng: -61.2248, phonePrefix: '+1784', defaultCurrency: 'USD' },
  { code: 'SV', name: 'Salvador', defaultCity: 'San Salvador', defaultLat: 13.6929, defaultLng: -89.2182, phonePrefix: '+503', defaultCurrency: 'USD' },
  { code: 'SR', name: 'Suriname', defaultCity: 'Paramaribo', defaultLat: 5.852, defaultLng: -55.2038, phonePrefix: '+597', defaultCurrency: 'USD' },
  { code: 'TT', name: 'Trinité-et-Tobago', defaultCity: "Port-d'Espagne", defaultLat: 10.6549, defaultLng: -61.5019, phonePrefix: '+1868', defaultCurrency: 'USD' },
  { code: 'UY', name: 'Uruguay', defaultCity: 'Montevideo', defaultLat: -34.9011, defaultLng: -56.1645, phonePrefix: '+598', defaultCurrency: 'USD' },
  { code: 'VE', name: 'Venezuela', defaultCity: 'Caracas', defaultLat: 10.4806, defaultLng: -66.9036, phonePrefix: '+58', defaultCurrency: 'USD' },
  // Asie & Moyen-Orient
  { code: 'AF', name: 'Afghanistan', defaultCity: 'Kaboul', defaultLat: 34.5553, defaultLng: 69.2075, phonePrefix: '+93', defaultCurrency: 'USD' },
  { code: 'AM', name: 'Arménie', defaultCity: 'Erevan', defaultLat: 40.1872, defaultLng: 44.5152, phonePrefix: '+374', defaultCurrency: 'USD' },
  { code: 'AZ', name: 'Azerbaïdjan', defaultCity: 'Bakou', defaultLat: 40.4093, defaultLng: 49.8671, phonePrefix: '+994', defaultCurrency: 'USD' },
  { code: 'BH', name: 'Bahreïn', defaultCity: 'Manama', defaultLat: 26.2285, defaultLng: 50.586, phonePrefix: '+973', defaultCurrency: 'BHD' },
  { code: 'BD', name: 'Bangladesh', defaultCity: 'Dacca', defaultLat: 23.8103, defaultLng: 90.4125, phonePrefix: '+880', defaultCurrency: 'BDT' },
  { code: 'BT', name: 'Bhoutan', defaultCity: 'Thimphou', defaultLat: 27.4728, defaultLng: 89.639, phonePrefix: '+975', defaultCurrency: 'INR' },
  { code: 'MM', name: 'Birmanie (Myanmar)', defaultCity: 'Rangoun', defaultLat: 16.8409, defaultLng: 96.1735, phonePrefix: '+95', defaultCurrency: 'USD' },
  { code: 'BN', name: 'Brunei', defaultCity: 'Bandar Seri Begawan', defaultLat: 4.9031, defaultLng: 114.9398, phonePrefix: '+673', defaultCurrency: 'SGD' },
  { code: 'KH', name: 'Cambodge', defaultCity: 'Phnom Penh', defaultLat: 11.5564, defaultLng: 104.9282, phonePrefix: '+855', defaultCurrency: 'USD' },
  { code: 'KP', name: 'Corée du Nord', defaultCity: 'Pyongyang', defaultLat: 39.0392, defaultLng: 125.7625, phonePrefix: '+850', defaultCurrency: 'USD' },
  { code: 'KR', name: 'Corée du Sud', defaultCity: 'Séoul', defaultLat: 37.5665, defaultLng: 126.978, phonePrefix: '+82', defaultCurrency: 'KRW' },
  { code: 'GE', name: 'Géorgie', defaultCity: 'Tbilissi', defaultLat: 41.7151, defaultLng: 44.8271, phonePrefix: '+995', defaultCurrency: 'USD' },
  { code: 'IN', name: 'Inde', defaultCity: 'Mumbai', defaultLat: 19.076, defaultLng: 72.8777, phonePrefix: '+91', defaultCurrency: 'INR' },
  { code: 'ID', name: 'Indonésie', defaultCity: 'Jakarta', defaultLat: -6.2088, defaultLng: 106.8456, phonePrefix: '+62', defaultCurrency: 'IDR' },
  { code: 'IQ', name: 'Irak', defaultCity: 'Bagdad', defaultLat: 33.3152, defaultLng: 44.3661, phonePrefix: '+964', defaultCurrency: 'USD' },
  { code: 'IR', name: 'Iran', defaultCity: 'Téhéran', defaultLat: 35.6892, defaultLng: 51.389, phonePrefix: '+98', defaultCurrency: 'USD' },
  { code: 'IL', name: 'Israël', defaultCity: 'Tel-Aviv', defaultLat: 32.0853, defaultLng: 34.7818, phonePrefix: '+972', defaultCurrency: 'ILS' },
  { code: 'JP', name: 'Japon', defaultCity: 'Tokyo', defaultLat: 35.6762, defaultLng: 139.6503, phonePrefix: '+81', defaultCurrency: 'JPY' },
  { code: 'JO', name: 'Jordanie', defaultCity: 'Amman', defaultLat: 31.9454, defaultLng: 35.9284, phonePrefix: '+962', defaultCurrency: 'JOD' },
  { code: 'KZ', name: 'Kazakhstan', defaultCity: 'Astana', defaultLat: 51.1694, defaultLng: 71.4491, phonePrefix: '+7', defaultCurrency: 'KZT' },
  { code: 'KG', name: 'Kirghizistan', defaultCity: 'Bichkek', defaultLat: 42.8746, defaultLng: 74.5698, phonePrefix: '+996', defaultCurrency: 'USD' },
  { code: 'KW', name: 'Koweït', defaultCity: 'Koweït', defaultLat: 29.3759, defaultLng: 47.9774, phonePrefix: '+965', defaultCurrency: 'KWD' },
  { code: 'LA', name: 'Laos', defaultCity: 'Vientiane', defaultLat: 17.9757, defaultLng: 102.6331, phonePrefix: '+856', defaultCurrency: 'USD' },
  { code: 'LB', name: 'Liban', defaultCity: 'Beyrouth', defaultLat: 33.8938, defaultLng: 35.5018, phonePrefix: '+961', defaultCurrency: 'LBP' },
  { code: 'MY', name: 'Malaisie', defaultCity: 'Kuala Lumpur', defaultLat: 3.139, defaultLng: 101.6869, phonePrefix: '+60', defaultCurrency: 'MYR' },
  { code: 'MV', name: 'Maldives', defaultCity: 'Malé', defaultLat: 4.1755, defaultLng: 73.5093, phonePrefix: '+960', defaultCurrency: 'USD' },
  { code: 'MN', name: 'Mongolie', defaultCity: 'Oulan-Bator', defaultLat: 47.8864, defaultLng: 106.9057, phonePrefix: '+976', defaultCurrency: 'USD' },
  { code: 'NP', name: 'Népal', defaultCity: 'Katmandou', defaultLat: 27.7172, defaultLng: 85.324, phonePrefix: '+977', defaultCurrency: 'INR' },
  { code: 'OM', name: 'Oman', defaultCity: 'Mascate', defaultLat: 23.588, defaultLng: 58.3829, phonePrefix: '+968', defaultCurrency: 'OMR' },
  { code: 'UZ', name: 'Ouzbékistan', defaultCity: 'Tachkent', defaultLat: 41.2995, defaultLng: 69.2401, phonePrefix: '+998', defaultCurrency: 'USD' },
  { code: 'PK', name: 'Pakistan', defaultCity: 'Islamabad', defaultLat: 33.6844, defaultLng: 73.0479, phonePrefix: '+92', defaultCurrency: 'PKR' },
  { code: 'PS', name: 'Palestine', defaultCity: 'Ramallah', defaultLat: 31.9038, defaultLng: 35.2034, phonePrefix: '+970', defaultCurrency: 'ILS' },
  { code: 'PH', name: 'Philippines', defaultCity: 'Manille', defaultLat: 14.5995, defaultLng: 120.9842, phonePrefix: '+63', defaultCurrency: 'PHP' },
  { code: 'QA', name: 'Qatar', defaultCity: 'Doha', defaultLat: 25.2854, defaultLng: 51.531, phonePrefix: '+974', defaultCurrency: 'QAR' },
  { code: 'SG', name: 'Singapour', defaultCity: 'Singapour', defaultLat: 1.3521, defaultLng: 103.8198, phonePrefix: '+65', defaultCurrency: 'SGD' },
  { code: 'LK', name: 'Sri Lanka', defaultCity: 'Colombo', defaultLat: 6.9271, defaultLng: 79.8612, phonePrefix: '+94', defaultCurrency: 'USD' },
  { code: 'SY', name: 'Syrie', defaultCity: 'Damas', defaultLat: 33.5138, defaultLng: 36.2765, phonePrefix: '+963', defaultCurrency: 'USD' },
  { code: 'TJ', name: 'Tadjikistan', defaultCity: 'Douchanbé', defaultLat: 38.5598, defaultLng: 68.787, phonePrefix: '+992', defaultCurrency: 'USD' },
  { code: 'TW', name: 'Taïwan', defaultCity: 'Taipei', defaultLat: 25.033, defaultLng: 121.5654, phonePrefix: '+886', defaultCurrency: 'TWD' },
  { code: 'TH', name: 'Thaïlande', defaultCity: 'Bangkok', defaultLat: 13.7563, defaultLng: 100.5018, phonePrefix: '+66', defaultCurrency: 'THB' },
  { code: 'TL', name: 'Timor oriental', defaultCity: 'Dili', defaultLat: -8.5569, defaultLng: 125.5603, phonePrefix: '+670', defaultCurrency: 'USD' },
  { code: 'TM', name: 'Turkménistan', defaultCity: 'Achgabat', defaultLat: 37.9601, defaultLng: 58.3261, phonePrefix: '+993', defaultCurrency: 'USD' },
  { code: 'TR', name: 'Turquie', defaultCity: 'Istanbul', defaultLat: 41.0082, defaultLng: 28.9784, phonePrefix: '+90', defaultCurrency: 'TRY' },
  { code: 'VN', name: 'Viêt Nam', defaultCity: 'Hanoï', defaultLat: 21.0278, defaultLng: 105.8342, phonePrefix: '+84', defaultCurrency: 'VND' },
  { code: 'YE', name: 'Yémen', defaultCity: 'Sanaa', defaultLat: 15.3694, defaultLng: 44.191, phonePrefix: '+967', defaultCurrency: 'USD' },
  // Océanie
  { code: 'AU', name: 'Australie', defaultCity: 'Sydney', defaultLat: -33.8688, defaultLng: 151.2093, phonePrefix: '+61', defaultCurrency: 'AUD' },
  { code: 'FJ', name: 'Fidji', defaultCity: 'Suva', defaultLat: -18.1416, defaultLng: 178.4419, phonePrefix: '+679', defaultCurrency: 'USD' },
  { code: 'MH', name: 'Îles Marshall', defaultCity: 'Majuro', defaultLat: 7.1164, defaultLng: 171.1858, phonePrefix: '+692', defaultCurrency: 'USD' },
  { code: 'SB', name: 'Îles Salomon', defaultCity: 'Honiara', defaultLat: -9.4456, defaultLng: 159.9729, phonePrefix: '+677', defaultCurrency: 'USD' },
  { code: 'KI', name: 'Kiribati', defaultCity: 'Tarawa', defaultLat: 1.3382, defaultLng: 173.0176, phonePrefix: '+686', defaultCurrency: 'AUD' },
  { code: 'FM', name: 'Micronésie', defaultCity: 'Palikir', defaultLat: 6.9248, defaultLng: 158.161, phonePrefix: '+691', defaultCurrency: 'USD' },
  { code: 'NR', name: 'Nauru', defaultCity: 'Yaren', defaultLat: -0.5477, defaultLng: 166.9209, phonePrefix: '+674', defaultCurrency: 'AUD' },
  { code: 'NZ', name: 'Nouvelle-Zélande', defaultCity: 'Auckland', defaultLat: -36.8485, defaultLng: 174.7633, phonePrefix: '+64', defaultCurrency: 'NZD' },
  { code: 'PW', name: 'Palaos', defaultCity: 'Ngerulmud', defaultLat: 7.5006, defaultLng: 134.6243, phonePrefix: '+680', defaultCurrency: 'USD' },
  { code: 'PG', name: 'Papouasie-Nouvelle-Guinée', defaultCity: 'Port Moresby', defaultLat: -9.4438, defaultLng: 147.1803, phonePrefix: '+675', defaultCurrency: 'USD' },
  { code: 'WS', name: 'Samoa', defaultCity: 'Apia', defaultLat: -13.8333, defaultLng: -171.75, phonePrefix: '+685', defaultCurrency: 'USD' },
  { code: 'TO', name: 'Tonga', defaultCity: "Nuku'alofa", defaultLat: -21.1394, defaultLng: -175.2049, phonePrefix: '+676', defaultCurrency: 'USD' },
  { code: 'TV', name: 'Tuvalu', defaultCity: 'Funafuti', defaultLat: -8.5211, defaultLng: 179.1962, phonePrefix: '+688', defaultCurrency: 'AUD' },
  { code: 'VU', name: 'Vanuatu', defaultCity: 'Port-Vila', defaultLat: -17.7333, defaultLng: 168.3273, phonePrefix: '+678', defaultCurrency: 'USD' },
];

const COUNTRY_SYNONYMS: Record<string, string> = {
  fr: 'FR',
  france: 'FR',
  'فرنسا': 'FR',
  '法国': 'FR',
  francia: 'FR',
  us: 'US',
  usa: 'US',
  'united states': 'US',
  'united states of america': 'US',
  'états-unis': 'US',
  'etats-unis': 'US',
  'etats unis': 'US',
  'estados unidos': 'US',
  'الولايات المتحدة': 'US',
  'أمريكا': 'US',
  '美国': 'US',
  ca: 'CA',
  canada: 'CA',
  canadá: 'CA',
  'كندا': 'CA',
  '加拿大': 'CA',
  gb: 'GB',
  uk: 'GB',
  'united kingdom': 'GB',
  'great britain': 'GB',
  'royaume-uni': 'GB',
  'royaume uni': 'GB',
  angleterre: 'GB',
  england: 'GB',
  'reino unido': 'GB',
  'المملكة المتحدة': 'GB',
  'بريطانيا': 'GB',
  '英国': 'GB',
  es: 'ES',
  españa: 'ES',
  espana: 'ES',
  espagne: 'ES',
  spain: 'ES',
  'إسبانيا': 'ES',
  '西班牙': 'ES',
  ma: 'MA',
  maroc: 'MA',
  morocco: 'MA',
  marruecos: 'MA',
  'المغرب': 'MA',
  '摩洛哥': 'MA',
  sa: 'SA',
  'saudi arabia': 'SA',
  'arabie saoudite': 'SA',
  'arabia saudita': 'SA',
  'السعودية': 'SA',
  'المملكة العربية السعودية': 'SA',
  '沙特阿拉伯': 'SA',
  ae: 'AE',
  uae: 'AE',
  'united arab emirates': 'AE',
  'émirats arabes unis': 'AE',
  'emirats arabes unis': 'AE',
  'emiratos árabes unidos': 'AE',
  'الإمارات': 'AE',
  'الإمارات العربية المتحدة': 'AE',
  '阿联酋': 'AE',
  cn: 'CN',
  china: 'CN',
  chine: 'CN',
  'الصين': 'CN',
  '中国': 'CN',
  ch: 'CH',
  suisse: 'CH',
  switzerland: 'CH',
  suiza: 'CH',
  schweiz: 'CH',
  'سويسرا': 'CH',
  '瑞士': 'CH',
  be: 'BE',
  belgique: 'BE',
  belgium: 'BE',
  bélgica: 'BE',
  belgica: 'BE',
  belgië: 'BE',
  'بلجيكا': 'BE',
  '比利时': 'BE',
  ga: 'GA',
  gabon: 'GA',
  gabón: 'GA',
  'الغابون': 'GA',
  '加蓬': 'GA',
  sn: 'SN',
  sénégal: 'SN',
  senegal: 'SN',
  'السنغال': 'SN',
  '塞内加尔': 'SN',
  ci: 'CI',
  "côte d'ivoire": 'CI',
  "cote d'ivoire": 'CI',
  'ivory coast': 'CI',
  'costa de marfil': 'CI',
  'ساحل العاج': 'CI',
  '科特迪瓦': 'CI',
  cm: 'CM',
  cameroun: 'CM',
  cameroon: 'CM',
  camerún: 'CM',
  'الكاميرون': 'CM',
  '喀麦隆': 'CM',
  de: 'DE',
  deutschland: 'DE',
  allemagne: 'DE',
  germany: 'DE',
  alemania: 'DE',
  'ألمانيا': 'DE',
  '德国': 'DE',
  it: 'IT',
  italia: 'IT',
  italie: 'IT',
  italy: 'IT',
  'إيطاليا': 'IT',
  '意大利': 'IT',
  pt: 'PT',
  portugal: 'PT',
  'البرتغال': 'PT',
  '葡萄牙': 'PT',
  tn: 'TN',
  tunisie: 'TN',
  tunisia: 'TN',
  túnez: 'TN',
  'تونس': 'TN',
  '突尼斯': 'TN',
  cg: 'CG',
  congo: 'CG',
  'congo-brazzaville': 'CG',
  'république du congo': 'CG',
  'republique du congo': 'CG',
  'republic of the congo': 'CG',
  'الكونغو': 'CG',
  '刚果': 'CG',
  cd: 'CD',
  drc: 'CD',
  rdc: 'CD',
  'congo-kinshasa': 'CD',
  'république démocratique du congo': 'CD',
  'republique democratique du congo': 'CD',
  'democratic republic of the congo': 'CD',
  dz: 'DZ',
  algérie: 'DZ',
  algerie: 'DZ',
  algeria: 'DZ',
  argelia: 'DZ',
  'الجزائر': 'DZ',
  eg: 'EG',
  égypte: 'EG',
  egypte: 'EG',
  egypt: 'EG',
  egipto: 'EG',
  'مصر': 'EG',
  ng: 'NG',
  nigeria: 'NG',
  nigéria: 'NG',
  za: 'ZA',
  'south africa': 'ZA',
  'afrique du sud': 'ZA',
  'sudáfrica': 'ZA',
  jp: 'JP',
  japon: 'JP',
  japan: 'JP',
  japón: 'JP',
  '日本': 'JP',
  'اليابان': 'JP',
  kr: 'KR',
  'south korea': 'KR',
  'corée du sud': 'KR',
  'corea del sur': 'KR',
  '韩国': 'KR',
  in: 'IN',
  inde: 'IN',
  india: 'IN',
  'الهند': 'IN',
  '印度': 'IN',
  br: 'BR',
  brésil: 'BR',
  bresil: 'BR',
  brazil: 'BR',
  brasil: 'BR',
  'البرازيل': 'BR',
  '巴西': 'BR',
  mx: 'MX',
  mexique: 'MX',
  mexico: 'MX',
  méxico: 'MX',
  au: 'AU',
  australie: 'AU',
  australia: 'AU',
  ru: 'RU',
  russie: 'RU',
  russia: 'RU',
  rusia: 'RU',
  'روسيا': 'RU',
  '俄罗斯': 'RU',
  tr: 'TR',
  turquie: 'TR',
  turkey: 'TR',
  türkiye: 'TR',
  turquia: 'TR',
  nl: 'NL',
  'pays-bas': 'NL',
  'pays bas': 'NL',
  netherlands: 'NL',
  holland: 'NL',
  'países bajos': 'NL',
  bj: 'BJ',
  bénin: 'BJ',
  benin: 'BJ',
  tg: 'TG',
  togo: 'TG',
  bf: 'BF',
  'burkina faso': 'BF',
  ml: 'ML',
  mali: 'ML',
  ne: 'NE',
  niger: 'NE',
  td: 'TD',
  tchad: 'TD',
  chad: 'TD',
  cf: 'CF',
  centrafrique: 'CF',
  'république centrafricaine': 'CF',
  'central african republic': 'CF',
  gn: 'GN',
  guinée: 'GN',
  guinee: 'GN',
  guinea: 'GN',
  gq: 'GQ',
  'guinée équatoriale': 'GQ',
  'equatorial guinea': 'GQ',
  mg: 'MG',
  madagascar: 'MG',
  rw: 'RW',
  rwanda: 'RW',
  ke: 'KE',
  kenya: 'KE',
  gh: 'GH',
  ghana: 'GH',
};

const DISPLAY_NAMES_CACHE = new Map<AppLanguage, Intl.DisplayNames | null>();

function getRegionDisplayNames(lang: AppLanguage): Intl.DisplayNames | null {
  if (DISPLAY_NAMES_CACHE.has(lang)) {
    return DISPLAY_NAMES_CACHE.get(lang) ?? null;
  }
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
      const instance = new Intl.DisplayNames([getLocaleForLanguage(lang)], { type: 'region' });
      DISPLAY_NAMES_CACHE.set(lang, instance);
      return instance;
    }
  } catch {
    // Fallback gracefully to preset canonical French names
  }
  DISPLAY_NAMES_CACHE.set(lang, null);
  return null;
}

function normalizeCountryLookupKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\u2018\u2019`]/g, "'")
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

let lazyLocalizedCountryIndex: Map<string, InternationalCountryPreset> | null = null;

function getLocalizedCountryIndex(): Map<string, InternationalCountryPreset> {
  if (lazyLocalizedCountryIndex) return lazyLocalizedCountryIndex;
  const idx = new Map<string, InternationalCountryPreset>();
  for (const country of INTERNATIONAL_COUNTRIES) {
    idx.set(country.code.toLowerCase(), country);
    idx.set(normalizeCountryLookupKey(country.name), country);
    for (const lang of SUPPORTED_LANGUAGES) {
      if (lang.code === 'fr') continue;
      const dn = getRegionDisplayNames(lang.code);
      const localized = dn?.of(country.code);
      if (localized) {
        idx.set(normalizeCountryLookupKey(localized), country);
        idx.set(localized.trim().toLowerCase(), country);
      }
    }
  }
  for (const [synonym, code] of Object.entries(COUNTRY_SYNONYMS)) {
    const match = INTERNATIONAL_COUNTRIES.find((c) => c.code === code);
    if (match) {
      idx.set(synonym.toLowerCase(), match);
      idx.set(normalizeCountryLookupKey(synonym), match);
    }
  }
  lazyLocalizedCountryIndex = idx;
  return idx;
}

export function getCountryDisplayName(
  countryCodeOrPreset?: string | InternationalCountryPreset | null,
  language: AppLanguage = 'fr',
): string {
  if (!countryCodeOrPreset) return INTERNATIONAL_COUNTRIES[0].name;
  const preset =
    typeof countryCodeOrPreset === 'string'
      ? resolveCountryPreset(countryCodeOrPreset)
      : countryCodeOrPreset;
  if (!preset) {
    return typeof countryCodeOrPreset === 'string' ? countryCodeOrPreset.trim() : INTERNATIONAL_COUNTRIES[0].name;
  }
  if (language === 'fr') {
    return preset.name;
  }
  const dn = getRegionDisplayNames(language);
  const localized = dn?.of(preset.code);
  return localized && localized !== preset.code ? localized : preset.name;
}

export function getSortedCountryPresets(language: AppLanguage = 'fr'): InternationalCountryPreset[] {
  const locale = getLocaleForLanguage(language);
  return [...INTERNATIONAL_COUNTRIES].sort((a, b) =>
    getCountryDisplayName(a, language).localeCompare(getCountryDisplayName(b, language), locale, {
      sensitivity: 'base',
    }),
  );
}

export function isSupportedLanguage(value: string | null | undefined): value is AppLanguage {
  return value === 'fr' || value === 'en' || value === 'ar' || value === 'zh' || value === 'es';
}

export function getLanguageMeta(lang: AppLanguage): LanguageMetadata {
  return SUPPORTED_LANGUAGES.find((l) => l.code === lang) ?? SUPPORTED_LANGUAGES[0];
}

export function isRtlLanguage(lang: AppLanguage): boolean {
  return getLanguageMeta(lang).dir === 'rtl';
}

export function getLocaleForLanguage(lang: AppLanguage): string {
  return getLanguageMeta(lang).locale;
}

export function getMapsLanguageCode(lang: AppLanguage): string {
  return getLanguageMeta(lang).mapsLanguage;
}

export function resolveCountryPreset(
  countryCodeOrName?: string | null,
): InternationalCountryPreset | null {
  if (!countryCodeOrName) return null;
  const raw = countryCodeOrName.trim().toLowerCase();
  if (!raw) return null;

  const exactIndex = getLocalizedCountryIndex();
  const direct = exactIndex.get(raw) ?? exactIndex.get(normalizeCountryLookupKey(raw));
  if (direct) return direct;

  const exactByPrefix = INTERNATIONAL_COUNTRIES.find(
    (c) => c.phonePrefix.toLowerCase() === raw,
  );
  if (exactByPrefix) return exactByPrefix;

  const normalizedRaw = normalizeCountryLookupKey(raw);
  if (normalizedRaw.length >= 4) {
    for (const [key, match] of exactIndex.entries()) {
      if (key.length >= 4 && (normalizedRaw.includes(key) || key.includes(normalizedRaw))) {
        return match;
      }
    }
  }
  return null;
}

export function getCountryPreset(countryCodeOrName?: string | null): InternationalCountryPreset {
  return resolveCountryPreset(countryCodeOrName) ?? INTERNATIONAL_COUNTRIES[0];
}

export function getCurrencyForCountry(
  countryCodeOrName?: string | null,
  fallbackCurrency = 'EUR',
): string {
  return resolveCountryPreset(countryCodeOrName)?.defaultCurrency ?? fallbackCurrency;
}

const PREFIX_LIST_LONGEST_FIRST = [...INTERNATIONAL_COUNTRIES].sort(
  (a, b) => b.phonePrefix.length - a.phonePrefix.length,
);

export function splitPhoneWithDialCode(
  rawPhone?: string | null,
  fallbackCountryCodeOrName?: string | null,
): { prefix: string; countryCode: string; localNumber: string } {
  const fallbackPreset = getCountryPreset(fallbackCountryCodeOrName);
  const trimmed = String(rawPhone ?? '').trim();
  if (!trimmed) {
    return {
      prefix: fallbackPreset.phonePrefix,
      countryCode: fallbackPreset.code,
      localNumber: '',
    };
  }
  const normalized = trimmed.replace(/^00/, '+');
  if (normalized.startsWith('+')) {
    const compact = normalized.replace(/\s+/g, '');
    for (const country of PREFIX_LIST_LONGEST_FIRST) {
      if (compact.startsWith(country.phonePrefix)) {
        const matchedCountry =
          fallbackPreset.phonePrefix === country.phonePrefix ? fallbackPreset : country;
        const afterPrefix = normalized
          .slice(matchedCountry.phonePrefix.length)
          .replace(/^[\s\-().]+/, '');
        return {
          prefix: matchedCountry.phonePrefix,
          countryCode: matchedCountry.code,
          localNumber: afterPrefix,
        };
      }
    }
    const genericMatch = normalized.match(/^(\+\d{1,4})[\s\-]*(.*)$/);
    if (genericMatch) {
      return {
        prefix: genericMatch[1],
        countryCode: fallbackPreset.code,
        localNumber: genericMatch[2].trim(),
      };
    }
  }
  return {
    prefix: fallbackPreset.phonePrefix,
    countryCode: fallbackPreset.code,
    localNumber: trimmed,
  };
}

export function formatPhoneWithDialCode(prefix: string, localNumber: string): string {
  const cleanPrefix = prefix.trim();
  const trimmedLocal = localNumber.trim();
  if (!trimmedLocal) return cleanPrefix;
  const preserveRightLocal = localNumber.replace(/^\s+/, '');
  if (!cleanPrefix) return preserveRightLocal;
  return `${cleanPrefix} ${preserveRightLocal}`;
}

export function detectBrowserDefaultLanguage(): AppLanguage {
  if (typeof navigator === 'undefined') return 'fr';
  const raw = (navigator.language || '').toLowerCase();
  if (raw.startsWith('en')) return 'en';
  if (raw.startsWith('ar')) return 'ar';
  if (raw.startsWith('zh')) return 'zh';
  if (raw.startsWith('es')) return 'es';
  if (raw.startsWith('fr')) return 'fr';
  return 'fr';
}

export function detectInternationalDefaults(): {
  language: AppLanguage;
  countryCode: string;
  defaultCurrency: string;
} {
  const language = detectBrowserDefaultLanguage();
  let tz = '';
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    tz = '';
  }

  if (tz.includes('Libreville')) {
    return { language, countryCode: 'GA', defaultCurrency: 'FCFA' };
  }
  if (tz.includes('Dakar')) {
    return { language, countryCode: 'SN', defaultCurrency: 'XOF' };
  }
  if (tz.includes('Abidjan')) {
    return { language, countryCode: 'CI', defaultCurrency: 'XOF' };
  }
  if (tz.includes('Douala')) {
    return { language, countryCode: 'CM', defaultCurrency: 'XAF' };
  }
  if (tz.includes('Casablanca')) {
    return { language, countryCode: 'MA', defaultCurrency: 'MAD' };
  }
  if (tz.includes('Riyadh')) {
    return { language, countryCode: 'SA', defaultCurrency: 'SAR' };
  }
  if (tz.includes('Dubai')) {
    return { language, countryCode: 'AE', defaultCurrency: 'AED' };
  }
  if (tz.includes('Shanghai') || tz.includes('Hong_Kong') || language === 'zh') {
    return { language, countryCode: 'CN', defaultCurrency: 'CNY' };
  }
  if (tz.includes('Madrid') || language === 'es') {
    return { language, countryCode: 'ES', defaultCurrency: 'EUR' };
  }
  if (tz.includes('London') || (typeof navigator !== 'undefined' && navigator.language === 'en-GB')) {
    return { language, countryCode: 'GB', defaultCurrency: 'GBP' };
  }
  if (tz.includes('Toronto') || tz.includes('Montreal') || tz.includes('Vancouver')) {
    return { language, countryCode: 'CA', defaultCurrency: 'CAD' };
  }
  if (tz.startsWith('America/') || language === 'en') {
    return { language, countryCode: 'US', defaultCurrency: 'USD' };
  }
  if (language === 'ar') {
    return { language, countryCode: 'SA', defaultCurrency: 'SAR' };
  }
  return { language, countryCode: 'FR', defaultCurrency: 'EUR' };
}

const WEEKDAY_LABELS: Record<string, Record<AppLanguage, string>> = {
  Lundi: { fr: 'Lundi', en: 'Monday', ar: 'الاثنين', zh: '星期一', es: 'Lunes' },
  Mardi: { fr: 'Mardi', en: 'Tuesday', ar: 'الثلاثاء', zh: '星期二', es: 'Martes' },
  Mercredi: { fr: 'Mercredi', en: 'Wednesday', ar: 'الأربعاء', zh: '星期三', es: 'Miércoles' },
  Jeudi: { fr: 'Jeudi', en: 'Thursday', ar: 'الخميس', zh: '星期四', es: 'Jueves' },
  Vendredi: { fr: 'Vendredi', en: 'Friday', ar: 'الجمعة', zh: '星期五', es: 'Viernes' },
  Samedi: { fr: 'Samedi', en: 'Saturday', ar: 'السبت', zh: '星期六', es: 'Sábado' },
  Dimanche: { fr: 'Dimanche', en: 'Sunday', ar: 'الأحد', zh: '星期日', es: 'Domingo' },
};

const WEEKDAY_SHORT_LABELS: Record<string, Record<AppLanguage, string>> = {
  Lundi: { fr: 'Lun', en: 'Mon', ar: 'إث', zh: '周一', es: 'Lun' },
  Mardi: { fr: 'Mar', en: 'Tue', ar: 'ثل', zh: '周二', es: 'Mar' },
  Mercredi: { fr: 'Mer', en: 'Wed', ar: 'أر', zh: '周三', es: 'Mié' },
  Jeudi: { fr: 'Jeu', en: 'Thu', ar: 'خم', zh: '周四', es: 'Jue' },
  Vendredi: { fr: 'Ven', en: 'Fri', ar: 'جم', zh: '周五', es: 'Vie' },
  Samedi: { fr: 'Sam', en: 'Sat', ar: 'سب', zh: '周六', es: 'Sáb' },
  Dimanche: { fr: 'Dim', en: 'Sun', ar: 'أح', zh: '周日', es: 'Dom' },
};

export function translateWeekday(canonicalFrenchDay: string, lang: AppLanguage): string {
  return WEEKDAY_LABELS[canonicalFrenchDay]?.[lang] ?? canonicalFrenchDay;
}

export function translateWeekdayShort(canonicalFrenchDay: string, lang: AppLanguage): string {
  return WEEKDAY_SHORT_LABELS[canonicalFrenchDay]?.[lang] ?? canonicalFrenchDay.slice(0, 3);
}

const STATUS_TRANSLATIONS: Record<AppointmentStatus, Record<AppLanguage, string>> = {
  pending: {
    fr: 'En attente',
    en: 'Pending',
    ar: 'قيد الانتظار',
    zh: '待处理',
    es: 'Pendiente',
  },
  proposed: {
    fr: 'Créneau proposé',
    en: 'Slot proposed',
    ar: 'تم اقتراح موعد',
    zh: '已提议时段',
    es: 'Horario propuesto',
  },
  confirmed: {
    fr: 'Confirmé',
    en: 'Confirmed',
    ar: 'مؤكد',
    zh: '已确认',
    es: 'Confirmado',
  },
  completed: {
    fr: 'Terminé',
    en: 'Completed',
    ar: 'مكتمل',
    zh: '已完成',
    es: 'Completado',
  },
  cancelled: {
    fr: 'Annulé',
    en: 'Cancelled',
    ar: 'ملغى',
    zh: '已取消',
    es: 'Cancelado',
  },
};

export function translateStatus(status: AppointmentStatus, lang: AppLanguage): string {
  return STATUS_TRANSLATIONS[status]?.[lang] ?? status;
}

const URGENCY_TRANSLATIONS: Record<AppointmentUrgency, Record<AppLanguage, string>> = {
  low: {
    fr: 'Non urgent',
    en: 'Low',
    ar: 'غير عاجل',
    zh: '不紧急',
    es: 'No urgente',
  },
  normal: {
    fr: 'Normale',
    en: 'Normal',
    ar: 'عادي',
    zh: '普通',
    es: 'Normal',
  },
  high: {
    fr: 'Prioritaire',
    en: 'Priority',
    ar: 'أولوية',
    zh: '优先',
    es: 'Prioritario',
  },
  emergency: {
    fr: 'Critique',
    en: 'Urgent',
    ar: 'طارئ',
    zh: '紧急',
    es: 'Urgente',
  },
};

export function translateUrgency(urgency: AppointmentUrgency, lang: AppLanguage): string {
  return URGENCY_TRANSLATIONS[urgency]?.[lang] ?? urgency;
}

export function formatTpl(
  template: string,
  vars: Record<string, string | number>,
): string {
  let out = template;
  for (const [key, val] of Object.entries(vars)) {
    out = out.replaceAll(`{${key}}`, String(val));
  }
  return out;
}

export function formatMonthLabel(monthIso: string, locale: string): string {
  const match = monthIso.match(/^(\d{4})-(\d{2})$/);
  if (!match) return monthIso;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 15));
  const label = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

const ACTOR_ROLE_LABELS: Record<'client' | 'company' | 'ai', Record<AppLanguage, string>> = {
  client: { fr: 'Client', en: 'Client', ar: 'العميل', zh: '客户', es: 'Cliente' },
  company: { fr: 'Établissement', en: 'Business', ar: 'المؤسسة', zh: '企业', es: 'Empresa' },
  ai: { fr: 'Evlan · IA', en: 'Evlan AI', ar: 'إيفلان · AI', zh: 'Evlan AI', es: 'Evlan IA' },
};

export function translateActorRole(
  role: 'client' | 'company' | 'ai',
  lang: AppLanguage,
): string {
  return ACTOR_ROLE_LABELS[role]?.[lang] ?? role;
}

const SOUND_PRESET_LABELS: Record<
  'chime' | 'urgent_pulse' | 'clinical_bell' | 'radar_ping',
  Record<AppLanguage, { label: string; description: string }>
> = {
  chime: {
    fr: { label: 'Carillon doux', description: 'Deux notes posées pour les nouvelles demandes standard.' },
    en: { label: 'Soft chime', description: 'Two gentle notes for standard incoming requests.' },
    ar: { label: 'رنين هادئ', description: 'نغمتان هادئتان للطلبات الجديدة العادية.' },
    zh: { label: '柔和铃声', description: '适用于普通新预约请求的双音提示。' },
    es: { label: 'Carillón suave', description: 'Dos notas suaves para solicitudes estándar.' },
  },
  urgent_pulse: {
    fr: { label: 'Alerte urgente', description: 'Triple impulsion ascendante haute visibilité sonore.' },
    en: { label: 'Urgent alert', description: 'Rising triple pulse for high-priority alerts.' },
    ar: { label: 'تنبيه عاجل', description: 'ثلاث نبضات تصاعدية واضحة للتنبيهات العاجلة.' },
    zh: { label: '紧急警报', description: '高辨识度三连升调，用于紧急提醒。' },
    es: { label: 'Alerta urgente', description: 'Triple pulso ascendente de alta visibilidad sonora.' },
  },
  clinical_bell: {
    fr: { label: 'Clochette cabinet', description: 'Son cristallin inspiré des accueils médicaux.' },
    en: { label: 'Reception bell', description: 'Crisp tone inspired by clinic reception desks.' },
    ar: { label: 'جرس الاستقبال', description: 'نغمة صافية مستوحاة من مكاتب استقبال العيادات.' },
    zh: { label: '前台清脆铃', description: '清脆悦耳的接待台提示音。' },
    es: { label: 'Timbre de recepción', description: 'Tono cristalino inspirado en recepciones clínicas.' },
  },
  radar_ping: {
    fr: { label: 'Signal radar', description: 'Double bip net et bref pour environnement bruyant.' },
    en: { label: 'Radar ping', description: 'Sharp double beep designed for busy environments.' },
    ar: { label: 'إشارة رادار', description: 'رنين مزدوج واضح ومختصر للأماكن المزدحمة.' },
    zh: { label: '雷达提示音', description: '清晰短促的双声提示，适合嘈杂环境。' },
    es: { label: 'Señal radar', description: 'Doble pitido nítido y breve para entornos ruidosos.' },
  },
};

export function translateSoundPreset(
  preset: 'chime' | 'urgent_pulse' | 'clinical_bell' | 'radar_ping',
  lang: AppLanguage,
): { label: string; description: string } {
  return SOUND_PRESET_LABELS[preset]?.[lang] ?? SOUND_PRESET_LABELS.chime.fr;
}

const EMAIL_EVENT_LABELS: Record<string, Record<AppLanguage, string>> = {
  confirmation: {
    fr: 'Confirmation',
    en: 'Confirmation',
    ar: 'تأكيد',
    zh: '确认',
    es: 'Confirmación',
  },
  reminder: {
    fr: 'Rappel',
    en: 'Reminder',
    ar: 'تذكير',
    zh: '提醒',
    es: 'Recordatorio',
  },
  cancellation: {
    fr: 'Annulation',
    en: 'Cancellation',
    ar: 'إلغاء',
    zh: '取消',
    es: 'Cancelación',
  },
  reminder_30m: {
    fr: 'Rappel automatique 30 min avant RDV',
    en: 'Automatic 30-min before appointment reminder',
    ar: 'تذكير تلقائي قبل الموعد بـ 30 دقيقة',
    zh: '预约前 30 分钟自动提醒',
    es: 'Recordatorio automático 30 min antes de la cita',
  },
  appointment_confirmed: {
    fr: 'Confirmation de rendez-vous',
    en: 'Appointment confirmation',
    ar: 'تأكيد الموعد',
    zh: '预约确认通知',
    es: 'Confirmación de cita',
  },
  slot_proposed: {
    fr: 'Proposition d’un créneau alternatif',
    en: 'Alternative slot proposal',
    ar: 'اقتراح موعد بديل',
    zh: '备选时段提议',
    es: 'Propuesta de horario alternativo',
  },
  appointment_cancelled: {
    fr: 'Annulation de rendez-vous',
    en: 'Appointment cancellation',
    ar: 'إلغاء الموعد',
    zh: '预约取消通知',
    es: 'Cancelación de cita',
  },
};

export function translateEmailTemplateEvent(eventType: string, lang: AppLanguage): string {
  return EMAIL_EVENT_LABELS[eventType]?.[lang] ?? eventType;
}

const EMAIL_VAR_LABELS: Record<string, Record<AppLanguage, string>> = {
  '{{clientName}}': { fr: 'Nom du client', en: 'Client name', ar: 'اسم العميل', zh: '客户姓名', es: 'Nombre del cliente' },
  '{{companyName}}': { fr: 'Nom de l’entreprise', en: 'Business name', ar: 'اسم المؤسسة', zh: '企业名称', es: 'Nombre de la empresa' },
  '{{serviceName}}': { fr: 'Prestation', en: 'Service', ar: 'الخدمة', zh: '服务项目', es: 'Servicio' },
  '{{staffName}}': { fr: 'Intervenant', en: 'Specialist', ar: 'المختص', zh: '顾问', es: 'Especialista' },
  '{{date}}': { fr: 'Date du RDV', en: 'Appointment date', ar: 'تاريخ الموعد', zh: '预约日期', es: 'Fecha de la cita' },
  '{{time}}': { fr: 'Heure du RDV', en: 'Appointment time', ar: 'وقت الموعد', zh: '预约时间', es: 'Hora de la cita' },
  '{{address}}': { fr: 'Adresse', en: 'Address', ar: 'العنوان', zh: '地址', es: 'Dirección' },
  '{{phone}}': { fr: 'Téléphone', en: 'Phone', ar: 'الهاتف', zh: '电话', es: 'Teléfono' },
  '{{reason}}': { fr: 'Motif du RDV', en: 'Reason', ar: 'السبب', zh: '预约事由', es: 'Motivo' },
};

export function translateEmailTemplateVar(varKey: string, lang: AppLanguage): string {
  return EMAIL_VAR_LABELS[varKey]?.[lang] ?? varKey;
}

export type TranslationKey =
  | 'nav.home'
  | 'nav.calendar'
  | 'nav.messages'
  | 'nav.analytics'
  | 'nav.settings'
  | 'nav.catalog'
  | 'nav.book'
  | 'nav.assistant'
  | 'nav.assistantShort'
  | 'nav.profile'
  | 'nav.clientSpace'
  | 'nav.companySpace'
  | 'nav.dataBi'
  | 'layout.textAndAudio'
  | 'layout.mainNavAria'
  | 'layout.sideMenuAria'
  | 'layout.mobileNavAria'
  | 'layout.yourPhoto'
  | 'layout.companyLogo'
  | 'layout.guest'
  | 'layout.unreadCount'
  | 'layout.markRead'
  | 'layout.newRequest'
  | 'layout.openClientSpace'
  | 'layout.openCompanySpace'
  | 'authGate.defaultTitle'
  | 'authGate.defaultDetail'
  | 'authGate.continueFacebook'
  | 'authGate.continueGoogle'
  | 'query.loading'
  | 'query.errorTitle'
  | 'query.errorDetail'
  | 'query.retry'
  | 'query.emptyTitle'
  | 'query.emptyDetail'
  | 'imagePicker.change'
  | 'imagePicker.upload'
  | 'imagePicker.remove'
  | 'imagePicker.errorFallback'
  | 'header.login'
  | 'header.connect'
  | 'header.logout'
  | 'header.onlineActive'
  | 'header.offlineCache'
  | 'header.recentActivity'
  | 'header.clearAll'
  | 'header.noNotifications'
  | 'header.deleteNotification'
  | 'header.close'
  | 'header.back'
  | 'welcome.title'
  | 'welcome.subtitle'
  | 'welcome.login'
  | 'welcome.register'
  | 'login.title'
  | 'login.subtitle'
  | 'login.facebook'
  | 'login.google'
  | 'login.or'
  | 'login.noAccount'
  | 'login.exploreGuest'
  | 'prefs.title'
  | 'prefs.subtitle'
  | 'prefs.languageLabel'
  | 'prefs.themeLabel'
  | 'prefs.themeLight'
  | 'prefs.themeDark'
  | 'prefs.themeSystem'
  | 'prefs.internationalTitle'
  | 'prefs.internationalSubtitle'
  | 'prefs.countryLabel'
  | 'prefs.currencyLabel'
  | 'prefs.currencyAutoBadge'
  | 'prefs.gpsTitle'
  | 'prefs.gpsSubtitle'
  | 'prefs.gpsGranted'
  | 'prefs.gpsPrompt'
  | 'prefs.gpsDenied'
  | 'prefs.gpsUnsupported'
  | 'prefs.gpsUnknown'
  | 'prefs.gpsRequestBtn'
  | 'prefs.gpsRefreshBtn'
  | 'prefs.gpsLocating'
  | 'prefs.gpsDeniedHelp'
  | 'prefs.gpsTimeout'
  | 'prefs.gpsUnavailable'
  | 'prefs.saved'
  | 'phone.codeLabel'
  | 'phone.numberPlaceholder'
  | 'gps.bannerTitle'
  | 'gps.bannerPromptDetail'
  | 'gps.bannerDeniedDetail'
  | 'gps.bannerAllowBtn'
  | 'gps.bannerDismissBtn'
  | 'gps.nearMe'
  | 'gps.nearMeActive'
  | 'gps.companyLocationSection'
  | 'gps.viewOnMaps'
  | 'gps.directions'
  | 'gps.copyGps'
  | 'gps.copied'
  | 'gps.aiLandmarks'
  | 'gps.refreshLandmarks'
  | 'gps.useCurrentGps'
  | 'gps.locateAddress'
  | 'gps.countryField'
  | 'gps.localityField'
  | 'gps.addressField'
  | 'gps.pickerTitle'
  | 'gps.pickerSubtitle'
  | 'gps.pickerHint'
  | 'home.step3Title'
  | 'home.step3Subtitle'
  | 'home.companyBadge'
  | 'home.companyDesc'
  | 'home.createCompanyBtn'
  | 'home.clientBadge'
  | 'home.clientDesc'
  | 'home.createClientBtn'
  | 'home.alreadyRegistered'
  | 'home.backToChoice'
  | 'home.newCompanyTitle'
  | 'home.newCompanySub'
  | 'home.newClientTitle'
  | 'home.newClientSub'
  | 'home.structureName'
  | 'home.sector'
  | 'home.publicPhone'
  | 'home.companyEmail'
  | 'home.passwordLabel'
  | 'home.passwordPlaceholder'
  | 'home.createCompanyEmailBtn'
  | 'home.finishWithFacebook'
  | 'home.finishWithGoogle'
  | 'home.createClientEmailBtn'
  | 'home.saveClientAuthBtn'
  | 'home.saveCompanyAuthBtn'
  | 'settings.title'
  | 'settings.account'
  | 'settings.editProfileTab'
  | 'settings.openingHoursTab'
  | 'settings.openingTime'
  | 'settings.closingTime'
  | 'settings.avgDuration'
  | 'settings.preferences'
  | 'settings.notifications'
  | 'settings.emailTemplates'
  | 'settings.servicesCatalog'
  | 'settings.ai'
  | 'settings.security'
  | 'settings.save'
  | 'settings.saved'
  | 'settings.logout'
  | 'settings.logoutDesc'
  | 'settings.deleteAccount'
  | 'settings.deleteAccountDesc'
  | 'settings.quickAiPlaceholder'
  | 'settings.aiActive'
  | 'settings.aiPaused'
  | 'clientProfile.sectionTitle'
  | 'clientProfile.personalInfo'
  | 'clientProfile.personalInfoSub'
  | 'clientProfile.photoLabel'
  | 'clientProfile.fullName'
  | 'clientProfile.personalEmail'
  | 'clientProfile.companyEmail'
  | 'clientProfile.phone'
  | 'clientProfile.country'
  | 'clientProfile.city'
  | 'clientProfile.profession'
  | 'clientProfile.saveBtn'
  | 'clientProfile.createBtn'
  | 'clientProfile.goToBooking'
  | 'clientProfile.alreadyClient'
  | 'clientHome.sectionTitle'
  | 'clientHome.heading'
  | 'clientHome.step1'
  | 'clientHome.step2'
  | 'clientHome.step3'
  | 'clientHome.step4'
  | 'clientHome.searchPlaceholder'
  | 'clientHome.serviceLabel'
  | 'clientHome.staffLabel'
  | 'clientHome.priorityLabel'
  | 'clientHome.reasonLabel'
  | 'clientHome.reasonPlaceholder'
  | 'clientHome.dateLabel'
  | 'clientHome.timeLabel'
  | 'clientHome.confirmBtn'
  | 'clientHome.googleAndBookBtn'
  | 'clientHome.offlineNotice'
  | 'clientHome.noSlotDay'
  | 'clientHome.closedDay'
  | 'dashboard.sectionTitle'
  | 'dashboard.newRequest'
  | 'dashboard.todayApts'
  | 'dashboard.pendingApts'
  | 'dashboard.freeSlots'
  | 'dashboard.registeredApts'
  | 'dashboard.incomingRequests'
  | 'dashboard.filterAll'
  | 'dashboard.filterPending'
  | 'dashboard.filterProposed'
  | 'dashboard.filterConfirmed'
  | 'dashboard.filterCompleted'
  | 'dashboard.accept'
  | 'dashboard.decline'
  | 'dashboard.complete'
  | 'dashboard.edit'
  | 'dashboard.delete'
  | 'dashboard.proposeSlot'
  | 'dashboard.open'
  | 'catalog.title'
  | 'catalog.subtitle'
  | 'catalog.services'
  | 'catalog.staff'
  | 'catalog.addService'
  | 'catalog.addStaff'
  | 'catalog.autoCurrencyHint'
  | 'calendar.title'
  | 'calendar.workdaysBtn'
  | 'calendar.exportIcal'
  | 'calendar.addBlock'
  | 'calendar.offlineNotice'
  | 'analytics.title'
  | 'analytics.subtitle'
  | 'analytics.exportCsv'
  | 'analytics.monthlyPdf'
  | 'messages.title'
  | 'messages.conversations'
  | 'messages.searchPlaceholder'
  | 'messages.send'
  | 'messages.writePlaceholder'
  | 'common.flexibleTime'
  | 'common.save'
  | 'common.cancel'
  | 'common.confirm'
  | 'assistant.chipUrgencyLabel'
  | 'assistant.chipUrgencyPrompt'
  | 'assistant.chipReasonLabel'
  | 'assistant.chipReasonPrompt'
  | 'assistant.chipSlotsLabel'
  | 'assistant.chipSlotsPrompt'
  | 'assistant.chipCancelLabel'
  | 'assistant.chipCancelPrompt'
  | 'assistant.voiceMode'
  | 'assistant.voiceAutoOnHint'
  | 'assistant.voiceAutoOffHint'
  | 'assistant.voiceSelectAria'
  | 'assistant.voiceLabelTpl'
  | 'assistant.heroLine1'
  | 'assistant.heroLine2'
  | 'assistant.reminder30mLabel'
  | 'assistant.reminderNotified'
  | 'assistant.reminderActive'
  | 'assistant.reminderActivate'
  | 'assistant.voiceTag'
  | 'assistant.audioLoading'
  | 'assistant.audioStop'
  | 'assistant.audioListen'
  | 'assistant.structuredReason'
  | 'assistant.priorityLabel'
  | 'assistant.chooseStructure'
  | 'assistant.mapsDirections'
  | 'assistant.reminderScheduled'
  | 'assistant.reminderDisabled'
  | 'assistant.openMessaging'
  | 'assistant.requestReady'
  | 'assistant.prefillRequest'
  | 'assistant.transcribing'
  | 'assistant.thinking'
  | 'assistant.recordingNow'
  | 'assistant.sendAudio'
  | 'assistant.inputPlaceholder'
  | 'assistant.newRequestOnBook'
  | 'assistant.micActive'
  | 'assistant.audioLabel'
  | 'assistant.micReleaseTitle'
  | 'assistant.micBlocked'
  | 'assistant.micStartError'
  | 'assistant.micRecordError'
  | 'assistant.audioTooShort'
  | 'assistant.transcribeError'
  | 'assistant.assistantError'
  | 'assistant.ttsError'
  | 'assistant.noReplyError'
  | 'assistant.reminderSaveError'
  | 'assistant.reminderActivatedReply'
  | 'assistant.reminderDeactivatedReply'
  | 'assistant.defaultReadyReason'
  | 'messages.upToDate'
  | 'messages.unreadCount'
  | 'messages.authTitle'
  | 'messages.authDetail'
  | 'messages.emptyTitle'
  | 'messages.emptyDetail'
  | 'messages.unreadBadge'
  | 'messages.deleteAllTitle'
  | 'messages.deleteAllConfirm'
  | 'messages.markAllRead'
  | 'messages.newThreadTitle'
  | 'messages.newThreadSub'
  | 'messages.noCompanyAvailable'
  | 'messages.otherLabel'
  | 'messages.selectAppointment'
  | 'messages.reasonPlaceholder'
  | 'messages.startConversation'
  | 'messages.markRead'
  | 'messages.clearThreadConfirm'
  | 'messages.clearThreadBtn'
  | 'messages.threadHidden'
  | 'messages.aiSuggestBtn'
  | 'messages.aiSuggestLoading'
  | 'messages.aiSuggestTitle'
  | 'messages.intentDetected'
  | 'messages.useReply'
  | 'messages.noMessagesYet'
  | 'messages.deleteMsgAria'
  | 'messages.aiBadge'
  | 'messages.meBadge'
  | 'messages.writeCompanyPlaceholder'
  | 'messages.writeClientPlaceholder'
  | 'messages.sendError'
  | 'messages.deleteError'
  | 'messages.clearError'
  | 'messages.aiSuggestError'
  | 'messages.createThreadError'
  | 'messages.defaultGreeting'
  | 'aptDetail.notFound'
  | 'aptDetail.backHome'
  | 'aptDetail.authTitle'
  | 'aptDetail.authDetail'
  | 'aptDetail.casePrefix'
  | 'aptDetail.serviceAndPrice'
  | 'aptDetail.generalService'
  | 'aptDetail.requestedDate'
  | 'aptDetail.requestedTime'
  | 'aptDetail.phone'
  | 'aptDetail.assignedStaff'
  | 'aptDetail.detailedReason'
  | 'aptDetail.proposedSlotBanner'
  | 'aptDetail.locationDesc'
  | 'aptDetail.historyTitle'
  | 'aptDetail.historySubtitle'
  | 'aptDetail.historyEmpty'
  | 'aptDetail.aiRationale'
  | 'aptDetail.recommendedReply'
  | 'aptDetail.acceptSlot'
  | 'aptDetail.confirmApt'
  | 'aptDetail.markCompleted'
  | 'aptDetail.cancelApt'
  | 'aptDetail.addToCalendar'
  | 'aptDetail.openMessaging'
  | 'aptDetail.reminder30mActive'
  | 'aptDetail.reminder30mEnable'
  | 'aptDetail.reminder30mEnabledHint'
  | 'aptDetail.reminder30mDisabledHint'
  | 'aptDetail.reminder30mEmailTitle'
  | 'aptDetail.reminder30mEmailSentAt'
  | 'aptDetail.reminder30mEmailHint'
  | 'aptDetail.decisionError'
  | 'aptDetail.statusPending'
  | 'aptDetail.statusProposed'
  | 'aptDetail.statusConfirmed'
  | 'aptDetail.statusCompleted'
  | 'aptDetail.statusCancelled'
  | 'calendar.weekPrefix'
  | 'calendar.closed'
  | 'calendar.aptShort'
  | 'calendar.freePlural'
  | 'calendar.nonWorkingDay'
  | 'calendar.closedNoSlot'
  | 'calendar.consultantsLabel'
  | 'calendar.workdaysSubtitle'
  | 'calendar.workdaysRealtime'
  | 'calendar.presetMonFri'
  | 'calendar.presetMonSat'
  | 'calendar.preset7d'
  | 'calendar.syncing'
  | 'calendar.realtimeActive'
  | 'calendar.editWorkdays'
  | 'calendar.outOfRangeNotice'
  | 'calendar.staffLabel'
  | 'calendar.toAssign'
  | 'calendar.inProgress'
  | 'calendar.until'
  | 'calendar.unavailable'
  | 'calendar.organized'
  | 'calendar.releaseBtn'
  | 'calendar.free'
  | 'calendar.availShort'
  | 'calendar.organizeOrBlock'
  | 'calendar.authTitle'
  | 'calendar.authDetail'
  | 'calendar.noCompanyTitle'
  | 'calendar.noCompanyDetail'
  | 'calendar.addModalBadge'
  | 'calendar.addModalTitle'
  | 'calendar.addModalSub'
  | 'calendar.targetDateLabel'
  | 'calendar.startLabel'
  | 'calendar.endLabel'
  | 'calendar.labelField'
  | 'calendar.labelPlaceholder'
  | 'calendar.saveSlotBtn'
  | 'calendar.slotRangeError'
  | 'calendar.slotSaveError'
  | 'calendar.acceptError'
  | 'calendar.exportTitle'
  | 'calendar.exportSub'
  | 'calendar.exportNoData'
  | 'calendar.exportCountNote'
  | 'calendar.downloadIcs'
  | 'calendar.openIcal'
  | 'analytics.authTitle'
  | 'analytics.authDetail'
  | 'analytics.noCompanyTitle'
  | 'analytics.noCompanyDetail'
  | 'analytics.totalVolume'
  | 'analytics.aptUnit'
  | 'analytics.confirmedCompletedSub'
  | 'analytics.conversionRate'
  | 'analytics.netOfCancelled'
  | 'analytics.forecastRevenue'
  | 'analytics.confirmedPrefix'
  | 'analytics.emergenciesPriority'
  | 'analytics.ofTotal'
  | 'analytics.monthlySummary'
  | 'analytics.conversionFunnelSub'
  | 'analytics.downloadPdf'
  | 'analytics.grossConversion'
  | 'analytics.netConversion'
  | 'analytics.cancelRate'
  | 'analytics.confirmedRevenueSub'
  | 'analytics.forecastPrefix'
  | 'analytics.urgencyBreakdownTitle'
  | 'analytics.aiQualificationSub'
  | 'analytics.aiQualifiedCases'
  | 'analytics.servicePerformanceTitle'
  | 'analytics.tableService'
  | 'analytics.tableRequests'
  | 'analytics.tableConfirmed'
  | 'analytics.tableRate'
  | 'analytics.tableRevenue'
  | 'analytics.noDataForMonth'
  | 'analytics.close'
  | 'analytics.emptyMonthNotice'
  | 'catalog.authTitle'
  | 'catalog.authDetail'
  | 'catalog.noCompanyTitle'
  | 'catalog.noCompanyDetail'
  | 'catalog.servicesSubtitle'
  | 'catalog.serviceNamePh'
  | 'catalog.categoryPh'
  | 'catalog.durationPh'
  | 'catalog.pricePh'
  | 'catalog.noServices'
  | 'catalog.active'
  | 'catalog.inactive'
  | 'catalog.staffSubtitle'
  | 'catalog.fullNamePh'
  | 'catalog.rolePh'
  | 'catalog.specialtyPh'
  | 'catalog.noStaff'
  | 'catalog.staffActive'
  | 'catalog.staffAbsent'
  | 'catalog.saveError'
  | 'dashboard.authTitle'
  | 'dashboard.authDetail'
  | 'dashboard.createFirstTitle'
  | 'dashboard.createFirstDesc'
  | 'dashboard.createMyCompany'
  | 'dashboard.realtimeAlertsCount'
  | 'dashboard.newRequestReceived'
  | 'dashboard.cleanFinished'
  | 'dashboard.deleting'
  | 'dashboard.deleteCount'
  | 'dashboard.noAptsTitle'
  | 'dashboard.noAptsDetail'
  | 'dashboard.newBadge'
  | 'dashboard.todayPrefix'
  | 'dashboard.analyzeAiTitle'
  | 'dashboard.deleteAptAria'
  | 'dashboard.allHandled'
  | 'dashboard.proposeBtn'
  | 'dashboard.dismissNotifAria'
  | 'dashboard.companyLogoLabel'
  | 'dashboard.companyLogoHint'
  | 'dashboard.createCompanySubmit'
  | 'dashboard.createCompanyError'
  | 'dashboard.analyzeError'
  | 'dashboard.decisionError'
  | 'dashboard.deleteError'
  | 'dashboard.cleanError'
  | 'dashboard.pageTitle'
  | 'dashboard.pageTitleAlert'
  | 'settings.authTitle'
  | 'settings.authDetail'
  | 'settings.noCompanyTitle'
  | 'settings.noCompanyDetail'
  | 'settings.syncDaysError'
  | 'settings.saveProfileError'
  | 'settings.savePrefsError'
  | 'settings.syncUpdateError'
  | 'settings.autoEmail30mTitle'
  | 'settings.autoEmail30mDesc'
  | 'settings.reminder24h'
  | 'settings.reminder2h'
  | 'settings.followUpMsg'
  | 'settings.manageEmailTemplates'
  | 'settings.remindersSaved'
  | 'settings.saveReminders'
  | 'settings.soundPushTitle'
  | 'settings.soundPushDesc'
  | 'settings.soundOn'
  | 'settings.soundOff'
  | 'settings.enablePush'
  | 'settings.pushActive'
  | 'settings.pushPaused'
  | 'settings.pushBlocked'
  | 'settings.testSoundPush'
  | 'settings.volumeLabel'
  | 'settings.escalateUrgent'
  | 'settings.urgentOnlyPush'
  | 'settings.pushUnsupportedMsg'
  | 'settings.pushEnabledMsg'
  | 'settings.pushDeniedMsg'
  | 'settings.pushTestSentMsg'
  | 'settings.pushTestBlockedMsg'
  | 'settings.pushTestSoundMsg'
  | 'settings.pushTestMutedMsg'
  | 'settings.bufferMinutes'
  | 'settings.customInstructions'
  | 'settings.instructionsPh'
  | 'settings.calendarIcsSync'
  | 'settings.statusPrefix'
  | 'settings.connected'
  | 'settings.notConnected'
  | 'settings.enable'
  | 'settings.disable'
  | 'settings.deleteAccountErr'
  | 'clientHome.authTitle'
  | 'clientHome.authDetail'
  | 'clientHome.bookedToast'
  | 'clientHome.viewTracking'
  | 'clientHome.noMatchingCompany'
  | 'clientHome.aiAutoOption'
  | 'clientHome.availCount'
  | 'clientHome.selectCompanyErr'
  | 'clientHome.selectValidTimeErr'
  | 'clientHome.explainNeedErr'
  | 'clientHome.closedDayErr'
  | 'clientHome.slotFullErr'
  | 'clientHome.bookingError'
  | 'clientHome.defaultProfession'
  | 'clientProfile.professionPh'
  | 'clientProfile.saveError'
  | 'clientProfile.deleteError'
  | 'home.sessionChecking'
  | 'home.privacyPolicy'
  | 'home.termsOfUse'
  | 'home.understood'
  | 'home.legalPrivacyP1'
  | 'home.legalPrivacyP2'
  | 'home.legalPrivacyP3'
  | 'home.legalTermsP1'
  | 'home.legalTermsP2'
  | 'home.legalTermsP3'
  | 'home.termsAcceptPrefix'
  | 'home.termsAnd'
  | 'home.fillCompanyErr'
  | 'home.fillNameErr'
  | 'home.emailRequiredErr'
  | 'home.passwordLengthErr'
  | 'home.providerCancelErr'
  | 'home.noAccountFoundErr'
  | 'home.authErr'
  | 'home.emailGuideTitle'
  | 'home.emailGuideIntro'
  | 'home.emailGuideStep1'
  | 'home.emailGuideStep2'
  | 'home.emailGuideStep3'
  | 'home.emailGuideStep4'
  | 'home.fbGuideTitle'
  | 'home.fbGuideIntro'
  | 'home.fbGuideStep1'
  | 'home.fbGuideStep2'
  | 'home.fbGuideStep3'
  | 'home.fbGuideStep4'
  | 'modals.agreedSlot'
  | 'modals.alternative'
  | 'modals.editSlotTitle'
  | 'modals.proposeSlotTitle'
  | 'modals.forClient'
  | 'modals.agreedDate'
  | 'modals.proposedDate'
  | 'modals.agreedTime'
  | 'modals.proposedTime'
  | 'modals.assignedStaff'
  | 'modals.unassigned'
  | 'modals.saveSlotBtn'
  | 'modals.sendProposalBtn'
  | 'modals.acceptBlockBtn'
  | 'modals.proposalError'
  | 'modals.newRequestBadge'
  | 'modals.aiBanner'
  | 'modals.desiredService'
  | 'modals.aiIdentifyOpt'
  | 'modals.desiredStaff'
  | 'modals.anyStaff'
  | 'modals.clientNamePh'
  | 'modals.reasonLabel'
  | 'modals.reasonPh'
  | 'modals.analyzingAi'
  | 'modals.analyzeMyRequest'
  | 'modals.savingFirestore'
  | 'modals.sendMyRequest'
  | 'modals.noCompanyErr'
  | 'modals.enterReasonErr'
  | 'modals.analyzeErr'
  | 'modals.submitErr'
  | 'modals.aiPanelTitle'
  | 'modals.confidenceLabel'
  | 'modals.priorityLabel'
  | 'modals.estDurationLabel'
  | 'modals.staffLabel'
  | 'modals.recommendedSlotLabel'
  | 'modals.prepLabel'
  | 'modals.suggestedReplyLabel'
  | 'modals.copied'
  | 'modals.copy'
  | 'modals.saveProposalBtn'
  | 'modals.saveProposalHint'
  | 'modals.minutesUnit'
  | 'avail.title'
  | 'avail.historyForDate'
  | 'avail.capacity'
  | 'avail.staffShort'
  | 'avail.dayLoad'
  | 'avail.history'
  | 'avail.aptsShort'
  | 'avail.historySplit'
  | 'avail.morningAfternoon'
  | 'avail.peaks'
  | 'avail.quietHours'
  | 'avail.insufficient'
  | 'avail.analyzing'
  | 'avail.suggestOptimal'
  | 'avail.aiSummary'
  | 'avail.estOccupancy'
  | 'avail.recommendedSlotsTitle'
  | 'avail.suggestedStaff'
  | 'avail.openToClients'
  | 'avail.publishToClients'
  | 'avail.proposeTo'
  | 'avail.errorFallback'
  | 'emailTpl.badge'
  | 'emailTpl.title'
  | 'emailTpl.subtitle'
  | 'emailTpl.tab30m'
  | 'emailTpl.tabConfirm'
  | 'emailTpl.tabSlot'
  | 'emailTpl.tabCancel'
  | 'emailTpl.resetDefault'
  | 'emailTpl.addTemplate'
  | 'emailTpl.editTitle'
  | 'emailTpl.newTitle'
  | 'emailTpl.customBadge'
  | 'emailTpl.nameLabel'
  | 'emailTpl.namePh'
  | 'emailTpl.eventLabel'
  | 'emailTpl.subjectLabel'
  | 'emailTpl.subjectPh'
  | 'emailTpl.insertVar'
  | 'emailTpl.bodyLabel'
  | 'emailTpl.bodyPh'
  | 'emailTpl.livePreview'
  | 'emailTpl.previewSubject'
  | 'emailTpl.previewBody'
  | 'emailTpl.emptySub'
  | 'emailTpl.cancelEdit'
  | 'emailTpl.saving'
  | 'emailTpl.saveTemplate'
  | 'emailTpl.existingTemplates'
  | 'emailTpl.noneFound'
  | 'emailTpl.defaultTag'
  | 'emailTpl.copyBtn'
  | 'emailTpl.editBtn'
  | 'emailTpl.deleteBtn'
  | 'emailTpl.confirmDeleteBtn'
  | 'emailTpl.cancelDeleteBtn'
  | 'emailTpl.savedSuccess'
  | 'emailTpl.deletedSuccess'
  | 'emailTpl.resetSuccess'
  | 'emailTpl.saveErr'
  | 'emailTpl.deleteErr'
  | 'emailTpl.resetErr'
  | 'companyMap.selectCompany'
  | 'companyMap.awaitingGeo'
  | 'companyMap.loadingMap'
  | 'companyMap.yourLocation'
  | 'companyMap.gpsUnavailable'
  | 'companyMap.landmarksFallback'
  | 'pwa.installBtn'
  | 'pwa.installIosBtn'
  | 'pwa.installTooltip'
  | 'pwa.iosGuideTitle'
  | 'pwa.iosStep1'
  | 'pwa.iosStep2'
  | 'pwa.offlineBanner';

const TRANSLATIONS: Record<AppLanguage, Record<TranslationKey, string>> = {
  fr: {
    'nav.home': 'Accueil',
    'nav.calendar': 'Calendrier',
    'nav.messages': 'Messages',
    'nav.analytics': 'Planning financier',
    'nav.settings': 'Paramètres',
    'nav.catalog': 'Catalogue & Équipe',
    'nav.book': 'Planifier',
    'nav.assistant': 'Evlan · Assistant IA',
    'nav.profile': 'Mon profil',
    'nav.clientSpace': 'Espace Client',
    'nav.companySpace': 'Espace Entreprise',
    'nav.dataBi': 'Data & BI',
    'header.login': 'Connexion',
    'header.connect': 'Connectez-vous',
    'header.logout': 'Déconnexion',
    'header.onlineActive': 'En ligne · Actif',
    'header.offlineCache': 'Hors ligne · Cache local',
    'header.recentActivity': 'Activité récente',
    'header.clearAll': 'Tout supprimer',
    'header.noNotifications': 'Aucune notification récente.',
    'header.deleteNotification': 'Supprimer cette notification',
    'header.close': 'Fermer',
    'header.back': 'Retour',
    'welcome.title': 'Bienvenue',
    'welcome.subtitle':
      'Planifiez vos rendez-vous en toute simplicité avec des établissements vérifiés partout dans le monde ou pilotez votre agenda professionnel en temps réel.',
    'welcome.login': 'Se connecter',
    'welcome.register': 'S’inscrire',
    'login.title': 'Connexion',
    'login.subtitle':
      'Accédez directement à votre compte Entreprise ou Personne physique avec votre compte Facebook ou votre compte Google.',
    'login.facebook': 'Se connecter avec Facebook',
    'login.google': 'Se connecter avec Google',
    'login.or': 'OU',
    'login.noAccount': 'Pas encore de compte ?',
    'login.exploreGuest': 'Explorer l’annuaire en tant qu’invité',
    'prefs.title': 'Langue, Thème & International',
    'prefs.subtitle':
      'Personnalisez la langue de l’interface, le thème d’affichage et les préférences internationales.',
    'prefs.languageLabel': 'Langue de l’application',
    'prefs.themeLabel': 'Thème d’affichage',
    'prefs.themeLight': 'Clair',
    'prefs.themeDark': 'Sombre',
    'prefs.themeSystem': 'Système',
    'prefs.internationalTitle': 'Utilisation internationale',
    'prefs.internationalSubtitle':
      'Le choix du pays règle automatiquement l’indicatif téléphonique et la devise associée.',
    'prefs.countryLabel': 'Pays / Région par défaut',
    'prefs.currencyLabel': 'Devise internationale (auto selon le pays)',
    'prefs.currencyAutoBadge': 'Réglée automatiquement selon le pays',
    'prefs.gpsTitle': 'Autorisation GPS & Localisation',
    'prefs.gpsSubtitle':
      'Permet de trier les établissements autour de vous et de calculer l’itinéraire réel.',
    'prefs.gpsGranted': 'GPS autorisé',
    'prefs.gpsPrompt': 'Autorisation GPS requise',
    'prefs.gpsDenied': 'GPS bloqué par le navigateur',
    'prefs.gpsUnsupported': 'GPS indisponible',
    'prefs.gpsUnknown': 'Statut GPS en attente',
    'prefs.gpsRequestBtn': 'Autoriser la localisation GPS',
    'prefs.gpsRefreshBtn': 'Actualiser ma position GPS',
    'prefs.gpsLocating': 'Localisation en cours…',
    'prefs.gpsDeniedHelp':
      'La permission GPS est bloquée dans votre navigateur. Autorisez la localisation dans les réglages du site puis réessayez.',
    'prefs.gpsTimeout':
      'Délai de localisation GPS dépassé. Vérifiez que le GPS/Wi-Fi est activé puis réessayez.',
    'prefs.gpsUnavailable':
      'Signal GPS temporairement indisponible. Vous pouvez réessayer ou saisir votre adresse.',
    'prefs.saved': 'Préférences enregistrées',
    'phone.codeLabel': 'Indicatif',
    'phone.numberPlaceholder': 'Numéro de téléphone',
    'gps.bannerTitle': 'Localisation GPS',
    'gps.bannerPromptDetail':
      'Activez l’autorisation GPS pour découvrir les établissements les plus proches de vous partout dans le monde.',
    'gps.bannerDeniedDetail':
      'L’accès GPS est bloqué. Autorisez-le dans votre navigateur pour activer le tri par distance.',
    'gps.bannerAllowBtn': 'Activer le GPS',
    'gps.bannerDismissBtn': 'Plus tard',
    'gps.nearMe': 'Autour de moi (GPS)',
    'gps.nearMeActive': 'Tri GPS actif',
    'gps.companyLocationSection': 'Localisation & Géolocalisation',
    'gps.viewOnMaps': 'Voir sur Maps',
    'gps.directions': 'Itinéraire',
    'gps.copyGps': 'GPS',
    'gps.copied': 'Copié',
    'gps.aiLandmarks': 'Infos accès & environs (Google Maps IA)',
    'gps.refreshLandmarks': 'Actualiser les repères d’accès (Google Maps)',
    'gps.useCurrentGps': 'Utiliser ma position GPS',
    'gps.locateAddress': 'Localiser l’adresse sur la carte',
    'gps.countryField': 'Pays',
    'gps.localityField': 'Localité / Ville',
    'gps.addressField': 'Adresse précise / Quartier',
    'gps.pickerTitle': 'Localité, Pays & Géolocalisation',
    'gps.pickerSubtitle':
      'Renseignés lors de la création et visibles par vos clients pour l’itinéraire.',
    'gps.pickerHint': 'Cliquez ou déplacez le repère pour ajuster la géolocalisation',
    'home.step3Title': 'Créez votre compte sur RDV pro',
    'home.step3Subtitle':
      'Choisissez si vous souhaitez accéder en tant qu’entreprise ou en tant que personne physique.',
    'home.companyBadge': 'ENTREPRISE',
    'home.companyDesc': 'Pour les sociétés, organisations, cliniques et professionnels indépendants.',
    'home.createCompanyBtn': 'CRÉER UN COMPTE ENTREPRISE',
    'home.clientBadge': 'PERSONNE PHYSIQUE',
    'home.clientDesc': 'Pour les particuliers gérant leurs rendez-vous et informations personnelles.',
    'home.createClientBtn': 'CRÉER UN COMPTE PERSONNE',
    'home.alreadyRegistered': 'Déjà inscrit sur RDV Pro ?',
    'home.backToChoice': 'Choix du profil',
    'home.newCompanyTitle': 'Configurez votre établissement',
    'home.newCompanySub': 'Renseignez les informations de votre entreprise, son indicatif, son pays et sa géolocalisation.',
    'home.newClientTitle': 'Renseignez votre profil personnel',
    'home.newClientSub': 'Complétez vos coordonnées, pays et numéro avec indicatif pour réserver en un clic.',
    'home.structureName': 'Nom de la structure',
    'home.sector': 'Secteur d’activité',
    'home.publicPhone': 'Téléphone public',
    'home.companyEmail': 'E-mail de l’entreprise',
    'home.passwordLabel': 'Mot de passe (pour création par e-mail)',
    'home.passwordPlaceholder': 'Au moins 6 caractères',
    'home.createCompanyEmailBtn': 'Créer mon compte Entreprise avec E-mail',
    'home.finishWithFacebook': 'Finaliser et lier avec Facebook',
    'home.finishWithGoogle': 'Finaliser et lier avec Google',
    'home.createClientEmailBtn': 'Créer mon compte Personne avec E-mail',
    'home.saveClientAuthBtn': 'Enregistrer et accéder à mon espace Client',
    'home.saveCompanyAuthBtn': 'Créer et accéder à mon espace Entreprise',
    'settings.title': 'Paramètres',
    'settings.account': 'Compte Entreprise',
    'settings.editProfileTab': 'Modifier Profil',
    'settings.openingHoursTab': 'Horaires d’Ouverture',
    'settings.openingTime': 'Ouverture',
    'settings.closingTime': 'Fermeture',
    'settings.avgDuration': 'Durée moyenne (min)',
    'settings.preferences': 'Langue, Thème & International',
    'settings.notifications': 'Notifications',
    'settings.emailTemplates': 'Modèles d’e-mails personnalisés',
    'settings.servicesCatalog': 'Services & Catalogue',
    'settings.ai': 'Gestion IA',
    'settings.security': 'Sécurité & Data',
    'settings.save': 'Enregistrer',
    'settings.saved': 'Profil enregistré dans Firestore',
    'settings.logout': 'Se déconnecter',
    'settings.logoutDesc': 'Ferme votre session actuelle pour changer d’entreprise ou de compte.',
    'settings.deleteAccount': 'Supprimer le compte définitivement',
    'settings.deleteAccountDesc': 'Efface définitivement votre compte, vos données et votre accès de la plateforme RDV Pro.',
    'settings.quickAiPlaceholder': 'Ajouter une consigne rapide pour Evlan…',
    'settings.aiActive': 'IA Active',
    'settings.aiPaused': 'IA En pause',
    'clientProfile.sectionTitle': 'Mon profil client',
    'clientProfile.personalInfo': 'Informations personnelles',
    'clientProfile.personalInfoSub':
      'Synchronisées automatiquement avec vos prises de rendez-vous.',
    'clientProfile.photoLabel': 'Votre photo de profil',
    'clientProfile.fullName': 'Nom Complet',
    'clientProfile.personalEmail': 'Adresse E-mail personnelle',
    'clientProfile.companyEmail': 'Adresse E-mail d’entreprise (optionnel)',
    'clientProfile.phone': 'Numéro de Téléphone',
    'clientProfile.country': 'Pays',
    'clientProfile.city': 'Ville',
    'clientProfile.profession': 'Profession / Activité',
    'clientProfile.saveBtn': 'Enregistrer & Accéder aux Services',
    'clientProfile.createBtn': 'Créer mon Compte & Accéder aux Services',
    'clientProfile.goToBooking': 'Aller directement à la Planification de Rendez-vous',
    'clientProfile.alreadyClient': 'Déjà un client ? Connectez-vous ici',
    'clientHome.sectionTitle': 'Interface Client',
    'clientHome.heading': 'Planification de votre Rendez-vous',
    'clientHome.step1': '01. Choisir l’Entreprise/Structure',
    'clientHome.step2': '02. Détails du Rendez-vous',
    'clientHome.step3': '03. Date & Créneau',
    'clientHome.step4': '04. Géolocalisation',
    'clientHome.searchPlaceholder': 'Rechercher par nom, secteur, localité, pays ou adresse…',
    'clientHome.serviceLabel': 'Prestation (catalogue)',
    'clientHome.staffLabel': 'Consultant / Intervenant',
    'clientHome.priorityLabel': 'Niveau de priorité',
    'clientHome.reasonLabel': 'Nature du RDV',
    'clientHome.reasonPlaceholder': 'Description brève du besoin…',
    'clientHome.dateLabel': 'Date',
    'clientHome.timeLabel': 'Heure',
    'clientHome.confirmBtn': 'Confirmer et Planifier le Rendez-vous',
    'clientHome.googleAndBookBtn': 'Connexion Google & Planifier',
    'clientHome.offlineNotice':
      'Connexion internet perdue — planning et créneaux consultables depuis le cache local',
    'clientHome.noSlotDay': 'Aucun créneau libre ce jour',
    'clientHome.closedDay': 'Fermé ce jour — aucun créneau',
    'dashboard.sectionTitle': 'Tableau de Bord - Entreprise',
    'dashboard.newRequest': 'Nouveau RDV',
    'dashboard.todayApts': 'RDV aujourd’hui',
    'dashboard.pendingApts': 'En attente',
    'dashboard.freeSlots': 'Plages libres',
    'dashboard.registeredApts': 'Rendez-vous enregistrés',
    'dashboard.incomingRequests': 'Demandes de RDV',
    'dashboard.filterAll': 'Tous',
    'dashboard.filterPending': 'En attente',
    'dashboard.filterProposed': 'Proposés',
    'dashboard.filterConfirmed': 'Confirmés',
    'dashboard.filterCompleted': 'Terminés',
    'dashboard.accept': 'Accepter',
    'dashboard.decline': 'Refuser',
    'dashboard.complete': 'Terminer',
    'dashboard.edit': 'Modifier',
    'dashboard.delete': 'Supprimer',
    'dashboard.proposeSlot': 'Proposer créneau',
    'dashboard.open': 'Ouvrir',
    'catalog.title': 'Catalogue & Équipe',
    'catalog.subtitle': 'Structurez vos prestations et praticiens pour vos rendez-vous.',
    'catalog.services': 'Prestations',
    'catalog.staff': 'Équipe & Intervenants',
    'catalog.addService': 'Ajouter au catalogue',
    'catalog.addStaff': 'Ajouter à l’équipe',
    'catalog.autoCurrencyHint': 'Devise réglée automatiquement selon le pays',
    'calendar.title': 'Calendrier',
    'calendar.workdaysBtn': 'Jours de travail',
    'calendar.exportIcal': 'Exporter (.ics)',
    'calendar.addBlock': 'Bloquer un créneau',
    'calendar.offlineNotice':
      'Hors ligne — planning consultable depuis le cache local',
    'analytics.title': 'Indicateurs & Exploitation',
    'analytics.subtitle': 'Agrégation temps réel, taux de conversion et rapports mensuels PDF.',
    'analytics.exportCsv': 'Exporter CSV',
    'analytics.monthlyPdf': 'Rapport mensuel PDF',
    'messages.title': 'Messagerie',
    'messages.conversations': 'Conversations',
    'messages.searchPlaceholder': 'Filtrer par nom ou motif…',
    'messages.send': 'Envoyer',
    'messages.writePlaceholder': 'Écrire un message…',
    'nav.assistantShort': 'Evlan',
    'layout.textAndAudio': 'Texte & Audio',
    'layout.mainNavAria': 'Navigation principale',
    'layout.sideMenuAria': 'Menu latéral',
    'layout.mobileNavAria': 'Barre de navigation mobile',
    'layout.yourPhoto': 'Votre photo',
    'layout.companyLogo': 'Logo établissement',
    'layout.guest': 'Invité',
    'layout.unreadCount': '{count} non lu(s)',
    'layout.markRead': 'Lu',
    'layout.newRequest': 'Nouvelle demande',
    'layout.openClientSpace': 'Ouvrir l’espace client',
    'layout.openCompanySpace': 'Ouvrir l’espace entreprise',
    'authGate.defaultTitle': 'Connectez-vous pour accéder à vos données Firestore',
    'authGate.defaultDetail': 'Chaque profil, rendez-vous et message est protégé par votre authentification Firebase.',
    'authGate.continueFacebook': 'Continuer avec Facebook',
    'authGate.continueGoogle': 'Continuer avec Google',
    'query.loading': 'Chargement',
    'query.errorTitle': 'Impossible de charger ces informations',
    'query.errorDetail': 'Vérifiez votre connexion puis réessayez.',
    'query.retry': 'Réessayer',
    'query.emptyTitle': 'Aucun élément pour le moment',
    'query.emptyDetail': 'Les données ajoutées apparaîtront ici en temps réel.',
    'imagePicker.change': 'Changer',
    'imagePicker.upload': 'Téléverser',
    'imagePicker.remove': 'Retirer',
    'imagePicker.errorFallback': 'Impossible de charger cette image.',
    'common.flexibleTime': 'Horaire libre',
    'common.save': 'Enregistrer',
    'common.cancel': 'Annuler',
    'common.confirm': 'Confirmer',
    'assistant.chipUrgencyLabel': 'Urgence & qualification',
    'assistant.chipUrgencyPrompt': 'J’ai une douleur aiguë depuis ce matin et j’ai besoin d’un rendez-vous rapide. Quelle structure et quel créneau conseilles-tu ?',
    'assistant.chipReasonLabel': 'Formuler mon motif',
    'assistant.chipReasonPrompt': 'Aide-moi à formuler clairement mon motif de consultation et à estimer son niveau d’urgence.',
    'assistant.chipSlotsLabel': 'Créneaux libres',
    'assistant.chipSlotsPrompt': 'Quels établissements ont des créneaux ouverts aujourd’hui ou demain et quels sont leurs tarifs ?',
    'assistant.chipCancelLabel': 'Rappel 30 min / suivi',
    'assistant.chipCancelPrompt': 'Active un rappel 30 minutes avant mon prochain rendez-vous et donne-moi son statut.',
    'assistant.voiceMode': 'Mode vocal',
    'assistant.voiceAutoOnHint': 'Lecture vocale automatique des réponses activée',
    'assistant.voiceAutoOffHint': 'Activer la lecture vocale automatique des réponses',
    'assistant.voiceSelectAria': 'Choisir la voix d’Evlan',
    'assistant.voiceLabelTpl': 'Voix {voice}',
    'assistant.heroLine1': 'Je suis Evlan,',
    'assistant.heroLine2': 'comment puis-je vous aider ?',
    'assistant.reminder30mLabel': 'Rappel 30 min :',
    'assistant.reminderNotified': 'Notifié',
    'assistant.reminderActive': 'Actif',
    'assistant.reminderActivate': 'Activer',
    'assistant.voiceTag': 'Vocal',
    'assistant.audioLoading': 'Audio…',
    'assistant.audioStop': 'Stop',
    'assistant.audioListen': 'Écouter',
    'assistant.structuredReason': 'Motif structuré',
    'assistant.priorityLabel': 'Priorité :',
    'assistant.chooseStructure': 'Choisir cette structure',
    'assistant.mapsDirections': 'Itinéraire Google Maps',
    'assistant.reminderScheduled': 'Rappel 30 min programmé',
    'assistant.reminderDisabled': 'Rappel 30 min désactivé',
    'assistant.openMessaging': 'Ouvrir Messagerie',
    'assistant.requestReady': 'Demande prête',
    'assistant.prefillRequest': 'Pré-remplir ma demande',
    'assistant.transcribing': 'Transcription de votre message vocal…',
    'assistant.thinking': 'Evlan réfléchit…',
    'assistant.recordingNow': 'Enregistrement vocal en cours…',
    'assistant.sendAudio': 'Envoyer l’audio',
    'assistant.inputPlaceholder': 'Posez une question à Evlan ou parlez au micro…',
    'assistant.newRequestOnBook': 'Nouvelle demande sur Planifier',
    'assistant.micActive': 'Micro actif',
    'assistant.audioLabel': 'Audio',
    'assistant.micReleaseTitle': 'Libérer le microphone (sinon il reste prêt pour vos prochains messages)',
    'assistant.micBlocked': 'Accès au microphone bloqué ou indisponible. Vous pouvez saisir votre question par écrit.',
    'assistant.micStartError': 'Impossible de démarrer l’enregistrement audio.',
    'assistant.micRecordError': 'Erreur lors de l’enregistrement vocal.',
    'assistant.audioTooShort': 'L’enregistrement vocal est trop court. Réessayez en parlant au moins une seconde.',
    'assistant.transcribeError': 'Impossible de transcrire votre message vocal.',
    'assistant.assistantError': 'Evlan n’a pas pu répondre pour le moment. Réessayez dans un instant.',
    'assistant.ttsError': 'Lecture vocale indisponible pour ce message.',
    'assistant.noReplyError': 'Aucune réponse disponible.',
    'assistant.reminderSaveError': 'Impossible de mettre à jour le rappel 30 min.',
    'assistant.reminderActivatedReply': 'Rappel activé : vous serez alerté(e) par notification et e-mail 30 min avant votre rendez-vous chez {company} ({date} à {time}).',
    'assistant.reminderDeactivatedReply': 'Le rappel 30 minutes avant votre rendez-vous chez {company} a été désactivé.',
    'assistant.defaultReadyReason': 'Demande préparée avec Evlan',
    'messages.upToDate': 'À jour',
    'messages.unreadCount': '{count} non lu(s)',
    'messages.authTitle': 'Connectez-vous pour accéder à la messagerie',
    'messages.authDetail': 'Les échanges avec vos clients ou entreprises sont stockés dans Firestore.',
    'messages.emptyTitle': 'Aucune conversation',
    'messages.emptyDetail': 'Les échanges et notifications liés à vos rendez-vous apparaîtront ici.',
    'messages.unreadBadge': '{count} non lu(s)',
    'messages.deleteAllTitle': 'Supprimer toutes les conversations',
    'messages.deleteAllConfirm': 'Confirmer tout ({count})',
    'messages.markAllRead': 'Tout lire',
    'messages.newThreadTitle': 'Nouvelle discussion',
    'messages.newThreadSub': 'Choisissez une entreprise ou sélectionnez « Autre » pour écrire librement.',
    'messages.noCompanyAvailable': 'Aucun établissement disponible',
    'messages.otherLabel': 'Autre (saisie libre / demande directe)',
    'messages.selectAppointment': 'Rendez-vous concerné (optionnel)',
    'messages.reasonPlaceholder': 'Objet ou message de votre discussion (ex. : demande d’information)…',
    'messages.startConversation': 'Démarrer la discussion',
    'messages.markRead': 'Marquer lu',
    'messages.clearThreadConfirm': 'Confirmer la suppression ?',
    'messages.clearThreadBtn': 'Vider la discussion',
    'messages.threadHidden': 'Cette conversation est masquée. Envoyez un message ou créez un fil pour la rouvrir.',
    'messages.aiSuggestBtn': 'Suggérer réponses IA',
    'messages.aiSuggestLoading': 'Génération IA…',
    'messages.aiSuggestTitle': 'Suggestions IA prêtes à envoyer',
    'messages.intentDetected': 'Intention :',
    'messages.useReply': 'Utiliser',
    'messages.noMessagesYet': 'Aucun message envoyé sur ce rendez-vous. Démarrez la conversation ci-dessous.',
    'messages.deleteMsgAria': 'Supprimer ce message',
    'messages.aiBadge': 'IA',
    'messages.meBadge': 'Moi',
    'messages.writeCompanyPlaceholder': 'Répondre au client…',
    'messages.writeClientPlaceholder': 'Écrire un message…',
    'messages.sendError': 'Impossible d’envoyer le message.',
    'messages.deleteError': 'Impossible de supprimer le message.',
    'messages.clearError': 'Impossible de supprimer la conversation.',
    'messages.aiSuggestError': 'Impossible de générer les suggestions de réponses IA.',
    'messages.createThreadError': 'Impossible de démarrer la discussion.',
    'messages.defaultGreeting': 'Bonjour, je souhaite échanger au sujet de mon rendez-vous.',
    'aptDetail.notFound': 'Rendez-vous introuvable ou accès refusé.',
    'aptDetail.backHome': 'Retour accueil',
    'aptDetail.authTitle': 'Connectez-vous pour consulter ce dossier',
    'aptDetail.authDetail': 'Les détails, l’historique et le suivi du rendez-vous sont privés.',
    'aptDetail.casePrefix': 'Dossier ·',
    'aptDetail.serviceAndPrice': 'Prestation & Tarif',
    'aptDetail.generalService': 'Prestation générale',
    'aptDetail.requestedDate': 'Date souhaitée',
    'aptDetail.requestedTime': 'Horaire souhaité',
    'aptDetail.phone': 'Téléphone',
    'aptDetail.assignedStaff': 'Intervenant assigné',
    'aptDetail.detailedReason': 'Motif détaillé',
    'aptDetail.proposedSlotBanner': 'Créneau proposé par l’établissement :',
    'aptDetail.locationDesc': 'Localité, pays, coordonnées GPS et repères Google Maps pour faciliter votre arrivée.',
    'aptDetail.historyTitle': 'Historique du dossier',
    'aptDetail.historySubtitle': 'Suivi des décisions, notifications et actions IA.',
    'aptDetail.historyEmpty': 'Aucun événement journalisé pour le moment.',
    'aptDetail.aiRationale': 'Justification planning',
    'aptDetail.recommendedReply': 'Message recommandé',
    'aptDetail.acceptSlot': 'Accepter le créneau',
    'aptDetail.confirmApt': 'Confirmer le rendez-vous',
    'aptDetail.markCompleted': 'Marquer terminé',
    'aptDetail.cancelApt': 'Annuler le rendez-vous',
    'aptDetail.addToCalendar': 'Ajouter au calendrier (.ics)',
    'aptDetail.openMessaging': 'Ouvrir la messagerie',
    'aptDetail.reminder30mActive': 'Rappel 30 min actif (notifié)',
    'aptDetail.reminder30mEnable': 'Activer le rappel 30 min avant',
    'aptDetail.reminder30mEnabledHint': 'Alerte push & messagerie activée 30 min avant l’heure du rendez-vous.',
    'aptDetail.reminder30mDisabledHint': 'Activez cette option pour recevoir une alerte automatique 30 min avant.',
    'aptDetail.reminder30mEmailTitle': 'E-mail IA automatique 30 min avant',
    'aptDetail.reminder30mEmailSentAt': 'Envoyé le',
    'aptDetail.reminder30mEmailHint': 'L’e-mail sera envoyé automatiquement au client 30 min avant le début du RDV (selon les paramètres entreprise).',
    'aptDetail.decisionError': 'Mise à jour impossible.',
    'aptDetail.statusPending': 'Demande en cours d’examen',
    'aptDetail.statusProposed': 'Un nouveau créneau vous a été proposé',
    'aptDetail.statusConfirmed': 'Rendez-vous confirmé',
    'aptDetail.statusCompleted': 'Rendez-vous terminé',
    'aptDetail.statusCancelled': 'Rendez-vous annulé',
    'calendar.weekPrefix': 'S',
    'calendar.closed': 'Fermé',
    'calendar.aptShort': 'RDV',
    'calendar.freePlural': 'libre(s)',
    'calendar.nonWorkingDay': 'Jour non travaillé',
    'calendar.closedNoSlot': 'Fermé · Aucun créneau',
    'calendar.consultantsLabel': 'Consultants :',
    'calendar.workdaysSubtitle': 'Modifier librement les jours d’ouverture · Synchronisé en temps réel',
    'calendar.workdaysRealtime': 'Chaque modification met à jour immédiatement le calendrier et la prise de rendez-vous client.',
    'calendar.presetMonFri': 'Lun–Ven',
    'calendar.presetMonSat': 'Lun–Sam',
    'calendar.preset7d': '7j/7',
    'calendar.syncing': 'Synchronisation…',
    'calendar.realtimeActive': 'Temps réel',
    'calendar.editWorkdays': 'Modifier les jours de travail',
    'calendar.outOfRangeNotice': 'Rendez-vous hors plage standard ({open} – {close}) :',
    'calendar.staffLabel': 'Intervenant :',
    'calendar.toAssign': 'Consultant à assigner',
    'calendar.inProgress': 'En cours :',
    'calendar.until': 'jusqu’à',
    'calendar.unavailable': 'Indisponible',
    'calendar.organized': 'Organisé',
    'calendar.releaseBtn': 'Libérer',
    'calendar.free': 'Libre',
    'calendar.availShort': 'dispo',
    'calendar.organizeOrBlock': 'Organiser / Bloquer',
    'calendar.authTitle': 'Connectez-vous pour gérer votre calendrier',
    'calendar.authDetail': 'Les disponibilités et blocs horaires sont stockés dans Firestore.',
    'calendar.noCompanyTitle': 'Aucun établissement sélectionné',
    'calendar.noCompanyDetail': 'Créez un établissement depuis le tableau de bord entreprise.',
    'calendar.addModalBadge': 'ORGANISATION CALENDRIER',
    'calendar.addModalTitle': 'Organiser ou bloquer un créneau',
    'calendar.addModalSub': 'Bloquez un créneau précis ou indiquez une pause / indisponibilité.',
    'calendar.targetDateLabel': 'Date ciblée',
    'calendar.startLabel': 'Début',
    'calendar.endLabel': 'Fin',
    'calendar.labelField': 'Libellé du créneau',
    'calendar.labelPlaceholder': 'Ex. : Pause déjeuner, Réunion interne, Créneau prioritaire…',
    'calendar.saveSlotBtn': 'Enregistrer ce créneau',
    'calendar.slotRangeError': 'L’heure de fin doit être postérieure à l’heure de début.',
    'calendar.slotSaveError': 'Enregistrement du créneau impossible.',
    'calendar.acceptError': 'Impossible de confirmer ce rendez-vous.',
    'calendar.exportTitle': 'Synchronisation & Export iCal',
    'calendar.exportSub': 'Importez votre planning dans Google Calendar ou Outlook.',
    'calendar.exportNoData': 'Aucun rendez-vous actif à exporter pour le moment.',
    'calendar.exportCountNote': '{count} rendez-vous actifs prêts à être importés dans votre calendrier externe.',
    'calendar.downloadIcs': 'Télécharger le fichier .ics',
    'calendar.openIcal': 'Ouvrir dans Google Calendar / iCal',
    'analytics.authTitle': 'Connectez-vous pour accéder aux indicateurs BI',
    'analytics.authDetail': 'Vos données de conversion et rapports mensuels sont synchronisés en temps réel.',
    'analytics.noCompanyTitle': 'Aucun établissement actif',
    'analytics.noCompanyDetail': 'Créez un établissement pour visualiser les statistiques.',
    'analytics.totalVolume': 'Volume total RDV',
    'analytics.aptUnit': 'RDV',
    'analytics.confirmedCompletedSub': '{count} confirmés / terminés',
    'analytics.conversionRate': 'Taux de conversion',
    'analytics.netOfCancelled': 'Net hors annul. : {pct} %',
    'analytics.forecastRevenue': 'Revenu prévisionnel',
    'analytics.confirmedPrefix': 'Confirmé : {amount}',
    'analytics.emergenciesPriority': 'Urgences / Prioritaires',
    'analytics.ofTotal': '{pct} % du total',
    'analytics.monthlySummary': 'Synthèse mensuelle — {month}',
    'analytics.conversionFunnelSub': 'Taux de conversion, annulations et CA détaillé sur la période.',
    'analytics.downloadPdf': 'Télécharger le PDF',
    'analytics.grossConversion': 'Conversion brute (confirmés / demandes)',
    'analytics.netConversion': 'Conversion nette (hors annulations)',
    'analytics.cancelRate': 'Taux d’annulation',
    'analytics.confirmedRevenueSub': 'CA confirmé sur {month}',
    'analytics.forecastPrefix': 'Prévisionnel : {amount}',
    'analytics.urgencyBreakdownTitle': 'Répartition par niveau d’urgence',
    'analytics.aiQualificationSub': 'Qualification automatique IA des demandes du mois.',
    'analytics.aiQualifiedCases': '{count} / {total} dossiers qualifiés par Gemini AI',
    'analytics.servicePerformanceTitle': 'Performance par prestation ({month})',
    'analytics.tableService': 'Prestation',
    'analytics.tableRequests': 'Demandes',
    'analytics.tableConfirmed': 'Confirmés',
    'analytics.tableRate': 'Taux',
    'analytics.tableRevenue': 'CA prévisionnel',
    'analytics.noDataForMonth': 'Aucune donnée sur cette période.',
    'analytics.close': 'Fermer',
    'analytics.emptyMonthNotice': 'Aucun rendez-vous enregistré sur le mois {month}. Les rendez-vous créés sur cette période apparaîtront ici en temps réel.',
    'catalog.authTitle': 'Connectez-vous pour gérer votre catalogue',
    'catalog.authDetail': 'Les prestations, tarifs et membres d’équipe sont stockés dans Firestore.',
    'catalog.noCompanyTitle': 'Aucun établissement sélectionné',
    'catalog.noCompanyDetail': 'Créez un établissement depuis le tableau de bord entreprise.',
    'catalog.servicesSubtitle': 'Catalogue de durée et tarification.',
    'catalog.serviceNamePh': 'Nom de la prestation',
    'catalog.categoryPh': 'Catégorie',
    'catalog.durationPh': 'Durée (min)',
    'catalog.pricePh': 'Tarif',
    'catalog.noServices': 'Aucune prestation enregistrée.',
    'catalog.active': 'Active',
    'catalog.inactive': 'Inactive',
    'catalog.staffSubtitle': 'Praticiens assignables aux rendez-vous.',
    'catalog.fullNamePh': 'Nom complet',
    'catalog.rolePh': 'Fonction / Titre',
    'catalog.specialtyPh': 'Spécialité',
    'catalog.noStaff': 'Aucun membre enregistré.',
    'catalog.staffActive': 'Actif',
    'catalog.staffAbsent': 'Absent',
    'catalog.saveError': 'Enregistrement impossible.',
    'dashboard.authTitle': 'Connectez-vous pour gérer votre entreprise',
    'dashboard.authDetail': 'Accédez aux statistiques du jour, aux plages horaires et aux demandes de rendez-vous de votre établissement.',
    'dashboard.createFirstTitle': 'Créez votre premier établissement',
    'dashboard.createFirstDesc': 'Aucun établissement rattaché à ce compte pour le moment.',
    'dashboard.createMyCompany': 'Créer mon établissement',
    'dashboard.realtimeAlertsCount': '{count} nouvelle(s) notification(s) en temps réel',
    'dashboard.newRequestReceived': 'Nouvelle demande reçue',
    'dashboard.cleanFinished': 'Nettoyer terminés',
    'dashboard.deleting': 'Suppression…',
    'dashboard.deleteCount': 'Supprimer ({count})',
    'dashboard.noAptsTitle': 'Aucun rendez-vous dans cette vue',
    'dashboard.noAptsDetail': 'Utilisez « Nouveau RDV » ou attendez une demande client.',
    'dashboard.newBadge': 'Nouveau',
    'dashboard.todayPrefix': 'Aujourd’hui',
    'dashboard.analyzeAiTitle': 'Analyser avec Evlan (Secrétaire IA)',
    'dashboard.deleteAptAria': 'Supprimer ce rendez-vous',
    'dashboard.allHandled': 'Toutes les demandes entrantes ont été traitées.',
    'dashboard.proposeBtn': 'Proposer créneau',
    'dashboard.dismissNotifAria': 'Supprimer la notification',
    'dashboard.companyLogoLabel': 'Logo de l’entreprise',
    'dashboard.companyLogoHint': 'Visible par les clients dans l’annuaire et pendant les échanges de messages.',
    'dashboard.createCompanySubmit': 'Créer l’établissement',
    'dashboard.createCompanyError': 'Création de l’établissement impossible.',
    'dashboard.analyzeError': 'L’analyse IA n’a pas pu aboutir. Choisissez un créneau manuellement.',
    'dashboard.decisionError': 'Action impossible.',
    'dashboard.deleteError': 'Suppression impossible.',
    'dashboard.cleanError': 'Nettoyage des notifications impossible.',
    'dashboard.pageTitle': 'RDV Pro — Tableau de Bord Entreprise',
    'dashboard.pageTitleAlert': '({count}) Nouvelle demande · RDV Pro',
    'settings.authTitle': 'Connectez-vous pour configurer votre établissement',
    'settings.authDetail': 'Seul le propriétaire authentifié peut modifier la fiche publique, les rappels et les consignes de la secrétaire IA.',
    'settings.noCompanyTitle': 'Aucun établissement rattaché',
    'settings.noCompanyDetail': 'Créez d’abord un établissement depuis votre tableau de bord entreprise.',
    'settings.syncDaysError': 'Impossible de synchroniser les jours de travail.',
    'settings.saveProfileError': 'L’enregistrement du profil a échoué.',
    'settings.savePrefsError': 'L’enregistrement des préférences a échoué.',
    'settings.syncUpdateError': 'Impossible de mettre à jour la synchronisation.',
    'settings.autoEmail30mTitle': 'E-mail IA automatique 30 min avant le RDV',
    'settings.autoEmail30mDesc': 'L’IA rédige et envoie automatiquement un e-mail de rappel au client 30 minutes avant chaque rendez-vous confirmé (en utilisant votre modèle d’e-mail de rappel).',
    'settings.reminder24h': 'Rappel automatique 24 h avant',
    'settings.reminder2h': 'Rappel SMS/Push 2 h avant',
    'settings.followUpMsg': 'Message de suivi post-rendez-vous',
    'settings.manageEmailTemplates': 'Gérer les modèles d’e-mails ({count})',
    'settings.remindersSaved': 'Rappels enregistrés',
    'settings.saveReminders': 'Enregistrer les rappels',
    'settings.soundPushTitle': 'Sonnerie des messages, demandes & notifications push',
    'settings.soundPushDesc': 'Configurez la sonnerie et les alertes navigateur utilisées à l’arrivée de nouveaux messages ou demandes urgentes.',
    'settings.soundOn': 'Son activé',
    'settings.soundOff': 'Son coupé',
    'settings.enablePush': 'Activer push navigateur',
    'settings.pushActive': 'Push navigateur actif',
    'settings.pushPaused': 'Push en pause',
    'settings.pushBlocked': 'Push bloqué (navigateur)',
    'settings.testSoundPush': 'Tester son + push',
    'settings.volumeLabel': 'Volume sonore',
    'settings.escalateUrgent': 'Renforcer le son sur les urgences (Prioritaire / Critique)',
    'settings.urgentOnlyPush': 'Limiter les push navigateur aux demandes urgentes',
    'settings.pushUnsupportedMsg': 'Notifications navigateur non supportées dans ce contexte — alertes visuelles et sonores actives.',
    'settings.pushEnabledMsg': 'Notifications push navigateur activées.',
    'settings.pushDeniedMsg': 'Permission bloquée par le navigateur : autorisez les notifications dans les réglages du site.',
    'settings.pushTestSentMsg': 'Sonnerie jouée et notification push envoyée.',
    'settings.pushTestBlockedMsg': 'Sonnerie jouée. Notification système bloquée par le navigateur.',
    'settings.pushTestSoundMsg': 'Sonnerie d’alerte urgente jouée.',
    'settings.pushTestMutedMsg': 'Aperçu exécuté (son actuellement coupé).',
    'settings.bufferMinutes': 'Temps de battement entre RDV (min)',
    'settings.customInstructions': 'Consignes personnalisées',
    'settings.instructionsPh': 'Ex. : privilégier les diagnostics et urgences en matinée.',
    'settings.calendarIcsSync': 'Synchronisation calendrier (.ics)',
    'settings.statusPrefix': 'Statut :',
    'settings.connected': 'Connecté',
    'settings.notConnected': 'Non connecté',
    'settings.enable': 'Activer',
    'settings.disable': 'Désactiver',
    'settings.deleteAccountErr': 'Suppression impossible pour le moment.',
    'clientHome.authTitle': 'Connectez-vous pour suivre vos rendez-vous',
    'clientHome.authDetail': 'Vous pouvez parcourir les établissements ouverts ou vous connecter pour enregistrer vos réservations.',
    'clientHome.bookedToast': 'Rendez-vous planifié chez {company} — {date} à {time}',
    'clientHome.viewTracking': 'Voir le suivi',
    'clientHome.noMatchingCompany': 'Aucune structure ne correspond à « {query} ».',
    'clientHome.aiAutoOption': 'Identifier automatiquement (IA)',
    'clientHome.availCount': '{count} dispo',
    'clientHome.selectCompanyErr': 'Sélectionnez une entreprise.',
    'clientHome.selectValidTimeErr': 'Sélectionnez un créneau horaire valide.',
    'clientHome.explainNeedErr': 'Expliquez brièvement le motif de votre rendez-vous.',
    'clientHome.closedDayErr': 'Cet établissement est fermé le {day} ({date}). Choisissez un autre jour.',
    'clientHome.slotFullErr': 'Le créneau de {time} le {date} est complet pour cette sélection. Choisissez une autre heure.',
    'clientHome.bookingError': 'Impossible de créer le rendez-vous.',
    'clientHome.defaultProfession': 'Particulier',
    'clientProfile.professionPh': 'Particulier, Architecte…',
    'clientProfile.saveError': 'Enregistrement impossible.',
    'clientProfile.deleteError': 'Suppression impossible.',
    'home.sessionChecking': 'Vérification de votre session…',
    'home.privacyPolicy': 'Politique de confidentialité',
    'home.termsOfUse': 'Conditions d’utilisation',
    'home.understood': 'Compris',
    'home.legalPrivacyP1': 'RDV Pro collecte uniquement les informations nécessaires à la création de votre profil, à la planification de vos rendez-vous et à la messagerie temps réel entre clients et établissements.',
    'home.legalPrivacyP2': 'Vos données sont stockées de manière sécurisée dans Firebase Firestore avec des règles d’accès strictes liées à votre identifiant d’authentification.',
    'home.legalPrivacyP3': 'Vous pouvez à tout moment modifier vos coordonnées ou supprimer définitivement votre compte depuis votre espace personnel.',
    'home.legalTermsP1': 'RDV Pro permet aux particuliers de solliciter des rendez-vous et aux entreprises de gérer leur calendrier, leurs prestations et leurs rappels automatiques.',
    'home.legalTermsP2': 'Les suggestions générées par la secrétaire IA assistent la qualification et la planification mais restent soumises à la validation de l’établissement.',
    'home.legalTermsP3': 'Chaque utilisateur s’engage à fournir des coordonnées exactes et à respecter les créneaux confirmés.',
    'home.termsAcceptPrefix': 'En vous inscrivant, vous acceptez les',
    'home.termsAnd': 'et la',
    'home.fillCompanyErr': 'Renseignez le nom et la localité de l’entreprise.',
    'home.fillNameErr': 'Renseignez votre nom complet.',
    'home.emailRequiredErr': 'Veuillez saisir une adresse e-mail valide.',
    'home.passwordLengthErr': 'Le mot de passe doit contenir au moins 6 caractères.',
    'home.providerCancelErr': 'Authentification annulée ou interrompue.',
    'home.noAccountFoundErr': 'Aucun compte trouvé avec cet e-mail. Cliquez sur « S’inscrire » pour créer un compte.',
    'home.authErr': 'Impossible de finaliser l’authentification.',
    'home.emailGuideTitle': 'Activation requise dans Firebase Auth',
    'home.emailGuideIntro': 'Le fournisseur E-mail/Mot de passe est désactivé dans votre projet Firebase. Activez-le en 30 secondes :',
    'home.emailGuideStep1': '1. Ouvrez Firebase Console → Authentication → Sign-in method.',
    'home.emailGuideStep2': '2. Cliquez sur Add new provider → Email/Password.',
    'home.emailGuideStep3': '3. Activez le bouton Enable puis cliquez sur Save.',
    'home.emailGuideStep4': '4. Revenez ici et relancez votre création de compte ou connexion.',
    'home.fbGuideTitle': 'Configuration requise pour Facebook Login',
    'home.fbGuideIntro': 'Pour finaliser Facebook Login dans votre projet Firebase :',
    'home.fbGuideStep1': '1. Activez Facebook dans Firebase Console → Authentication → Sign-in method.',
    'home.fbGuideStep2': '2. Renseignez votre App ID et App Secret Meta for Developers.',
    'home.fbGuideStep3': '3. Ajoutez {domain} dans Firebase Authorized domains et dans les URL de redirection OAuth Meta.',
    'home.fbGuideStep4': '4. En attendant, vous pouvez utiliser « Se connecter avec Google » ci-dessous.',
    'modals.agreedSlot': 'Créneau convenu',
    'modals.alternative': 'Alternative',
    'modals.editSlotTitle': 'Modifier le créneau',
    'modals.proposeSlotTitle': 'Proposer un créneau',
    'modals.forClient': 'Pour {name}',
    'modals.agreedDate': 'Date convenue',
    'modals.proposedDate': 'Date proposée',
    'modals.agreedTime': 'Heure convenue',
    'modals.proposedTime': 'Heure proposée',
    'modals.assignedStaff': 'Intervenant assigné',
    'modals.unassigned': 'Non assigné',
    'modals.saveSlotBtn': 'Enregistrer sur ce créneau',
    'modals.sendProposalBtn': 'Envoyer la proposition',
    'modals.acceptBlockBtn': 'Accepter et bloquer ce créneau',
    'modals.proposalError': 'Enregistrement de la proposition impossible.',
    'modals.newRequestBadge': 'Nouvelle demande',
    'modals.aiBanner': 'Votre demande peut être analysée et qualifiée automatiquement avant d’être enregistrée dans le calendrier.',
    'modals.desiredService': 'Prestation souhaitée',
    'modals.aiIdentifyOpt': 'Laisser l’IA identifier',
    'modals.desiredStaff': 'Intervenant souhaité',
    'modals.anyStaff': 'Indifférent',
    'modals.clientNamePh': 'Nom Prénom',
    'modals.reasonLabel': 'Motif de la demande',
    'modals.reasonPh': 'Décrivez votre besoin et vos contraintes horaires…',
    'modals.analyzingAi': 'Analyse IA en cours…',
    'modals.analyzeMyRequest': 'Analyser ma demande',
    'modals.savingFirestore': 'Enregistrement Firestore…',
    'modals.sendMyRequest': 'Envoyer ma demande',
    'modals.noCompanyErr': 'Aucun établissement sélectionné.',
    'modals.enterReasonErr': 'Saisissez d’abord votre motif (4 caractères minimum).',
    'modals.analyzeErr': 'Analyse IA indisponible pour le moment.',
    'modals.submitErr': 'Impossible d’enregistrer la demande.',
    'modals.aiPanelTitle': 'Analyse Evlan · Secrétaire IA',
    'modals.confidenceLabel': 'Confiance {pct} %',
    'modals.priorityLabel': 'Priorité',
    'modals.estDurationLabel': 'Durée estimée',
    'modals.staffLabel': 'Intervenant',
    'modals.recommendedSlotLabel': 'Créneau recommandé',
    'modals.prepLabel': 'Préparation conseillée',
    'modals.suggestedReplyLabel': 'Réponse client suggérée',
    'modals.copied': 'Copié',
    'modals.copy': 'Copier',
    'modals.saveProposalBtn': 'Enregistrer comme proposition',
    'modals.saveProposalHint': 'Met à jour le rendez-vous dans Firestore avec ce créneau.',
    'modals.minutesUnit': 'min',
    'avail.title': 'Analyseur IA de Disponibilités',
    'avail.historyForDate': 'Historique & capacité pour le {date}',
    'avail.capacity': 'Capacité',
    'avail.staffShort': 'prat.',
    'avail.dayLoad': 'Charge jour',
    'avail.history': 'Historique',
    'avail.aptsShort': 'RDV',
    'avail.historySplit': 'Répartition historique :',
    'avail.morningAfternoon': '{m} % matin · {a} % après-midi',
    'avail.peaks': 'Pointes :',
    'avail.quietHours': 'Créneaux calmes :',
    'avail.insufficient': 'Insuffisant',
    'avail.analyzing': 'Analyse capacité & historique en cours…',
    'avail.suggestOptimal': 'Suggérer les créneaux optimaux',
    'avail.aiSummary': 'Synthèse capacité IA',
    'avail.estOccupancy': 'Occupation estimée :',
    'avail.recommendedSlotsTitle': 'Créneaux optimaux recommandés aux clients',
    'avail.suggestedStaff': 'Intervenant suggéré :',
    'avail.openToClients': 'Ouvert aux clients',
    'avail.publishToClients': 'Publier aux clients',
    'avail.proposeTo': 'Proposer à {name}',
    'avail.errorFallback': 'L’analyse des disponibilités IA n’a pas pu aboutir.',
    'emailTpl.badge': 'MODÈLES D’E-MAILS PERSONNALISÉS',
    'emailTpl.title': 'Personnalisation des e-mails & rappel IA 30 min',
    'emailTpl.subtitle': 'Créez, modifiez ou dupliquez vos modèles. Le modèle « Rappel 30 min » est utilisé par l’IA pour envoyer automatiquement l’e-mail au client 30 minutes avant le rendez-vous.',
    'emailTpl.tab30m': 'Rappel 30 min',
    'emailTpl.tabConfirm': 'Confirmation',
    'emailTpl.tabSlot': 'Créneau proposé',
    'emailTpl.tabCancel': 'Annulation',
    'emailTpl.resetDefault': 'Réinitialiser défaut',
    'emailTpl.addTemplate': 'Ajouter un modèle',
    'emailTpl.editTitle': 'Modifier le modèle',
    'emailTpl.newTitle': 'Nouveau modèle personnalisé',
    'emailTpl.customBadge': 'Personnalisé',
    'emailTpl.nameLabel': 'Nom du modèle',
    'emailTpl.namePh': 'Ex. : Rappel 30 min VIP ou Confirmation Cabinet',
    'emailTpl.eventLabel': 'Type d’événement associé',
    'emailTpl.subjectLabel': 'Objet de l’e-mail',
    'emailTpl.subjectPh': 'Objet de l’e-mail…',
    'emailTpl.insertVar': 'Insérer une variable dynamique :',
    'emailTpl.bodyLabel': 'Contenu du message',
    'emailTpl.bodyPh': 'Rédigez le corps de l’e-mail avec les variables dynamiques…',
    'emailTpl.livePreview': 'Aperçu en direct (exemple client)',
    'emailTpl.previewSubject': 'Objet :',
    'emailTpl.previewBody': '(Corps du message vide)',
    'emailTpl.emptySub': '(Sans objet)',
    'emailTpl.cancelEdit': 'Annuler l’édition',
    'emailTpl.saving': 'Enregistrement…',
    'emailTpl.saveTemplate': 'Enregistrer le modèle',
    'emailTpl.existingTemplates': 'Modèles enregistrés ({count})',
    'emailTpl.noneFound': 'Aucun modèle pour ce filtre. Cliquez sur « Ajouter un modèle » ou « Réinitialiser défaut ».',
    'emailTpl.defaultTag': 'Par défaut',
    'emailTpl.copyBtn': 'Dupliquer',
    'emailTpl.editBtn': 'Modifier',
    'emailTpl.deleteBtn': 'Supprimer',
    'emailTpl.confirmDeleteBtn': 'Confirmer',
    'emailTpl.cancelDeleteBtn': 'Annuler',
    'emailTpl.savedSuccess': 'Modèle d’e-mail enregistré.',
    'emailTpl.deletedSuccess': 'Modèle d’e-mail supprimé.',
    'emailTpl.resetSuccess': 'Modèles par défaut initialisés.',
    'emailTpl.saveErr': 'Impossible d’enregistrer le modèle.',
    'emailTpl.deleteErr': 'Suppression impossible.',
    'emailTpl.resetErr': 'Initialisation impossible.',
    'companyMap.selectCompany': 'Sélectionnez un établissement pour afficher sa géolocalisation.',
    'companyMap.awaitingGeo': 'Carte interactive en attente de géolocalisation.',
    'companyMap.loadingMap': 'Chargement de la carte…',
    'companyMap.yourLocation': 'Votre position actuelle',
    'companyMap.gpsUnavailable': 'Repères Google Maps indisponibles pour le moment.',
    'companyMap.landmarksFallback': 'Itinéraire direct disponible vers l’établissement.',
    'pwa.installBtn': 'Installer l’app',
    'pwa.installIosBtn': 'Installer (iOS)',
    'pwa.installTooltip': 'Installer RDV Pro sur votre appareil',
    'pwa.iosGuideTitle': 'Installer RDV Pro sur iPhone / iPad',
    'pwa.iosStep1': 'Appuyez sur le bouton Partager dans la barre Safari.',
    'pwa.iosStep2': 'Faites défiler puis touchez « Sur l’écran d’accueil ».',
    'pwa.offlineBanner': 'Hors ligne — données en cache affichées',
  },
  en: {
    'nav.home': 'Home',
    'nav.calendar': 'Calendar',
    'nav.messages': 'Messages',
    'nav.analytics': 'Financial planning',
    'nav.settings': 'Settings',
    'nav.catalog': 'Catalog & Team',
    'nav.book': 'Book',
    'nav.assistant': 'Evlan · AI Assistant',
    'nav.profile': 'My Profile',
    'nav.clientSpace': 'Client Space',
    'nav.companySpace': 'Business Space',
    'nav.dataBi': 'Data & BI',
    'header.login': 'Sign in',
    'header.connect': 'Sign in',
    'header.logout': 'Sign out',
    'header.onlineActive': 'Online · Active',
    'header.offlineCache': 'Offline · Local cache',
    'header.recentActivity': 'Recent activity',
    'header.clearAll': 'Clear all',
    'header.noNotifications': 'No recent notifications.',
    'header.deleteNotification': 'Delete this notification',
    'header.close': 'Close',
    'header.back': 'Back',
    'welcome.title': 'Welcome',
    'welcome.subtitle':
      'Schedule appointments effortlessly with verified businesses worldwide or manage your professional calendar and reminders in real time.',
    'welcome.login': 'Sign in',
    'welcome.register': 'Sign up',
    'login.title': 'Sign in',
    'login.subtitle':
      'Access your Business or Individual account directly with Facebook or Google.',
    'login.facebook': 'Continue with Facebook',
    'login.google': 'Continue with Google',
    'login.or': 'OR',
    'login.noAccount': 'New to RDV Pro?',
    'login.exploreGuest': 'Browse directory as guest',
    'prefs.title': 'Language, Theme & International',
    'prefs.subtitle':
      'Customize the interface language, display theme, and international preferences.',
    'prefs.languageLabel': 'App language',
    'prefs.themeLabel': 'Display theme',
    'prefs.themeLight': 'Light',
    'prefs.themeDark': 'Dark',
    'prefs.themeSystem': 'System',
    'prefs.internationalTitle': 'International usage',
    'prefs.internationalSubtitle':
      'Choosing a country automatically updates the phone dialing code and matching currency.',
    'prefs.countryLabel': 'Default country / region',
    'prefs.currencyLabel': 'International currency (auto by country)',
    'prefs.currencyAutoBadge': 'Automatically matched to country',
    'prefs.gpsTitle': 'GPS & Location Permission',
    'prefs.gpsSubtitle':
      'Used to sort nearby businesses by distance and generate accurate directions.',
    'prefs.gpsGranted': 'GPS allowed',
    'prefs.gpsPrompt': 'GPS permission needed',
    'prefs.gpsDenied': 'GPS blocked by browser',
    'prefs.gpsUnsupported': 'GPS unavailable',
    'prefs.gpsUnknown': 'GPS status pending',
    'prefs.gpsRequestBtn': 'Allow GPS location',
    'prefs.gpsRefreshBtn': 'Refresh my GPS location',
    'prefs.gpsLocating': 'Locating…',
    'prefs.gpsDeniedHelp':
      'Location permission is blocked in your browser. Enable location access in site settings and try again.',
    'prefs.gpsTimeout':
      'GPS location request timed out. Make sure location/Wi-Fi is enabled and try again.',
    'prefs.gpsUnavailable':
      'GPS signal is currently unavailable. Try again or enter your address manually.',
    'prefs.saved': 'Preferences saved',
    'phone.codeLabel': 'Dial code',
    'phone.numberPlaceholder': 'Phone number',
    'gps.bannerTitle': 'GPS Location',
    'gps.bannerPromptDetail':
      'Allow GPS location access to find the closest businesses around you anywhere in the world.',
    'gps.bannerDeniedDetail':
      'GPS access is currently blocked. Allow location in your browser settings to sort by distance.',
    'gps.bannerAllowBtn': 'Enable GPS',
    'gps.bannerDismissBtn': 'Later',
    'gps.nearMe': 'Near me (GPS)',
    'gps.nearMeActive': 'GPS sort active',
    'gps.companyLocationSection': 'Location & Geolocation',
    'gps.viewOnMaps': 'View on Maps',
    'gps.directions': 'Directions',
    'gps.copyGps': 'GPS',
    'gps.copied': 'Copied',
    'gps.aiLandmarks': 'Access & surroundings (Google Maps AI)',
    'gps.refreshLandmarks': 'Refresh access landmarks (Google Maps)',
    'gps.useCurrentGps': 'Use my GPS position',
    'gps.locateAddress': 'Locate address on map',
    'gps.countryField': 'Country',
    'gps.localityField': 'Locality / City',
    'gps.addressField': 'Street address / District',
    'gps.pickerTitle': 'Locality, Country & Geolocation',
    'gps.pickerSubtitle':
      'Saved at registration and visible to clients for directions.',
    'gps.pickerHint': 'Click or drag the pin to fine-tune geolocation',
    'home.step3Title': 'Create your RDV Pro account',
    'home.step3Subtitle':
      'Choose whether you want to access RDV Pro as a business or as an individual client.',
    'home.companyBadge': 'BUSINESS',
    'home.companyDesc': 'For companies, clinics, organizations, and independent professionals.',
    'home.createCompanyBtn': 'CREATE BUSINESS ACCOUNT',
    'home.clientBadge': 'INDIVIDUAL',
    'home.clientDesc': 'For individuals managing appointments and personal details.',
    'home.createClientBtn': 'CREATE INDIVIDUAL ACCOUNT',
    'home.alreadyRegistered': 'Already registered on RDV Pro?',
    'home.backToChoice': 'Profile choice',
    'home.newCompanyTitle': 'Set up your business',
    'home.newCompanySub': 'Enter your company details, dialing code, country, and GPS location.',
    'home.newClientTitle': 'Set up your personal profile',
    'home.newClientSub': 'Fill in your contact details, country, and phone dialing code.',
    'home.structureName': 'Business name',
    'home.sector': 'Business sector',
    'home.publicPhone': 'Public phone',
    'home.companyEmail': 'Business email',
    'home.passwordLabel': 'Password (for email sign-up)',
    'home.passwordPlaceholder': 'At least 6 characters',
    'home.createCompanyEmailBtn': 'Create Business Account with Email',
    'home.finishWithFacebook': 'Finish and link with Facebook',
    'home.finishWithGoogle': 'Finish and link with Google',
    'home.createClientEmailBtn': 'Create Individual Account with Email',
    'home.saveClientAuthBtn': 'Save and enter Client Space',
    'home.saveCompanyAuthBtn': 'Create and enter Business Space',
    'settings.title': 'Settings',
    'settings.account': 'Business Account',
    'settings.editProfileTab': 'Edit Profile',
    'settings.openingHoursTab': 'Opening Hours',
    'settings.openingTime': 'Opening time',
    'settings.closingTime': 'Closing time',
    'settings.avgDuration': 'Average duration (min)',
    'settings.preferences': 'Language, Theme & International',
    'settings.notifications': 'Notifications',
    'settings.emailTemplates': 'Custom Email Templates',
    'settings.servicesCatalog': 'Services & Catalog',
    'settings.ai': 'AI Management',
    'settings.security': 'Security & Data',
    'settings.save': 'Save',
    'settings.saved': 'Profile saved to Firestore',
    'settings.logout': 'Sign out',
    'settings.logoutDesc': 'Ends your current session to switch business or account.',
    'settings.deleteAccount': 'Permanently delete account',
    'settings.deleteAccountDesc': 'Permanently deletes your account, data, and access from RDV Pro.',
    'settings.quickAiPlaceholder': 'Add a quick instruction for Evlan…',
    'settings.aiActive': 'AI Active',
    'settings.aiPaused': 'AI Paused',
    'clientProfile.sectionTitle': 'My Client Profile',
    'clientProfile.personalInfo': 'Personal Information',
    'clientProfile.personalInfoSub':
      'Automatically synced with your appointment bookings.',
    'clientProfile.photoLabel': 'Your profile photo',
    'clientProfile.fullName': 'Full Name',
    'clientProfile.personalEmail': 'Personal Email Address',
    'clientProfile.companyEmail': 'Work Email Address (optional)',
    'clientProfile.phone': 'Phone Number',
    'clientProfile.country': 'Country',
    'clientProfile.city': 'City',
    'clientProfile.profession': 'Profession / Activity',
    'clientProfile.saveBtn': 'Save & Browse Services',
    'clientProfile.createBtn': 'Create Account & Browse Services',
    'clientProfile.goToBooking': 'Go directly to Appointment Booking',
    'clientProfile.alreadyClient': 'Already a client? Sign in here',
    'clientHome.sectionTitle': 'Client Workspace',
    'clientHome.heading': 'Schedule Your Appointment',
    'clientHome.step1': '01. Choose Business / Organization',
    'clientHome.step2': '02. Appointment Details',
    'clientHome.step3': '03. Date & Time Slot',
    'clientHome.step4': '04. Geolocation',
    'clientHome.searchPlaceholder': 'Search by name, sector, locality, country or address…',
    'clientHome.serviceLabel': 'Service (catalog)',
    'clientHome.staffLabel': 'Consultant / Specialist',
    'clientHome.priorityLabel': 'Priority level',
    'clientHome.reasonLabel': 'Appointment purpose',
    'clientHome.reasonPlaceholder': 'Brief description of your need…',
    'clientHome.dateLabel': 'Date',
    'clientHome.timeLabel': 'Time',
    'clientHome.confirmBtn': 'Confirm and Schedule Appointment',
    'clientHome.googleAndBookBtn': 'Sign in with Google & Book',
    'clientHome.offlineNotice':
      'Internet connection lost — schedule and slots remain viewable from local cache',
    'clientHome.noSlotDay': 'No available slots on this day',
    'clientHome.closedDay': 'Closed on this day — no slots',
    'dashboard.sectionTitle': 'Business Dashboard',
    'dashboard.newRequest': 'New Appointment',
    'dashboard.todayApts': 'Today’s bookings',
    'dashboard.pendingApts': 'Pending',
    'dashboard.freeSlots': 'Free slots',
    'dashboard.registeredApts': 'Scheduled appointments',
    'dashboard.incomingRequests': 'Incoming requests',
    'dashboard.filterAll': 'All',
    'dashboard.filterPending': 'Pending',
    'dashboard.filterProposed': 'Proposed',
    'dashboard.filterConfirmed': 'Confirmed',
    'dashboard.filterCompleted': 'Completed',
    'dashboard.accept': 'Accept',
    'dashboard.decline': 'Decline',
    'dashboard.complete': 'Complete',
    'dashboard.edit': 'Edit',
    'dashboard.delete': 'Delete',
    'dashboard.proposeSlot': 'Propose slot',
    'dashboard.open': 'Open',
    'catalog.title': 'Catalog & Team',
    'catalog.subtitle': 'Organize your services and specialists for bookings.',
    'catalog.services': 'Services',
    'catalog.staff': 'Team & Specialists',
    'catalog.addService': 'Add to catalog',
    'catalog.addStaff': 'Add team member',
    'catalog.autoCurrencyHint': 'Currency auto-set from country',
    'calendar.title': 'Calendar',
    'calendar.workdaysBtn': 'Working days',
    'calendar.exportIcal': 'Export (.ics)',
    'calendar.addBlock': 'Block a slot',
    'calendar.offlineNotice': 'Offline — schedule viewable from local cache',
    'analytics.title': 'Analytics & Operations',
    'analytics.subtitle': 'Real-time metrics, conversion rates, and monthly PDF reports.',
    'analytics.exportCsv': 'Export CSV',
    'analytics.monthlyPdf': 'Monthly PDF Report',
    'messages.title': 'Messages',
    'messages.conversations': 'Conversations',
    'messages.searchPlaceholder': 'Filter by name or reason…',
    'messages.send': 'Send',
    'messages.writePlaceholder': 'Write a message…',
    'nav.assistantShort': 'Evlan',
    'layout.textAndAudio': 'Text & Audio',
    'layout.mainNavAria': 'Main navigation',
    'layout.sideMenuAria': 'Side menu',
    'layout.mobileNavAria': 'Mobile navigation bar',
    'layout.yourPhoto': 'Your photo',
    'layout.companyLogo': 'Business logo',
    'layout.guest': 'Guest',
    'layout.unreadCount': '{count} unread',
    'layout.markRead': 'Read',
    'layout.newRequest': 'New request',
    'layout.openClientSpace': 'Open client workspace',
    'layout.openCompanySpace': 'Open business workspace',
    'authGate.defaultTitle': 'Sign in to access your Firestore data',
    'authGate.defaultDetail': 'Your profile, appointments, and messages are protected by Firebase Authentication.',
    'authGate.continueFacebook': 'Continue with Facebook',
    'authGate.continueGoogle': 'Continue with Google',
    'query.loading': 'Loading',
    'query.errorTitle': 'Unable to load this information',
    'query.errorDetail': 'Check your connection and try again.',
    'query.retry': 'Retry',
    'query.emptyTitle': 'No items yet',
    'query.emptyDetail': 'Added records will appear here in real time.',
    'imagePicker.change': 'Change',
    'imagePicker.upload': 'Upload',
    'imagePicker.remove': 'Remove',
    'imagePicker.errorFallback': 'Unable to load this image.',
    'common.flexibleTime': 'Flexible time',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.confirm': 'Confirm',
    'assistant.chipUrgencyLabel': 'Urgency & triage',
    'assistant.chipUrgencyPrompt': 'I have acute symptoms since this morning and need an urgent appointment. Which business and slot do you recommend?',
    'assistant.chipReasonLabel': 'Draft my reason',
    'assistant.chipReasonPrompt': 'Help me clearly phrase my appointment reason and assess its urgency level.',
    'assistant.chipSlotsLabel': 'Open slots',
    'assistant.chipSlotsPrompt': 'Which businesses have open slots today or tomorrow, and what are their rates?',
    'assistant.chipCancelLabel': '30-min reminder / status',
    'assistant.chipCancelPrompt': 'Enable a 30-minute reminder before my next appointment and share its status.',
    'assistant.voiceMode': 'Voice mode',
    'assistant.voiceAutoOnHint': 'Automatic spoken playback for replies enabled',
    'assistant.voiceAutoOffHint': 'Enable automatic spoken playback for replies',
    'assistant.voiceSelectAria': 'Choose Evlan’s voice',
    'assistant.voiceLabelTpl': 'Voice {voice}',
    'assistant.heroLine1': 'I’m Evlan,',
    'assistant.heroLine2': 'how can I help you?',
    'assistant.reminder30mLabel': '30-min reminder:',
    'assistant.reminderNotified': 'Notified',
    'assistant.reminderActive': 'Active',
    'assistant.reminderActivate': 'Enable',
    'assistant.voiceTag': 'Voice',
    'assistant.audioLoading': 'Audio…',
    'assistant.audioStop': 'Stop',
    'assistant.audioListen': 'Listen',
    'assistant.structuredReason': 'Structured reason',
    'assistant.priorityLabel': 'Priority:',
    'assistant.chooseStructure': 'Choose this business',
    'assistant.mapsDirections': 'Google Maps directions',
    'assistant.reminderScheduled': '30-min reminder scheduled',
    'assistant.reminderDisabled': '30-min reminder disabled',
    'assistant.openMessaging': 'Open Messages',
    'assistant.requestReady': 'Request ready',
    'assistant.prefillRequest': 'Pre-fill my booking',
    'assistant.transcribing': 'Transcribing your voice message…',
    'assistant.thinking': 'Evlan is thinking…',
    'assistant.recordingNow': 'Recording audio…',
    'assistant.sendAudio': 'Send audio',
    'assistant.inputPlaceholder': 'Ask Evlan a question or speak into the mic…',
    'assistant.newRequestOnBook': 'New request on Book',
    'assistant.micActive': 'Mic active',
    'assistant.audioLabel': 'Audio',
    'assistant.micReleaseTitle': 'Release microphone (otherwise it stays ready for your next messages)',
    'assistant.micBlocked': 'Microphone access blocked or unavailable. You can type your question below.',
    'assistant.micStartError': 'Unable to start audio recording.',
    'assistant.micRecordError': 'Error during voice recording.',
    'assistant.audioTooShort': 'The voice recording is too short. Please speak for at least one second.',
    'assistant.transcribeError': 'Unable to transcribe your voice message.',
    'assistant.assistantError': 'Evlan could not respond right now. Please try again in a moment.',
    'assistant.ttsError': 'Voice playback is unavailable for this message.',
    'assistant.noReplyError': 'No response available.',
    'assistant.reminderSaveError': 'Unable to update the 30-min reminder.',
    'assistant.reminderActivatedReply': 'Reminder enabled: you will receive a notification and email 30 min before your appointment at {company} ({date} at {time}).',
    'assistant.reminderDeactivatedReply': 'The 30-minute reminder before your appointment at {company} has been disabled.',
    'assistant.defaultReadyReason': 'Request prepared with Evlan',
    'messages.upToDate': 'Up to date',
    'messages.unreadCount': '{count} unread',
    'messages.authTitle': 'Sign in to access messages',
    'messages.authDetail': 'Conversations with clients or businesses are stored securely in Firestore.',
    'messages.emptyTitle': 'No conversations',
    'messages.emptyDetail': 'Messages and notifications linked to your appointments will appear here.',
    'messages.unreadBadge': '{count} unread',
    'messages.deleteAllTitle': 'Delete all conversations',
    'messages.deleteAllConfirm': 'Confirm all ({count})',
    'messages.markAllRead': 'Mark all read',
    'messages.newThreadTitle': 'New conversation',
    'messages.newThreadSub': 'Choose a business or select "Other" to write freely.',
    'messages.noCompanyAvailable': 'No business available',
    'messages.otherLabel': 'Other (free input / direct inquiry)',
    'messages.selectAppointment': 'Related appointment (optional)',
    'messages.reasonPlaceholder': 'Subject or opening message (e.g., general question)…',
    'messages.startConversation': 'Start conversation',
    'messages.markRead': 'Mark read',
    'messages.clearThreadConfirm': 'Confirm deletion?',
    'messages.clearThreadBtn': 'Clear chat',
    'messages.threadHidden': 'This conversation is hidden. Send a message or start a new thread to reopen it.',
    'messages.aiSuggestBtn': 'Suggest AI replies',
    'messages.aiSuggestLoading': 'AI generating…',
    'messages.aiSuggestTitle': 'Ready-to-send AI suggestions',
    'messages.intentDetected': 'Intent:',
    'messages.useReply': 'Use',
    'messages.noMessagesYet': 'No messages on this appointment yet. Start the conversation below.',
    'messages.deleteMsgAria': 'Delete this message',
    'messages.aiBadge': 'AI',
    'messages.meBadge': 'Me',
    'messages.writeCompanyPlaceholder': 'Reply to client…',
    'messages.writeClientPlaceholder': 'Write a message…',
    'messages.sendError': 'Unable to send the message.',
    'messages.deleteError': 'Unable to delete the message.',
    'messages.clearError': 'Unable to delete the conversation.',
    'messages.aiSuggestError': 'Unable to generate AI reply suggestions.',
    'messages.createThreadError': 'Unable to start the conversation.',
    'messages.defaultGreeting': 'Hello, I would like to follow up regarding my appointment.',
    'aptDetail.notFound': 'Appointment not found or access denied.',
    'aptDetail.backHome': 'Back home',
    'aptDetail.authTitle': 'Sign in to view this case',
    'aptDetail.authDetail': 'Appointment details, timeline, and status updates are private.',
    'aptDetail.casePrefix': 'Case ·',
    'aptDetail.serviceAndPrice': 'Service & Price',
    'aptDetail.generalService': 'General service',
    'aptDetail.requestedDate': 'Requested date',
    'aptDetail.requestedTime': 'Requested time',
    'aptDetail.phone': 'Phone',
    'aptDetail.assignedStaff': 'Assigned specialist',
    'aptDetail.detailedReason': 'Detailed reason',
    'aptDetail.proposedSlotBanner': 'Slot proposed by business:',
    'aptDetail.locationDesc': 'Locality, country, GPS coordinates, and Google Maps landmarks to help you arrive.',
    'aptDetail.historyTitle': 'Case timeline',
    'aptDetail.historySubtitle': 'History of decisions, notifications, and AI actions.',
    'aptDetail.historyEmpty': 'No logged events yet.',
    'aptDetail.aiRationale': 'Scheduling rationale',
    'aptDetail.recommendedReply': 'Recommended reply',
    'aptDetail.acceptSlot': 'Accept slot',
    'aptDetail.confirmApt': 'Confirm appointment',
    'aptDetail.markCompleted': 'Mark completed',
    'aptDetail.cancelApt': 'Cancel appointment',
    'aptDetail.addToCalendar': 'Add to calendar (.ics)',
    'aptDetail.openMessaging': 'Open messages',
    'aptDetail.reminder30mActive': '30-min reminder active (notified)',
    'aptDetail.reminder30mEnable': 'Enable 30-min reminder',
    'aptDetail.reminder30mEnabledHint': 'Push & messaging alert active 30 minutes before the appointment.',
    'aptDetail.reminder30mDisabledHint': 'Enable this option to receive an automatic alert 30 minutes prior.',
    'aptDetail.reminder30mEmailTitle': 'Automatic AI email 30 min prior',
    'aptDetail.reminder30mEmailSentAt': 'Sent on',
    'aptDetail.reminder30mEmailHint': 'An email will be sent automatically to the client 30 min before the appointment starts.',
    'aptDetail.decisionError': 'Unable to update.',
    'aptDetail.statusPending': 'Request under review',
    'aptDetail.statusProposed': 'A new time slot was proposed to you',
    'aptDetail.statusConfirmed': 'Appointment confirmed',
    'aptDetail.statusCompleted': 'Appointment completed',
    'aptDetail.statusCancelled': 'Appointment cancelled',
    'calendar.weekPrefix': 'W',
    'calendar.closed': 'Closed',
    'calendar.aptShort': 'apt',
    'calendar.freePlural': 'free',
    'calendar.nonWorkingDay': 'Non-working day',
    'calendar.closedNoSlot': 'Closed · No slots',
    'calendar.consultantsLabel': 'Consultants:',
    'calendar.workdaysSubtitle': 'Freely toggle opening days · Synced in real time',
    'calendar.workdaysRealtime': 'Every change immediately updates both your calendar and client booking availability.',
    'calendar.presetMonFri': 'Mon–Fri',
    'calendar.presetMonSat': 'Mon–Sat',
    'calendar.preset7d': '7d/wk',
    'calendar.syncing': 'Syncing…',
    'calendar.realtimeActive': 'Real-time',
    'calendar.editWorkdays': 'Edit working days',
    'calendar.outOfRangeNotice': 'Appointments outside standard hours ({open} – {close}):',
    'calendar.staffLabel': 'Specialist:',
    'calendar.toAssign': 'Consultant to assign',
    'calendar.inProgress': 'In progress:',
    'calendar.until': 'until',
    'calendar.unavailable': 'Unavailable',
    'calendar.organized': 'Organized',
    'calendar.releaseBtn': 'Release',
    'calendar.free': 'Free',
    'calendar.availShort': 'avail.',
    'calendar.organizeOrBlock': 'Organize / Block',
    'calendar.authTitle': 'Sign in to manage your calendar',
    'calendar.authDetail': 'Availability and blocked time slots are stored in Firestore.',
    'calendar.noCompanyTitle': 'No business selected',
    'calendar.noCompanyDetail': 'Create a business first from your business dashboard.',
    'calendar.addModalBadge': 'CALENDAR SCHEDULING',
    'calendar.addModalTitle': 'Organize or block a slot',
    'calendar.addModalSub': 'Block a specific time range or mark a break / unavailability.',
    'calendar.targetDateLabel': 'Target date',
    'calendar.startLabel': 'Start',
    'calendar.endLabel': 'End',
    'calendar.labelField': 'Slot label',
    'calendar.labelPlaceholder': 'E.g.: Lunch break, Internal meeting, Priority slot…',
    'calendar.saveSlotBtn': 'Save this slot',
    'calendar.slotRangeError': 'End time must be after start time.',
    'calendar.slotSaveError': 'Unable to save this slot.',
    'calendar.acceptError': 'Unable to confirm this appointment.',
    'calendar.exportTitle': 'Calendar Sync & iCal Export',
    'calendar.exportSub': 'Import your schedule into Google Calendar or Outlook.',
    'calendar.exportNoData': 'No active appointments to export right now.',
    'calendar.exportCountNote': '{count} active appointments ready to import into your external calendar.',
    'calendar.downloadIcs': 'Download .ics file',
    'calendar.openIcal': 'Open in Google Calendar / iCal',
    'analytics.authTitle': 'Sign in to view BI analytics',
    'analytics.authDetail': 'Your conversion metrics and monthly reports sync in real time.',
    'analytics.noCompanyTitle': 'No active business',
    'analytics.noCompanyDetail': 'Create a business to view analytics.',
    'analytics.totalVolume': 'Total bookings',
    'analytics.aptUnit': 'apts',
    'analytics.confirmedCompletedSub': '{count} confirmed / completed',
    'analytics.conversionRate': 'Conversion rate',
    'analytics.netOfCancelled': 'Net excl. cancelled: {pct}%',
    'analytics.forecastRevenue': 'Forecast revenue',
    'analytics.confirmedPrefix': 'Confirmed: {amount}',
    'analytics.emergenciesPriority': 'Urgent / Priority',
    'analytics.ofTotal': '{pct}% of total',
    'analytics.monthlySummary': 'Monthly summary — {month}',
    'analytics.conversionFunnelSub': 'Conversion rate, cancellations, and detailed revenue for the period.',
    'analytics.downloadPdf': 'Download PDF',
    'analytics.grossConversion': 'Gross conversion (confirmed / requests)',
    'analytics.netConversion': 'Net conversion (excl. cancellations)',
    'analytics.cancelRate': 'Cancellation rate',
    'analytics.confirmedRevenueSub': 'Confirmed revenue for {month}',
    'analytics.forecastPrefix': 'Forecast: {amount}',
    'analytics.urgencyBreakdownTitle': 'Breakdown by urgency',
    'analytics.aiQualificationSub': 'Automatic AI triage of this month’s requests.',
    'analytics.aiQualifiedCases': '{count} / {total} cases triaged by Gemini AI',
    'analytics.servicePerformanceTitle': 'Performance by service ({month})',
    'analytics.tableService': 'Service',
    'analytics.tableRequests': 'Requests',
    'analytics.tableConfirmed': 'Confirmed',
    'analytics.tableRate': 'Rate',
    'analytics.tableRevenue': 'Forecast rev.',
    'analytics.noDataForMonth': 'No data for this period.',
    'analytics.close': 'Close',
    'analytics.emptyMonthNotice': 'No appointments recorded in {month}. New bookings for this period will appear here in real time.',
    'catalog.authTitle': 'Sign in to manage your catalog',
    'catalog.authDetail': 'Services, rates, and team members are stored in Firestore.',
    'catalog.noCompanyTitle': 'No business selected',
    'catalog.noCompanyDetail': 'Create a business from your business dashboard.',
    'catalog.servicesSubtitle': 'Duration and pricing catalog.',
    'catalog.serviceNamePh': 'Service name',
    'catalog.categoryPh': 'Category',
    'catalog.durationPh': 'Duration (min)',
    'catalog.pricePh': 'Price',
    'catalog.noServices': 'No services saved yet.',
    'catalog.active': 'Active',
    'catalog.inactive': 'Inactive',
    'catalog.staffSubtitle': 'Specialists assignable to appointments.',
    'catalog.fullNamePh': 'Full name',
    'catalog.rolePh': 'Role / Title',
    'catalog.specialtyPh': 'Specialty',
    'catalog.noStaff': 'No team members saved yet.',
    'catalog.staffActive': 'Active',
    'catalog.staffAbsent': 'Away',
    'catalog.saveError': 'Unable to save.',
    'dashboard.authTitle': 'Sign in to manage your business',
    'dashboard.authDetail': 'Access today’s KPIs, time slots, and incoming booking requests for your business.',
    'dashboard.createFirstTitle': 'Create your first business',
    'dashboard.createFirstDesc': 'No business is linked to this account yet.',
    'dashboard.createMyCompany': 'Create my business',
    'dashboard.realtimeAlertsCount': '{count} new real-time notification(s)',
    'dashboard.newRequestReceived': 'New request received',
    'dashboard.cleanFinished': 'Clean finished',
    'dashboard.deleting': 'Deleting…',
    'dashboard.deleteCount': 'Delete ({count})',
    'dashboard.noAptsTitle': 'No appointments in this view',
    'dashboard.noAptsDetail': 'Use "New Appointment" or wait for a client request.',
    'dashboard.newBadge': 'New',
    'dashboard.todayPrefix': 'Today',
    'dashboard.analyzeAiTitle': 'Analyze with Evlan (AI)',
    'dashboard.deleteAptAria': 'Delete this appointment',
    'dashboard.allHandled': 'All incoming requests have been handled.',
    'dashboard.proposeBtn': 'Propose slot',
    'dashboard.dismissNotifAria': 'Dismiss notification',
    'dashboard.companyLogoLabel': 'Business logo',
    'dashboard.companyLogoHint': 'Shown to clients in the directory and during conversations.',
    'dashboard.createCompanySubmit': 'Create business',
    'dashboard.createCompanyError': 'Unable to create business.',
    'dashboard.analyzeError': 'AI analysis could not finish. Please pick a slot manually.',
    'dashboard.decisionError': 'Action failed.',
    'dashboard.deleteError': 'Unable to delete.',
    'dashboard.cleanError': 'Unable to clear notifications.',
    'dashboard.pageTitle': 'RDV Pro — Business Dashboard',
    'dashboard.pageTitleAlert': '({count}) New request · RDV Pro',
    'settings.authTitle': 'Sign in to configure your business',
    'settings.authDetail': 'Only the authenticated owner can update public details, reminders, and AI secretary instructions.',
    'settings.noCompanyTitle': 'No linked business',
    'settings.noCompanyDetail': 'First create a business from your business dashboard.',
    'settings.syncDaysError': 'Unable to sync working days.',
    'settings.saveProfileError': 'Saving profile failed.',
    'settings.savePrefsError': 'Saving preferences failed.',
    'settings.syncUpdateError': 'Unable to update calendar sync.',
    'settings.autoEmail30mTitle': 'Automatic AI email 30 min before appointment',
    'settings.autoEmail30mDesc': 'AI drafts and sends an automatic reminder email to the client 30 minutes before each confirmed appointment using your reminder template.',
    'settings.reminder24h': 'Automatic 24h prior reminder',
    'settings.reminder2h': 'SMS/Push 2h prior reminder',
    'settings.followUpMsg': 'Post-appointment follow-up message',
    'settings.manageEmailTemplates': 'Manage email templates ({count})',
    'settings.remindersSaved': 'Reminders saved',
    'settings.saveReminders': 'Save reminders',
    'settings.soundPushTitle': 'Message ringtones, requests & push notifications',
    'settings.soundPushDesc': 'Configure the chime and browser alerts used when new messages or urgent requests arrive.',
    'settings.soundOn': 'Sound on',
    'settings.soundOff': 'Sound muted',
    'settings.enablePush': 'Enable browser push',
    'settings.pushActive': 'Browser push active',
    'settings.pushPaused': 'Push paused',
    'settings.pushBlocked': 'Push blocked (browser)',
    'settings.testSoundPush': 'Test sound + push',
    'settings.volumeLabel': 'Sound volume',
    'settings.escalateUrgent': 'Boost sound for urgent requests (Priority / Urgent)',
    'settings.urgentOnlyPush': 'Limit browser push to urgent requests',
    'settings.pushUnsupportedMsg': 'Browser notifications are not supported here — visual and audio alerts remain active.',
    'settings.pushEnabledMsg': 'Browser push notifications enabled.',
    'settings.pushDeniedMsg': 'Permission blocked by browser: allow notifications in site settings.',
    'settings.pushTestSentMsg': 'Chime played and push notification sent.',
    'settings.pushTestBlockedMsg': 'Chime played. System notification blocked by browser.',
    'settings.pushTestSoundMsg': 'Urgent alert chime played.',
    'settings.pushTestMutedMsg': 'Preview completed (sound currently muted).',
    'settings.bufferMinutes': 'Buffer time between appointments (min)',
    'settings.customInstructions': 'Custom instructions',
    'settings.instructionsPh': 'E.g.: prioritize diagnostics and urgent cases in the morning.',
    'settings.calendarIcsSync': 'Calendar sync (.ics)',
    'settings.statusPrefix': 'Status:',
    'settings.connected': 'Connected',
    'settings.notConnected': 'Not connected',
    'settings.enable': 'Enable',
    'settings.disable': 'Disable',
    'settings.deleteAccountErr': 'Unable to delete account right now.',
    'clientHome.authTitle': 'Sign in to track your appointments',
    'clientHome.authDetail': 'You can browse open businesses or sign in to save your bookings.',
    'clientHome.bookedToast': 'Appointment booked at {company} — {date} at {time}',
    'clientHome.viewTracking': 'View tracking',
    'clientHome.noMatchingCompany': 'No business matches "{query}".',
    'clientHome.aiAutoOption': 'Auto-detect (AI)',
    'clientHome.availCount': '{count} avail.',
    'clientHome.selectCompanyErr': 'Please select a business.',
    'clientHome.selectValidTimeErr': 'Please select a valid time slot.',
    'clientHome.explainNeedErr': 'Please briefly describe the reason for your appointment.',
    'clientHome.closedDayErr': 'This business is closed on {day} ({date}). Please choose another day.',
    'clientHome.slotFullErr': 'The {time} slot on {date} is full for this selection. Choose another time.',
    'clientHome.bookingError': 'Unable to create the appointment.',
    'clientHome.defaultProfession': 'Individual',
    'clientProfile.professionPh': 'Individual, Architect…',
    'clientProfile.saveError': 'Unable to save.',
    'clientProfile.deleteError': 'Unable to delete.',
    'home.sessionChecking': 'Checking your session…',
    'home.privacyPolicy': 'Privacy Policy',
    'home.termsOfUse': 'Terms of Use',
    'home.understood': 'Got it',
    'home.legalPrivacyP1': 'RDV Pro collects only the data needed to set up your profile, schedule appointments, and enable real-time messaging between clients and businesses.',
    'home.legalPrivacyP2': 'Your data is securely stored in Firebase Firestore with strict access rules tied to your authenticated user ID.',
    'home.legalPrivacyP3': 'You may update your details or permanently delete your account at any time from your profile or settings.',
    'home.legalTermsP1': 'RDV Pro enables individuals to request appointments and businesses to manage their schedules, services, and automated reminders.',
    'home.legalTermsP2': 'AI Secretary suggestions assist with triage and scheduling, while final confirmations remain under business control.',
    'home.legalTermsP3': 'Every user agrees to provide accurate contact information and honor confirmed slots.',
    'home.termsAcceptPrefix': 'By signing up, you agree to the',
    'home.termsAnd': 'and',
    'home.fillCompanyErr': 'Please enter the business name and locality.',
    'home.fillNameErr': 'Please enter your full name.',
    'home.emailRequiredErr': 'Please enter a valid email address.',
    'home.passwordLengthErr': 'Password must be at least 6 characters long.',
    'home.providerCancelErr': 'Authentication was cancelled or interrupted.',
    'home.noAccountFoundErr': 'No account found with this email. Click "Sign up" to create an account.',
    'home.authErr': 'Unable to complete authentication.',
    'home.emailGuideTitle': 'Activation required in Firebase Auth',
    'home.emailGuideIntro': 'Email/Password sign-in is disabled in your Firebase project. Enable it in 30 seconds:',
    'home.emailGuideStep1': '1. Open Firebase Console → Authentication → Sign-in method.',
    'home.emailGuideStep2': '2. Click Add new provider → Email/Password.',
    'home.emailGuideStep3': '3. Toggle Enable and click Save.',
    'home.emailGuideStep4': '4. Return here and retry signing up or signing in.',
    'home.fbGuideTitle': 'Facebook Login setup required',
    'home.fbGuideIntro': 'To finish configuring Facebook Login in Firebase:',
    'home.fbGuideStep1': '1. Enable Facebook under Firebase Console → Authentication → Sign-in method.',
    'home.fbGuideStep2': '2. Enter your Meta for Developers App ID and App Secret.',
    'home.fbGuideStep3': '3. Add {domain} to Firebase Authorized domains and Meta OAuth redirect URLs.',
    'home.fbGuideStep4': '4. Meanwhile, you can sign in using "Continue with Google" below.',
    'modals.agreedSlot': 'Agreed slot',
    'modals.alternative': 'Alternative',
    'modals.editSlotTitle': 'Edit time slot',
    'modals.proposeSlotTitle': 'Propose a slot',
    'modals.forClient': 'For {name}',
    'modals.agreedDate': 'Agreed date',
    'modals.proposedDate': 'Proposed date',
    'modals.agreedTime': 'Agreed time',
    'modals.proposedTime': 'Proposed time',
    'modals.assignedStaff': 'Assigned specialist',
    'modals.unassigned': 'Unassigned',
    'modals.saveSlotBtn': 'Save this slot',
    'modals.sendProposalBtn': 'Send proposal',
    'modals.acceptBlockBtn': 'Accept and block this slot',
    'modals.proposalError': 'Unable to save proposal.',
    'modals.newRequestBadge': 'New request',
    'modals.aiBanner': 'Your request can be analyzed and triaged automatically before being saved to the calendar.',
    'modals.desiredService': 'Desired service',
    'modals.aiIdentifyOpt': 'Let AI identify',
    'modals.desiredStaff': 'Preferred specialist',
    'modals.anyStaff': 'Any available',
    'modals.clientNamePh': 'Full Name',
    'modals.reasonLabel': 'Request reason',
    'modals.reasonPh': 'Describe your need and preferred timing…',
    'modals.analyzingAi': 'AI analysis running…',
    'modals.analyzeMyRequest': 'Analyze my request',
    'modals.savingFirestore': 'Saving to Firestore…',
    'modals.sendMyRequest': 'Send my request',
    'modals.noCompanyErr': 'No business selected.',
    'modals.enterReasonErr': 'Please enter your reason first (at least 4 characters).',
    'modals.analyzeErr': 'AI analysis is currently unavailable.',
    'modals.submitErr': 'Unable to save the request.',
    'modals.aiPanelTitle': 'Evlan · AI Analysis',
    'modals.confidenceLabel': 'Confidence {pct}%',
    'modals.priorityLabel': 'Priority',
    'modals.estDurationLabel': 'Estimated duration',
    'modals.staffLabel': 'Specialist',
    'modals.recommendedSlotLabel': 'Recommended slot',
    'modals.prepLabel': 'Recommended preparation',
    'modals.suggestedReplyLabel': 'Suggested client reply',
    'modals.copied': 'Copied',
    'modals.copy': 'Copy',
    'modals.saveProposalBtn': 'Save as proposal',
    'modals.saveProposalHint': 'Updates the appointment in Firestore with this slot.',
    'modals.minutesUnit': 'min',
    'avail.title': 'AI Availability Analyzer',
    'avail.historyForDate': 'History & capacity for {date}',
    'avail.capacity': 'Capacity',
    'avail.staffShort': 'staff',
    'avail.dayLoad': 'Day load',
    'avail.history': 'History',
    'avail.aptsShort': 'apts',
    'avail.historySplit': 'Historical split:',
    'avail.morningAfternoon': '{m}% morning · {a}% afternoon',
    'avail.peaks': 'Peaks:',
    'avail.quietHours': 'Quiet hours:',
    'avail.insufficient': 'Insufficient data',
    'avail.analyzing': 'Analyzing capacity & history…',
    'avail.suggestOptimal': 'Suggest optimal slots',
    'avail.aiSummary': 'AI capacity summary',
    'avail.estOccupancy': 'Estimated occupancy:',
    'avail.recommendedSlotsTitle': 'Optimal slots recommended for clients',
    'avail.suggestedStaff': 'Suggested specialist:',
    'avail.openToClients': 'Open to clients',
    'avail.publishToClients': 'Publish to clients',
    'avail.proposeTo': 'Propose to {name}',
    'avail.errorFallback': 'AI availability analysis could not complete.',
    'emailTpl.badge': 'CUSTOM EMAIL TEMPLATES',
    'emailTpl.title': 'Email customization & 30-min AI reminder',
    'emailTpl.subtitle': 'Create, edit, or duplicate templates. The "30-min reminder" template is used by AI to send an automated email 30 minutes prior.',
    'emailTpl.tab30m': '30-min reminder',
    'emailTpl.tabConfirm': 'Confirmation',
    'emailTpl.tabSlot': 'Proposed slot',
    'emailTpl.tabCancel': 'Cancellation',
    'emailTpl.resetDefault': 'Reset defaults',
    'emailTpl.addTemplate': 'Add template',
    'emailTpl.editTitle': 'Edit template',
    'emailTpl.newTitle': 'New custom template',
    'emailTpl.customBadge': 'Custom',
    'emailTpl.nameLabel': 'Template name',
    'emailTpl.namePh': 'E.g.: VIP 30-min reminder or Clinic Confirmation',
    'emailTpl.eventLabel': 'Associated event type',
    'emailTpl.subjectLabel': 'Email subject',
    'emailTpl.subjectPh': 'Email subject…',
    'emailTpl.insertVar': 'Insert a dynamic variable:',
    'emailTpl.bodyLabel': 'Message body',
    'emailTpl.bodyPh': 'Write the email body using dynamic variables…',
    'emailTpl.livePreview': 'Live preview (sample client)',
    'emailTpl.previewSubject': 'Subject:',
    'emailTpl.previewBody': '(Empty message body)',
    'emailTpl.emptySub': '(No subject)',
    'emailTpl.cancelEdit': 'Cancel editing',
    'emailTpl.saving': 'Saving…',
    'emailTpl.saveTemplate': 'Save template',
    'emailTpl.existingTemplates': 'Saved templates ({count})',
    'emailTpl.noneFound': 'No template for this filter. Click "Add template" or "Reset defaults".',
    'emailTpl.defaultTag': 'Default',
    'emailTpl.copyBtn': 'Duplicate',
    'emailTpl.editBtn': 'Edit',
    'emailTpl.deleteBtn': 'Delete',
    'emailTpl.confirmDeleteBtn': 'Confirm',
    'emailTpl.cancelDeleteBtn': 'Cancel',
    'emailTpl.savedSuccess': 'Email template saved.',
    'emailTpl.deletedSuccess': 'Email template deleted.',
    'emailTpl.resetSuccess': 'Default templates initialized.',
    'emailTpl.saveErr': 'Unable to save template.',
    'emailTpl.deleteErr': 'Unable to delete.',
    'emailTpl.resetErr': 'Unable to initialize.',
    'companyMap.selectCompany': 'Select a business to view its geolocation.',
    'companyMap.awaitingGeo': 'Interactive map awaiting geolocation.',
    'companyMap.loadingMap': 'Loading map…',
    'companyMap.yourLocation': 'Your current location',
    'companyMap.gpsUnavailable': 'Google Maps landmarks unavailable right now.',
    'companyMap.landmarksFallback': 'Direct route available to the business.',
    'pwa.installBtn': 'Install app',
    'pwa.installIosBtn': 'Install (iOS)',
    'pwa.installTooltip': 'Install RDV Pro on your device',
    'pwa.iosGuideTitle': 'Install RDV Pro on iPhone / iPad',
    'pwa.iosStep1': 'Tap the Share button in the Safari toolbar.',
    'pwa.iosStep2': 'Scroll down and tap "Add to Home Screen".',
    'pwa.offlineBanner': 'Offline — showing cached data',
  },
  ar: {
    'nav.home': 'الرئيسية',
    'nav.calendar': 'التقويم',
    'nav.messages': 'الرسائل',
    'nav.analytics': 'التخطيط المالي',
    'nav.settings': 'الإعدادات',
    'nav.catalog': 'الخدمات والفريق',
    'nav.book': 'حجز موعد',
    'nav.assistant': 'إيفلان (Evlan) · المساعد الذكي',
    'nav.profile': 'ملفي الشخصي',
    'nav.clientSpace': 'مساحة العميل',
    'nav.companySpace': 'مساحة المؤسسة',
    'nav.dataBi': 'البيانات والتحليلات',
    'header.login': 'تسجيل الدخول',
    'header.connect': 'تسجيل الدخول',
    'header.logout': 'تسجيل الخروج',
    'header.onlineActive': 'متصل · نشط',
    'header.offlineCache': 'غير متصل · ذاكرة محلية',
    'header.recentActivity': 'النشاط الأخير',
    'header.clearAll': 'حذف الكل',
    'header.noNotifications': 'لا توجد إشعارات حديثة.',
    'header.deleteNotification': 'حذف هذا الإشعار',
    'header.close': 'إغلاق',
    'header.back': 'رجوع',
    'welcome.title': 'مرحبًا بكم',
    'welcome.subtitle':
      'خطط لمواعيدك بسهولة مع مؤسسات موثوقة حول العالم أو أدر جدول أعمالك وتذكيراتك لحظيًا.',
    'welcome.login': 'تسجيل الدخول',
    'welcome.register': 'إنشاء حساب',
    'login.title': 'تسجيل الدخول',
    'login.subtitle':
      'ادخل مباشرة إلى حساب المؤسسة أو الفرد باستخدام حساب فيسبوك أو جوجل.',
    'login.facebook': 'المتابعة عبر فيسبوك',
    'login.google': 'المتابعة عبر جوجل',
    'login.or': 'أو',
    'login.noAccount': 'ليس لديك حساب بعد؟',
    'login.exploreGuest': 'تصفح الدليل كضيف',
    'prefs.title': 'اللغة والمظهر والاستخدام الدولي',
    'prefs.subtitle':
      'خصّص لغة الواجهة ومظهر العرض والتفضيلات الدولية.',
    'prefs.languageLabel': 'لغة التطبيق',
    'prefs.themeLabel': 'مظهر العرض',
    'prefs.themeLight': 'فاتح',
    'prefs.themeDark': 'داكن',
    'prefs.themeSystem': 'النظام',
    'prefs.internationalTitle': 'الاستخدام الدولي',
    'prefs.internationalSubtitle':
      'اختيار الدولة يضبط تلقائيًا مفتاح الاتصال الدولي والعملة المعتمدة.',
    'prefs.countryLabel': 'الدولة / المنطقة الافتراضية',
    'prefs.currencyLabel': 'العملة الدولية (تلقائي حسب الدولة)',
    'prefs.currencyAutoBadge': 'تُضبط تلقائيًا حسب الدولة',
    'prefs.gpsTitle': 'إذن تحديد الموقع GPS',
    'prefs.gpsSubtitle':
      'يساعد في ترتيب المؤسسات القريبة منك وحساب مسار الوصول بدقة.',
    'prefs.gpsGranted': 'تم السماح بالموقع',
    'prefs.gpsPrompt': 'يتطلب إذن الموقع GPS',
    'prefs.gpsDenied': 'تم حظر الموقع من المتصفح',
    'prefs.gpsUnsupported': 'الموقع غير مدعوم',
    'prefs.gpsUnknown': 'حالة الموقع قيد الانتظار',
    'prefs.gpsRequestBtn': 'السماح بتحديد الموقع GPS',
    'prefs.gpsRefreshBtn': 'تحديث موقعي الحالي',
    'prefs.gpsLocating': 'جارٍ تحديد الموقع…',
    'prefs.gpsDeniedHelp':
      'إذن الموقع محظور في المتصفح. يرجى تفعيل الموقع من إعدادات الموقع ثم إعادة المحاولة.',
    'prefs.gpsTimeout':
      'انتهت مهلة تحديد الموقع GPS. تأكد من تفعيل الموقع أو Wi-Fi ثم أعد المحاولة.',
    'prefs.gpsUnavailable':
      'إشارة GPS غير متاحة حاليًا. يمكنك إعادة المحاولة أو إدخال العنوان يدويًا.',
    'prefs.saved': 'تم حفظ التفضيلات',
    'phone.codeLabel': 'الرمز الدولي',
    'phone.numberPlaceholder': 'رقم الهاتف',
    'gps.bannerTitle': 'تحديد الموقع GPS',
    'gps.bannerPromptDetail':
      'فعّل إذن الموقع للعثور على أقرب المؤسسات إليك في أي مكان بالعالم.',
    'gps.bannerDeniedDetail':
      'الوصول إلى GPS محظور. اسمح بالموقع في إعدادات المتصفح لفرز النتائج حسب المسافة.',
    'gps.bannerAllowBtn': 'تفعيل GPS',
    'gps.bannerDismissBtn': 'لاحقًا',
    'gps.nearMe': 'بالقرب مني (GPS)',
    'gps.nearMeActive': 'فرز GPS نشط',
    'gps.companyLocationSection': 'الموقع الجغرافي',
    'gps.viewOnMaps': 'عرض على الخريطة',
    'gps.directions': 'الاتجاهات',
    'gps.copyGps': 'نسخ GPS',
    'gps.copied': 'تم النسخ',
    'gps.aiLandmarks': 'معالم الوصول والمحيط (Google Maps AI)',
    'gps.refreshLandmarks': 'تحديث معالم الوصول',
    'gps.useCurrentGps': 'استخدام موقعي GPS',
    'gps.locateAddress': 'تحديد العنوان على الخريطة',
    'gps.countryField': 'الدولة',
    'gps.localityField': 'المنطقة / المدينة',
    'gps.addressField': 'العنوان التفصيلي / الحي',
    'gps.pickerTitle': 'المنطقة والدولة والموقع الجغرافي',
    'gps.pickerSubtitle': 'يُحفظ عند التسجيل ويظهر للعملاء لمعرفة المسار.',
    'gps.pickerHint': 'انقر أو اسحب العلامة لضبط الموقع الدقيق',
    'home.step3Title': 'أنشئ حسابك على RDV Pro',
    'home.step3Subtitle': 'اختر الدخول كشركة أو كعميل فردي.',
    'home.companyBadge': 'مؤسسة / شركة',
    'home.companyDesc': 'للشركات والعيادات والمنظمات والمهنيين المستقلين.',
    'home.createCompanyBtn': 'إنشاء حساب مؤسسة',
    'home.clientBadge': 'فرد / عميل',
    'home.clientDesc': 'للأفراد لإدارة مواعيدهم وبياناتهم الشخصية.',
    'home.createClientBtn': 'إنشاء حساب فردي',
    'home.alreadyRegistered': 'لديك حساب بالفعل؟',
    'home.backToChoice': 'اختيار نوع الحساب',
    'home.newCompanyTitle': 'إعداد مؤسستك',
    'home.newCompanySub': 'أدخل بيانات المؤسسة والدولة ورمز الهاتف والموقع الجغرافي.',
    'home.newClientTitle': 'إعداد ملفك الشخصي',
    'home.newClientSub': 'أدخل بياناتك والدولة ورقم الهاتف مع الرمز الدولي.',
    'home.structureName': 'اسم المؤسسة',
    'home.sector': 'قطاع النشاط',
    'home.publicPhone': 'الهاتف العام',
    'home.companyEmail': 'البريد الإلكتروني للمؤسسة',
    'home.passwordLabel': 'كلمة المرور (للتسجيل بالبريد)',
    'home.passwordPlaceholder': '6 أحرف على الأقل',
    'home.createCompanyEmailBtn': 'إنشاء حساب المؤسسة بالبريد',
    'home.finishWithFacebook': 'إكمال والربط عبر فيسبوك',
    'home.finishWithGoogle': 'إكمال والربط عبر جوجل',
    'home.createClientEmailBtn': 'إنشاء حساب فردي بالبريد',
    'home.saveClientAuthBtn': 'حفظ والدخول إلى مساحة العميل',
    'home.saveCompanyAuthBtn': 'إنشاء والدخول إلى مساحة المؤسسة',
    'settings.title': 'الإعدادات',
    'settings.account': 'حساب المؤسسة',
    'settings.editProfileTab': 'تعديل الملف',
    'settings.openingHoursTab': 'ساعات العمل',
    'settings.openingTime': 'وقت الفتح',
    'settings.closingTime': 'وقت الإغلاق',
    'settings.avgDuration': 'المدة المتوسطة (دقيقة)',
    'settings.preferences': 'اللغة والمظهر والاستخدام الدولي',
    'settings.notifications': 'الإشعارات',
    'settings.emailTemplates': 'قوالب البريد الإلكتروني',
    'settings.servicesCatalog': 'الخدمات والكتالوج',
    'settings.ai': 'إدارة الذكاء الاصطناعي',
    'settings.security': 'الأمان والبيانات',
    'settings.save': 'حفظ',
    'settings.saved': 'تم حفظ الملف الشخصي في Firestore',
    'settings.logout': 'تسجيل الخروج',
    'settings.logoutDesc': 'يغلق جلستك الحالية لتبديل الحساب أو المؤسسة.',
    'settings.deleteAccount': 'حذف الحساب نهائيًا',
    'settings.deleteAccountDesc': 'يحذف حسابك وبياناتك نهائيًا من منصة RDV Pro.',
    'settings.quickAiPlaceholder': 'أضف تعليمات سريعة لإيفلان (Evlan)…',
    'settings.aiActive': 'الذكاء نشط',
    'settings.aiPaused': 'الذكاء متوقف',
    'clientProfile.sectionTitle': 'ملف العميل الشخصي',
    'clientProfile.personalInfo': 'المعلومات الشخصية',
    'clientProfile.personalInfoSub': 'تُزامَن تلقائيًا مع حجوزات مواعيدك.',
    'clientProfile.photoLabel': 'صورتك الشخصية',
    'clientProfile.fullName': 'الاسم الكامل',
    'clientProfile.personalEmail': 'البريد الإلكتروني الشخصي',
    'clientProfile.companyEmail': 'بريد العمل (اختياري)',
    'clientProfile.phone': 'رقم الهاتف',
    'clientProfile.country': 'الدولة',
    'clientProfile.city': 'المدينة',
    'clientProfile.profession': 'المهنة / النشاط',
    'clientProfile.saveBtn': 'حفظ والانتقال إلى الخدمات',
    'clientProfile.createBtn': 'إنشاء حساب والانتقال إلى الخدمات',
    'clientProfile.goToBooking': 'الانتقال مباشرة إلى حجز موعد',
    'clientProfile.alreadyClient': 'لديك حساب بالفعل؟ سجل الدخول هنا',
    'clientHome.sectionTitle': 'واجهة العميل',
    'clientHome.heading': 'حجز موعدك',
    'clientHome.step1': '01. اختر المؤسسة / الشركة',
    'clientHome.step2': '02. تفاصيل الموعد',
    'clientHome.step3': '03. التاريخ والوقت',
    'clientHome.step4': '04. الموقع الجغرافي',
    'clientHome.searchPlaceholder': 'ابحث بالاسم أو القطاع أو المنطقة أو الدولة أو العنوان…',
    'clientHome.serviceLabel': 'الخدمة (الكتالوج)',
    'clientHome.staffLabel': 'المستشار / المختص',
    'clientHome.priorityLabel': 'مستوى الأولوية',
    'clientHome.reasonLabel': 'سبب الموعد',
    'clientHome.reasonPlaceholder': 'وصف مختصر لطلبك…',
    'clientHome.dateLabel': 'التاريخ',
    'clientHome.timeLabel': 'الوقت',
    'clientHome.confirmBtn': 'تأكيد وجدولة الموعد',
    'clientHome.googleAndBookBtn': 'تسجيل الدخول بجوجل والحجز',
    'clientHome.offlineNotice':
      'انقطع الاتصال بالإنترنت — يبقى الجدول والمواعيد متاحين من الذاكرة المحلية',
    'clientHome.noSlotDay': 'لا توجد مواعيد متاحة في هذا اليوم',
    'clientHome.closedDay': 'مغلق في هذا اليوم — لا توجد مواعيد',
    'dashboard.sectionTitle': 'لوحة تحكم المؤسسة',
    'dashboard.newRequest': 'موعد جديد',
    'dashboard.todayApts': 'مواعيد اليوم',
    'dashboard.pendingApts': 'قيد الانتظار',
    'dashboard.freeSlots': 'فترات متاحة',
    'dashboard.registeredApts': 'المواعيد المسجلة',
    'dashboard.incomingRequests': 'طلبات المواعيد',
    'dashboard.filterAll': 'الكل',
    'dashboard.filterPending': 'قيد الانتظار',
    'dashboard.filterProposed': 'مقترحة',
    'dashboard.filterConfirmed': 'مؤكدة',
    'dashboard.filterCompleted': 'مكتملة',
    'dashboard.accept': 'قبول',
    'dashboard.decline': 'رفض',
    'dashboard.complete': 'إنهاء',
    'dashboard.edit': 'تعديل',
    'dashboard.delete': 'حذف',
    'dashboard.proposeSlot': 'اقتراح موعد',
    'dashboard.open': 'فتح',
    'catalog.title': 'الخدمات والفريق',
    'catalog.subtitle': 'نظّم خدماتك وفريق العمل لاستقبال المواعيد.',
    'catalog.services': 'الخدمات',
    'catalog.staff': 'الفريق والمختصون',
    'catalog.addService': 'إضافة إلى الكتالوج',
    'catalog.addStaff': 'إضافة عضو للفريق',
    'catalog.autoCurrencyHint': 'تم ضبط العملة تلقائيًا حسب الدولة',
    'calendar.title': 'التقويم',
    'calendar.workdaysBtn': 'أيام العمل',
    'calendar.exportIcal': 'تصدير (.ics)',
    'calendar.addBlock': 'حظر فترة زمنية',
    'calendar.offlineNotice': 'غير متصل — يمكن عرض الجدول من الذاكرة المحلية',
    'analytics.title': 'المؤشرات والتحليلات',
    'analytics.subtitle': 'إحصائيات لحظية ومعدلات التحويل وتقارير PDF الشهرية.',
    'analytics.exportCsv': 'تصدير CSV',
    'analytics.monthlyPdf': 'تقرير PDF شهري',
    'messages.title': 'المراسلة',
    'messages.conversations': 'المحادثات',
    'messages.searchPlaceholder': 'تصفية بالاسم أو السبب…',
    'messages.send': 'إرسال',
    'messages.writePlaceholder': 'اكتب رسالة…',
    'nav.assistantShort': 'Evlan',
    'layout.textAndAudio': 'نص وصوت',
    'layout.mainNavAria': 'التنقل الرئيسي',
    'layout.sideMenuAria': 'القائمة الجانبية',
    'layout.mobileNavAria': 'شريط التنقل للهاتف',
    'layout.yourPhoto': 'صورتك',
    'layout.companyLogo': 'شعار المؤسسة',
    'layout.guest': 'ضيف',
    'layout.unreadCount': '{count} غير مقروءة',
    'layout.markRead': 'مقروء',
    'layout.newRequest': 'طلب جديد',
    'layout.openClientSpace': 'فتح مساحة العميل',
    'layout.openCompanySpace': 'فتح مساحة المؤسسة',
    'authGate.defaultTitle': 'سجّل الدخول للوصول إلى بيانات Firestore',
    'authGate.defaultDetail': 'ملفك ومواعيدك ورسائلك محمية عبر مصادقة Firebase.',
    'authGate.continueFacebook': 'المتابعة عبر فيسبوك',
    'authGate.continueGoogle': 'المتابعة عبر جوجل',
    'query.loading': 'جارٍ التحميل',
    'query.errorTitle': 'تعذّر تحميل هذه المعلومات',
    'query.errorDetail': 'تحقق من اتصالك بالإنترنت ثم أعد المحاولة.',
    'query.retry': 'إعادة المحاولة',
    'query.emptyTitle': 'لا توجد عناصر حاليًا',
    'query.emptyDetail': 'ستظهر البيانات المضافة هنا لحظيًا.',
    'imagePicker.change': 'تغيير',
    'imagePicker.upload': 'رفع صورة',
    'imagePicker.remove': 'إزالة',
    'imagePicker.errorFallback': 'تعذّر تحميل هذه الصورة.',
    'common.flexibleTime': 'وقت مرن',
    'common.save': 'حفظ',
    'common.cancel': 'إلغاء',
    'common.confirm': 'تأكيد',
    'assistant.chipUrgencyLabel': 'الطوارئ والتصنيف',
    'assistant.chipUrgencyPrompt': 'لدي ألم حاد منذ الصباح وأحتاج إلى موعد عاجل. ما هي المؤسسة والوقت الأنسب؟',
    'assistant.chipReasonLabel': 'صياغة السبب',
    'assistant.chipReasonPrompt': 'ساعدني في صياغة سبب الموعد بوضوح وتقدير مستوى الأولوية.',
    'assistant.chipSlotsLabel': 'المواعيد المتاحة',
    'assistant.chipSlotsPrompt': 'ما هي المؤسسات التي لديها مواعيد متاحة اليوم أو غدًا وما هي أسعارها؟',
    'assistant.chipCancelLabel': 'تذكير 30 دقيقة / الحالة',
    'assistant.chipCancelPrompt': 'فعّل تذكيرًا قبل موعدي القادم بـ 30 دقيقة وأخبرني بحالته.',
    'assistant.voiceMode': 'الوضع الصوتي',
    'assistant.voiceAutoOnHint': 'تشغيل القراءة الصوتية التلقائية للردود مفعّل',
    'assistant.voiceAutoOffHint': 'تفعيل القراءة الصوتية التلقائية للردود',
    'assistant.voiceSelectAria': 'اختر صوت إيفلان (Evlan)',
    'assistant.voiceLabelTpl': 'الصوت {voice}',
    'assistant.heroLine1': 'أنا إيفلان (Evlan)،',
    'assistant.heroLine2': 'كيف يمكنني مساعدتك؟',
    'assistant.reminder30mLabel': 'تذكير 30 دقيقة:',
    'assistant.reminderNotified': 'تم التنبيه',
    'assistant.reminderActive': 'مفعّل',
    'assistant.reminderActivate': 'تفعيل',
    'assistant.voiceTag': 'صوتي',
    'assistant.audioLoading': 'صوت…',
    'assistant.audioStop': 'إيقاف',
    'assistant.audioListen': 'استماع',
    'assistant.structuredReason': 'السبب المصاغ',
    'assistant.priorityLabel': 'الأولوية:',
    'assistant.chooseStructure': 'اختيار هذه المؤسسة',
    'assistant.mapsDirections': 'الاتجاهات عبر خرائط جوجل',
    'assistant.reminderScheduled': 'تم جدولة تذكير 30 دقيقة',
    'assistant.reminderDisabled': 'تم إيقاف تذكير 30 دقيقة',
    'assistant.openMessaging': 'فتح المراسلة',
    'assistant.requestReady': 'الطلب جاهز',
    'assistant.prefillRequest': 'تعبئة طلبي تلقائيًا',
    'assistant.transcribing': 'جارٍ تحويل رسالتك الصوتية إلى نص…',
    'assistant.thinking': 'إيفلان يفكر…',
    'assistant.recordingNow': 'جارٍ التسجيل الصوتي…',
    'assistant.sendAudio': 'إرسال الصوت',
    'assistant.inputPlaceholder': 'اسأل إيفلان أو تحدث عبر الميكروفون…',
    'assistant.newRequestOnBook': 'طلب جديد في حجز موعد',
    'assistant.micActive': 'الميكروفون نشط',
    'assistant.audioLabel': 'صوت',
    'assistant.micReleaseTitle': 'إيقاف الميكروفون (وإلا سيبقى جاهزًا لرسائلك القادمة)',
    'assistant.micBlocked': 'الوصول إلى الميكروفون محظور أو غير متاح. يمكنك كتابة سؤالك نصيًا.',
    'assistant.micStartError': 'تعذّر بدء التسجيل الصوتي.',
    'assistant.micRecordError': 'حدث خطأ أثناء التسجيل الصوتي.',
    'assistant.audioTooShort': 'التسجيل الصوتي قصير جدًا. حاول التحدث لمدة ثانية واحدة على الأقل.',
    'assistant.transcribeError': 'تعذّر تحويل رسالتك الصوتية إلى نص.',
    'assistant.assistantError': 'تعذّر رد إيفلان (Evlan) في الوقت الحالي. أعد المحاولة بعد لحظة.',
    'assistant.ttsError': 'التشغيل الصوتي غير متاح لهذه الرسالة.',
    'assistant.noReplyError': 'لا يوجد رد متاح.',
    'assistant.reminderSaveError': 'تعذّر تحديث تذكير 30 دقيقة.',
    'assistant.reminderActivatedReply': 'تم تفعيل التذكير: ستصلك رسالة وإشعار وبريد قبل موعدك بـ 30 دقيقة لدى {company} ({date} الساعة {time}).',
    'assistant.reminderDeactivatedReply': 'تم إيقاف التذكير قبل موعدك بـ 30 دقيقة لدى {company}.',
    'assistant.defaultReadyReason': 'طلب مُعد مع إيفلان (Evlan)',
    'messages.upToDate': 'محدّث',
    'messages.unreadCount': '{count} غير مقروءة',
    'messages.authTitle': 'سجّل الدخول للوصول إلى الرسائل',
    'messages.authDetail': 'تُحفظ المحادثات مع العملاء أو المؤسسات بأمان في Firestore.',
    'messages.emptyTitle': 'لا توجد محادثات',
    'messages.emptyDetail': 'ستظهر هنا المحادثات والإشعارات المرتبطة بمواعيدك.',
    'messages.unreadBadge': '{count} غير مقروءة',
    'messages.deleteAllTitle': 'حذف جميع المحادثات',
    'messages.deleteAllConfirm': 'تأكيد الكل ({count})',
    'messages.markAllRead': 'قراءة الكل',
    'messages.newThreadTitle': 'محادثة جديدة',
    'messages.newThreadSub': 'اختر مؤسسة أو اختر «أخرى» للكتابة بحرية.',
    'messages.noCompanyAvailable': 'لا توجد مؤسسة متاحة',
    'messages.otherLabel': 'أخرى (إدخال حر / استفسار مباشر)',
    'messages.selectAppointment': 'الموعد المعني (اختياري)',
    'messages.reasonPlaceholder': 'موضوع المحادثة أو رسالتك الأولى…',
    'messages.startConversation': 'بدء المحادثة',
    'messages.markRead': 'تحديد كمقروء',
    'messages.clearThreadConfirm': 'تأكيد الحذف؟',
    'messages.clearThreadBtn': 'إفراغ المحادثة',
    'messages.threadHidden': 'هذه المحادثة مخفية. أرسل رسالة أو أنشئ محادثة جديدة لفتحها.',
    'messages.aiSuggestBtn': 'اقتراح ردود ذكية',
    'messages.aiSuggestLoading': 'جارٍ التوليد…',
    'messages.aiSuggestTitle': 'اقتراحات ذكية جاهزة للإرسال',
    'messages.intentDetected': 'النية:',
    'messages.useReply': 'استخدام',
    'messages.noMessagesYet': 'لا توجد رسائل بعد حول هذا الموعد. ابدأ المحادثة أدناه.',
    'messages.deleteMsgAria': 'حذف هذه الرسالة',
    'messages.aiBadge': 'AI',
    'messages.meBadge': 'أنا',
    'messages.writeCompanyPlaceholder': 'الرد على العميل…',
    'messages.writeClientPlaceholder': 'اكتب رسالة…',
    'messages.sendError': 'تعذّر إرسال الرسالة.',
    'messages.deleteError': 'تعذّر حذف الرسالة.',
    'messages.clearError': 'تعذّر حذف المحادثة.',
    'messages.aiSuggestError': 'تعذّر توليد اقتراحات الرد بالذكاء الاصطناعي.',
    'messages.createThreadError': 'تعذّر بدء المحادثة.',
    'messages.defaultGreeting': 'مرحبًا، أود التواصل بخصوص موعدي.',
    'aptDetail.notFound': 'الموعد غير موجود أو تم رفض الوصول.',
    'aptDetail.backHome': 'العودة للرئيسية',
    'aptDetail.authTitle': 'سجّل الدخول لعرض هذا الملف',
    'aptDetail.authDetail': 'تفاصيل الموعد والسجل والتحديثات خاصة بك.',
    'aptDetail.casePrefix': 'ملف ·',
    'aptDetail.serviceAndPrice': 'الخدمة والسعر',
    'aptDetail.generalService': 'خدمة عامة',
    'aptDetail.requestedDate': 'التاريخ المطلوب',
    'aptDetail.requestedTime': 'الوقت المطلوب',
    'aptDetail.phone': 'الهاتف',
    'aptDetail.assignedStaff': 'المختص المعيّن',
    'aptDetail.detailedReason': 'السبب التفصيلي',
    'aptDetail.proposedSlotBanner': 'الموعد المقترح من المؤسسة:',
    'aptDetail.locationDesc': 'المنطقة والدولة والإحداثيات ومعالم خرائط جوجل لتسهيل وصولك.',
    'aptDetail.historyTitle': 'سجل الملف',
    'aptDetail.historySubtitle': 'متابعة القرارات والإشعارات وإجراءات الذكاء الاصطناعي.',
    'aptDetail.historyEmpty': 'لا توجد أحداث مسجلة حتى الآن.',
    'aptDetail.aiRationale': 'مبررات الجدولة',
    'aptDetail.recommendedReply': 'الرد المقترح',
    'aptDetail.acceptSlot': 'قبول الموعد',
    'aptDetail.confirmApt': 'تأكيد الموعد',
    'aptDetail.markCompleted': 'تحديد كمكتمل',
    'aptDetail.cancelApt': 'إلغاء الموعد',
    'aptDetail.addToCalendar': 'إضافة إلى التقويم (.ics)',
    'aptDetail.openMessaging': 'فتح المراسلة',
    'aptDetail.reminder30mActive': 'تذكير 30 دقيقة نشط',
    'aptDetail.reminder30mEnable': 'تفعيل تذكير قبل 30 دقيقة',
    'aptDetail.reminder30mEnabledHint': 'التنبيه والرسائل مفعّلة قبل الموعد بـ 30 دقيقة.',
    'aptDetail.reminder30mDisabledHint': 'فعّل هذا الخيار لتلقي تنبيه تلقائي قبل 30 دقيقة.',
    'aptDetail.reminder30mEmailTitle': 'بريد ذكي تلقائي قبل 30 دقيقة',
    'aptDetail.reminder30mEmailSentAt': 'أُرسل في',
    'aptDetail.reminder30mEmailHint': 'سيُرسل بريد تذكير تلقائيًا للعميل قبل بدء الموعد بـ 30 دقيقة.',
    'aptDetail.decisionError': 'تعذّر التحديث.',
    'aptDetail.statusPending': 'الطلب قيد المراجعة',
    'aptDetail.statusProposed': 'تم اقتراح موعد جديد لك',
    'aptDetail.statusConfirmed': 'تم تأكيد الموعد',
    'aptDetail.statusCompleted': 'تم إتمام الموعد',
    'aptDetail.statusCancelled': 'تم إلغاء الموعد',
    'calendar.weekPrefix': 'أ',
    'calendar.closed': 'مغلق',
    'calendar.aptShort': 'موعد',
    'calendar.freePlural': 'متاح',
    'calendar.nonWorkingDay': 'يوم عطلة',
    'calendar.closedNoSlot': 'مغلق · لا توجد مواعيد',
    'calendar.consultantsLabel': 'المستشارون:',
    'calendar.workdaysSubtitle': 'تعديل أيام العمل بحرية · متزامن لحظيًا',
    'calendar.workdaysRealtime': 'أي تعديل يحدّث فورًا التقويم وحجوزات العملاء.',
    'calendar.presetMonFri': 'إث–جم',
    'calendar.presetMonSat': 'إث–سب',
    'calendar.preset7d': '7/7',
    'calendar.syncing': 'جارٍ المزامنة…',
    'calendar.realtimeActive': 'فوري',
    'calendar.editWorkdays': 'تعديل أيام العمل',
    'calendar.outOfRangeNotice': 'مواعيد خارج الساعات المعتادة ({open} – {close}):',
    'calendar.staffLabel': 'المختص:',
    'calendar.toAssign': 'بانتظار التعيين',
    'calendar.inProgress': 'جارٍ:',
    'calendar.until': 'حتى',
    'calendar.unavailable': 'غير متاح',
    'calendar.organized': 'منظم',
    'calendar.releaseBtn': 'تحرير',
    'calendar.free': 'متاح',
    'calendar.availShort': 'متاح',
    'calendar.organizeOrBlock': 'تنظيم / حظر',
    'calendar.authTitle': 'سجّل الدخول لإدارة التقويم',
    'calendar.authDetail': 'تُحفظ المواعيد والفترات المحجوزة في Firestore.',
    'calendar.noCompanyTitle': 'لم يتم تحديد مؤسسة',
    'calendar.noCompanyDetail': 'أنشئ مؤسسة أولًا من لوحة تحكم المؤسسة.',
    'calendar.addModalBadge': 'تنظيم التقويم',
    'calendar.addModalTitle': 'تنظيم أو حظر فترة زمنية',
    'calendar.addModalSub': 'احظر فترة محددة أو أضف استراحة أو عدم توفر.',
    'calendar.targetDateLabel': 'التاريخ المستهدف',
    'calendar.startLabel': 'البداية',
    'calendar.endLabel': 'النهاية',
    'calendar.labelField': 'عنوان الفترة',
    'calendar.labelPlaceholder': 'مثال: استراحة غداء، اجتماع داخلي…',
    'calendar.saveSlotBtn': 'حفظ هذه الفترة',
    'calendar.slotRangeError': 'يجب أن يكون وقت النهاية بعد وقت البداية.',
    'calendar.slotSaveError': 'تعذّر حفظ الفترة الزمنية.',
    'calendar.acceptError': 'تعذّر تأكيد هذا الموعد.',
    'calendar.exportTitle': 'المزامنة وتصدير iCal',
    'calendar.exportSub': 'استورد جدولك إلى Google Calendar أو Outlook.',
    'calendar.exportNoData': 'لا توجد مواعيد نشطة للتصدير حاليًا.',
    'calendar.exportCountNote': '{count} موعد نشط جاهز للاستيراد في تقويمك الخارجي.',
    'calendar.downloadIcs': 'تنزيل ملف .ics',
    'calendar.openIcal': 'فتح في Google Calendar / iCal',
    'analytics.authTitle': 'سجّل الدخول لعرض مؤشرات الأداء',
    'analytics.authDetail': 'تتزامن بيانات التحويل والتقارير الشهرية لحظيًا.',
    'analytics.noCompanyTitle': 'لا توجد مؤسسة نشطة',
    'analytics.noCompanyDetail': 'أنشئ مؤسسة لعرض الإحصائيات.',
    'analytics.totalVolume': 'إجمالي المواعيد',
    'analytics.aptUnit': 'موعد',
    'analytics.confirmedCompletedSub': '{count} مؤكد / مكتمل',
    'analytics.conversionRate': 'معدل التحويل',
    'analytics.netOfCancelled': 'الصافي دون الملغاة: {pct} %',
    'analytics.forecastRevenue': 'الإيراد المتوقع',
    'analytics.confirmedPrefix': 'المؤكد: {amount}',
    'analytics.emergenciesPriority': 'الطوارئ / الأولوية',
    'analytics.ofTotal': '{pct} % من الإجمالي',
    'analytics.monthlySummary': 'الملخص الشهري — {month}',
    'analytics.conversionFunnelSub': 'معدل التحويل والإلغاءات والإيرادات المفصلة للفترة.',
    'analytics.downloadPdf': 'تنزيل PDF',
    'analytics.grossConversion': 'التحويل الإجمالي (المؤكد / الطلبات)',
    'analytics.netConversion': 'التحويل الصافي (باستثناء الملغاة)',
    'analytics.cancelRate': 'معدل الإلغاء',
    'analytics.confirmedRevenueSub': 'الإيراد المؤكد لشهر {month}',
    'analytics.forecastPrefix': 'المتوقع: {amount}',
    'analytics.urgencyBreakdownTitle': 'التوزيع حسب الأولوية',
    'analytics.aiQualificationSub': 'تصنيف تلقائي بالذكاء الاصطناعي لطلبات الشهر.',
    'analytics.aiQualifiedCases': '{count} / {total} ملف مصنف عبر Gemini AI',
    'analytics.servicePerformanceTitle': 'الأداء حسب الخدمة ({month})',
    'analytics.tableService': 'الخدمة',
    'analytics.tableRequests': 'الطلبات',
    'analytics.tableConfirmed': 'المؤكدة',
    'analytics.tableRate': 'النسبة',
    'analytics.tableRevenue': 'الإيراد المتوقع',
    'analytics.noDataForMonth': 'لا توجد بيانات لهذه الفترة.',
    'analytics.close': 'إغلاق',
    'analytics.emptyMonthNotice': 'لا توجد مواعيد مسجلة في {month}. ستظهر المواعيد الجديدة هنا لحظيًا.',
    'catalog.authTitle': 'سجّل الدخول لإدارة الكتالوج',
    'catalog.authDetail': 'الخدمات والأسعار وأعضاء الفريق محفوظة في Firestore.',
    'catalog.noCompanyTitle': 'لم يتم تحديد مؤسسة',
    'catalog.noCompanyDetail': 'أنشئ مؤسسة من لوحة التحكم.',
    'catalog.servicesSubtitle': 'دليل المدد والأسعار.',
    'catalog.serviceNamePh': 'اسم الخدمة',
    'catalog.categoryPh': 'الفئة',
    'catalog.durationPh': 'المدة (دقيقة)',
    'catalog.pricePh': 'السعر',
    'catalog.noServices': 'لا توجد خدمات مسجلة.',
    'catalog.active': 'نشطة',
    'catalog.inactive': 'غير نشطة',
    'catalog.staffSubtitle': 'المختصون المتاحون للمواعيد.',
    'catalog.fullNamePh': 'الاسم الكامل',
    'catalog.rolePh': 'الوظيفة / المسمى',
    'catalog.specialtyPh': 'التخصص',
    'catalog.noStaff': 'لا يوجد أعضاء مسجلون.',
    'catalog.staffActive': 'نشط',
    'catalog.staffAbsent': 'غائب',
    'catalog.saveError': 'تعذّر الحفظ.',
    'dashboard.authTitle': 'سجّل الدخول لإدارة مؤسستك',
    'dashboard.authDetail': 'اطّلع على إحصائيات اليوم والمواعيد والطلبات الواردة لمؤسستك.',
    'dashboard.createFirstTitle': 'أنشئ مؤسستك الأولى',
    'dashboard.createFirstDesc': 'لا توجد مؤسسة مرتبطة بهذا الحساب حاليًا.',
    'dashboard.createMyCompany': 'إنشاء مؤسستي',
    'dashboard.realtimeAlertsCount': '{count} إشعار جديد لحظيًا',
    'dashboard.newRequestReceived': 'تم استلام طلب جديد',
    'dashboard.cleanFinished': 'تنظيف المكتملة',
    'dashboard.deleting': 'جارٍ الحذف…',
    'dashboard.deleteCount': 'حذف ({count})',
    'dashboard.noAptsTitle': 'لا توجد مواعيد في هذا العرض',
    'dashboard.noAptsDetail': 'استخدم «موعد جديد» أو انتظر طلبًا من عميل.',
    'dashboard.newBadge': 'جديد',
    'dashboard.todayPrefix': 'اليوم',
    'dashboard.analyzeAiTitle': 'تحليل عبر إيفلان (الذكاء الاصطناعي)',
    'dashboard.deleteAptAria': 'حذف هذا الموعد',
    'dashboard.allHandled': 'تمت معالجة جميع الطلبات الواردة.',
    'dashboard.proposeBtn': 'اقتراح موعد',
    'dashboard.dismissNotifAria': 'حذف الإشعار',
    'dashboard.companyLogoLabel': 'شعار المؤسسة',
    'dashboard.companyLogoHint': 'يظهر للعملاء في الدليل وأثناء المحادثات.',
    'dashboard.createCompanySubmit': 'إنشاء المؤسسة',
    'dashboard.createCompanyError': 'تعذّر إنشاء المؤسسة.',
    'dashboard.analyzeError': 'تعذّر إتمام التحليل الذكي. اختر موعدًا يدويًا.',
    'dashboard.decisionError': 'تعذّر تنفيذ الإجراء.',
    'dashboard.deleteError': 'تعذّر الحذف.',
    'dashboard.cleanError': 'تعذّر مسح الإشعارات.',
    'dashboard.pageTitle': 'RDV Pro — لوحة تحكم المؤسسة',
    'dashboard.pageTitleAlert': '({count}) طلب جديد · RDV Pro',
    'settings.authTitle': 'سجّل الدخول لإعداد مؤسستك',
    'settings.authDetail': 'يحق للمالك المسجّل فقط تعديل الملف العام والتذكيرات وتعليمات السكرتير الذكي.',
    'settings.noCompanyTitle': 'لا توجد مؤسسة مرتبطة',
    'settings.noCompanyDetail': 'أنشئ مؤسسة أولًا من لوحة تحكم المؤسسة.',
    'settings.syncDaysError': 'تعذّرت مزامنة أيام العمل.',
    'settings.saveProfileError': 'فشل حفظ الملف.',
    'settings.savePrefsError': 'فشل حفظ التفضيلات.',
    'settings.syncUpdateError': 'تعذّر تحديث المزامنة.',
    'settings.autoEmail30mTitle': 'بريد ذكي تلقائي قبل الموعد بـ 30 دقيقة',
    'settings.autoEmail30mDesc': 'يكتب الذكاء الاصطناعي ويرسل بريد تذكير تلقائيًا للعميل قبل 30 دقيقة من كل موعد مؤكد.',
    'settings.reminder24h': 'تذكير تلقائي قبل 24 ساعة',
    'settings.reminder2h': 'تذكير SMS/Push قبل ساعتين',
    'settings.followUpMsg': 'رسالة متابعة بعد الموعد',
    'settings.manageEmailTemplates': 'إدارة قوالب البريد ({count})',
    'settings.remindersSaved': 'تم حفظ التذكيرات',
    'settings.saveReminders': 'حفظ التذكيرات',
    'settings.soundPushTitle': 'نغمة الرسائل والطلبات وإشعارات المتصفح',
    'settings.soundPushDesc': 'اضبط النغمة وتنبيهات المتصفح المستخدمة عند وصول رسائل أو طلبات عاجلة.',
    'settings.soundOn': 'الصوت مفعّل',
    'settings.soundOff': 'الصوت مكتوم',
    'settings.enablePush': 'تفعيل إشعارات المتصفح',
    'settings.pushActive': 'إشعارات المتصفح نشطة',
    'settings.pushPaused': 'الإشعارات متوقفة',
    'settings.pushBlocked': 'الإشعارات محظورة',
    'settings.testSoundPush': 'اختبار الصوت والإشعار',
    'settings.volumeLabel': 'مستوى الصوت',
    'settings.escalateUrgent': 'تعزيز الصوت للطلبات العاجلة',
    'settings.urgentOnlyPush': 'قصر إشعارات المتصفح على الطلبات العاجلة',
    'settings.pushUnsupportedMsg': 'إشعارات المتصفح غير مدعومة هنا — تبقى التنبيهات الصوتية والمرئية نشطة.',
    'settings.pushEnabledMsg': 'تم تفعيل إشعارات المتصفح.',
    'settings.pushDeniedMsg': 'الإذن محظور من المتصفح: اسمح بالإشعارات من إعدادات الموقع.',
    'settings.pushTestSentMsg': 'تم تشغيل النغمة وإرسال إشعار المتصفح.',
    'settings.pushTestBlockedMsg': 'تم تشغيل النغمة. إشعار النظام محظور من المتصفح.',
    'settings.pushTestSoundMsg': 'تم تشغيل نغمة التنبيه العاجل.',
    'settings.pushTestMutedMsg': 'تم الاختبار (الصوت مكتوم حاليًا).',
    'settings.bufferMinutes': 'وقت الفاصل بين المواعيد (دقيقة)',
    'settings.customInstructions': 'تعليمات مخصصة',
    'settings.instructionsPh': 'مثال: منح الأولوية للحالات العاجلة صباحًا.',
    'settings.calendarIcsSync': 'مزامنة التقويم (.ics)',
    'settings.statusPrefix': 'الحالة:',
    'settings.connected': 'متصل',
    'settings.notConnected': 'غير متصل',
    'settings.enable': 'تفعيل',
    'settings.disable': 'إيقاف',
    'settings.deleteAccountErr': 'تعذّر حذف الحساب حاليًا.',
    'clientHome.authTitle': 'سجّل الدخول لمتابعة مواعيدك',
    'clientHome.authDetail': 'يمكنك تصفح المؤسسات المفتوحة أو تسجيل الدخول لحفظ حجوزاتك.',
    'clientHome.bookedToast': 'تم حجز الموعد لدى {company} — {date} الساعة {time}',
    'clientHome.viewTracking': 'عرض المتابعة',
    'clientHome.noMatchingCompany': 'لا توجد مؤسسة تطابق «{query}».',
    'clientHome.aiAutoOption': 'تحديد تلقائي (AI)',
    'clientHome.availCount': '{count} متاح',
    'clientHome.selectCompanyErr': 'يرجى اختيار مؤسسة.',
    'clientHome.selectValidTimeErr': 'يرجى اختيار وقت صالح.',
    'clientHome.explainNeedErr': 'يرجى وصف سبب موعدك باختصار.',
    'clientHome.closedDayErr': 'هذه المؤسسة مغلقة يوم {day} ({date}). اختر يومًا آخر.',
    'clientHome.slotFullErr': 'الموعد في {time} يوم {date} مكتمل لهذا الاختيار. اختر وقتًا آخر.',
    'clientHome.bookingError': 'تعذّر إنشاء الموعد.',
    'clientHome.defaultProfession': 'عميل فردي',
    'clientProfile.professionPh': 'فرد، مهندس معماري…',
    'clientProfile.saveError': 'تعذّر الحفظ.',
    'clientProfile.deleteError': 'تعذّر الحذف.',
    'home.sessionChecking': 'جارٍ التحقق من جلستك…',
    'home.privacyPolicy': 'سياسة الخصوصية',
    'home.termsOfUse': 'شروط الاستخدام',
    'home.understood': 'مفهوم',
    'home.legalPrivacyP1': 'يجمع RDV Pro فقط البيانات اللازمة لإنشاء ملفك الشخصي وتنسيق المواعيد والمراسلة الفورية بين العملاء والمؤسسات.',
    'home.legalPrivacyP2': 'تُحفظ بياناتك بأمان في Firebase Firestore وفق قواعد وصول صارمة مرتبطة بهويتك.',
    'home.legalPrivacyP3': 'يمكنك تعديل بياناتك أو حذف حسابك نهائيًا في أي وقت.',
    'home.legalTermsP1': 'يتيح RDV Pro للأفراد طلب المواعيد وللمؤسسات إدارة جداولها وخدماتها وتذكيراتها التلقائية.',
    'home.legalTermsP2': 'تساعد اقتراحات السكرتير الذكي في التصنيف والجدولة، مع بقاء التأكيد النهائي للمؤسسة.',
    'home.legalTermsP3': 'يلتزم كل مستخدم بتقديم بيانات اتصال دقيقة واحترام المواعيد المؤكدة.',
    'home.termsAcceptPrefix': 'بالتسجيل، فإنك توافق على',
    'home.termsAnd': 'و',
    'home.fillCompanyErr': 'أدخل اسم المؤسسة والمنطقة.',
    'home.fillNameErr': 'أدخل اسمك الكامل.',
    'home.emailRequiredErr': 'يرجى إدخال بريد إلكتروني صالح.',
    'home.passwordLengthErr': 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.',
    'home.providerCancelErr': 'تم إلغاء المصادقة أو مقاطعتها.',
    'home.noAccountFoundErr': 'لا يوجد حساب بهذا البريد. اضغط «إنشاء حساب» للتسجيل.',
    'home.authErr': 'تعذّر إتمام المصادقة.',
    'home.emailGuideTitle': 'مطلوب التفعيل في Firebase Auth',
    'home.emailGuideIntro': 'تسجيل الدخول بالبريد وكلمة المرور معطّل في مشروع Firebase. فعّله خلال 30 ثانية:',
    'home.emailGuideStep1': '1. افتح Firebase Console → Authentication → Sign-in method.',
    'home.emailGuideStep2': '2. انقر Add new provider → Email/Password.',
    'home.emailGuideStep3': '3. فعّل Enable ثم انقر Save.',
    'home.emailGuideStep4': '4. عد إلى هنا وأعد المحاولة.',
    'home.fbGuideTitle': 'مطلوب إعداد تسجيل الدخول عبر فيسبوك',
    'home.fbGuideIntro': 'لإكمال إعداد Facebook Login في Firebase:',
    'home.fbGuideStep1': '1. فعّل Facebook في Firebase Console → Authentication → Sign-in method.',
    'home.fbGuideStep2': '2. أدخل App ID وApp Secret من Meta for Developers.',
    'home.fbGuideStep3': '3. أضف {domain} إلى Authorized domains وروابط إعادة التوجيه في Meta.',
    'home.fbGuideStep4': '4. في الأثناء يمكنك استخدام «المتابعة عبر جوجل» أدناه.',
    'modals.agreedSlot': 'الوقت المتفق عليه',
    'modals.alternative': 'بديل',
    'modals.editSlotTitle': 'تعديل الموعد',
    'modals.proposeSlotTitle': 'اقتراح موعد',
    'modals.forClient': 'لـ {name}',
    'modals.agreedDate': 'التاريخ المتفق عليه',
    'modals.proposedDate': 'التاريخ المقترح',
    'modals.agreedTime': 'الوقت المتفق عليه',
    'modals.proposedTime': 'الوقت المقترح',
    'modals.assignedStaff': 'المختص المعيّن',
    'modals.unassigned': 'غير معيّن',
    'modals.saveSlotBtn': 'حفظ في هذا الموعد',
    'modals.sendProposalBtn': 'إرسال الاقتراح',
    'modals.acceptBlockBtn': 'قبول وحجز هذا الوقت',
    'modals.proposalError': 'تعذّر حفظ الاقتراح.',
    'modals.newRequestBadge': 'طلب جديد',
    'modals.aiBanner': 'يمكن تحليل طلبك وتصنيفه تلقائيًا قبل حفظه في التقويم.',
    'modals.desiredService': 'الخدمة المطلوبة',
    'modals.aiIdentifyOpt': 'دع الذكاء الاصطناعي يحددها',
    'modals.desiredStaff': 'المختص المفضل',
    'modals.anyStaff': 'أي مختص',
    'modals.clientNamePh': 'الاسم الكامل',
    'modals.reasonLabel': 'سبب الطلب',
    'modals.reasonPh': 'صف حاجتك والأوقات المناسبة لك…',
    'modals.analyzingAi': 'جارٍ التحليل الذكي…',
    'modals.analyzeMyRequest': 'تحليل طلبي',
    'modals.savingFirestore': 'جارٍ الحفظ في Firestore…',
    'modals.sendMyRequest': 'إرسال طلبي',
    'modals.noCompanyErr': 'لم يتم تحديد مؤسسة.',
    'modals.enterReasonErr': 'أدخل السبب أولًا (4 أحرف على الأقل).',
    'modals.analyzeErr': 'التحليل الذكي غير متاح حاليًا.',
    'modals.submitErr': 'تعذّر حفظ الطلب.',
    'modals.aiPanelTitle': 'تحليل إيفلان · السكرتير الذكي',
    'modals.confidenceLabel': 'الثقة {pct} %',
    'modals.priorityLabel': 'الأولوية',
    'modals.estDurationLabel': 'المدة المقدرة',
    'modals.staffLabel': 'المختص',
    'modals.recommendedSlotLabel': 'الموعد الموصى به',
    'modals.prepLabel': 'التحضير المقترح',
    'modals.suggestedReplyLabel': 'الرد المقترح للعميل',
    'modals.copied': 'تم النسخ',
    'modals.copy': 'نسخ',
    'modals.saveProposalBtn': 'حفظ كاقتراح',
    'modals.saveProposalHint': 'يحدّث الموعد في Firestore بهذا التوقيت.',
    'modals.minutesUnit': 'دقيقة',
    'avail.title': 'محلل التوفر بالذكاء الاصطناعي',
    'avail.historyForDate': 'السجل والسعة ليوم {date}',
    'avail.capacity': 'السعة',
    'avail.staffShort': 'مختص',
    'avail.dayLoad': 'ضغط اليوم',
    'avail.history': 'السجل',
    'avail.aptsShort': 'موعد',
    'avail.historySplit': 'التوزيع التاريخي:',
    'avail.morningAfternoon': '{m} % صباحًا · {a} % مساءً',
    'avail.peaks': 'الذروة:',
    'avail.quietHours': 'الأوقات الهادئة:',
    'avail.insufficient': 'غير كافٍ',
    'avail.analyzing': 'جارٍ تحليل السعة والسجل…',
    'avail.suggestOptimal': 'اقتراح أفضل الأوقات',
    'avail.aiSummary': 'ملخص السعة الذكي',
    'avail.estOccupancy': 'نسبة الإشغال المتوقعة:',
    'avail.recommendedSlotsTitle': 'أفضل الأوقات الموصى بها للعملاء',
    'avail.suggestedStaff': 'المختص المقترح:',
    'avail.openToClients': 'متاح للعملاء',
    'avail.publishToClients': 'نشر للعملاء',
    'avail.proposeTo': 'اقتراح على {name}',
    'avail.errorFallback': 'تعذّر إتمام تحليل التوفر الذكي.',
    'emailTpl.badge': 'قوالب بريد مخصصة',
    'emailTpl.title': 'تخصيص البريد وتذكير 30 دقيقة الذكي',
    'emailTpl.subtitle': 'أنشئ أو عدّل أو انسخ القوالب. يُستخدم قالب «تذكير 30 دقيقة» لإرسال البريد تلقائيًا للعميل قبل الموعد.',
    'emailTpl.tab30m': 'تذكير 30 دقيقة',
    'emailTpl.tabConfirm': 'تأكيد',
    'emailTpl.tabSlot': 'موعد مقترح',
    'emailTpl.tabCancel': 'إلغاء',
    'emailTpl.resetDefault': 'استعادة الافتراضي',
    'emailTpl.addTemplate': 'إضافة قالب',
    'emailTpl.editTitle': 'تعديل القالب',
    'emailTpl.newTitle': 'قالب مخصص جديد',
    'emailTpl.customBadge': 'مخصص',
    'emailTpl.nameLabel': 'اسم القالب',
    'emailTpl.namePh': 'مثال: تذكير 30 دقيقة أو تأكيد العيادة',
    'emailTpl.eventLabel': 'نوع الحدث المرتبط',
    'emailTpl.subjectLabel': 'موضوع البريد',
    'emailTpl.subjectPh': 'موضوع البريد…',
    'emailTpl.insertVar': 'إدراج متغير ديناميكي:',
    'emailTpl.bodyLabel': 'محتوى الرسالة',
    'emailTpl.bodyPh': 'اكتب نص البريد باستخدام المتغيرات…',
    'emailTpl.livePreview': 'معاينة مباشرة (مثال عميل)',
    'emailTpl.previewSubject': 'الموضوع:',
    'emailTpl.previewBody': '(محتوى الرسالة فارغ)',
    'emailTpl.emptySub': '(بدون موضوع)',
    'emailTpl.cancelEdit': 'إلغاء التعديل',
    'emailTpl.saving': 'جارٍ الحفظ…',
    'emailTpl.saveTemplate': 'حفظ القالب',
    'emailTpl.existingTemplates': 'القوالب المحفوظة ({count})',
    'emailTpl.noneFound': 'لا يوجد قالب لهذا التصنيف. انقر «إضافة قالب» أو «استعادة الافتراضي».',
    'emailTpl.defaultTag': 'افتراضي',
    'emailTpl.copyBtn': 'نسخ',
    'emailTpl.editBtn': 'تعديل',
    'emailTpl.deleteBtn': 'حذف',
    'emailTpl.confirmDeleteBtn': 'تأكيد',
    'emailTpl.cancelDeleteBtn': 'إلغاء',
    'emailTpl.savedSuccess': 'تم حفظ قالب البريد.',
    'emailTpl.deletedSuccess': 'تم حذف قالب البريد.',
    'emailTpl.resetSuccess': 'تمت تهيئة القوالب الافتراضية.',
    'emailTpl.saveErr': 'تعذّر حفظ القالب.',
    'emailTpl.deleteErr': 'تعذّر الحذف.',
    'emailTpl.resetErr': 'تعذّرت التهيئة.',
    'companyMap.selectCompany': 'اختر مؤسسة لعرض موقعها الجغرافي.',
    'companyMap.awaitingGeo': 'الخريطة التفاعلية بانتظار الموقع الجغرافي.',
    'companyMap.loadingMap': 'جارٍ تحميل الخريطة…',
    'companyMap.yourLocation': 'موقعك الحالي',
    'companyMap.gpsUnavailable': 'معالم خرائط جوجل غير متوفرة حاليًا.',
    'companyMap.landmarksFallback': 'المسار المباشر إلى المؤسسة متاح.',
    'pwa.installBtn': 'تثبيت التطبيق',
    'pwa.installIosBtn': 'تثبيت (iOS)',
    'pwa.installTooltip': 'تثبيت RDV Pro على جهازك',
    'pwa.iosGuideTitle': 'تثبيت RDV Pro على iPhone / iPad',
    'pwa.iosStep1': 'اضغط على زر المشاركة في شريط Safari.',
    'pwa.iosStep2': 'مرّر للأسفل ثم اختر «إضافة إلى الشاشة الرئيسية».',
    'pwa.offlineBanner': 'غير متصل — يتم عرض البيانات المخزنة مؤقتًا',
  },
  zh: {
    'nav.home': '首页',
    'nav.calendar': '日历',
    'nav.messages': '消息',
    'nav.analytics': '财务规划',
    'nav.settings': '设置',
    'nav.catalog': '服务与团队',
    'nav.book': '预约',
    'nav.assistant': 'Evlan · AI 助手',
    'nav.profile': '个人资料',
    'nav.clientSpace': '客户端',
    'nav.companySpace': '企业端',
    'nav.dataBi': '数据与 BI',
    'header.login': '登录',
    'header.connect': '登录',
    'header.logout': '退出登录',
    'header.onlineActive': '在线 · 正常运行',
    'header.offlineCache': '离线 · 本地缓存',
    'header.recentActivity': '近期动态',
    'header.clearAll': '全部清除',
    'header.noNotifications': '暂无最新通知。',
    'header.deleteNotification': '删除此通知',
    'header.close': '关闭',
    'header.back': '返回',
    'welcome.title': '欢迎',
    'welcome.subtitle':
      '轻松向全球认证机构预约，或实时管理您的专业日程与自动提醒。',
    'welcome.login': '登录',
    'welcome.register': '注册',
    'login.title': '登录',
    'login.subtitle': '使用 Facebook 或 Google 账号直接访问您的企业或个人账户。',
    'login.facebook': '使用 Facebook 登录',
    'login.google': '使用 Google 登录',
    'login.or': '或',
    'login.noAccount': '还没有账号？',
    'login.exploreGuest': '以访客身份浏览目录',
    'prefs.title': '语言、主题与国际化设置',
    'prefs.subtitle': '自定义界面语言、显示主题和国际化偏好设置。',
    'prefs.languageLabel': '应用语言',
    'prefs.themeLabel': '显示主题',
    'prefs.themeLight': '浅色',
    'prefs.themeDark': '深色',
    'prefs.themeSystem': '跟随系统',
    'prefs.internationalTitle': '国际使用偏好',
    'prefs.internationalSubtitle': '选择国家后将自动设置对应的电话区号与货币单位。',
    'prefs.countryLabel': '默认国家 / 地区',
    'prefs.currencyLabel': '国际货币（按国家自动设置）',
    'prefs.currencyAutoBadge': '已根据国家自动匹配',
    'prefs.gpsTitle': 'GPS 定位权限',
    'prefs.gpsSubtitle': '用于按距离筛选附近机构并生成准确路线导航。',
    'prefs.gpsGranted': '已授权 GPS',
    'prefs.gpsPrompt': '需要 GPS 授权',
    'prefs.gpsDenied': '浏览器已拦截 GPS',
    'prefs.gpsUnsupported': '不支持 GPS',
    'prefs.gpsUnknown': 'GPS 状态待确认',
    'prefs.gpsRequestBtn': '授权 GPS 定位',
    'prefs.gpsRefreshBtn': '刷新我的 GPS 位置',
    'prefs.gpsLocating': '正在定位…',
    'prefs.gpsDeniedHelp':
      '浏览器已阻止位置权限。请在网站设置中允许定位后重试。',
    'prefs.gpsTimeout': 'GPS 定位超时。请确认已开启定位或 Wi-Fi 后重试。',
    'prefs.gpsUnavailable': '当前无法获取 GPS 信号。请重试或手动输入地址。',
    'prefs.saved': '偏好设置已保存',
    'phone.codeLabel': '区号',
    'phone.numberPlaceholder': '电话号码',
    'gps.bannerTitle': 'GPS 定位',
    'gps.bannerPromptDetail': '开启 GPS 定位权限，随时发现全球范围内距离您最近的机构。',
    'gps.bannerDeniedDetail': 'GPS 访问被阻止。请在浏览器设置中允许定位以按距离排序。',
    'gps.bannerAllowBtn': '开启 GPS',
    'gps.bannerDismissBtn': '稍后',
    'gps.nearMe': '附近机构 (GPS)',
    'gps.nearMeActive': 'GPS 排序已开启',
    'gps.companyLocationSection': '位置与地理定位',
    'gps.viewOnMaps': '在地图查看',
    'gps.directions': '路线导航',
    'gps.copyGps': 'GPS',
    'gps.copied': '已复制',
    'gps.aiLandmarks': '交通与周边地标 (Google Maps AI)',
    'gps.refreshLandmarks': '刷新交通地标 (Google Maps)',
    'gps.useCurrentGps': '使用当前 GPS 位置',
    'gps.locateAddress': '在地图上定位地址',
    'gps.countryField': '国家',
    'gps.localityField': '地区 / 城市',
    'gps.addressField': '详细地址 / 街区',
    'gps.pickerTitle': '地区、国家与地理定位',
    'gps.pickerSubtitle': '在创建账户时保存，并向客户展示以供导航。',
    'gps.pickerHint': '点击地图或拖动标记以微调定位',
    'home.step3Title': '创建您的 RDV Pro 账户',
    'home.step3Subtitle': '请选择您要注册的企业账户或个人客户账户类型。',
    'home.companyBadge': '企业 / 机构',
    'home.companyDesc': '适用于公司、诊所、机构及独立专业人士。',
    'home.createCompanyBtn': '创建企业账户',
    'home.clientBadge': '个人用户',
    'home.clientDesc': '适用于管理个人预约和个人资料的客户。',
    'home.createClientBtn': '创建个人账户',
    'home.alreadyRegistered': '已在 RDV Pro 注册？',
    'home.backToChoice': '返回选择账户类型',
    'home.newCompanyTitle': '配置您的企业',
    'home.newCompanySub': '填写企业信息、国际电话区号、国家与 GPS 定位。',
    'home.newClientTitle': '填写您的个人资料',
    'home.newClientSub': '完善您的联系信息、国家与带区号的电话号码。',
    'home.structureName': '机构名称',
    'home.sector': '行业领域',
    'home.publicPhone': '联系电话',
    'home.companyEmail': '企业邮箱',
    'home.passwordLabel': '密码（用于邮箱注册）',
    'home.passwordPlaceholder': '至少 6 个字符',
    'home.createCompanyEmailBtn': '使用邮箱创建企业账户',
    'home.finishWithFacebook': '完成并绑定 Facebook',
    'home.finishWithGoogle': '完成并绑定 Google',
    'home.createClientEmailBtn': '使用邮箱创建个人账户',
    'home.saveClientAuthBtn': '保存并进入客户端',
    'home.saveCompanyAuthBtn': '创建并进入企业端',
    'settings.title': '设置',
    'settings.account': '企业账户',
    'settings.editProfileTab': '编辑资料',
    'settings.openingHoursTab': '营业时间',
    'settings.openingTime': '开始时间',
    'settings.closingTime': '结束时间',
    'settings.avgDuration': '平均时长（分钟）',
    'settings.preferences': '语言、主题与国际化',
    'settings.notifications': '通知提醒',
    'settings.emailTemplates': '自定义邮件模板',
    'settings.servicesCatalog': '服务与目录',
    'settings.ai': 'AI 秘书设置',
    'settings.security': '安全与数据',
    'settings.save': '保存',
    'settings.saved': '已保存至 Firestore',
    'settings.logout': '退出登录',
    'settings.logoutDesc': '退出当前登录状态以切换企业或账户。',
    'settings.deleteAccount': '永久删除账户',
    'settings.deleteAccountDesc': '永久删除您在 RDV Pro 的账户、数据及访问权限。',
    'settings.quickAiPlaceholder': '为 Evlan 添加快速指令…',
    'settings.aiActive': 'AI 已启用',
    'settings.aiPaused': 'AI 已暂停',
    'clientProfile.sectionTitle': '客户个人资料',
    'clientProfile.personalInfo': '个人信息',
    'clientProfile.personalInfoSub': '将自动同步至您的预约记录。',
    'clientProfile.photoLabel': '您的头像',
    'clientProfile.fullName': '姓名',
    'clientProfile.personalEmail': '个人邮箱',
    'clientProfile.companyEmail': '工作邮箱（可选）',
    'clientProfile.phone': '联系电话',
    'clientProfile.country': '国家',
    'clientProfile.city': '城市',
    'clientProfile.profession': '职业 / 行业',
    'clientProfile.saveBtn': '保存并查看服务',
    'clientProfile.createBtn': '创建账户并查看服务',
    'clientProfile.goToBooking': '直接前往预约页面',
    'clientProfile.alreadyClient': '已有账户？点此登录',
    'clientHome.sectionTitle': '客户预约台',
    'clientHome.heading': '安排您的预约',
    'clientHome.step1': '01. 选择企业 / 机构',
    'clientHome.step2': '02. 预约详情',
    'clientHome.step3': '03. 日期与时段',
    'clientHome.step4': '04. 地理定位',
    'clientHome.searchPlaceholder': '按名称、行业、地区、国家或地址搜索…',
    'clientHome.serviceLabel': '服务项目（目录）',
    'clientHome.staffLabel': '顾问 / 专员',
    'clientHome.priorityLabel': '紧急程度',
    'clientHome.reasonLabel': '预约事由',
    'clientHome.reasonPlaceholder': '请简要描述您的需求…',
    'clientHome.dateLabel': '日期',
    'clientHome.timeLabel': '时间',
    'clientHome.confirmBtn': '确认并提交预约',
    'clientHome.googleAndBookBtn': 'Google 登录并预约',
    'clientHome.offlineNotice': '网络已断开 — 您仍可通过本地缓存查看日程与空闲时段',
    'clientHome.noSlotDay': '当天暂无空闲时段',
    'clientHome.closedDay': '当天休息 — 无可用时段',
    'dashboard.sectionTitle': '企业管理后台',
    'dashboard.newRequest': '新建预约',
    'dashboard.todayApts': '今日预约',
    'dashboard.pendingApts': '待处理',
    'dashboard.freeSlots': '空闲时段',
    'dashboard.registeredApts': '已登记预约',
    'dashboard.incomingRequests': '预约请求',
    'dashboard.filterAll': '全部',
    'dashboard.filterPending': '待处理',
    'dashboard.filterProposed': '已提议',
    'dashboard.filterConfirmed': '已确认',
    'dashboard.filterCompleted': '已完成',
    'dashboard.accept': '接受',
    'dashboard.decline': '拒绝',
    'dashboard.complete': '完成',
    'dashboard.edit': '修改',
    'dashboard.delete': '删除',
    'dashboard.proposeSlot': '提议时段',
    'dashboard.open': '打开',
    'catalog.title': '服务与团队',
    'catalog.subtitle': '配置可预约的服务项目与顾问团队。',
    'catalog.services': '服务列表',
    'catalog.staff': '团队与顾问',
    'catalog.addService': '添加到目录',
    'catalog.addStaff': '添加团队成员',
    'catalog.autoCurrencyHint': '货币已根据国家自动设定',
    'calendar.title': '日程日历',
    'calendar.workdaysBtn': '工作日设置',
    'calendar.exportIcal': '导出 (.ics)',
    'calendar.addBlock': '锁定时间段',
    'calendar.offlineNotice': '离线模式 — 正在展示本地缓存的日程',
    'analytics.title': '运营数据与分析',
    'analytics.subtitle': '实时统计、转化率及月度 PDF 报告。',
    'analytics.exportCsv': '导出 CSV',
    'analytics.monthlyPdf': '月度 PDF 报告',
    'messages.title': '消息中心',
    'messages.conversations': '会话列表',
    'messages.searchPlaceholder': '按姓名或事由筛选…',
    'messages.send': '发送',
    'messages.writePlaceholder': '输入消息…',
    'nav.assistantShort': 'Evlan',
    'layout.textAndAudio': '文本与语音',
    'layout.mainNavAria': '主导航',
    'layout.sideMenuAria': '侧边菜单',
    'layout.mobileNavAria': '移动端导航栏',
    'layout.yourPhoto': '您的头像',
    'layout.companyLogo': '企业标志',
    'layout.guest': '访客',
    'layout.unreadCount': '{count} 条未读',
    'layout.markRead': '已读',
    'layout.newRequest': '新建请求',
    'layout.openClientSpace': '打开客户端',
    'layout.openCompanySpace': '打开企业端',
    'authGate.defaultTitle': '登录以访问您的 Firestore 数据',
    'authGate.defaultDetail': '您的资料、预约与消息受 Firebase 身份验证保护。',
    'authGate.continueFacebook': '使用 Facebook 继续',
    'authGate.continueGoogle': '使用 Google 继续',
    'query.loading': '加载中',
    'query.errorTitle': '无法加载这些信息',
    'query.errorDetail': '请检查网络连接后重试。',
    'query.retry': '重试',
    'query.emptyTitle': '暂无内容',
    'query.emptyDetail': '新增的数据将实时显示在这里。',
    'imagePicker.change': '更换',
    'imagePicker.upload': '上传',
    'imagePicker.remove': '移除',
    'imagePicker.errorFallback': '无法加载此图片。',
    'common.flexibleTime': '时间灵活',
    'common.save': '保存',
    'common.cancel': '取消',
    'common.confirm': '确认',
    'assistant.chipUrgencyLabel': '紧急分诊',
    'assistant.chipUrgencyPrompt': '我从今早开始有急性不适，需要尽快预约。请问推荐哪家机构和哪个时段？',
    'assistant.chipReasonLabel': '整理事由',
    'assistant.chipReasonPrompt': '帮我清晰表述预约原因，并评估其紧急程度。',
    'assistant.chipSlotsLabel': '空闲时段',
    'assistant.chipSlotsPrompt': '今天或明天哪些机构有空余时段，收费标准是多少？',
    'assistant.chipCancelLabel': '30 分钟提醒 / 状态',
    'assistant.chipCancelPrompt': '为我的下一次预约开启提前 30 分钟提醒，并查看当前状态。',
    'assistant.voiceMode': '语音模式',
    'assistant.voiceAutoOnHint': '已开启自动语音朗读回复',
    'assistant.voiceAutoOffHint': '开启自动语音朗读回复',
    'assistant.voiceSelectAria': '选择 Evlan 的语音',
    'assistant.voiceLabelTpl': '语音 {voice}',
    'assistant.heroLine1': '我是 Evlan，',
    'assistant.heroLine2': '有什么可以帮您？',
    'assistant.reminder30mLabel': '30 分钟提醒：',
    'assistant.reminderNotified': '已通知',
    'assistant.reminderActive': '已启用',
    'assistant.reminderActivate': '启用',
    'assistant.voiceTag': '语音',
    'assistant.audioLoading': '音频…',
    'assistant.audioStop': '停止',
    'assistant.audioListen': '收听',
    'assistant.structuredReason': '结构化事由',
    'assistant.priorityLabel': '优先级：',
    'assistant.chooseStructure': '选择此机构',
    'assistant.mapsDirections': 'Google 地图路线',
    'assistant.reminderScheduled': '已设置 30 分钟提醒',
    'assistant.reminderDisabled': '已关闭 30 分钟提醒',
    'assistant.openMessaging': '打开消息',
    'assistant.requestReady': '请求已就绪',
    'assistant.prefillRequest': '自动填充预约表单',
    'assistant.transcribing': '正在转写您的语音消息…',
    'assistant.thinking': 'Evlan 正在思考…',
    'assistant.recordingNow': '正在录音…',
    'assistant.sendAudio': '发送语音',
    'assistant.inputPlaceholder': '向 Evlan 提问或使用麦克风说话…',
    'assistant.newRequestOnBook': '在预约页面新建请求',
    'assistant.micActive': '麦克风已开启',
    'assistant.audioLabel': '语音',
    'assistant.micReleaseTitle': '释放麦克风（否则将继续保持就绪以便下次语音）',
    'assistant.micBlocked': '麦克风权限被阻止或不可用。您可以直接输入文字提问。',
    'assistant.micStartError': '无法启动录音。',
    'assistant.micRecordError': '录音过程中发生错误。',
    'assistant.audioTooShort': '录音时间太短，请至少说话一秒钟后重试。',
    'assistant.transcribeError': '无法转写您的语音消息。',
    'assistant.assistantError': 'Evlan 暂时无法回复，请稍后重试。',
    'assistant.ttsError': '此消息暂不支持语音播放。',
    'assistant.noReplyError': '暂无可用回复。',
    'assistant.reminderSaveError': '无法更新 30 分钟提醒。',
    'assistant.reminderActivatedReply': '提醒已启用：您将在 {company} 的预约（{date} {time}）开始前 30 分钟收到通知与邮件提醒。',
    'assistant.reminderDeactivatedReply': '已关闭 {company} 预约前 30 分钟的提醒。',
    'assistant.defaultReadyReason': '由 Evlan 整理的预约请求',
    'messages.upToDate': '已同步',
    'messages.unreadCount': '{count} 条未读',
    'messages.authTitle': '登录以访问消息中心',
    'messages.authDetail': '与客户或企业的沟通记录安全保存在 Firestore 中。',
    'messages.emptyTitle': '暂无会话',
    'messages.emptyDetail': '与您预约相关的对话和通知将显示在这里。',
    'messages.unreadBadge': '{count} 条未读',
    'messages.deleteAllTitle': '删除所有会话',
    'messages.deleteAllConfirm': '确认全部 ({count})',
    'messages.markAllRead': '全部已读',
    'messages.newThreadTitle': '新建会话',
    'messages.newThreadSub': '选择一家企业，或选择“其他”自由输入内容。',
    'messages.noCompanyAvailable': '暂无可用机构',
    'messages.otherLabel': '其他（自由输入 / 直接咨询）',
    'messages.selectAppointment': '关联预约（可选）',
    'messages.reasonPlaceholder': '会话主题或开场消息…',
    'messages.startConversation': '开始会话',
    'messages.markRead': '标为已读',
    'messages.clearThreadConfirm': '确认删除？',
    'messages.clearThreadBtn': '清空会话',
    'messages.threadHidden': '此会话已隐藏。发送消息或新建会话即可重新开启。',
    'messages.aiSuggestBtn': '生成 AI 回复建议',
    'messages.aiSuggestLoading': 'AI 生成中…',
    'messages.aiSuggestTitle': '可直接发送的 AI 建议回复',
    'messages.intentDetected': '识别意图：',
    'messages.useReply': '使用',
    'messages.noMessagesYet': '此预约暂无消息记录，请在下方开始对话。',
    'messages.deleteMsgAria': '删除此消息',
    'messages.aiBadge': 'AI',
    'messages.meBadge': '我',
    'messages.writeCompanyPlaceholder': '回复客户…',
    'messages.writeClientPlaceholder': '输入消息…',
    'messages.sendError': '无法发送消息。',
    'messages.deleteError': '无法删除消息。',
    'messages.clearError': '无法删除会话。',
    'messages.aiSuggestError': '无法生成 AI 回复建议。',
    'messages.createThreadError': '无法开启会话。',
    'messages.defaultGreeting': '您好，我想就我的预约与您沟通。',
    'aptDetail.notFound': '未找到该预约或无权访问。',
    'aptDetail.backHome': '返回首页',
    'aptDetail.authTitle': '登录以查看此预约详情',
    'aptDetail.authDetail': '预约详情、时间线和状态记录均为私密信息。',
    'aptDetail.casePrefix': '档案 ·',
    'aptDetail.serviceAndPrice': '服务与费用',
    'aptDetail.generalService': '常规服务',
    'aptDetail.requestedDate': '期望日期',
    'aptDetail.requestedTime': '期望时间',
    'aptDetail.phone': '电话',
    'aptDetail.assignedStaff': '指派顾问',
    'aptDetail.detailedReason': '详细事由',
    'aptDetail.proposedSlotBanner': '企业提议的时段：',
    'aptDetail.locationDesc': '地区、国家、GPS 坐标与 Google 地图地标，方便您顺利前往。',
    'aptDetail.historyTitle': '档案记录',
    'aptDetail.historySubtitle': '决策、通知与 AI 操作的完整时间线。',
    'aptDetail.historyEmpty': '暂无记录事件。',
    'aptDetail.aiRationale': '排班理由',
    'aptDetail.recommendedReply': '建议回复',
    'aptDetail.acceptSlot': '接受该时段',
    'aptDetail.confirmApt': '确认预约',
    'aptDetail.markCompleted': '标记为已完成',
    'aptDetail.cancelApt': '取消预约',
    'aptDetail.addToCalendar': '添加到日历 (.ics)',
    'aptDetail.openMessaging': '打开消息',
    'aptDetail.reminder30mActive': '30 分钟提醒已开启（已通知）',
    'aptDetail.reminder30mEnable': '开启提前 30 分钟提醒',
    'aptDetail.reminder30mEnabledHint': '预约开始前 30 分钟将发送推送和站内消息提醒。',
    'aptDetail.reminder30mDisabledHint': '开启此选项可在预约开始前 30 分钟收到自动提醒。',
    'aptDetail.reminder30mEmailTitle': '提前 30 分钟自动 AI 邮件',
    'aptDetail.reminder30mEmailSentAt': '发送于',
    'aptDetail.reminder30mEmailHint': '预约开始前 30 分钟将自动向客户发送提醒邮件。',
    'aptDetail.decisionError': '无法更新。',
    'aptDetail.statusPending': '请求正在审核中',
    'aptDetail.statusProposed': '已向您提议新的预约时段',
    'aptDetail.statusConfirmed': '预约已确认',
    'aptDetail.statusCompleted': '预约已完成',
    'aptDetail.statusCancelled': '预约已取消',
    'calendar.weekPrefix': '第',
    'calendar.closed': '休息',
    'calendar.aptShort': '预约',
    'calendar.freePlural': '空闲',
    'calendar.nonWorkingDay': '非工作日',
    'calendar.closedNoSlot': '休息 · 无可用时段',
    'calendar.consultantsLabel': '顾问团队：',
    'calendar.workdaysSubtitle': '自由切换营业日 · 实时同步',
    'calendar.workdaysRealtime': '每次修改都会立即更新日历与客户预约可用时段。',
    'calendar.presetMonFri': '周一至周五',
    'calendar.presetMonSat': '周一至周六',
    'calendar.preset7d': '每周7天',
    'calendar.syncing': '同步中…',
    'calendar.realtimeActive': '实时',
    'calendar.editWorkdays': '修改工作日',
    'calendar.outOfRangeNotice': '常规时段外预约 ({open} – {close})：',
    'calendar.staffLabel': '顾问：',
    'calendar.toAssign': '待指派顾问',
    'calendar.inProgress': '进行中：',
    'calendar.until': '至',
    'calendar.unavailable': '不可用',
    'calendar.organized': '已安排',
    'calendar.releaseBtn': '释放',
    'calendar.free': '空闲',
    'calendar.availShort': '可用',
    'calendar.organizeOrBlock': '安排 / 锁定',
    'calendar.authTitle': '登录以管理您的日程日历',
    'calendar.authDetail': '可用时间与锁定时段保存在 Firestore 中。',
    'calendar.noCompanyTitle': '未选择企业',
    'calendar.noCompanyDetail': '请先从企业管理后台创建一个企业。',
    'calendar.addModalBadge': '日历排班',
    'calendar.addModalTitle': '安排或锁定时段',
    'calendar.addModalSub': '锁定特定时间段或标记休息/不可预约时间。',
    'calendar.targetDateLabel': '目标日期',
    'calendar.startLabel': '开始',
    'calendar.endLabel': '结束',
    'calendar.labelField': '时段名称',
    'calendar.labelPlaceholder': '例如：午休、内部会议、优先时段…',
    'calendar.saveSlotBtn': '保存此时段',
    'calendar.slotRangeError': '结束时间必须晚于开始时间。',
    'calendar.slotSaveError': '无法保存此时段。',
    'calendar.acceptError': '无法确认该预约。',
    'calendar.exportTitle': '日历同步与 iCal 导出',
    'calendar.exportSub': '将您的日程导入 Google 日历或 Outlook。',
    'calendar.exportNoData': '暂无可导出的有效预约。',
    'calendar.exportCountNote': '{count} 条有效预约已准备好导入外部日历。',
    'calendar.downloadIcs': '下载 .ics 文件',
    'calendar.openIcal': '在 Google 日历 / iCal 中打开',
    'analytics.authTitle': '登录以查看 BI 数据指标',
    'analytics.authDetail': '您的转化率数据与月度报告实时同步。',
    'analytics.noCompanyTitle': '暂无活跃企业',
    'analytics.noCompanyDetail': '请先创建企业以查看统计数据。',
    'analytics.totalVolume': '预约总量',
    'analytics.aptUnit': '单',
    'analytics.confirmedCompletedSub': '{count} 已确认 / 已完成',
    'analytics.conversionRate': '转化率',
    'analytics.netOfCancelled': '净转化（不含取消）：{pct}%',
    'analytics.forecastRevenue': '预计营收',
    'analytics.confirmedPrefix': '已确认：{amount}',
    'analytics.emergenciesPriority': '紧急 / 优先',
    'analytics.ofTotal': '占总数的 {pct}%',
    'analytics.monthlySummary': '月度汇总 — {month}',
    'analytics.conversionFunnelSub': '该周期的转化率、取消率及详细营收。',
    'analytics.downloadPdf': '下载 PDF',
    'analytics.grossConversion': '总转化率（确认 / 请求）',
    'analytics.netConversion': '净转化率（不含取消）',
    'analytics.cancelRate': '取消率',
    'analytics.confirmedRevenueSub': '{month} 已确认营收',
    'analytics.forecastPrefix': '预计：{amount}',
    'analytics.urgencyBreakdownTitle': '紧急程度分布',
    'analytics.aiQualificationSub': '本月请求的 AI 自动分诊情况。',
    'analytics.aiQualifiedCases': '{count} / {total} 份请求由 Gemini AI 分诊',
    'analytics.servicePerformanceTitle': '各服务项目表现 ({month})',
    'analytics.tableService': '服务项目',
    'analytics.tableRequests': '请求数',
    'analytics.tableConfirmed': '已确认',
    'analytics.tableRate': '转化率',
    'analytics.tableRevenue': '预计营收',
    'analytics.noDataForMonth': '该周期暂无数据。',
    'analytics.close': '关闭',
    'analytics.emptyMonthNotice': '{month} 暂无预约记录。新增预约将在此实时显示。',
    'catalog.authTitle': '登录以管理您的服务目录',
    'catalog.authDetail': '服务项目、价格和团队成员保存在 Firestore 中。',
    'catalog.noCompanyTitle': '未选择企业',
    'catalog.noCompanyDetail': '请从企业管理后台创建企业。',
    'catalog.servicesSubtitle': '服务时长与定价目录。',
    'catalog.serviceNamePh': '服务名称',
    'catalog.categoryPh': '分类',
    'catalog.durationPh': '时长（分钟）',
    'catalog.pricePh': '价格',
    'catalog.noServices': '暂无已保存的服务项目。',
    'catalog.active': '启用中',
    'catalog.inactive': '已停用',
    'catalog.staffSubtitle': '可分配至预约的顾问团队。',
    'catalog.fullNamePh': '姓名',
    'catalog.rolePh': '职位 / 头衔',
    'catalog.specialtyPh': '专长',
    'catalog.noStaff': '暂无团队成员记录。',
    'catalog.staffActive': '在岗',
    'catalog.staffAbsent': '缺勤',
    'catalog.saveError': '无法保存。',
    'dashboard.authTitle': '登录以管理您的企业',
    'dashboard.authDetail': '查看今日数据统计、时间段与客户预约请求。',
    'dashboard.createFirstTitle': '创建您的第一个企业',
    'dashboard.createFirstDesc': '此账户尚未关联任何企业。',
    'dashboard.createMyCompany': '创建我的企业',
    'dashboard.realtimeAlertsCount': '{count} 条新实时通知',
    'dashboard.newRequestReceived': '收到新预约请求',
    'dashboard.cleanFinished': '清理已结束记录',
    'dashboard.deleting': '删除中…',
    'dashboard.deleteCount': '删除 ({count})',
    'dashboard.noAptsTitle': '当前视图下暂无预约',
    'dashboard.noAptsDetail': '请点击“新建预约”或等待客户提交请求。',
    'dashboard.newBadge': '新',
    'dashboard.todayPrefix': '今天',
    'dashboard.analyzeAiTitle': '使用 Evlan (AI) 分析',
    'dashboard.deleteAptAria': '删除此预约',
    'dashboard.allHandled': '所有新预约请求已处理完毕。',
    'dashboard.proposeBtn': '提议时段',
    'dashboard.dismissNotifAria': '删除通知',
    'dashboard.companyLogoLabel': '企业标志',
    'dashboard.companyLogoHint': '在目录和消息交流中向客户展示。',
    'dashboard.createCompanySubmit': '创建企业',
    'dashboard.createCompanyError': '无法创建企业。',
    'dashboard.analyzeError': 'AI 分析未能完成，请手动选择时段。',
    'dashboard.decisionError': '操作失败。',
    'dashboard.deleteError': '无法删除。',
    'dashboard.cleanError': '无法清理通知。',
    'dashboard.pageTitle': 'RDV Pro — 企业管理后台',
    'dashboard.pageTitleAlert': '({count}) 新预约 · RDV Pro',
    'settings.authTitle': '登录以配置您的企业',
    'settings.authDetail': '仅经过身份验证的企业所有者可修改公开资料、提醒与 AI 秘书指令。',
    'settings.noCompanyTitle': '未关联企业',
    'settings.noCompanyDetail': '请先在企业管理后台创建一个企业。',
    'settings.syncDaysError': '无法同步工作日。',
    'settings.saveProfileError': '保存资料失败。',
    'settings.savePrefsError': '保存偏好设置失败。',
    'settings.syncUpdateError': '无法更新日历同步。',
    'settings.autoEmail30mTitle': '预约前 30 分钟自动发送 AI 邮件',
    'settings.autoEmail30mDesc': 'AI 将在每次确认的预约开始前 30 分钟，使用您的模板自动撰写并发送提醒邮件。',
    'settings.reminder24h': '提前 24 小时自动提醒',
    'settings.reminder2h': '提前 2 小时短信/推送提醒',
    'settings.followUpMsg': '预约后回访消息',
    'settings.manageEmailTemplates': '管理邮件模板 ({count})',
    'settings.remindersSaved': '提醒设置已保存',
    'settings.saveReminders': '保存提醒设置',
    'settings.soundPushTitle': '消息铃声、请求与浏览器推送通知',
    'settings.soundPushDesc': '配置收到新消息或紧急请求时的提示音和浏览器通知。',
    'settings.soundOn': '声音已开启',
    'settings.soundOff': '声音已静音',
    'settings.enablePush': '开启浏览器推送',
    'settings.pushActive': '浏览器推送已开启',
    'settings.pushPaused': '推送已暂停',
    'settings.pushBlocked': '推送已被浏览器拦截',
    'settings.testSoundPush': '测试铃声 + 推送',
    'settings.volumeLabel': '音量',
    'settings.escalateUrgent': '对紧急请求增强提示音（优先 / 紧急）',
    'settings.urgentOnlyPush': '仅对紧急请求发送浏览器推送',
    'settings.pushUnsupportedMsg': '当前环境不支持浏览器通知 — 视觉与声音提醒仍保持开启。',
    'settings.pushEnabledMsg': '已开启浏览器推送通知。',
    'settings.pushDeniedMsg': '浏览器已拦截通知权限：请在网站设置中允许通知。',
    'settings.pushTestSentMsg': '提示音已播放且推送通知已发送。',
    'settings.pushTestBlockedMsg': '提示音已播放。系统通知被浏览器拦截。',
    'settings.pushTestSoundMsg': '已播放紧急警报提示音。',
    'settings.pushTestMutedMsg': '预览已完成（当前声音已静音）。',
    'settings.bufferMinutes': '预约间隔缓冲时间（分钟）',
    'settings.customInstructions': '自定义指令',
    'settings.instructionsPh': '例如：上午优先安排诊断与紧急病例。',
    'settings.calendarIcsSync': '日历同步 (.ics)',
    'settings.statusPrefix': '状态：',
    'settings.connected': '已连接',
    'settings.notConnected': '未连接',
    'settings.enable': '启用',
    'settings.disable': '停用',
    'settings.deleteAccountErr': '暂时无法删除账户。',
    'clientHome.authTitle': '登录以跟踪您的预约',
    'clientHome.authDetail': '您可以浏览开放机构，或登录以保存您的预约记录。',
    'clientHome.bookedToast': '已成功预约 {company} — {date} {time}',
    'clientHome.viewTracking': '查看进度',
    'clientHome.noMatchingCompany': '没有找到匹配“{query}”的机构。',
    'clientHome.aiAutoOption': '由 AI 自动识别',
    'clientHome.availCount': '{count} 个可用',
    'clientHome.selectCompanyErr': '请选择一家机构。',
    'clientHome.selectValidTimeErr': '请选择有效的时间段。',
    'clientHome.explainNeedErr': '请简要说明您的预约原因。',
    'clientHome.closedDayErr': '该机构在 {day} ({date}) 休息，请选择其他日期。',
    'clientHome.slotFullErr': '{date} {time} 时段已满，请选择其他时间。',
    'clientHome.bookingError': '无法创建预约。',
    'clientHome.defaultProfession': '个人用户',
    'clientProfile.professionPh': '个人、建筑师…',
    'clientProfile.saveError': '无法保存。',
    'clientProfile.deleteError': '无法删除。',
    'home.sessionChecking': '正在验证您的会话…',
    'home.privacyPolicy': '隐私政策',
    'home.termsOfUse': '使用条款',
    'home.understood': '明白了',
    'home.legalPrivacyP1': 'RDV Pro 仅收集创建个人资料、安排预约以及客户与机构之间实时沟通所必需的信息。',
    'home.legalPrivacyP2': '您的数据安全存储在 Firebase Firestore 中，并受与您身份关联的严格访问规则保护。',
    'home.legalPrivacyP3': '您可以随时在个人中心修改资料或永久删除您的账户。',
    'home.legalTermsP1': 'RDV Pro 让个人用户可以预约服务，并帮助企业管理日程、服务项目和自动提醒。',
    'home.legalTermsP2': 'AI 秘书生成的建议仅用于辅助分诊与排班，最终确认仍由企业决定。',
    'home.legalTermsP3': '每位用户均同意提供准确的联系信息并遵守已确认的预约时间。',
    'home.termsAcceptPrefix': '注册即表示您同意',
    'home.termsAnd': '和',
    'home.fillCompanyErr': '请填写企业名称和所在地区。',
    'home.fillNameErr': '请填写您的全名。',
    'home.emailRequiredErr': '请输入有效的电子邮箱地址。',
    'home.passwordLengthErr': '密码长度至少为 6 个字符。',
    'home.providerCancelErr': '身份验证已取消或中断。',
    'home.noAccountFoundErr': '未找到使用此邮箱的账户。请点击“注册”创建新账户。',
    'home.authErr': '无法完成身份验证。',
    'home.emailGuideTitle': '需要在 Firebase Auth 中启用',
    'home.emailGuideIntro': '您的 Firebase 项目尚未启用邮箱/密码登录，请在 30 秒内开启：',
    'home.emailGuideStep1': '1. 打开 Firebase Console → Authentication → Sign-in method。',
    'home.emailGuideStep2': '2. 点击 Add new provider → Email/Password。',
    'home.emailGuideStep3': '3. 开启 Enable 并点击 Save。',
    'home.emailGuideStep4': '4. 返回此处并重新尝试注册或登录。',
    'home.fbGuideTitle': '需要配置 Facebook 登录',
    'home.fbGuideIntro': '要在 Firebase 中完成 Facebook 登录配置：',
    'home.fbGuideStep1': '1. 在 Firebase Console → Authentication → Sign-in method 中启用 Facebook。',
    'home.fbGuideStep2': '2. 填写 Meta for Developers 的 App ID 与 App Secret。',
    'home.fbGuideStep3': '3. 将 {domain} 添加到 Firebase 授权域名与 Meta OAuth 重定向 URI 中。',
    'home.fbGuideStep4': '4. 在此期间，您可以直接使用下方的“使用 Google 登录”。',
    'modals.agreedSlot': '约定时间',
    'modals.alternative': '备选时段',
    'modals.editSlotTitle': '修改时段',
    'modals.proposeSlotTitle': '提议时段',
    'modals.forClient': '客户：{name}',
    'modals.agreedDate': '约定日期',
    'modals.proposedDate': '提议日期',
    'modals.agreedTime': '约定时间',
    'modals.proposedTime': '提议时间',
    'modals.assignedStaff': '指派顾问',
    'modals.unassigned': '未指派',
    'modals.saveSlotBtn': '保存至此时间',
    'modals.sendProposalBtn': '发送提议',
    'modals.acceptBlockBtn': '接受并锁定此时段',
    'modals.proposalError': '无法保存提议。',
    'modals.newRequestBadge': '新建预约',
    'modals.aiBanner': '您的请求可在保存至日历前由系统自动分析和分诊。',
    'modals.desiredService': '期望服务',
    'modals.aiIdentifyOpt': '由 AI 自动识别',
    'modals.desiredStaff': '期望顾问',
    'modals.anyStaff': '任意顾问',
    'modals.clientNamePh': '姓名',
    'modals.reasonLabel': '预约事由',
    'modals.reasonPh': '描述您的需求及时间要求…',
    'modals.analyzingAi': 'AI 分析中…',
    'modals.analyzeMyRequest': '分析我的请求',
    'modals.savingFirestore': '正在保存至 Firestore…',
    'modals.sendMyRequest': '提交我的请求',
    'modals.noCompanyErr': '未选择任何企业。',
    'modals.enterReasonErr': '请先填写预约事由（至少 4 个字符）。',
    'modals.analyzeErr': 'AI 分析暂不可用。',
    'modals.submitErr': '无法保存该请求。',
    'modals.aiPanelTitle': 'Evlan · AI 分析',
    'modals.confidenceLabel': '置信度 {pct}%',
    'modals.priorityLabel': '优先级',
    'modals.estDurationLabel': '预计时长',
    'modals.staffLabel': '顾问',
    'modals.recommendedSlotLabel': '推荐时段',
    'modals.prepLabel': '建议准备事项',
    'modals.suggestedReplyLabel': '建议给客户的回复',
    'modals.copied': '已复制',
    'modals.copy': '复制',
    'modals.saveProposalBtn': '保存为提议',
    'modals.saveProposalHint': '使用此时段更新 Firestore 中的预约。',
    'modals.minutesUnit': '分钟',
    'avail.title': 'AI 可用时段分析器',
    'avail.historyForDate': '{date} 的历史与容量分析',
    'avail.capacity': '容量',
    'avail.staffShort': '位顾问',
    'avail.dayLoad': '当日负荷',
    'avail.history': '历史记录',
    'avail.aptsShort': '单',
    'avail.historySplit': '历史时段分布：',
    'avail.morningAfternoon': '上午 {m}% · 下午 {a}%',
    'avail.peaks': '高峰时段：',
    'avail.quietHours': '空闲时段：',
    'avail.insufficient': '数据不足',
    'avail.analyzing': '正在分析容量与历史数据…',
    'avail.suggestOptimal': '推荐最佳时段',
    'avail.aiSummary': 'AI 容量汇总',
    'avail.estOccupancy': '预计占用率：',
    'avail.recommendedSlotsTitle': '推荐给客户的最佳时段',
    'avail.suggestedStaff': '推荐顾问：',
    'avail.openToClients': '已对客户开放',
    'avail.publishToClients': '向客户发布',
    'avail.proposeTo': '向 {name} 提议',
    'avail.errorFallback': 'AI 可用时段分析未能完成。',
    'emailTpl.badge': '自定义邮件模板',
    'emailTpl.title': '邮件模板定制与 30 分钟 AI 提醒',
    'emailTpl.subtitle': '创建、编辑或复制模板。“30 分钟提醒”模板将由 AI 在预约前 30 分钟自动发送邮件。',
    'emailTpl.tab30m': '30 分钟提醒',
    'emailTpl.tabConfirm': '预约确认',
    'emailTpl.tabSlot': '提议时段',
    'emailTpl.tabCancel': '取消通知',
    'emailTpl.resetDefault': '恢复默认',
    'emailTpl.addTemplate': '添加模板',
    'emailTpl.editTitle': '编辑模板',
    'emailTpl.newTitle': '新建自定义模板',
    'emailTpl.customBadge': '自定义',
    'emailTpl.nameLabel': '模板名称',
    'emailTpl.namePh': '例如：VIP 30 分钟提醒或诊所确认函',
    'emailTpl.eventLabel': '关联事件类型',
    'emailTpl.subjectLabel': '邮件主题',
    'emailTpl.subjectPh': '邮件主题…',
    'emailTpl.insertVar': '插入动态变量：',
    'emailTpl.bodyLabel': '正文内容',
    'emailTpl.bodyPh': '使用动态变量撰写邮件正文…',
    'emailTpl.livePreview': '实时预览（示例客户）',
    'emailTpl.previewSubject': '主题：',
    'emailTpl.previewBody': '（正文内容为空）',
    'emailTpl.emptySub': '（无主题）',
    'emailTpl.cancelEdit': '取消编辑',
    'emailTpl.saving': '保存中…',
    'emailTpl.saveTemplate': '保存模板',
    'emailTpl.existingTemplates': '已保存模板 ({count})',
    'emailTpl.noneFound': '该筛选条件下暂无模板。请点击“添加模板”或“恢复默认”。',
    'emailTpl.defaultTag': '默认',
    'emailTpl.copyBtn': '复制',
    'emailTpl.editBtn': '编辑',
    'emailTpl.deleteBtn': '删除',
    'emailTpl.confirmDeleteBtn': '确认',
    'emailTpl.cancelDeleteBtn': '取消',
    'emailTpl.savedSuccess': '邮件模板已保存。',
    'emailTpl.deletedSuccess': '邮件模板已删除。',
    'emailTpl.resetSuccess': '已初始化默认模板。',
    'emailTpl.saveErr': '无法保存模板。',
    'emailTpl.deleteErr': '无法删除。',
    'emailTpl.resetErr': '无法初始化。',
    'companyMap.selectCompany': '选择一家企业以显示其地理位置。',
    'companyMap.awaitingGeo': '交互式地图正在等待地理定位数据。',
    'companyMap.loadingMap': '正在加载地图…',
    'companyMap.yourLocation': '您当前的位置',
    'companyMap.gpsUnavailable': 'Google 地图地标暂不可用。',
    'companyMap.landmarksFallback': '可直接使用路线导航前往该机构。',
    'pwa.installBtn': '安装应用',
    'pwa.installIosBtn': '安装 (iOS)',
    'pwa.installTooltip': '将 RDV Pro 安装到您的设备',
    'pwa.iosGuideTitle': '在 iPhone / iPad 上安装 RDV Pro',
    'pwa.iosStep1': '点击 Safari 工具栏中的“共享”按钮。',
    'pwa.iosStep2': '向下滚动并轻点“添加到主屏幕”。',
    'pwa.offlineBanner': '离线状态 — 正在显示缓存数据',
  },
  es: {
    'nav.home': 'Inicio',
    'nav.calendar': 'Calendario',
    'nav.messages': 'Mensajes',
    'nav.analytics': 'Planificación financiera',
    'nav.settings': 'Configuración',
    'nav.catalog': 'Catálogo y Equipo',
    'nav.book': 'Reservar',
    'nav.assistant': 'Evlan · Asistente IA',
    'nav.profile': 'Mi perfil',
    'nav.clientSpace': 'Espacio Cliente',
    'nav.companySpace': 'Espacio Empresa',
    'nav.dataBi': 'Datos y BI',
    'header.login': 'Iniciar sesión',
    'header.connect': 'Iniciar sesión',
    'header.logout': 'Cerrar sesión',
    'header.onlineActive': 'En línea · Activo',
    'header.offlineCache': 'Sin conexión · Caché local',
    'header.recentActivity': 'Actividad reciente',
    'header.clearAll': 'Borrar todo',
    'header.noNotifications': 'No hay notificaciones recientes.',
    'header.deleteNotification': 'Eliminar esta notificación',
    'header.close': 'Cerrar',
    'header.back': 'Volver',
    'welcome.title': 'Bienvenido',
    'welcome.subtitle':
      'Programa citas fácilmente con empresas verificadas en todo el mundo o gestiona tu agenda profesional en tiempo real.',
    'welcome.login': 'Iniciar sesión',
    'welcome.register': 'Registrarse',
    'login.title': 'Iniciar sesión',
    'login.subtitle':
      'Accede directamente a tu cuenta de Empresa o Persona física con Facebook o Google.',
    'login.facebook': 'Continuar con Facebook',
    'login.google': 'Continuar con Google',
    'login.or': 'O',
    'login.noAccount': '¿Aún no tienes cuenta?',
    'login.exploreGuest': 'Explorar el directorio como invitado',
    'prefs.title': 'Idioma, Tema e Internacional',
    'prefs.subtitle':
      'Personaliza el idioma de la interfaz, el tema visual y las preferencias internacionales.',
    'prefs.languageLabel': 'Idioma de la aplicación',
    'prefs.themeLabel': 'Tema de pantalla',
    'prefs.themeLight': 'Claro',
    'prefs.themeDark': 'Oscuro',
    'prefs.themeSystem': 'Sistema',
    'prefs.internationalTitle': 'Uso internacional',
    'prefs.internationalSubtitle':
      'Al elegir un país se ajustan automáticamente el prefijo telefónico y la moneda correspondiente.',
    'prefs.countryLabel': 'País / Región predeterminado',
    'prefs.currencyLabel': 'Moneda internacional (auto según el país)',
    'prefs.currencyAutoBadge': 'Ajustada automáticamente según el país',
    'prefs.gpsTitle': 'Permiso GPS y Ubicación',
    'prefs.gpsSubtitle':
      'Permite ordenar los establecimientos cercanos y calcular rutas reales.',
    'prefs.gpsGranted': 'GPS permitido',
    'prefs.gpsPrompt': 'Permiso GPS requerido',
    'prefs.gpsDenied': 'GPS bloqueado por el navegador',
    'prefs.gpsUnsupported': 'GPS no disponible',
    'prefs.gpsUnknown': 'Estado GPS pendiente',
    'prefs.gpsRequestBtn': 'Permitir ubicación GPS',
    'prefs.gpsRefreshBtn': 'Actualizar mi ubicación GPS',
    'prefs.gpsLocating': 'Localizando…',
    'prefs.gpsDeniedHelp':
      'El permiso de ubicación está bloqueado en tu navegador. Actívalo en los ajustes del sitio e inténtalo de nuevo.',
    'prefs.gpsTimeout':
      'Tiempo de espera GPS agotado. Comprueba que la ubicación o el Wi-Fi estén activos e inténtalo de nuevo.',
    'prefs.gpsUnavailable':
      'Señal GPS no disponible en este momento. Inténtalo de nuevo o escribe tu dirección.',
    'prefs.saved': 'Preferencias guardadas',
    'phone.codeLabel': 'Prefijo',
    'phone.numberPlaceholder': 'Número de teléfono',
    'gps.bannerTitle': 'Ubicación GPS',
    'gps.bannerPromptDetail':
      'Activa el permiso GPS para encontrar los establecimientos más cercanos en cualquier parte del mundo.',
    'gps.bannerDeniedDetail':
      'El acceso GPS está bloqueado. Habilítalo en tu navegador para ordenar por distancia.',
    'gps.bannerAllowBtn': 'Activar GPS',
    'gps.bannerDismissBtn': 'Más tarde',
    'gps.nearMe': 'Cerca de mí (GPS)',
    'gps.nearMeActive': 'Orden GPS activo',
    'gps.companyLocationSection': 'Ubicación y Geolocalización',
    'gps.viewOnMaps': 'Ver en Maps',
    'gps.directions': 'Cómo llegar',
    'gps.copyGps': 'GPS',
    'gps.copied': 'Copiado',
    'gps.aiLandmarks': 'Accesos y alrededores (Google Maps IA)',
    'gps.refreshLandmarks': 'Actualizar puntos de acceso',
    'gps.useCurrentGps': 'Usar mi posición GPS',
    'gps.locateAddress': 'Ubicar dirección en el mapa',
    'gps.countryField': 'País',
    'gps.localityField': 'Localidad / Ciudad',
    'gps.addressField': 'Dirección exacta / Barrio',
    'gps.pickerTitle': 'Localidad, País y Geolocalización',
    'gps.pickerSubtitle':
      'Guardados al registrarse y visibles para los clientes para llegar fácilmente.',
    'gps.pickerHint': 'Haz clic o arrastra el marcador para ajustar la ubicación',
    'home.step3Title': 'Crea tu cuenta en RDV pro',
    'home.step3Subtitle': 'Elige si deseas acceder como empresa o como persona física.',
    'home.companyBadge': 'EMPRESA',
    'home.companyDesc': 'Para sociedades, clínicas, organizaciones y profesionales independientes.',
    'home.createCompanyBtn': 'CREAR CUENTA DE EMPRESA',
    'home.clientBadge': 'PERSONA FÍSICA',
    'home.clientDesc': 'Para particulares que gestionan sus citas y datos personales.',
    'home.createClientBtn': 'CREAR CUENTA PERSONAL',
    'home.alreadyRegistered': '¿Ya estás registrado en RDV Pro?',
    'home.backToChoice': 'Elegir perfil',
    'home.newCompanyTitle': 'Configura tu establecimiento',
    'home.newCompanySub': 'Completa los datos de tu empresa, prefijo telefónico, país y geolocalización.',
    'home.newClientTitle': 'Completa tu perfil personal',
    'home.newClientSub': 'Indica tus datos, país y teléfono con su prefijo internacional.',
    'home.structureName': 'Nombre de la empresa',
    'home.sector': 'Sector de actividad',
    'home.publicPhone': 'Teléfono público',
    'home.companyEmail': 'Correo de la empresa',
    'home.passwordLabel': 'Contraseña (para registro por correo)',
    'home.passwordPlaceholder': 'Al menos 6 caracteres',
    'home.createCompanyEmailBtn': 'Crear cuenta de Empresa con Correo',
    'home.finishWithFacebook': 'Finalizar y vincular con Facebook',
    'home.finishWithGoogle': 'Finalizar y vincular con Google',
    'home.createClientEmailBtn': 'Crear cuenta Personal con Correo',
    'home.saveClientAuthBtn': 'Guardar e ir al Espacio Cliente',
    'home.saveCompanyAuthBtn': 'Crear e ir al Espacio Empresa',
    'settings.title': 'Configuración',
    'settings.account': 'Cuenta de Empresa',
    'settings.editProfileTab': 'Editar Perfil',
    'settings.openingHoursTab': 'Horario de Apertura',
    'settings.openingTime': 'Apertura',
    'settings.closingTime': 'Cierre',
    'settings.avgDuration': 'Duración media (min)',
    'settings.preferences': 'Idioma, Tema e Internacional',
    'settings.notifications': 'Notificaciones',
    'settings.emailTemplates': 'Plantillas de correo',
    'settings.servicesCatalog': 'Servicios y Catálogo',
    'settings.ai': 'Gestión IA',
    'settings.security': 'Seguridad y Datos',
    'settings.save': 'Guardar',
    'settings.saved': 'Perfil guardado en Firestore',
    'settings.logout': 'Cerrar sesión',
    'settings.logoutDesc': 'Cierra tu sesión actual para cambiar de empresa o cuenta.',
    'settings.deleteAccount': 'Eliminar cuenta definitivamente',
    'settings.deleteAccountDesc': 'Elimina definitivamente tu cuenta, datos y acceso de RDV Pro.',
    'settings.quickAiPlaceholder': 'Añadir una instrucción rápida para Evlan…',
    'settings.aiActive': 'IA Activa',
    'settings.aiPaused': 'IA En pausa',
    'clientProfile.sectionTitle': 'Mi perfil de cliente',
    'clientProfile.personalInfo': 'Información personal',
    'clientProfile.personalInfoSub':
      'Sincronizada automáticamente con tus reservas de citas.',
    'clientProfile.photoLabel': 'Tu foto de perfil',
    'clientProfile.fullName': 'Nombre completo',
    'clientProfile.personalEmail': 'Correo electrónico personal',
    'clientProfile.companyEmail': 'Correo de empresa (opcional)',
    'clientProfile.phone': 'Número de teléfono',
    'clientProfile.country': 'País',
    'clientProfile.city': 'Ciudad',
    'clientProfile.profession': 'Profesión / Actividad',
    'clientProfile.saveBtn': 'Guardar e ir a Servicios',
    'clientProfile.createBtn': 'Crear cuenta e ir a Servicios',
    'clientProfile.goToBooking': 'Ir directamente a Reservar una cita',
    'clientProfile.alreadyClient': '¿Ya eres cliente? Inicia sesión aquí',
    'clientHome.sectionTitle': 'Interfaz Cliente',
    'clientHome.heading': 'Reserva de tu Cita',
    'clientHome.step1': '01. Elegir Empresa / Organización',
    'clientHome.step2': '02. Detalles de la Cita',
    'clientHome.step3': '03. Fecha y Horario',
    'clientHome.step4': '04. Geolocalización',
    'clientHome.searchPlaceholder': 'Buscar por nombre, sector, localidad, país o dirección…',
    'clientHome.serviceLabel': 'Servicio (catálogo)',
    'clientHome.staffLabel': 'Consultor / Especialista',
    'clientHome.priorityLabel': 'Nivel de prioridad',
    'clientHome.reasonLabel': 'Motivo de la cita',
    'clientHome.reasonPlaceholder': 'Breve descripción de tu necesidad…',
    'clientHome.dateLabel': 'Fecha',
    'clientHome.timeLabel': 'Hora',
    'clientHome.confirmBtn': 'Confirmar y Programar Cita',
    'clientHome.googleAndBookBtn': 'Conectar con Google y Reservar',
    'clientHome.offlineNotice':
      'Sin conexión a internet — la agenda y horarios siguen disponibles desde la caché local',
    'clientHome.noSlotDay': 'No hay horarios disponibles este día',
    'clientHome.closedDay': 'Cerrado este día — sin horarios',
    'dashboard.sectionTitle': 'Panel de Empresa',
    'dashboard.newRequest': 'Nueva cita',
    'dashboard.todayApts': 'Citas hoy',
    'dashboard.pendingApts': 'Pendientes',
    'dashboard.freeSlots': 'Horarios libres',
    'dashboard.registeredApts': 'Citas registradas',
    'dashboard.incomingRequests': 'Solicitudes de cita',
    'dashboard.filterAll': 'Todas',
    'dashboard.filterPending': 'Pendientes',
    'dashboard.filterProposed': 'Propuestas',
    'dashboard.filterConfirmed': 'Confirmadas',
    'dashboard.filterCompleted': 'Completadas',
    'dashboard.accept': 'Aceptar',
    'dashboard.decline': 'Rechazar',
    'dashboard.complete': 'Finalizar',
    'dashboard.edit': 'Editar',
    'dashboard.delete': 'Eliminar',
    'dashboard.proposeSlot': 'Proponer horario',
    'dashboard.open': 'Abrir',
    'catalog.title': 'Catálogo y Equipo',
    'catalog.subtitle': 'Organiza tus servicios y especialistas para las citas.',
    'catalog.services': 'Servicios',
    'catalog.staff': 'Equipo y Especialistas',
    'catalog.addService': 'Añadir al catálogo',
    'catalog.addStaff': 'Añadir al equipo',
    'catalog.autoCurrencyHint': 'Moneda ajustada automáticamente según el país',
    'calendar.title': 'Calendario',
    'calendar.workdaysBtn': 'Días laborables',
    'calendar.exportIcal': 'Exportar (.ics)',
    'calendar.addBlock': 'Bloquear horario',
    'calendar.offlineNotice': 'Sin conexión — agenda visible desde la caché local',
    'analytics.title': 'Indicadores y Operación',
    'analytics.subtitle': 'Métricas en tiempo real, conversión e informes PDF mensuales.',
    'analytics.exportCsv': 'Exportar CSV',
    'analytics.monthlyPdf': 'Informe mensual PDF',
    'messages.title': 'Mensajería',
    'messages.conversations': 'Conversaciones',
    'messages.searchPlaceholder': 'Filtrar por nombre o motivo…',
    'messages.send': 'Enviar',
    'messages.writePlaceholder': 'Escribir un mensaje…',
    'nav.assistantShort': 'Evlan',
    'layout.textAndAudio': 'Texto y Audio',
    'layout.mainNavAria': 'Navegación principal',
    'layout.sideMenuAria': 'Menú lateral',
    'layout.mobileNavAria': 'Barra de navegación móvil',
    'layout.yourPhoto': 'Tu foto',
    'layout.companyLogo': 'Logo de empresa',
    'layout.guest': 'Invitado',
    'layout.unreadCount': '{count} sin leer',
    'layout.markRead': 'Leído',
    'layout.newRequest': 'Nueva solicitud',
    'layout.openClientSpace': 'Abrir espacio cliente',
    'layout.openCompanySpace': 'Abrir espacio empresa',
    'authGate.defaultTitle': 'Inicia sesión para acceder a tus datos de Firestore',
    'authGate.defaultDetail': 'Tu perfil, citas y mensajes están protegidos por Firebase Authentication.',
    'authGate.continueFacebook': 'Continuar con Facebook',
    'authGate.continueGoogle': 'Continuar con Google',
    'query.loading': 'Cargando',
    'query.errorTitle': 'No se pudo cargar esta información',
    'query.errorDetail': 'Comprueba tu conexión e inténtalo de nuevo.',
    'query.retry': 'Reintentar',
    'query.emptyTitle': 'No hay elementos por ahora',
    'query.emptyDetail': 'Los datos añadidos aparecerán aquí en tiempo real.',
    'imagePicker.change': 'Cambiar',
    'imagePicker.upload': 'Subir',
    'imagePicker.remove': 'Quitar',
    'imagePicker.errorFallback': 'No se pudo cargar esta imagen.',
    'common.flexibleTime': 'Horario libre',
    'common.save': 'Guardar',
    'common.cancel': 'Cancelar',
    'common.confirm': 'Confirmar',
    'assistant.chipUrgencyLabel': 'Urgencia y triaje',
    'assistant.chipUrgencyPrompt': 'Tengo un dolor agudo desde esta mañana y necesito una cita rápida. ¿Qué centro y horario me recomiendas?',
    'assistant.chipReasonLabel': 'Redactar motivo',
    'assistant.chipReasonPrompt': 'Ayúdame a redactar claramente el motivo de mi cita y estimar su nivel de urgencia.',
    'assistant.chipSlotsLabel': 'Horarios libres',
    'assistant.chipSlotsPrompt': '¿Qué empresas tienen horarios disponibles hoy o mañana y cuáles son sus tarifas?',
    'assistant.chipCancelLabel': 'Recordatorio 30 min / estado',
    'assistant.chipCancelPrompt': 'Activa un recordatorio 30 minutos antes de mi próxima cita y dime su estado.',
    'assistant.voiceMode': 'Modo de voz',
    'assistant.voiceAutoOnHint': 'Lectura de voz automática de respuestas activada',
    'assistant.voiceAutoOffHint': 'Activar la lectura de voz automática de respuestas',
    'assistant.voiceSelectAria': 'Elegir la voz de Evlan',
    'assistant.voiceLabelTpl': 'Voz {voice}',
    'assistant.heroLine1': 'Soy Evlan,',
    'assistant.heroLine2': '¿en qué puedo ayudarte?',
    'assistant.reminder30mLabel': 'Recordatorio 30 min:',
    'assistant.reminderNotified': 'Notificado',
    'assistant.reminderActive': 'Activo',
    'assistant.reminderActivate': 'Activar',
    'assistant.voiceTag': 'Voz',
    'assistant.audioLoading': 'Audio…',
    'assistant.audioStop': 'Detener',
    'assistant.audioListen': 'Escuchar',
    'assistant.structuredReason': 'Motivo estructurado',
    'assistant.priorityLabel': 'Prioridad:',
    'assistant.chooseStructure': 'Elegir esta empresa',
    'assistant.mapsDirections': 'Cómo llegar (Google Maps)',
    'assistant.reminderScheduled': 'Recordatorio 30 min programado',
    'assistant.reminderDisabled': 'Recordatorio 30 min desactivado',
    'assistant.openMessaging': 'Abrir Mensajes',
    'assistant.requestReady': 'Solicitud lista',
    'assistant.prefillRequest': 'Rellenar mi reserva',
    'assistant.transcribing': 'Transcribiendo tu mensaje de voz…',
    'assistant.thinking': 'Evlan está pensando…',
    'assistant.recordingNow': 'Grabando audio…',
    'assistant.sendAudio': 'Enviar audio',
    'assistant.inputPlaceholder': 'Hazle una pregunta a Evlan o habla al micrófono…',
    'assistant.newRequestOnBook': 'Nueva solicitud en Reservar',
    'assistant.micActive': 'Micrófono activo',
    'assistant.audioLabel': 'Audio',
    'assistant.micReleaseTitle': 'Liberar micrófono (de lo contrario seguirá listo para tus próximos mensajes)',
    'assistant.micBlocked': 'Acceso al micrófono bloqueado o no disponible. Puedes escribir tu pregunta.',
    'assistant.micStartError': 'No se pudo iniciar la grabación de audio.',
    'assistant.micRecordError': 'Error durante la grabación de voz.',
    'assistant.audioTooShort': 'La grabación es demasiado corta. Habla al menos un segundo e inténtalo de nuevo.',
    'assistant.transcribeError': 'No se pudo transcribir tu mensaje de voz.',
    'assistant.assistantError': 'Evlan no pudo responder en este momento. Inténtalo de nuevo en un instante.',
    'assistant.ttsError': 'Reproducción de voz no disponible para este mensaje.',
    'assistant.noReplyError': 'No hay respuesta disponible.',
    'assistant.reminderSaveError': 'No se pudo actualizar el recordatorio de 30 min.',
    'assistant.reminderActivatedReply': 'Recordatorio activado: recibirás una notificación y correo 30 min antes de tu cita en {company} ({date} a las {time}).',
    'assistant.reminderDeactivatedReply': 'El recordatorio 30 minutos antes de tu cita en {company} ha sido desactivado.',
    'assistant.defaultReadyReason': 'Solicitud preparada con Evlan',
    'messages.upToDate': 'Al día',
    'messages.unreadCount': '{count} sin leer',
    'messages.authTitle': 'Inicia sesión para acceder a los mensajes',
    'messages.authDetail': 'Las conversaciones con clientes o empresas se guardan en Firestore.',
    'messages.emptyTitle': 'Sin conversaciones',
    'messages.emptyDetail': 'Los mensajes y notificaciones vinculados a tus citas aparecerán aquí.',
    'messages.unreadBadge': '{count} sin leer',
    'messages.deleteAllTitle': 'Eliminar todas las conversaciones',
    'messages.deleteAllConfirm': 'Confirmar todo ({count})',
    'messages.markAllRead': 'Leer todo',
    'messages.newThreadTitle': 'Nueva conversación',
    'messages.newThreadSub': 'Elige una empresa o selecciona «Otro» para escribir libremente.',
    'messages.noCompanyAvailable': 'No hay empresas disponibles',
    'messages.otherLabel': 'Otro (texto libre / consulta directa)',
    'messages.selectAppointment': 'Cita relacionada (opcional)',
    'messages.reasonPlaceholder': 'Asunto o mensaje inicial de tu consulta…',
    'messages.startConversation': 'Iniciar conversación',
    'messages.markRead': 'Marcar leído',
    'messages.clearThreadConfirm': '¿Confirmar eliminación?',
    'messages.clearThreadBtn': 'Vaciar conversación',
    'messages.threadHidden': 'Esta conversación está oculta. Envía un mensaje o crea un hilo para reabrirla.',
    'messages.aiSuggestBtn': 'Sugerir respuestas IA',
    'messages.aiSuggestLoading': 'Generando IA…',
    'messages.aiSuggestTitle': 'Sugerencias IA listas para enviar',
    'messages.intentDetected': 'Intención:',
    'messages.useReply': 'Usar',
    'messages.noMessagesYet': 'Aún no hay mensajes en esta cita. Inicia la conversación abajo.',
    'messages.deleteMsgAria': 'Eliminar este mensaje',
    'messages.aiBadge': 'IA',
    'messages.meBadge': 'Yo',
    'messages.writeCompanyPlaceholder': 'Responder al cliente…',
    'messages.writeClientPlaceholder': 'Escribir un mensaje…',
    'messages.sendError': 'No se pudo enviar el mensaje.',
    'messages.deleteError': 'No se pudo eliminar el mensaje.',
    'messages.clearError': 'No se pudo eliminar la conversación.',
    'messages.aiSuggestError': 'No se pudieron generar sugerencias de respuesta IA.',
    'messages.createThreadError': 'No se pudo iniciar la conversación.',
    'messages.defaultGreeting': 'Hola, me gustaría hablar sobre mi cita.',
    'aptDetail.notFound': 'Cita no encontrada o acceso denegado.',
    'aptDetail.backHome': 'Volver al inicio',
    'aptDetail.authTitle': 'Inicia sesión para consultar este expediente',
    'aptDetail.authDetail': 'Los detalles, historial y seguimiento de la cita son privados.',
    'aptDetail.casePrefix': 'Expediente ·',
    'aptDetail.serviceAndPrice': 'Servicio y Tarifa',
    'aptDetail.generalService': 'Servicio general',
    'aptDetail.requestedDate': 'Fecha solicitada',
    'aptDetail.requestedTime': 'Hora solicitada',
    'aptDetail.phone': 'Teléfono',
    'aptDetail.assignedStaff': 'Especialista asignado',
    'aptDetail.detailedReason': 'Motivo detallado',
    'aptDetail.proposedSlotBanner': 'Horario propuesto por la empresa:',
    'aptDetail.locationDesc': 'Localidad, país, coordenadas GPS y referencias de Google Maps para facilitar tu llegada.',
    'aptDetail.historyTitle': 'Historial del expediente',
    'aptDetail.historySubtitle': 'Seguimiento de decisiones, notificaciones y acciones IA.',
    'aptDetail.historyEmpty': 'No hay eventos registrados todavía.',
    'aptDetail.aiRationale': 'Justificación de agenda',
    'aptDetail.recommendedReply': 'Respuesta recomendada',
    'aptDetail.acceptSlot': 'Aceptar horario',
    'aptDetail.confirmApt': 'Confirmar cita',
    'aptDetail.markCompleted': 'Marcar como completada',
    'aptDetail.cancelApt': 'Cancelar cita',
    'aptDetail.addToCalendar': 'Añadir al calendario (.ics)',
    'aptDetail.openMessaging': 'Abrir mensajería',
    'aptDetail.reminder30mActive': 'Recordatorio 30 min activo (notificado)',
    'aptDetail.reminder30mEnable': 'Activar recordatorio 30 min antes',
    'aptDetail.reminder30mEnabledHint': 'Alerta push y mensajería activada 30 min antes de la cita.',
    'aptDetail.reminder30mDisabledHint': 'Activa esta opción para recibir una alerta automática 30 min antes.',
    'aptDetail.reminder30mEmailTitle': 'Correo IA automático 30 min antes',
    'aptDetail.reminder30mEmailSentAt': 'Enviado el',
    'aptDetail.reminder30mEmailHint': 'El correo se enviará automáticamente al cliente 30 min antes de la cita.',
    'aptDetail.decisionError': 'No se pudo actualizar.',
    'aptDetail.statusPending': 'Solicitud en revisión',
    'aptDetail.statusProposed': 'Se te ha propuesto un nuevo horario',
    'aptDetail.statusConfirmed': 'Cita confirmada',
    'aptDetail.statusCompleted': 'Cita completada',
    'aptDetail.statusCancelled': 'Cita cancelada',
    'calendar.weekPrefix': 'S',
    'calendar.closed': 'Cerrado',
    'calendar.aptShort': 'cita',
    'calendar.freePlural': 'libre(s)',
    'calendar.nonWorkingDay': 'Día no laborable',
    'calendar.closedNoSlot': 'Cerrado · Sin horarios',
    'calendar.consultantsLabel': 'Consultores:',
    'calendar.workdaysSubtitle': 'Modifica libremente los días de apertura · En tiempo real',
    'calendar.workdaysRealtime': 'Cada cambio actualiza de inmediato el calendario y la reserva de clientes.',
    'calendar.presetMonFri': 'Lun–Vie',
    'calendar.presetMonSat': 'Lun–Sáb',
    'calendar.preset7d': '7d/7',
    'calendar.syncing': 'Sincronizando…',
    'calendar.realtimeActive': 'Tiempo real',
    'calendar.editWorkdays': 'Editar días laborables',
    'calendar.outOfRangeNotice': 'Citas fuera del horario estándar ({open} – {close}):',
    'calendar.staffLabel': 'Especialista:',
    'calendar.toAssign': 'Consultor por asignar',
    'calendar.inProgress': 'En curso:',
    'calendar.until': 'hasta',
    'calendar.unavailable': 'No disponible',
    'calendar.organized': 'Organizado',
    'calendar.releaseBtn': 'Liberar',
    'calendar.free': 'Libre',
    'calendar.availShort': 'disp.',
    'calendar.organizeOrBlock': 'Organizar / Bloquear',
    'calendar.authTitle': 'Inicia sesión para gestionar tu calendario',
    'calendar.authDetail': 'La disponibilidad y los bloqueos horarios se guardan en Firestore.',
    'calendar.noCompanyTitle': 'Ninguna empresa seleccionada',
    'calendar.noCompanyDetail': 'Crea una empresa desde el panel de empresa.',
    'calendar.addModalBadge': 'ORGANIZACIÓN DE AGENDA',
    'calendar.addModalTitle': 'Organizar o bloquear un horario',
    'calendar.addModalSub': 'Bloquea un tramo específico o marca una pausa / indisponibilidad.',
    'calendar.targetDateLabel': 'Fecha objetivo',
    'calendar.startLabel': 'Inicio',
    'calendar.endLabel': 'Fin',
    'calendar.labelField': 'Etiqueta del horario',
    'calendar.labelPlaceholder': 'Ej.: Pausa almuerzo, Reunión interna, Horario prioritario…',
    'calendar.saveSlotBtn': 'Guardar este horario',
    'calendar.slotRangeError': 'La hora de fin debe ser posterior a la hora de inicio.',
    'calendar.slotSaveError': 'No se pudo guardar el horario.',
    'calendar.acceptError': 'No se pudo confirmar esta cita.',
    'calendar.exportTitle': 'Sincronización y Exportación iCal',
    'calendar.exportSub': 'Importa tu agenda en Google Calendar o Outlook.',
    'calendar.exportNoData': 'No hay citas activas para exportar por ahora.',
    'calendar.exportCountNote': '{count} citas activas listas para importar en tu calendario externo.',
    'calendar.downloadIcs': 'Descargar archivo .ics',
    'calendar.openIcal': 'Abrir en Google Calendar / iCal',
    'analytics.authTitle': 'Inicia sesión para ver los indicadores BI',
    'analytics.authDetail': 'Tus datos de conversión e informes mensuales se sincronizan en tiempo real.',
    'analytics.noCompanyTitle': 'Ninguna empresa activa',
    'analytics.noCompanyDetail': 'Crea una empresa para ver las estadísticas.',
    'analytics.totalVolume': 'Volumen total citas',
    'analytics.aptUnit': 'citas',
    'analytics.confirmedCompletedSub': '{count} confirmadas / completadas',
    'analytics.conversionRate': 'Tasa de conversión',
    'analytics.netOfCancelled': 'Neta sin canceladas: {pct}%',
    'analytics.forecastRevenue': 'Ingresos previstos',
    'analytics.confirmedPrefix': 'Confirmado: {amount}',
    'analytics.emergenciesPriority': 'Urgencias / Prioritarias',
    'analytics.ofTotal': '{pct}% del total',
    'analytics.monthlySummary': 'Resumen mensual — {month}',
    'analytics.conversionFunnelSub': 'Tasa de conversión, cancelaciones e ingresos detallados del período.',
    'analytics.downloadPdf': 'Descargar PDF',
    'analytics.grossConversion': 'Conversión bruta (confirmadas / solicitudes)',
    'analytics.netConversion': 'Conversión neta (sin cancelaciones)',
    'analytics.cancelRate': 'Tasa de cancelación',
    'analytics.confirmedRevenueSub': 'Ingresos confirmados en {month}',
    'analytics.forecastPrefix': 'Previsión: {amount}',
    'analytics.urgencyBreakdownTitle': 'Desglose por nivel de urgencia',
    'analytics.aiQualificationSub': 'Clasificación automática IA de las solicitudes del mes.',
    'analytics.aiQualifiedCases': '{count} / {total} expedientes clasificados por Gemini AI',
    'analytics.servicePerformanceTitle': 'Rendimiento por servicio ({month})',
    'analytics.tableService': 'Servicio',
    'analytics.tableRequests': 'Solicitudes',
    'analytics.tableConfirmed': 'Confirmadas',
    'analytics.tableRate': 'Tasa',
    'analytics.tableRevenue': 'Ingresos prev.',
    'analytics.noDataForMonth': 'Sin datos en este período.',
    'analytics.close': 'Cerrar',
    'analytics.emptyMonthNotice': 'No hay citas registradas en {month}. Las nuevas citas de este período aparecerán aquí en tiempo real.',
    'catalog.authTitle': 'Inicia sesión para gestionar tu catálogo',
    'catalog.authDetail': 'Los servicios, tarifas y miembros del equipo se guardan en Firestore.',
    'catalog.noCompanyTitle': 'Ninguna empresa seleccionada',
    'catalog.noCompanyDetail': 'Crea una empresa desde el panel de empresa.',
    'catalog.servicesSubtitle': 'Catálogo de duración y precios.',
    'catalog.serviceNamePh': 'Nombre del servicio',
    'catalog.categoryPh': 'Categoría',
    'catalog.durationPh': 'Duración (min)',
    'catalog.pricePh': 'Tarifa',
    'catalog.noServices': 'No hay servicios registrados.',
    'catalog.active': 'Activo',
    'catalog.inactive': 'Inactivo',
    'catalog.staffSubtitle': 'Especialistas asignables a las citas.',
    'catalog.fullNamePh': 'Nombre completo',
    'catalog.rolePh': 'Cargo / Título',
    'catalog.specialtyPh': 'Especialidad',
    'catalog.noStaff': 'No hay miembros registrados.',
    'catalog.staffActive': 'Activo',
    'catalog.staffAbsent': 'Ausente',
    'catalog.saveError': 'No se pudo guardar.',
    'dashboard.authTitle': 'Inicia sesión para gestionar tu empresa',
    'dashboard.authDetail': 'Accede a las estadísticas del día, horarios y solicitudes de citas de tu negocio.',
    'dashboard.createFirstTitle': 'Crea tu primera empresa',
    'dashboard.createFirstDesc': 'Ninguna empresa vinculada a esta cuenta todavía.',
    'dashboard.createMyCompany': 'Crear mi empresa',
    'dashboard.realtimeAlertsCount': '{count} nueva(s) notificación(es) en tiempo real',
    'dashboard.newRequestReceived': 'Nueva solicitud recibida',
    'dashboard.cleanFinished': 'Limpiar finalizadas',
    'dashboard.deleting': 'Eliminando…',
    'dashboard.deleteCount': 'Eliminar ({count})',
    'dashboard.noAptsTitle': 'No hay citas en esta vista',
    'dashboard.noAptsDetail': 'Usa «Nueva cita» o espera una solicitud de cliente.',
    'dashboard.newBadge': 'Nuevo',
    'dashboard.todayPrefix': 'Hoy',
    'dashboard.analyzeAiTitle': 'Analizar con Evlan (IA)',
    'dashboard.deleteAptAria': 'Eliminar esta cita',
    'dashboard.allHandled': 'Todas las solicitudes entrantes han sido atendidas.',
    'dashboard.proposeBtn': 'Proponer horario',
    'dashboard.dismissNotifAria': 'Eliminar notificación',
    'dashboard.companyLogoLabel': 'Logo de la empresa',
    'dashboard.companyLogoHint': 'Visible para los clientes en el directorio y durante los mensajes.',
    'dashboard.createCompanySubmit': 'Crear empresa',
    'dashboard.createCompanyError': 'No se pudo crear la empresa.',
    'dashboard.analyzeError': 'El análisis IA no pudo completarse. Elige un horario manualmente.',
    'dashboard.decisionError': 'Acción imposible.',
    'dashboard.deleteError': 'No se pudo eliminar.',
    'dashboard.cleanError': 'No se pudieron limpiar las notificaciones.',
    'dashboard.pageTitle': 'RDV Pro — Panel de Empresa',
    'dashboard.pageTitleAlert': '({count}) Nueva solicitud · RDV Pro',
    'settings.authTitle': 'Inicia sesión para configurar tu empresa',
    'settings.authDetail': 'Solo el propietario autenticado puede modificar la ficha pública, los recordatorios y las instrucciones de la IA.',
    'settings.noCompanyTitle': 'Ninguna empresa vinculada',
    'settings.noCompanyDetail': 'Primero crea una empresa desde tu panel de empresa.',
    'settings.syncDaysError': 'No se pudieron sincronizar los días laborables.',
    'settings.saveProfileError': 'Error al guardar el perfil.',
    'settings.savePrefsError': 'Error al guardar las preferencias.',
    'settings.syncUpdateError': 'No se pudo actualizar la sincronización.',
    'settings.autoEmail30mTitle': 'Correo IA automático 30 min antes de la cita',
    'settings.autoEmail30mDesc': 'La IA redacta y envía automáticamente un correo de recordatorio al cliente 30 minutos antes de cada cita confirmada.',
    'settings.reminder24h': 'Recordatorio automático 24 h antes',
    'settings.reminder2h': 'Recordatorio SMS/Push 2 h antes',
    'settings.followUpMsg': 'Mensaje de seguimiento post-cita',
    'settings.manageEmailTemplates': 'Gestionar plantillas de correo ({count})',
    'settings.remindersSaved': 'Recordatorios guardados',
    'settings.saveReminders': 'Guardar recordatorios',
    'settings.soundPushTitle': 'Tono de mensajes, solicitudes y notificaciones push',
    'settings.soundPushDesc': 'Configura el sonido y las alertas del navegador cuando lleguen mensajes nuevos o solicitudes urgentes.',
    'settings.soundOn': 'Sonido activado',
    'settings.soundOff': 'Sonido silenciado',
    'settings.enablePush': 'Activar push del navegador',
    'settings.pushActive': 'Push navegador activo',
    'settings.pushPaused': 'Push en pausa',
    'settings.pushBlocked': 'Push bloqueado (navegador)',
    'settings.testSoundPush': 'Probar sonido + push',
    'settings.volumeLabel': 'Volumen de sonido',
    'settings.escalateUrgent': 'Reforzar sonido en urgencias (Prioritario / Urgente)',
    'settings.urgentOnlyPush': 'Limitar push del navegador a solicitudes urgentes',
    'settings.pushUnsupportedMsg': 'Notificaciones del navegador no compatibles aquí — alertas visuales y sonoras activas.',
    'settings.pushEnabledMsg': 'Notificaciones push del navegador activadas.',
    'settings.pushDeniedMsg': 'Permiso bloqueado por el navegador: habilita las notificaciones en los ajustes del sitio.',
    'settings.pushTestSentMsg': 'Tono reproducido y notificación push enviada.',
    'settings.pushTestBlockedMsg': 'Tono reproducido. Notificación del sistema bloqueada por el navegador.',
    'settings.pushTestSoundMsg': 'Tono de alerta urgente reproducido.',
    'settings.pushTestMutedMsg': 'Vista previa ejecutada (sonido silenciado).',
    'settings.bufferMinutes': 'Tiempo de margen entre citas (min)',
    'settings.customInstructions': 'Instrucciones personalizadas',
    'settings.instructionsPh': 'Ej.: priorizar diagnósticos y urgencias por la mañana.',
    'settings.calendarIcsSync': 'Sincronización calendario (.ics)',
    'settings.statusPrefix': 'Estado:',
    'settings.connected': 'Conectado',
    'settings.notConnected': 'No conectado',
    'settings.enable': 'Activar',
    'settings.disable': 'Desactivar',
    'settings.deleteAccountErr': 'No se pudo eliminar la cuenta por ahora.',
    'clientHome.authTitle': 'Inicia sesión para seguir tus citas',
    'clientHome.authDetail': 'Puedes explorar empresas abiertas o iniciar sesión para guardar tus reservas.',
    'clientHome.bookedToast': 'Cita reservada en {company} — {date} a las {time}',
    'clientHome.viewTracking': 'Ver seguimiento',
    'clientHome.noMatchingCompany': 'Ninguna empresa coincide con «{query}».',
    'clientHome.aiAutoOption': 'Identificar automáticamente (IA)',
    'clientHome.availCount': '{count} disp.',
    'clientHome.selectCompanyErr': 'Selecciona una empresa.',
    'clientHome.selectValidTimeErr': 'Selecciona un horario válido.',
    'clientHome.explainNeedErr': 'Describe brevemente el motivo de tu cita.',
    'clientHome.closedDayErr': 'Esta empresa cierra el {day} ({date}). Elige otro día.',
    'clientHome.slotFullErr': 'El horario de {time} el {date} está completo para esta selección. Elige otra hora.',
    'clientHome.bookingError': 'No se pudo crear la cita.',
    'clientHome.defaultProfession': 'Particular',
    'clientProfile.professionPh': 'Particular, Arquitecto…',
    'clientProfile.saveError': 'No se pudo guardar.',
    'clientProfile.deleteError': 'No se pudo eliminar.',
    'home.sessionChecking': 'Verificando tu sesión…',
    'home.privacyPolicy': 'Política de privacidad',
    'home.termsOfUse': 'Términos de uso',
    'home.understood': 'Entendido',
    'home.legalPrivacyP1': 'RDV Pro recopila únicamente los datos necesarios para crear tu perfil, programar citas y habilitar la mensajería en tiempo real entre clientes y empresas.',
    'home.legalPrivacyP2': 'Tus datos se guardan de forma segura en Firebase Firestore con reglas de acceso estrictas vinculadas a tu identificador.',
    'home.legalPrivacyP3': 'Puedes modificar tus datos o eliminar tu cuenta definitivamente en cualquier momento.',
    'home.legalTermsP1': 'RDV Pro permite a particulares solicitar citas y a empresas gestionar su calendario, servicios y recordatorios automáticos.',
    'home.legalTermsP2': 'Las sugerencias de la secretaria IA ayudan en la clasificación y agenda, pero la confirmación final depende de la empresa.',
    'home.legalTermsP3': 'Cada usuario se compromete a proporcionar datos verídicos y respetar los horarios confirmados.',
    'home.termsAcceptPrefix': 'Al registrarte, aceptas los',
    'home.termsAnd': 'y la',
    'home.fillCompanyErr': 'Introduce el nombre y la localidad de la empresa.',
    'home.fillNameErr': 'Introduce tu nombre completo.',
    'home.emailRequiredErr': 'Introduce una dirección de correo válida.',
    'home.passwordLengthErr': 'La contraseña debe tener al menos 6 caracteres.',
    'home.providerCancelErr': 'Autenticación cancelada o interrumpida.',
    'home.noAccountFoundErr': 'No se encontró ninguna cuenta con este correo. Haz clic en «Registrarse».',
    'home.authErr': 'No se pudo completar la autenticación.',
    'home.emailGuideTitle': 'Activación necesaria en Firebase Auth',
    'home.emailGuideIntro': 'El acceso con Correo/Contraseña está desactivado en tu proyecto Firebase. Actívalo en 30 segundos:',
    'home.emailGuideStep1': '1. Abre Firebase Console → Authentication → Sign-in method.',
    'home.emailGuideStep2': '2. Haz clic en Add new provider → Email/Password.',
    'home.emailGuideStep3': '3. Activa Enable y pulsa Save.',
    'home.emailGuideStep4': '4. Vuelve aquí y reintenta tu registro o inicio de sesión.',
    'home.fbGuideTitle': 'Configuración necesaria para Facebook Login',
    'home.fbGuideIntro': 'Para completar Facebook Login en Firebase:',
    'home.fbGuideStep1': '1. Activa Facebook en Firebase Console → Authentication → Sign-in method.',
    'home.fbGuideStep2': '2. Introduce tu App ID y App Secret de Meta for Developers.',
    'home.fbGuideStep3': '3. Añade {domain} a los dominios autorizados de Firebase y URLs OAuth de Meta.',
    'home.fbGuideStep4': '4. Mientras tanto, puedes usar «Continuar con Google» abajo.',
    'modals.agreedSlot': 'Horario acordado',
    'modals.alternative': 'Alternativa',
    'modals.editSlotTitle': 'Modificar el horario',
    'modals.proposeSlotTitle': 'Proponer un horario',
    'modals.forClient': 'Para {name}',
    'modals.agreedDate': 'Fecha acordada',
    'modals.proposedDate': 'Fecha propuesta',
    'modals.agreedTime': 'Hora acordada',
    'modals.proposedTime': 'Hora propuesta',
    'modals.assignedStaff': 'Especialista asignado',
    'modals.unassigned': 'Sin asignar',
    'modals.saveSlotBtn': 'Guardar en este horario',
    'modals.sendProposalBtn': 'Enviar propuesta',
    'modals.acceptBlockBtn': 'Aceptar y bloquear este horario',
    'modals.proposalError': 'No se pudo guardar la propuesta.',
    'modals.newRequestBadge': 'Nueva solicitud',
    'modals.aiBanner': 'Tu solicitud puede analizarse y clasificarse automáticamente antes de guardarse en el calendario.',
    'modals.desiredService': 'Servicio deseado',
    'modals.aiIdentifyOpt': 'Dejar que la IA identifique',
    'modals.desiredStaff': 'Especialista preferido',
    'modals.anyStaff': 'Indiferente',
    'modals.clientNamePh': 'Nombre y Apellido',
    'modals.reasonLabel': 'Motivo de la solicitud',
    'modals.reasonPh': 'Describe tu necesidad y preferencias horarias…',
    'modals.analyzingAi': 'Análisis IA en curso…',
    'modals.analyzeMyRequest': 'Analizar mi solicitud',
    'modals.savingFirestore': 'Guardando en Firestore…',
    'modals.sendMyRequest': 'Enviar mi solicitud',
    'modals.noCompanyErr': 'Ninguna empresa seleccionada.',
    'modals.enterReasonErr': 'Escribe primero tu motivo (mínimo 4 caracteres).',
    'modals.analyzeErr': 'Análisis IA no disponible en este momento.',
    'modals.submitErr': 'No se pudo guardar la solicitud.',
    'modals.aiPanelTitle': 'Análisis de Evlan · Secretaria IA',
    'modals.confidenceLabel': 'Confianza {pct}%',
    'modals.priorityLabel': 'Prioridad',
    'modals.estDurationLabel': 'Duración estimada',
    'modals.staffLabel': 'Especialista',
    'modals.recommendedSlotLabel': 'Horario recomendado',
    'modals.prepLabel': 'Preparación recomendada',
    'modals.suggestedReplyLabel': 'Respuesta sugerida al cliente',
    'modals.copied': 'Copiado',
    'modals.copy': 'Copiar',
    'modals.saveProposalBtn': 'Guardar como propuesta',
    'modals.saveProposalHint': 'Actualiza la cita en Firestore con este horario.',
    'modals.minutesUnit': 'min',
    'avail.title': 'Analizador IA de Disponibilidad',
    'avail.historyForDate': 'Historial y capacidad para el {date}',
    'avail.capacity': 'Capacidad',
    'avail.staffShort': 'esp.',
    'avail.dayLoad': 'Carga día',
    'avail.history': 'Historial',
    'avail.aptsShort': 'citas',
    'avail.historySplit': 'Distribución histórica:',
    'avail.morningAfternoon': '{m}% mañana · {a}% tarde',
    'avail.peaks': 'Picos:',
    'avail.quietHours': 'Horas tranquilas:',
    'avail.insufficient': 'Insuficiente',
    'avail.analyzing': 'Analizando capacidad e historial…',
    'avail.suggestOptimal': 'Sugerir horarios óptimos',
    'avail.aiSummary': 'Resumen capacidad IA',
    'avail.estOccupancy': 'Ocupación estimada:',
    'avail.recommendedSlotsTitle': 'Horarios óptimos recomendados a clientes',
    'avail.suggestedStaff': 'Especialista sugerido:',
    'avail.openToClients': 'Abierto a clientes',
    'avail.publishToClients': 'Publicar a clientes',
    'avail.proposeTo': 'Proponer a {name}',
    'avail.errorFallback': 'No se pudo completar el análisis de disponibilidad IA.',
    'emailTpl.badge': 'PLANTILLAS DE CORREO PERSONALIZADAS',
    'emailTpl.title': 'Personalización de correos y recordatorio IA 30 min',
    'emailTpl.subtitle': 'Crea, edita o duplica tus plantillas. La plantilla «Recordatorio 30 min» es usada por la IA para enviar el correo automático.',
    'emailTpl.tab30m': 'Recordatorio 30 min',
    'emailTpl.tabConfirm': 'Confirmación',
    'emailTpl.tabSlot': 'Horario propuesto',
    'emailTpl.tabCancel': 'Cancelación',
    'emailTpl.resetDefault': 'Restablecer defecto',
    'emailTpl.addTemplate': 'Añadir plantilla',
    'emailTpl.editTitle': 'Editar plantilla',
    'emailTpl.newTitle': 'Nueva plantilla personalizada',
    'emailTpl.customBadge': 'Personalizada',
    'emailTpl.nameLabel': 'Nombre de la plantilla',
    'emailTpl.namePh': 'Ej.: Recordatorio 30 min VIP o Confirmación Clínica',
    'emailTpl.eventLabel': 'Tipo de evento asociado',
    'emailTpl.subjectLabel': 'Asunto del correo',
    'emailTpl.subjectPh': 'Asunto del correo…',
    'emailTpl.insertVar': 'Insertar una variable dinámica:',
    'emailTpl.bodyLabel': 'Contenido del mensaje',
    'emailTpl.bodyPh': 'Redacta el cuerpo del correo con las variables dinámicas…',
    'emailTpl.livePreview': 'Vista previa en vivo (cliente ejemplo)',
    'emailTpl.previewSubject': 'Asunto:',
    'emailTpl.previewBody': '(Cuerpo del mensaje vacío)',
    'emailTpl.emptySub': '(Sin asunto)',
    'emailTpl.cancelEdit': 'Cancelar edición',
    'emailTpl.saving': 'Guardando…',
    'emailTpl.saveTemplate': 'Guardar plantilla',
    'emailTpl.existingTemplates': 'Plantillas guardadas ({count})',
    'emailTpl.noneFound': 'No hay plantillas para este filtro. Haz clic en «Añadir plantilla» o «Restablecer defecto».',
    'emailTpl.defaultTag': 'Por defecto',
    'emailTpl.copyBtn': 'Duplicar',
    'emailTpl.editBtn': 'Editar',
    'emailTpl.deleteBtn': 'Eliminar',
    'emailTpl.confirmDeleteBtn': 'Confirmar',
    'emailTpl.cancelDeleteBtn': 'Cancelar',
    'emailTpl.savedSuccess': 'Plantilla de correo guardada.',
    'emailTpl.deletedSuccess': 'Plantilla de correo eliminada.',
    'emailTpl.resetSuccess': 'Plantillas predeterminadas inicializadas.',
    'emailTpl.saveErr': 'No se pudo guardar la plantilla.',
    'emailTpl.deleteErr': 'No se pudo eliminar.',
    'emailTpl.resetErr': 'No se pudo inicializar.',
    'companyMap.selectCompany': 'Selecciona una empresa para ver su geolocalización.',
    'companyMap.awaitingGeo': 'Mapa interactivo a la espera de geolocalización.',
    'companyMap.loadingMap': 'Cargando mapa…',
    'companyMap.yourLocation': 'Tu ubicación actual',
    'companyMap.gpsUnavailable': 'Referencias de Google Maps no disponibles por ahora.',
    'companyMap.landmarksFallback': 'Ruta directa disponible hacia la empresa.',
    'pwa.installBtn': 'Instalar app',
    'pwa.installIosBtn': 'Instalar (iOS)',
    'pwa.installTooltip': 'Instalar RDV Pro en tu dispositivo',
    'pwa.iosGuideTitle': 'Instalar RDV Pro en iPhone / iPad',
    'pwa.iosStep1': 'Pulsa el botón Compartir en la barra de Safari.',
    'pwa.iosStep2': 'Desplázate y pulsa «Añadir a pantalla de inicio».',
    'pwa.offlineBanner': 'Sin conexión — mostrando datos en caché',
  },
};

export function translate(lang: AppLanguage, key: TranslationKey): string {
  return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.fr[key] ?? key;
}

export function getAllTranslationKeys(): TranslationKey[] {
  return Object.keys(TRANSLATIONS.fr) as TranslationKey[];
}

export function hasCompleteTranslations(lang: AppLanguage): boolean {
  const keys = getAllTranslationKeys();
  const dict = TRANSLATIONS[lang];
  return keys.every((k) => typeof dict[k] === 'string' && dict[k].trim().length > 0);
}
