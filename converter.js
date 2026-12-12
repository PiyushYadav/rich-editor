(function (global) {
    "use strict";

    const DEVANAGARI_CONSONANT_RE = /[\u0915-\u0939\u0958-\u095F]/;
    const LEGACY_REPH_MATRAS = "अआइईउऊएऐओऔऑॲऍािीुूृेैोौॉंःँॅ़";
    const UNICODE_REPH_MATRAS = "ािीुूृेैोौॉंःँॅ़";
    const MAX_CHUNK_SIZE = 6000;
    const OPEN_BEFORE_DOUBLE_RE = /[\s(\[{:‘-]/;
    const OPEN_BEFORE_SINGLE_RE = /[\s(\[{:“-]/;
    const QUOTE_CLOSER_NEXT_RE = /[\s)\]},;:।॥!?]/;

    const LEGACY_TO_UNICODE = [
        ["ñ", "॰"], ["sas", "sa"], ["aa", "a"], [")Z", "र्द्ध"], ["ZZ", "Z"],
        ["‘", "'"], ["’", "'"], ["“", "\""], ["”", "\""],

        ["å", "०"], ["ƒ", "१"], ["„", "२"], ["…", "३"], ["†", "४"],
        ["‡", "५"], ["ˆ", "६"], ["‰", "७"], ["Š", "८"], ["‹", "९"],

        // Nukta rakar & half/full nukta forms (must precede base consonants & "+")
        ["Ý+", "फ़्र"], ["Ø+", "क़्र"], ["xz+", "ग़्र"],
        ["¶+", "फ़्"], ["D+k", "क़"], ["D+", "क़्"], ["d+", "क़"],
        ["[+k", "ख़"], ["[+", "ख़्"], ["X+k", "ग़"], ["X+", "ग़्"], ["x+", "ग़"],
        ["T+k", "ज़"], ["T+", "ज़्"], ["t+", "ज़"], ["M+", "ड़"], ["<+", "ढ़"],
        ["Q+", "फ़"], ["¸+", "य़्"], [";+", "य़"], ["j+", "ऱ"], ["U+", "ऩ्"], ["u+", "ऩ"],

        ["Ùk", "त्त"], ["Ù", "त्त्"], ["ä", "क्त"], ["–", "दृ"], ["—", "कृ"],
        ["é", "न्न"], ["™", "न्न्"], ["=kk", "=k"], ["f=k", "f="],

        ["à", "ह्न"], ["á", "ह्य"], ["â", "हृ"], ["ã", "ह्म"], ["ºz", "ह्र"], ["º", "ह्"],
        ["í", "द्द"], ["{k", "क्ष"], ["{", "क्ष्"], ["=", "त्र"], ["«", "त्र्"],
        ["Nî", "छ्य"], ["Vî", "ट्य"], ["Bî", "ठ्य"], ["Mî", "ड्य"], ["<î", "ढ्य"],
        ["|", "द्य"], ["K", "ज्ञ"], ["}", "द्व"],
        ["J", "श्र"], ["Vª", "ट्र"], ["Mª", "ड्र"], ["<ªª", "ढ्र"], ["<ª", "ढ्र"], ["Nª", "छ्र"],
        ["Ø", "क्र"], ["Ý", "फ्र"], ["nzZ", "र्द्र"], ["æ", "द्र"], ["ç", "प्र"], ["Á", "प्र"],
        ["xz", "ग्र"], ["#", "रु"], [":", "रू"],

        ["v‚", "ऑ"], ["vW", "ॲ"], ["vks", "ओ"], ["vkS", "औ"], ["vk", "आ"], ["v", "अ"],
        ["b±", "ईं"], ["Ã", "ई"], ["bZ", "ई"], ["b", "इ"], ["m", "उ"], ["Å", "ऊ"],
        [",W", "ऍ"], [",s", "ऐ"], [",", "ए"], ["_", "ऋ"],

        ["ô", "क्क"], ["d", "क"], ["Dk", "क"], ["D", "क्"], ["[k", "ख"], ["[", "ख्"],
        ["x", "ग"], ["Xk", "ग"], ["X", "ग्"], ["Ä", "घ"], ["?k", "घ"], ["?", "घ्"], ["³", "ङ"],
        ["p", "च"], ["Pk", "च"], ["P", "च्"], ["N", "छ"], ["t", "ज"], ["Tk", "ज"], ["T", "ज्"],
        [">", "झ"], ["÷", "झ्"], ["¥", "ञ"],

        ["ê", "ट्ट"], ["ë", "ट्ठ"], ["V", "ट"], ["B", "ठ"], ["ì", "ड्ड"], ["ï", "ड्ढ"],
        ["M", "ड"], ["<", "ढ"], [".k", "ण"], [".", "ण्"],
        ["r", "त"], ["Rk", "त"], ["R", "त्"], ["Fk", "थ"], ["F", "थ्"], [")", "द्ध"],
        ["n", "द"], ["/k", "ध"], ["èk", "ध"], ["/", "ध्"], ["Ë", "ध्"], ["è", "ध्"],
        ["u", "न"], ["Uk", "न"], ["U", "न्"],

        ["i", "प"], ["Ik", "प"], ["I", "प्"], ["Q", "फ"], ["¶", "फ्"],
        ["c", "ब"], ["Ck", "ब"], ["C", "ब्"], ["Hk", "भ"], ["H", "भ्"],
        ["e", "म"], ["Ek", "म"], ["E", "म्"],
        [";", "य"], ["¸", "य्"], ["j", "र"], ["y", "ल"], ["Yk", "ल"], ["Y", "ल्"], ["G", "ळ"],
        ["o", "व"], ["Ok", "व"], ["O", "व्"],
        ["'k", "श"], ["'", "श्"], ["\"k", "ष"], ["\"", "ष्"], ["l", "स"], ["Lk", "स"], ["L", "स्"], ["g", "ह"],

        ["È", "ीं"], ["z", "्र"],
        ["Ì", "द्द"], ["Í", "ट्ट"], ["Î", "ट्ठ"], ["Ï", "ड्ड"], ["Ñ", "कृ"], ["Ò", "भ"],
        ["Ó", "्य"], ["Ô", "ड्ढ"], ["Ö", "झ्"], ["Û", "×"], ["Ük", "श"], ["Ü", "श्"],

        ["‚", "ॉ"], ["ks", "ो"], ["kS", "ौ"], ["k", "ा"], ["h", "ी"], ["q", "ु"], ["w", "ू"],
        ["`", "ृ"], ["s", "े"], ["S", "ै"],
        ["a", "ं"], ["¡", "ँ"], ["%", "ः"], ["W", "ॅ"], ["•", "ऽ"], ["·", "ऽ"], ["∙", "ऽ"],
        ["~", "्"], ["\\", "?"], ["+", "़"], [" ः", ":"],
        ["^", "‘"], ["*", "’"], ["Þ", "“"], ["ß", "”"], ["(", ";"], ["¼", "("], ["½", ")"],
        ["¿", "{"], ["À", "}"], ["¾", "="], ["A", "।"], ["-", "."], ["&", "-"],
        ["Œ", "॰"], ["]", ","], ["@", "/"]
    ];

    const UNICODE_TO_LEGACY = [
        ["‘", "^"], ["’", "*"], ["“", "Þ"], ["”", "ß"],
        ["(", "¼"], [")", "½"], ["{", "¿"], ["}", "À"], ["=", "¾"], ["॥", "AA"], ["।", "A"],
        ["?", "\\"], ["-", "&"], ["µ", "&"], ["॰", "Œ"], [",", "]"], [".", "-"],
        ["/", "@"], [":", " %"], [";", "("],
        ["०", "å"], ["१", "ƒ"], ["२", "„"], ["३", "…"], ["४", "†"],
        ["५", "‡"], ["६", "ˆ"], ["७", "‰"], ["८", "Š"], ["९", "‹"], ["×", "Û"],

        // Nukta rakar & special conjuncts (must precede "्र" and individual consonants)
        ["फ़्र", "Ý+"], ["क़्र", "Ø+"], ["ग़्र", "xz+"],
        ["त्त्", "Ù"], ["त्त", "Ùk"], ["क्त", "ä"], ["दृ", "–"], ["कृ", "—"],

        ["ह्न", "à"], ["ह्य", "á"], ["हृ", "â"], ["ह्म", "ã"], ["ह्र", "ºz"], ["ह्", "º"],
        ["द्द", "í"], ["क्ष्", "{"], ["क्ष", "{k"], ["त्र्", "«"], ["त्र", "="], ["ज्ञ", "K"],
        ["छ्य", "Nî"], ["ट्य", "Vî"], ["ठ्य", "Bî"], ["ड्य", "Mî"], ["ढ्य", "<î"],
        ["द्य", "|"], ["द्व", "}"],
        ["श्र", "J"], ["ट्र", "Vª"], ["ड्र", "Mª"], ["ढ्र", "<ª"], ["छ्र", "Nª"],
        ["क्र", "Ø"], ["फ्र", "Ý"], ["द्र", "æ"], ["प्र", "ç"], ["ग्र", "xz"], ["रु", "#"], ["रू", ":"],
        ["्र", "z"],

        // Nukta half & full forms (after "्र" so ज़्र/ख़्र keep rakar; half before full)
        ["फ़्", "¶+"], ["फ़", "Q+"], ["क़्", "D+"], ["क़", "d+"],
        ["ख़्", "[+"], ["ख़", "[+k"], ["ग़्", "X+"], ["ग़", "x+"],
        ["ज़्", "T+"], ["ज़", "t+"], ["ड़", "M+"], ["ढ़", "<+"],
        ["य़्", "¸+"], ["य़", ";+"], ["ऱ", "j+"], ["ऩ्", "U+"], ["ऩ", "u+"],

        ["ओ", "vks"], ["औ", "vkS"], ["आ", "vk"], ["अ", "v"],
        ["ई", "bZ"], ["इ", "b"], ["उ", "m"], ["ऊ", "Å"], ["ऐ", ",s"], ["ए", ","], ["ऋ", "_"],

        ["क्क", "ô"], ["क्", "D"], ["क", "d"], ["ख्", "["], ["ख", "[k"],
        ["ग्", "X"], ["ग", "x"], ["घ्", "?"], ["घ", "?k"], ["ङ", "³"],
        ["च्", "P"], ["च", "p"], ["छ", "N"], ["ज्", "T"], ["ज", "t"], ["झ्", "÷"], ["झ", ">"], ["ञ", "¥"],

        ["ट्ट", "ê"], ["ट्ठ", "ë"], ["ट", "V"], ["ठ", "B"], ["ड्ड", "ì"], ["ड्ढ", "ï"],
        ["ड", "M"], ["ढ", "<"], ["ण्", "."], ["ण", ".k"],
        ["त्", "R"], ["त", "r"], ["थ्", "F"], ["थ", "Fk"], ["द्ध", ")"],
        ["द", "n"], ["ध्", "/"], ["ध", "/k"], ["न्", "U"], ["न", "u"],

        ["प्", "I"], ["प", "i"], ["फ्", "¶"], ["फ", "Q"],
        ["ब्", "C"], ["ब", "c"], ["भ्", "H"], ["भ", "Hk"], ["म्", "E"], ["म", "e"],
        ["य्", "¸"], ["य", ";"], ["र", "j"], ["ल्", "Y"], ["ल", "y"], ["ळ", "G"],
        ["व्", "O"], ["व", "o"],
        ["श्", "'"], ["श", "'k"], ["ष्", "\""], ["ष", "\"k"], ["स्", "L"], ["स", "l"], ["ह", "g"],

        ["ऑ", "v‚"], ["ॉ", "‚"], ["ो", "ks"], ["ौ", "kS"], ["ा", "k"], ["ी", "h"],
        ["ु", "q"], ["ू", "w"], ["ृ", "`"], ["े", "s"], ["ै", "S"],
        ["ं", "a"], ["ँ", "¡"], ["ः", "%"], ["ॅ", "W"], ["ऽ", "·"], ["़", "+"], ["्", "~"]
    ];

    const NUKTA_PRECOMPOSE = [
        ["क़", "क़"], ["ख़", "ख़"], ["ग़", "ग़"], ["ज़", "ज़"], ["ड़", "ड़"],
        ["ढ़", "ढ़"], ["ऩ", "ऩ"], ["फ़", "फ़"], ["य़", "य़"], ["ऱ", "ऱ"]
    ];

    function convertInChunks(input, convertChunk) {
        if (input == null) return "";
        const str = String(input);
        if (!str) return "";
        const len = str.length;
        let out = "";
        let start = 0;

        while (start < len) {
            let end = Math.min(start + MAX_CHUNK_SIZE, len);
            if (end < len) {
                const limit = end;
                while (end > start && !/\s/.test(str.charAt(end))) {
                    end--;
                }
                if (end === start) {
                    end = limit;
                }
            }
            out += convertChunk(str.slice(start, end));
            start = end;
        }
        return out;
    }

    function normalizeStraightQuotes(text) {
        if (!text.includes("\"") && !text.includes("'")) return text;
        let out = "";
        let prev = "";
        for (let i = 0; i < text.length; i++) {
            const ch = text.charAt(i);
            if (ch === "\"" || ch === "'") {
                const next = text.charAt(i + 1);
                const openAfter = ch === "\"" ? OPEN_BEFORE_DOUBLE_RE : OPEN_BEFORE_SINGLE_RE;
                const isOpening =
                    (prev === "" || openAfter.test(prev)) &&
                    next !== "" &&
                    !QUOTE_CLOSER_NEXT_RE.test(next);
                const mapped = ch === "\""
                    ? (isOpening ? "“" : "”")
                    : (isOpening ? "‘" : "’");
                out += mapped;
                prev = mapped;
            } else {
                out += ch;
                prev = ch;
            }
        }
        return out;
    }

    function convertLegacyChunk(text) {
        if (!text) return "";

        for (let i = 0; i < LEGACY_TO_UNICODE.length; i++) {
            text = text.replaceAll(LEGACY_TO_UNICODE[i][0], LEGACY_TO_UNICODE[i][1]);
        }

        text = text.replaceAll("आॅ", "ऑ");
        text = text.replaceAll("ाॅ", "ॉ");
        text = text.replace(/±/g, "Zं");
        text = text.replace(/Æ/g, "र्f");

        // Collapse accidental consecutive "f" keystrokes before moving "ि"
        text = text.replace(/f{2,}/g, "f");

        // Move "f" one position forward as "ि"
        let posI = text.indexOf("f");
        while (posI !== -1) {
            const nextChar = text.charAt(posI + 1);
            text = text.slice(0, posI) + nextChar + "ि" + text.slice(posI + 1 + nextChar.length);
            posI = text.indexOf("f", posI + 1);
        }

        // Special glyphs Ç ("fa" -> "िं") and É ("र्fa" -> "र्...िं")
        text = text.replace(/Ç/g, "fa");
        text = text.replace(/É/g, "र्fa");

        let posFa = text.indexOf("fa");
        while (posFa !== -1) {
            const nextChar = text.charAt(posFa + 2);
            text = text.slice(0, posFa) + nextChar + "िं" + text.slice(posFa + 2 + nextChar.length);
            posFa = text.indexOf("fa", posFa + 2);
        }

        text = text.replace(/Ê/g, "ीZ");

        // Move "ि" / "िं" past nuktas and half-letter conjuncts (e.g. "प्रिंट", "मस्च़िद", "स़्ति")
        let prev;
        do {
            prev = text;
            text = text.replace(/(िं?)़/g, "़$1");
            text = text.replace(/(िं?)्([\u0915-\u0939\u0958-\u095F])/g, "्$2$1");
        } while (text !== prev);

        // Fix matra (+ optional anusvara/chandrabindu) typed before rakar (e.g. पे्रषित -> प्रेषित, पें्र -> प्रें)
        text = text.replace(/([ािीुूृेैोौॉ][ंँ]?)्र/g, "्र$1");

        // Move reph "Z" to "र्" before its base consonant/conjunct
        let posR = text.indexOf("Z");
        while (posR !== -1) {
            if (posR === 0) {
                posR = text.indexOf("Z", 1);
                continue;
            }

            let target = posR - 1;
            let ch = text.charAt(target);

            if (/\s/.test(ch)) {
                posR = text.indexOf("Z", posR + 1);
                continue;
            }

            while (target >= 0 && ch !== "" && LEGACY_REPH_MATRAS.includes(ch)) {
                target--;
                ch = target >= 0 ? text.charAt(target) : "";
            }

            while (
                target >= 2 &&
                text.charAt(target - 1) === "्" &&
                DEVANAGARI_CONSONANT_RE.test(text.charAt(target - 2))
            ) {
                target -= 2;
            }

            if (target < 0) {
                target = 0;
            }

            const syllable = text.slice(target, posR);
            text = text.slice(0, target) + "र्" + syllable + text.slice(posR + 1);
            posR = text.indexOf("Z", posR + 1);
        }

        if (typeof text.normalize === "function") {
            text = text.normalize("NFC");
        }

        return text;
    }

    function convertUnicodeChunk(text) {
        if (!text) return "";

        // Clean invisible paste artifacts, PDF-decomposed vowels, modern chandra vowels, typographic dashes/ellipsis, and straight quotes
        text = text
            .replace(/\u00A0/g, " ")
            .replace(/[\u200B-\u200D\u00AD\uFEFF]/g, "")
            .replaceAll("अा", "आ")
            .replaceAll("आॅ", "ऑ")
            .replaceAll("ाॅ", "ॉ")
            .replaceAll("अो", "ओ")
            .replaceAll("अौ", "औ")
            .replaceAll("एे", "ऐ")
            .replaceAll("ॲ", "अॅ")
            .replaceAll("ऍ", "एॅ")
            .replaceAll("–", "-")
            .replaceAll("—", "-")
            .replaceAll("…", "...");
        text = normalizeStraightQuotes(text);

        for (let i = 0; i < NUKTA_PRECOMPOSE.length; i++) {
            text = text.replaceAll(NUKTA_PRECOMPOSE[i][0], NUKTA_PRECOMPOSE[i][1]);
        }

        // Move "ि" before its consonant (including non-precomposed nukta) / conjunct as "f"
        let posF = text.indexOf("ि");
        while (posF !== -1) {
            if (posF === 0) {
                text = "f" + text.slice(1);
                posF = text.indexOf("ि", 1);
                continue;
            }

            let step = 1;
            if (
                posF >= 2 &&
                text.charAt(posF - 1) === "़" &&
                DEVANAGARI_CONSONANT_RE.test(text.charAt(posF - 2))
            ) {
                step = 2;
            }

            const leftUnit = text.slice(posF - step, posF);
            text = text.slice(0, posF - step) + "f" + leftUnit + text.slice(posF + 1);
            posF -= step;

            while (posF >= 2 && text.charAt(posF - 1) === "्") {
                if (
                    posF >= 3 &&
                    text.charAt(posF - 2) === "़" &&
                    DEVANAGARI_CONSONANT_RE.test(text.charAt(posF - 3))
                ) {
                    const prefix = text.slice(posF - 3, posF);
                    text = text.slice(0, posF - 3) + "f" + prefix + text.slice(posF + 1);
                    posF -= 3;
                } else if (DEVANAGARI_CONSONANT_RE.test(text.charAt(posF - 2))) {
                    const prefix = text.slice(posF - 2, posF);
                    text = text.slice(0, posF - 2) + "f" + prefix + text.slice(posF + 1);
                    posF -= 2;
                } else {
                    break;
                }
            }

            posF = text.indexOf("ि", posF + 1);
        }

        // Move "र्" (reph) after its following consonant/conjunct + matras as "Z"
        let posHalfR = text.indexOf("र्");
        while (posHalfR !== -1) {
            // Do not treat subjoined rakar + halant (e.g. स्वातंत्र्य, दारिद्र्य, त्र्यंबक) as reph
            if (posHalfR > 0 && text.charAt(posHalfR - 1) === "्") {
                posHalfR = text.indexOf("र्", posHalfR + 2);
                continue;
            }

            let posZ = posHalfR + 2;

            if (posZ >= text.length || !DEVANAGARI_CONSONANT_RE.test(text.charAt(posZ))) {
                posHalfR = text.indexOf("र्", posHalfR + 2);
                continue;
            }

            while (
                posZ + 2 < text.length &&
                text.charAt(posZ + 1) === "्" &&
                DEVANAGARI_CONSONANT_RE.test(text.charAt(posZ + 2))
            ) {
                posZ += 2;
            }

            let nextChar = text.charAt(posZ + 1);
            while (nextChar !== "" && UNICODE_REPH_MATRAS.includes(nextChar)) {
                posZ++;
                nextChar = text.charAt(posZ + 1);
            }

            const syllable = text.slice(posHalfR + 2, posZ + 1);
            text = text.slice(0, posHalfR) + syllable + "Z" + text.slice(posZ + 1);
            posHalfR = text.indexOf("र्", posZ);
        }

        // Render word-final halant (before space, punctuation, newline, or EOF) as full letter + explicit "~"
        text = text.replace(/्(?![\u0915-\u0939\u0958-\u095F])/g, "~");

        for (let i = 0; i < UNICODE_TO_LEGACY.length; i++) {
            text = text.replaceAll(UNICODE_TO_LEGACY[i][0], UNICODE_TO_LEGACY[i][1]);
        }

        return text;
    }

    function devlysToUnicode(text) {
        return convertInChunks(text, convertLegacyChunk);
    }

    function unicodeToDevlys(text) {
        return convertInChunks(text, convertUnicodeChunk);
    }

    function convert_to_unicode() {
        const legacyEl = document.getElementById("legacy_text");
        const unicodeEl = document.getElementById("unicode_text");
        if (!legacyEl || !unicodeEl) return;
        unicodeEl.value = devlysToUnicode(legacyEl.value);
    }

    function Convert_to_Kritidev_010() {
        const legacyEl = document.getElementById("legacy_text");
        const unicodeEl = document.getElementById("unicode_text");
        if (!legacyEl || !unicodeEl) return;
        legacyEl.value = unicodeToDevlys(unicodeEl.value);
    }

    global.devlysToUnicode = devlysToUnicode;
    global.unicodeToDevlys = unicodeToDevlys;
    global.convert_to_unicode = convert_to_unicode;
    global.Convert_to_Kritidev_010 = Convert_to_Kritidev_010;

    if (typeof module !== "undefined" && module.exports) {
        module.exports = {
            devlysToUnicode,
            unicodeToDevlys,
            convert_to_unicode,
            Convert_to_Kritidev_010
        };
    }
})(typeof window !== "undefined" ? window : globalThis);

// Initial focus is managed by app.js based on password overlay state.
