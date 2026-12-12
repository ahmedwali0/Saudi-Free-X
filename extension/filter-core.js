// Shared filter logic (used by content script, popup, and tests)
var XNS = (function () {
  const DEFAULTS = {
    enabled: true,
    useLocation: true, // hide by X's "Account based in" (About this account)
    countries: ["Saudi Arabia", "West Asia"], // as X writes them in English
    hidePending: false, // hide tweets until the account's country is known
    useKeywords: false, // extra: also hide by Saudi words / dialect
    mode: "collapse", // "collapse" = show a small bar you can click, "hide" = remove completely
    hideTrends: true,
    threshold: 2, // how many dialect words are needed to hide a tweet
    // Any single match hides the tweet
    strong: [
      "🇸🇦",
      "السعودية", "السعوديه", "سعودي", "سعوديه", "سعودية", "سعوديين", "السعوديين", "السعودي",
      "الرياض", "جدة", "جده", "الدمام", "القصيم", "تبوك", "ابها", "الخبر", "الطائف", "حائل", "بريدة", "نيوم",
      "موسم الرياض", "دوري روشن", "روشن", "هيئة الترفيه", "تركي ال الشيخ", "محمد بن سلمان", "ابن سلمان",
      "رؤية 2030", "رؤيه 2030", "الهلال السعودي", "النصر السعودي", "الاتحاد السعودي", "الاهلي السعودي",
      "نادي الهلال", "نادي النصر", "الهلاليين", "النصراويين", "النصراوي", "الهلالي", "صندوق الاستثمارات"
    ],
    // Saudi/Gulf dialect words: a tweet is hidden only if it has `threshold` or more of them
    weak: [
      "وش", "وشو", "وشلون", "شلون", "ايش", "ابي", "ابغى", "ابغا", "يبي", "تبي", "نبي", "يبغى", "تبغى",
      "الحين", "هالحين", "دحين", "ليش", "ترا", "مرره", "حيل", "مب", "مافي", "هالشي",
      "سالفة", "سالفه", "سوالف", "ياخي", "خويي", "خوي", "طقطقة", "طقطقه", "يالغلا", "يالحبيب",
      "وايد", "اشوا", "يعطيك العافية", "الله يعطيك العافيه", "حياك", "ابشر", "ابشري", "قروب"
    ],
    custom: [] // user's own words — treated like strong
  };

  function normalize(s) {
    return (s || "")
      .replace(/[ً-ٰٟـ]/g, "") // tashkeel + tatweel
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
      .toLowerCase();
  }

  function tokens(norm) {
    return norm.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  }

  // single word: matches the token itself or with و/ف/ب/ال prefixes and #
  function tokenMatches(tok, w) {
    if (tok === w) return true;
    for (const p of ["و", "ف", "ب", "وال", "بال", "فال", "ال", "لل"]) {
      if (tok === p + w) return true;
    }
    return false;
  }

  function findMatches(text, list) {
    const norm = normalize(text);
    const toks = tokens(norm);
    const found = [];
    for (const raw of list) {
      const w = normalize(raw).trim();
      if (!w) continue;
      const isWord = /^[\p{L}\p{N}]+$/u.test(w);
      if (isWord) {
        if (toks.some(t => tokenMatches(t, w))) found.push(raw);
      } else if (norm.includes(w)) {
        found.push(raw);
      }
    }
    return found;
  }

  // returns null (keep) or a reason string (hide)
  function check(text, settings) {
    const s = Object.assign({}, DEFAULTS, settings || {});
    const strong = findMatches(text, (s.strong || []).concat(s.custom || []));
    if (strong.length) return strong[0];
    const weak = findMatches(text, s.weak || []);
    if (weak.length >= (s.threshold || 2)) return "لهجة: " + weak.slice(0, 3).join("، ");
    return null;
  }

  function countryMatch(country, list) {
    if (!country) return false;
    const c = country.trim().toLowerCase();
    return (list || []).some(x => x.trim().toLowerCase() === c);
  }

  return { DEFAULTS, normalize, findMatches, check, countryMatch };
})();

if (typeof module !== "undefined") module.exports = XNS;
