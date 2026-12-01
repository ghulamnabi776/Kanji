import { CompoundWord, KanjiEntry, PartnerKanjiInfo } from '../types/kanji';
import { extractKanjiChars, toRomaji } from './kana';

export type AnyKanjiMeta = Pick<KanjiEntry, 'c' | 'l' | 'sc' | 'on' | 'kun' | 'm'> | PartnerKanjiInfo;

export const CURATED_STORIES: Record<string, string> = {
  下手: '下 (shita) ka matlab "neeche" aur 手 (te) ka matlab "haath" hai. "Neeche haath" (heta) yaani kisi kaam mein haath neeche rehna — haath ki maharat kam hona ya kisi cheez mein kamzor / anari hona (unskillful / poor at).',
  上手: '上 (ue) ka matlab "oopar" aur 手 (te) ka matlab "haath" hai. "Oopar haath" (jouzu) yaani kisi kaam mein aapka haath sab se oopar hai — mahir aur ustaad hona (skillful / good at).',
  苦手: '苦 (niga/ku) ka matlab "kadwa / mushkil" aur 手 (te) ka matlab "haath" hai. Jis cheez par haath (手) lagate hi kadwa (苦) ya mushkil lage, us mein insaan kamzor hota hai — "nigate" (weak at / dislike).',
  日本: '日 (hi/ni) ka matlab "suraj" aur 本 (hon/moto) ka matlab "jad / shuruat" hai. Jahan se suraj (日) nikalta hai (本) — "Nihon" yaani Land of the Rising Sun (Japan).',
  日本語: '日本 (Nihon = Japan) ke aage 語 (go = zubaan) lagane se "Nihongo" banta hai — yaani Japani zubaan.',
  学校: '学 (gaku) ka matlab "seekhna" aur 校 (kou) ka matlab "padhai ki imarat" hai. Dono mil kar "gakkou" banate hain — jahan bachche seekhne jaate hain (school).',
  学生: '学 (gaku) ka matlab "padhai" aur 生 (sei) ka matlab "zindagi / shakhs" hai. Jiski zindagi padhai se judi ho — "gakusei" yaani talib-e-ilm (student).',
  先生: '先 (sen/saki) ka matlab "pehle" aur 生 (sei/umareru) ka matlab "paida hona / jeena" hai. Jo aap se pehle is raaste par chal chuka ho aur tajurba rakhta ho — "sensei" (ustaad / teacher).',
  電車: '電 (den) ka matlab "bijli" aur 車 (sha/kuruma) ka matlab "gaadi" hai. Bijli se chalne wali gaadi — "densha" (electric train).',
  電話: '電 (den) ka matlab "bijli" aur 話 (wa/hanasu) ka matlab "baat" hai. Bijli ke taaron ke zariye door baith kar baat karna — "denwa" (telephone).',
  電気: '電 (den) ka matlab "bijli" aur 気 (ki) ka matlab "taaqat / bhaap" hai. Bijli ki taaqat ya roshni — "denki" (electricity / light).',
  天気: '天 (ten) ka matlab "aasmaan" aur 気 (ki) ka matlab "mizaaj / hawa" hai. Aasmaan ka mizaaj kaisa hai (dhoop ya baarish) — "tenki" (weather).',
  水道: '水 (sui/mizu) ka matlab "paani" aur 道 (dou/michi) ka matlab "raasta" hai. Paani ke aane ka raasta (pipes) — "suidou" (water supply / tap water).',
  水泳: '水 (sui/mizu) ka matlab "paani" aur 泳 (ei/oyogu) ka matlab "tairna" hai. Paani mein tairne ka khel — "suiei" (swimming).',
  水曜日: '水 (sui/mizu = paani) + 曜 (you = hafte ka din) + 日 (bi = din) = "Suiyoubi" (Budh / Wednesday).',
  水準: '水 (sui/mizu) ka matlab "paani" aur 準 (jun) ka matlab "barabar / miyaar" hai. Jaise ruka hua paani bilkul seedha level dikhata hai — "suijun" (standard / level).',
  水洗: '水 (sui/mizu) ka matlab "paani" aur 洗 (sen/arau) ka matlab "dhona" hai. Paani se dhona ya flush karna — "suisen" (water flushing / rinsing).',
  図書館: '図 (to = naqsha) + 書 (sho = kitaab) + 館 (kan = bada hall). Kitaabon aur naqshon se bhara bada hall — "toshokan" (library).',
  会社: '会 (kai = milna) aur 社 (sha = idaara/jamaat). Logon ka ek jagah mil kar kaam karne ka idaara — "kaisha" (company).',
  病院: '病 (byou = beemari) aur 院 (in = idaara/building). Beemari ka ilaaj karne wali building — "byouin" (hospital).',
  元気: '元 (gen = asal) aur 気 (ki = jaan/josh). Aapki asal jaan aur josh poora hona — "genki" (healthy / energetic).',
  名前: '名 (na = naam) aur 前 (mae = saamne). Jo pehchan sab se pehle aapke saamne aaye — "namae" (name).',
  時間: '時 (ji = waqt) aur 間 (kan/aida = darmiyan/faasla). Waqt ke darmiyan ka faasla — "jikan" (time / hours).',
  家族: '家 (ka/ie = ghar) aur 族 (zoku = qabeela/khandan). Ek hi ghar mein rehne wala khandan — "kazoku" (family).',
  友達: '友 (tomo = dost) aur 達 (tachi = log/saath). Jo dost hamesha saath rahe — "tomodachi" (friend).',
  仕事: '仕 (shi = khidmat/kaam) aur 事 (goto/koto = maamla/kaam). Rozmarra ki zimmedari aur kaam — "shigoto" (work / job).',
  音楽: '音 (on/oto = aawaaz) aur 楽 (gaku/tanoshii = khushi/mazaa). Aisi aawaaz jo dil ko khushi de — "ongaku" (music).',
  映画: '映 (ei = roshni/screen par dikhana) aur 画 (ga = tasveer). Screen par chalti tasveerein — "eiga" (movie / film).',
  料理: '料 (ryou = saman/andaaza) aur 理 (ri = tareeqa/hikmat). Saman ko sahi tareeqe se pakana — "ryouri" (cooking).',
  旅行: '旅 (ryo/tabi = safar) aur 行 (kou/iku = jaana). Safar par nikalna — "ryokou" (travel / trip).',
  銀行: '銀 (gin = chandi) aur 行 (kou = line/dukaan). Purane waqt mein jahan chandi/paise ka len-den hota tha — "ginkou" (bank).',
  新聞: '新 (shin/atarashii = naya) aur 聞 (bun/kiku = sunna). Har roz nayi baatein aur khabrein sunna — "shinbun" (newspaper).',
  毎日: '毎 (mai = har ek) aur 日 (nichi = din). Har ek din — "mainichi" (every day).',
  安心: '安 (an/yasui = sukoon/aman) aur 心 (shin/kokoro = dil). Dil ko sukoon aur itminaan milna — "anshin" (relief / peace of mind).',
  心配: '心 (shin/kokoro = dil) aur 配 (pai/kubaru = baantna/bikherna). Jab dil har taraf bhatak kar pareshan ho — "shinpai" (worry).',
  大切: '大 (tai = bada) aur 切 (setsu/kiru = kaatna/khaas). Jo itna bada aur khaas ho ke usay sambhal kar rakha jaye — "taisetsu" (important / precious).',
  大変: '大 (tai = bada) aur 変 (hen = badlaav/ajeeb). Ek bada aur mushkil badlaav — "taihen" (very / tough / serious).',
  有名: '有 (yuu = hona) aur 名 (mei/na = naam). Jiska naam har jagah ho — "yuumei" (famous).',
  便利: '便 (ben = sahulat) aur 利 (ri = faida). Jo kaam mein sahulat aur faida de — "benri" (convenient).',
  質問: '質 (shitsu = asal baat) aur 問 (mon/tou = poochna). Asal baat jaanne ke liye sawaal poochna — "shitsumon" (question).',
  練習: '練 (ren = baar baar saaf/pakka karna) aur 習 (shuu/narau = seekhna). Seekhi hui cheez ko baar baar dohrana — "renshuu" (practice).',
  試験: '試 (shi/tamesu = aazmana) aur 験 (ken = jaanch). Apni qabliyat ki jaanch aur aazmaish — "shiken" (exam).',
  世界: '世 (se = zamana/duniya) aur 界 (kai = had/ilaaqa). Poori duniya aur uski tamaam hadein — "sekai" (the world).',
  自然: '自 (shi/jibun = khud) aur 然 (zen = waisa hi). Jo bina insaani banawat ke khud-ba-khud waisa ho — "shizen" (nature).',
  意味: '意 (i = khayal/niyat) aur 味 (mi/aji = zaaika/matlab). Kisi khayal ke peeche chhupa zaaika ya matlab — "imi" (meaning).',
  理由: '理 (ri = usool) aur 由 (yuu = wajah/jahan se aaye). Kisi baat ke peeche ka usool ya asal wajah — "riyuu" (reason).',
  約束: '約 (yaku = iqraar) aur 束 (soku/taba = baandhna). Do logon ka aapas mein waada baandhna — "yakusoku" (promise / appointment).',
  準備: '準 (jun = tarteeb) aur 備 (bi/sonaeru = taiyar rakhna). Har cheez ko pehle se tarteeb aur taiyari mein rakhna — "junbi" (preparation).',
  空気: '空 (kuu/sora = aasmaan/khali jagah) aur 気 (ki = hawa/bhaap). Khali jagah ko bharne wali hawa — "kuuki" (air / atmosphere).',
  公園: '公 (kou = aam/awam) aur 園 (en = baagh). Awam ke liye khula baagh — "kouen" (public park).',
  教室: '教 (kyou/oshieru = padhana) aur 室 (shitsu = kamra). Padhane wala kamra — "kyoushitsu" (classroom).',
  宿題: '宿 (shuku/yado = ghar/raat) aur 題 (dai = mauzu/sawaal). Woh kaam jo aap ghar le ja kar karte hain — "shukudai" (homework).',
  自転車: '自 (ji = khud) + 転 (ten = ghoomna) + 車 (sha = gaadi). Jo gaadi aapke khud ke paon se pahiye ghumane par chale — "jitensha" (bicycle).',
  自動車: '自 (ji = khud) + 動 (dou = chalna) + 車 (sha = gaadi). Jo gaadi apne engine se khud chale — "jidousha" (automobile / car).',
  地下鉄: '地 (chi = zameen) + 下 (ka/shita = neeche) + 鉄 (tetsu = loha/rail). Zameen ke neeche lohe ki patri par chalne wali train — "chikatetsu" (subway).',
  空港: '空 (kuu/sora = aasmaan) aur 港 (kou/minato = bandargah). Aasmaan ke jahazon ki bandargah — "kuukou" (airport).',
  外国: '外 (gai/soto = bahar) aur 国 (koku/kuni = mulk). Apne mulk se bahar ka mulk — "gaikoku" (foreign country).',
  買い物: '買 (ka/kau = khareedna) aur 物 (mono = cheez). Jo cheezein khareedi jayein — "kaimono" (shopping).',
  食べ物: '食 (ta/taberu = khaana) aur 物 (mono = cheez). Khaane ki cheez — "tabemono" (food).',
  飲み物: '飲 (no/nomu = peena) aur 物 (mono = cheez). Peene ki cheez — "nomimono" (drink / beverage).',
  手紙: '手 (te = haath) aur 紙 (gami/kami = kaaghaz). Haath se likha gaya kaaghaz — "tegami" (letter).',
  切手: '切 (kit/kiru = kaatna) aur 手 (te = haath/chhap). Purane waqt mein kaat kar raseed par lagaya jaane wala nishan — "kitte" (postage stamp).',
  出口: '出 (de/deru = nikalna) aur 口 (guchi/kuchi = darwaza/munh). Bahar nikalne ka raasta — "deguchi" (exit).',
  入口: '入 (iri/hairu = daakhil hona) aur 口 (guchi/kuchi = darwaza). Andar daakhil hone ka raasta — "iriguchi" (entrance).',
  大人: '大 (oo = bada) aur 人 (tona/hito = insaan). Bada insaan (baaligh) — "otona" (adult). (Dhyan dein: yeh khaas reading hai!)',
  子供: '子 (ko = bachcha) aur 供 (domo/tomo = saath). Chhote bachche — "kodomo" (child).',
  建物: '建 (tate/tateru = banana/tameer) aur 物 (mono = cheez). Tameer ki hui cheez — "tatemono" (building).',
  火事: '火 (ka/hi = aag) aur 事 (ji/koto = hadsa/maamla). Aag lagne ka hadsa — "kaji" (fire accident).',
  花見: '花 (hana = phool) aur 見 (mi/miru = dekhna). Bahar mein phool (sakura) dekhne jaana — "hanami" (cherry blossom viewing).',
  今朝: '今 (ke/ima = ab/aaj) aur 朝 (sa/asa = subah). Aaj ki subah — "kesa" (this morning).',
  今日: '今 (ima = ab) aur 日 (hi = din). Aaj ka din — "kyou" (today). (Khaas jukujikun reading!)',
  明日: '明 (akarui = roshan/aane wala) aur 日 (hi = din). Aane wala naya din — "ashita" (tomorrow).',
  昨日: '昨 (saku = guzra hua) aur 日 (hi = din). Guzra hua kal — "kinou" (yesterday).',
  地震: '地 (ji = zameen) aur 震 (shin = hilna/kaanpna). Zameen ka hilna — "jishin" (earthquake).',
  台風: '台 (tai = bada/markaz) aur 風 (fuu/kaze = hawa). Tez tufani hawa — "taifuu" (typhoon).',
  安全: '安 (an = sukoon/mehfuz) aur 全 (zen = poora). Poori tarah mehfuz — "anzen" (safety).',
  危険: '危 (ki/abunai = khatra) aur 険 (ken = mushkil/tez). Khatarnak haalat — "kiken" (danger).',
  笑顔: '笑 (e/warau = hansna) aur 顔 (gao/kao = chehra). Hansta muskurata chehra — "egao" (smiling face).',
  迷子: '迷 (mai/mayou = bhatakna) aur 子 (go/ko = bachcha). Raasta bhatka hua bachcha — "maigo" (lost child).',
  頭痛: '頭 (zu/atama = sar) aur 痛 (tsuu/itai = dard). Sar mein dard — "zutsuu" (headache).',
  風邪: '風 (kaze = hawa) aur 邪 (ja = bura/nuksan). Thandi hawa lagne se hone wala zukam/bukhar — "kaze" (common cold).',
  冷蔵庫: '冷 (rei/tsumetai = thanda) + 蔵 (zou = jama karna) + 庫 (ko = box/kamra). Khaana thanda rakhne wala box — "reizouko" (refrigerator).',
  交差点: '交 (kou = milna/katna) + 差 (sa = cross) + 点 (ten = jagah/nuqta). Jahan sadkein aapas mein milti aur cut karti hain — "kousaten" (intersection).',
  お手洗い: 'お (izzat) + 手 (te = haath) + 洗 (arau = dhona). Haath dhone ki jagah — "otearai" (restroom / toilet).',
  上着: '上 (uwa/ue = oopar) aur 着 (gi/kiru = pehenna). Kapdon ke oopar pehenne wala coat/jacket — "uwagi" (coat / jacket).',
  下着: '下 (shita = neeche) aur 着 (gi/kiru = pehenna). Kapdon ke neeche pehenne wale kapde — "shitagi" (underwear).',
  靴下: '靴 (kutsu = joota) aur 下 (shita = neeche). Joote ke neeche/andar pehni jaane wali cheez — "kutsushita" (socks).',
  目上: '目 (me = aankh) aur 上 (ue = oopar). Jinhein aap izzat se oopar dekhte hain (buzurg/senior) — "meue" (one\'s superior).',
  味方: '味 (mi = taraf/saath) aur 方 (kata = shakhs/taraf). Jo aapki taraf aur aapke saath ho — "mikata" (ally / supporter).',
  相手: '相 (ai = aapas mein) aur 手 (te = haath/shakhs). Aapke saamne wala shakhs (partner ya muqabil) — "aite" (partner / opponent).',
  拍手: '拍 (haku = bajana/thapki) aur 手 (shu/te = haath). Dono haath baja kar taali bajana — "hakushu" (applause).',
  歌手: '歌 (ka/uta = gaana) aur 手 (shu/te = karne wala/haath). Gaana gaane wala fankaar — "kashu" (singer).',
  運転手: '運転 (unten = chalana) + 手 (shu = mahir haath). Gaadi chalane wala — "untenshu" (driver).',
  時計: '時 (to/toki = waqt) aur 計 (kei/hakaru = naapna). Waqt naapne wala aala — "tokei" (clock / watch).',
  地図: '地 (chi = zameen) aur 図 (zu = naqsha). Zameen ka naqsha — "chizu" (map).',
  財布: '財 (zai = daulat/paise) aur 布 (fu/nuno = kapda/batua). Paise rakhne wala batua — "saifu" (wallet).',
  眼鏡: '眼 (me = aankh) aur 鏡 (kagami = sheesha). Aankhon ke aage lagaya jaane wala sheesha — "megane" (eyeglasses).',
  留学生: '留 (ryuu = rukna/theharna) + 学 (gaku = padhna) + 生 (sei = student). Doosre mulk mein thehar kar padhne wala student — "ryuugakusei" (exchange student).',
  成功: '成 (sei = banna/mukammal hona) aur 功 (kou = kaam/mehnat). Mehnat ka mukammal phal milna — "seikou" (success).',
  失敗: '失 (shitsu = khona) aur 敗 (pai/yabureru = haarna). Koshish mein haar ya galti hona — "shippai" (failure).',
  注意: '注 (chuu = daalna/lagana) aur 意 (i = dhyan/khayal). Kisi baat par poora dhyan lagana — "chuui" (caution / attention).',
  確認: '確 (kaku/tashika = pakka) aur 認 (nin/mitomeru = pehchanna). Dobara check karke pakka karna — "kakunin" (confirmation).',
  記憶: '記 (ki = likhna/darj karna) aur 憶 (oku = yaad). Dimaag mein baatein darj karke yaad rakhna — "kioku" (memory).',
};

function cleanMeaning(raw: string): string {
  return raw
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/^(to|be)\s+/i, '')
    .trim();
}

function getPrimaryConcept(meta: AnyKanjiMeta | undefined): string {
  if (!meta || meta.m.length === 0) return 'khayal';
  return cleanMeaning(meta.m[0]);
}

function getKanjiRomajiCue(meta: AnyKanjiMeta | null | undefined): string {
  if (!meta) return '';
  const k0 = meta.kun && meta.kun[0] ? toRomaji(meta.kun[0]).replace(/\./g, '').replace(/-/g, '') : '';
  const o0 = meta.on && meta.on[0] ? toRomaji(meta.on[0]) : '';
  return [k0, o0].filter(Boolean).slice(0, 2).join('/');
}

export interface ComponentBreakdownItem {
  char: string;
  meta: AnyKanjiMeta | null;
  primaryMeaning: string;
}

export function buildConceptualStory(
  word: CompoundWord,
  kanjiLookup: (ch: string) => AnyKanjiMeta | null
): {
  components: ComponentBreakdownItem[];
  story: string;
} {
  const chars = Array.from(new Set(extractKanjiChars(word.w)));
  const orderedKanji = extractKanjiChars(word.w);

  const components: ComponentBreakdownItem[] = chars.map((ch) => {
    const meta = kanjiLookup(ch);
    return {
      char: ch,
      meta,
      primaryMeaning: meta ? getPrimaryConcept(meta) : 'Kanji',
    };
  });

  if (CURATED_STORIES[word.w]) {
    return { components, story: CURATED_STORIES[word.w] };
  }

  const targetMeaning = cleanMeaning(word.m[0] || 'yeh matlab');
  const wordRomaji = toRomaji(word.r);

  // Single-Kanji word (standalone or with okurigana)
  if (orderedKanji.length === 1) {
    const ch = orderedKanji[0];
    const meta = kanjiLookup(ch);
    const baseMeaning = meta ? getPrimaryConcept(meta) : targetMeaning;
    const cue = getKanjiRomajiCue(meta);
    const cueLabel = cue ? `${ch} (${cue})` : ch;
    const hasOkurigana = word.w.length > 1;
    if (hasOkurigana) {
      const kanaTail = word.w.replace(ch, '');
      return {
        components,
        story: `Is lafz mein ${cueLabel} ka asal matlab "${baseMeaning}" hai, aur saath laga kana (${kanaTail}) isey "${word.m[0]}" (${wordRomaji}) ki shakl deta hai.`,
      };
    }
    return {
      components,
      story: `${cueLabel} jab akela aaye toh isey "${wordRomaji}" padhte hain aur iska seedha matlab "${word.m[0]}" hota hai.`,
    };
  }

  // Two-Kanji compound synthesis in Roman Urdu
  if (orderedKanji.length === 2) {
    const [c1, c2] = orderedKanji;
    const meta1 = kanjiLookup(c1);
    const meta2 = kanjiLookup(c2);
    const m1 = getPrimaryConcept(meta1 || undefined);
    const m2 = getPrimaryConcept(meta2 || undefined);
    const r1 = getKanjiRomajiCue(meta1);
    const r2 = getKanjiRomajiCue(meta2);
    const l1 = r1 ? `${c1} (${r1})` : c1;
    const l2 = r2 ? `${c2} (${r2})` : c2;

    if (c2 === '校' || c2 === '館' || c2 === '院' || c2 === '場' || c2 === '店' || c2 === '屋' || c2 === '室' || c2 === '所') {
      return {
        components,
        story: `${l1} ka matlab "${m1}" aur ${l2} ka matlab "${m2}" (jagah) hai. Dono mil kar woh jagah banate hain jo "${m1}" se judi ho — yaani "${wordRomaji}" = "${targetMeaning}".`,
      };
    }
    if (c2 === '人' || c2 === '者' || c2 === '員' || c2 === '家' || c2 === '長') {
      return {
        components,
        story: `${l1} (${m1}) ke saath ${l2} (${m2}) jodne se woh shakhs ya ohda banta hai jo "${m1}" se juda ho — yaani "${wordRomaji}" = "${targetMeaning}".`,
      };
    }
    if (c2 === '学' || c2 === '語' || c2 === '書') {
      return {
        components,
        story: `${l1} (${m1}) aur ${l2} (${m2}) ko milane se "${m1}" ki padhai, alfaaz ya zubaan banti hai — yaani "${wordRomaji}" = "${targetMeaning}".`,
      };
    }
    if (c1 === '不' || c1 === '無' || c1 === '非') {
      return {
        components,
        story: `Shuru mein ${l1} ("nahi / bina") lagne se ${l2} ("${m2}") ka matlab ulta ya na-mukammal ho jata hai — yaani "${wordRomaji}" = "${targetMeaning}".`,
      };
    }
    if (c1 === c2) {
      return {
        components,
        story: `${l1} ("${m1}") ko do baar dohrane se iska asar aur maani badh jata hai — yaani "${wordRomaji}" = "${targetMeaning}".`,
      };
    }

    return {
      components,
      story: `${l1} ka matlab "${m1}" aur ${l2} ka matlab "${m2}" hai. Jab dono khayalon ("${m1}" + "${m2}") ko milayein toh "${targetMeaning}" (${wordRomaji}) banta hai — is tarah dono Kanji saath yaad rakhna aasaan hai.`,
    };
  }

  // 3+ Kanji compound synthesis in Roman Urdu
  if (orderedKanji.length >= 3) {
    const parts = orderedKanji.map((ch) => {
      const meta = kanjiLookup(ch);
      const m = getPrimaryConcept(meta || undefined);
      const r = getKanjiRomajiCue(meta);
      return `${ch}${r ? ` (${r}: ${m})` : ` (${m})`}`;
    });
    return {
      components,
      story: `In Kanji ko tarteeb se jodein: ${parts.join(' + ')} — sab mil kar "${targetMeaning}" (${wordRomaji}) ka poora matlab banate hain.`,
    };
  }

  return {
    components,
    story: `Is lafz (${wordRomaji}) ke hisson ko milane se "${targetMeaning}" ka matlab banta hai.`,
  };
}
