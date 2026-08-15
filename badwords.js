// Simple profanity / SARA / vandalism-name filter.
// This is a blocklist-based filter — not perfect, but catches the common cases
// in Indonesian and English, plus common leetspeak/spacing evasion tricks.
//
// Feel free to extend BLOCKLIST with more terms as you find gaps.

const BLOCKLIST = [
  // --- Indonesian profanity / vulgar ---
  'anjing', 'anjir', 'asu', 'babi', 'bangsat', 'bajingan', 'brengsek',
  'kontol', 'memek', 'ngentot', 'ngewe', 'jancok', 'jancuk', 'cok',
  'goblok', 'tolol', 'idiot', 'kampret', 'keparat', 'kunyuk', 'sial',
  'perek', 'pelacur', 'lonte', 'sundal', 'jablay', 'tai', 'taik', 'tahi',
  'peler', 'pepek', 'itil', 'colmek', 'jembut', 'entot', 'coli',

  // --- SARA / slurs (ethnic, religious, disability, etc.) ---
  'cina babi', 'kafir', 'sipit', 'pribumi tolol', 'antek asing',
  'negro', 'nigger', 'nigga', 'monyet', 'kera', 'anjing kafir',
  'idiot mental', 'gila mental', 'autis', 'cacat', 'retard', 'retarded',
  'chink', 'gook', 'spic', 'kike', 'paki', 'raghead', 'towelhead',
  'faggot', 'fag', 'dyke', 'tranny',

  // --- English profanity / vulgar ---
  'fuck', 'fuk', 'fck', 'fuq', 'fack', 'fuxk', 'phuck', 'foak',
  'shit', 'sh1t', 'sh!t', 'bitch', 'b1tch', 'asshole', 'bastard',
  'dick', 'd1ck', 'pussy', 'pusy', 'cunt', 'cock', 'whore', 'slut',
  'motherfucker', 'nigg', 'rape', 'porn', 'sex', 'anal', 'boob',
  'penis', 'vagina',

  // --- Indonesian intentional misspellings (common evasions) ---
  'anj1ng', 'anjg', 'kntl', 'mmk', 'ngntd', 'bgsat', 'jncok', 'gblok',
  'tll', 'kmpret', 'bngsat',

  // --- vandalism / impersonation / abuse of the system ---
  'admin', 'moderator', 'gamemaster', 'game master', 'system', 'server',
  'null', 'undefined', 'script', 'select', 'drop table', '<script',
  'hitler', 'nazi', 'isis', 'teroris', 'terrorist'
];

// leetspeak / common substitution map -> normalized letter
const LEET_MAP = {
  '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a',
  '5': 's', '$': 's', '7': 't', '+': 't', '8': 'b', '9': 'g'
};

function normalize(str) {
  let s = str.toLowerCase();
  // strip diacritics (e.g. café -> cafe)
  s = s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  // leetspeak substitution
  s = s.split('').map(ch => LEET_MAP[ch] || ch).join('');
  // remove spaces, punctuation, underscores commonly used to dodge filters
  s = s.replace(/[\s._\-*'"^]/g, '');
  // collapse 3+ repeated chars into 1 (e.g. "fuuuuck" -> "fuck")
  s = s.replace(/(.)\1{2,}/g, '$1');
  return s;
}

function isMostlySymbols(raw) {
  const letters = (raw.match(/[a-zA-Z0-9À-ɏ]/g) || []).length;
  return raw.trim().length > 0 && letters / raw.trim().length < 0.4;
}

function isRepeatedCharSpam(raw) {
  // e.g. "aaaaaaaa", "!!!!!!!!", "xxxxxxxxxxxx"
  return /^(.)\1{4,}$/.test(raw.trim());
}

function containsBadWord(normalized) {
  return BLOCKLIST.some(word => {
    const nw = normalize(word);
    return nw.length > 0 && normalized.includes(nw);
  });
}

/**
 * Validate a player-chosen name.
 * Returns { ok: true } or { ok: false, reason: string }
 */
function validateName(raw) {
  if (typeof raw !== 'string' || !raw.trim()) {
    return { ok: false, reason: 'Nama tidak boleh kosong.' };
  }
  const trimmed = raw.trim();

  if (trimmed.length > 24) {
    return { ok: false, reason: 'Nama terlalu panjang (maksimal 24 karakter).' };
  }
  if (isRepeatedCharSpam(trimmed)) {
    return { ok: false, reason: 'Nama tidak valid (karakter berulang / vandalisme).' };
  }
  if (isMostlySymbols(trimmed)) {
    return { ok: false, reason: 'Nama harus berisi huruf/angka yang wajar, bukan simbol acak.' };
  }

  const normalized = normalize(trimmed);
  if (containsBadWord(normalized)) {
    return { ok: false, reason: 'Nama mengandung kata yang tidak pantas (SARA/kasar/jorok). Coba nama lain.' };
  }

  return { ok: true };
}

module.exports = { validateName, normalize };
