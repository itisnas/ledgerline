const ID_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789'

// ponytail: 36^8 ids and a slight modulo bias; fine for one browser's demo data, a real backend would use a UUID.
/** Short enough to read in an address, and names nothing: `ent_f4jmqet8`, `acc_7k2mx9qa`, `txn_0d3pw8ze`. */
export const shortId = (prefix: 'ent' | 'acc' | 'txn') =>
  `${prefix}_` +
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => ID_ALPHABET[byte % ID_ALPHABET.length]).join('')
