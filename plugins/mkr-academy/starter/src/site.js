// The only file that says what kind of business this is. Everything else reads it.
export const SITE = {
  // order: physical product | digital: file or course | booking: appointment | quote: price request | contact: call me back
  kinds: ['order'],
  currency: 'د.ت',
  decimals: 3, // TND 3, EUR/USD/MAD/DZD 2. Amounts are stored as whole numbers of the smallest unit.
  timezone: 'Africa/Tunis',
  dial: '216', // country code, so 20 123 456 and +216 20 123 456 are the same customer
  prefix: 'A', // request numbers: A-1001
  regions: [], // delivery regions shown in the order form; empty = free text
};
