export interface RadicalMeta {
  num: number;
  char: string;
  variant?: string;
  name: string;
  meaning: string;
}

export const KANGXI_RADICALS: Record<number, RadicalMeta> = {
  1: { num: 1, char: '一', name: 'ichi', meaning: 'one' },
  2: { num: 2, char: '丨', name: 'bou / tatebou', meaning: 'line' },
  3: { num: 3, char: '丶', name: 'ten', meaning: 'dot' },
  4: { num: 4, char: '丿', name: 'no', meaning: 'slash' },
  5: { num: 5, char: '乙', name: 'otsu', meaning: 'second' },
  6: { num: 6, char: '亅', name: 'hane-bou', meaning: 'hook' },
  7: { num: 7, char: '二', name: 'ni', meaning: 'two' },
  8: { num: 8, char: '亠', name: 'nabebuta', meaning: 'lid' },
  9: { num: 9, char: '人', variant: '亻', name: 'hito / ninben', meaning: 'person' },
  10: { num: 10, char: '儿', name: 'hitoashi', meaning: 'legs' },
  11: { num: 11, char: '入', name: 'iru', meaning: 'enter' },
  12: { num: 12, char: '八', name: 'hachi', meaning: 'eight / divide' },
  13: { num: 13, char: '冂', name: 'keigamae', meaning: 'open box' },
  14: { num: 14, char: '冖', name: 'wakammuri', meaning: 'cover' },
  15: { num: 15, char: '冫', name: 'nisui', meaning: 'ice' },
  16: { num: 16, char: '几', name: 'tsukue', meaning: 'table' },
  17: { num: 17, char: '凵', name: 'ukebako', meaning: 'container' },
  18: { num: 18, char: '刀', variant: '刂', name: 'katana / ritto', meaning: 'knife / sword' },
  19: { num: 19, char: '力', name: 'chikara', meaning: 'power / strength' },
  20: { num: 20, char: '勹', name: 'tsutsumigamae', meaning: 'wrap' },
  21: { num: 21, char: '匕', name: 'hi / saji', meaning: 'spoon' },
  22: { num: 22, char: '匚', name: 'hakogamae', meaning: 'box' },
  24: { num: 24, char: '十', name: 'juu', meaning: 'ten' },
  25: { num: 25, char: '卜', name: 'boku', meaning: 'divination' },
  26: { num: 26, char: '卩', name: 'fushizukuri', meaning: 'seal' },
  27: { num: 27, char: '厂', name: 'gandare', meaning: 'cliff' },
  28: { num: 28, char: '厶', name: 'mu', meaning: 'private' },
  29: { num: 29, char: '又', name: 'mata', meaning: 'again / right hand' },
  30: { num: 30, char: '口', name: 'kuchi / kuchihen', meaning: 'mouth' },
  31: { num: 31, char: '囗', name: 'kunigamae', meaning: 'enclosure' },
  32: { num: 32, char: '土', name: 'tsuchi / tsuchihen', meaning: 'earth / soil' },
  33: { num: 33, char: '士', name: 'samurai', meaning: 'scholar / samurai' },
  34: { num: 34, char: '夂', name: 'fuyugashira', meaning: 'go' },
  35: { num: 35, char: '夊', name: 'suinyou', meaning: 'go slowly' },
  36: { num: 36, char: '夕', name: 'yuube', meaning: 'evening' },
  37: { num: 37, char: '大', name: 'dai', meaning: 'big / large' },
  38: { num: 38, char: '女', name: 'onna / onnahen', meaning: 'woman' },
  39: { num: 39, char: '子', name: 'ko / kohen', meaning: 'child' },
  40: { num: 40, char: '宀', name: 'ukammuri', meaning: 'roof' },
  41: { num: 41, char: '寸', name: 'sun', meaning: 'inch / measure' },
  42: { num: 42, char: '小', name: 'shou / chiisai', meaning: 'small' },
  43: { num: 43, char: '尢', name: 'mageashi', meaning: 'lame' },
  44: { num: 44, char: '尸', name: 'shikabane', meaning: 'corpse / flag' },
  45: { num: 45, char: '屮', name: 'tetsu', meaning: 'sprout' },
  46: { num: 46, char: '山', name: 'yama / yamahen', meaning: 'mountain' },
  47: { num: 47, char: '川', variant: '巛', name: 'kawa', meaning: 'river' },
  48: { num: 48, char: '工', name: 'kou / takumi', meaning: 'craft / work' },
  49: { num: 49, char: '己', name: 'onore', meaning: 'oneself' },
  50: { num: 50, char: '巾', name: 'haba / habahen', meaning: 'cloth / turban' },
  51: { num: 51, char: '干', name: 'kan / hosu', meaning: 'dry / shield' },
  52: { num: 52, char: '幺', name: 'itogashira', meaning: 'short thread' },
  53: { num: 53, char: '广', name: 'madare', meaning: 'dotted cliff / shelter' },
  54: { num: 54, char: '廴', name: 'ennyou', meaning: 'long stride' },
  55: { num: 55, char: '廾', name: 'nijuuashi', meaning: 'two hands' },
  56: { num: 56, char: '弋', name: 'shikigamae', meaning: 'shoot / arrow' },
  57: { num: 57, char: '弓', name: 'yumi / yumihen', meaning: 'bow' },
  58: { num: 58, char: '彐', variant: '彑', name: 'keigashira', meaning: 'snout' },
  59: { num: 59, char: '彡', name: 'sanzukuri', meaning: 'bristle / rays' },
  60: { num: 60, char: '彳', name: 'gyouninben', meaning: 'step / go' },
  61: { num: 61, char: '心', variant: '忄', name: 'kokoro / risshinben', meaning: 'heart / mind' },
  62: { num: 62, char: '戈', name: 'hoko / hokozukuri', meaning: 'halberd / spear' },
  63: { num: 63, char: '戸', name: 'to / todare', meaning: 'door' },
  64: { num: 64, char: '手', variant: '扌', name: 'te / tehen', meaning: 'hand' },
  65: { num: 65, char: '支', name: 'shiji / eda', meaning: 'branch' },
  66: { num: 66, char: '攴', variant: '攵', name: 'bokuzukuri', meaning: 'strike / action' },
  67: { num: 67, char: '文', name: 'bun', meaning: 'writing / literature' },
  68: { num: 68, char: '斗', name: 'to / tomasu', meaning: 'dipper' },
  69: { num: 69, char: '斤', name: 'kin / onozukuri', meaning: 'axe' },
  70: { num: 70, char: '方', name: 'hou / katahen', meaning: 'direction / square' },
  71: { num: 71, char: '无', name: 'nashi', meaning: 'not / have not' },
  72: { num: 72, char: '日', name: 'hi / nichihen', meaning: 'sun / day' },
  73: { num: 73, char: '曰', name: 'iwaku', meaning: 'say' },
  74: { num: 74, char: '月', name: 'tsuki / tsukihen', meaning: 'moon / month' },
  75: { num: 75, char: '木', name: 'ki / kihen', meaning: 'tree / wood' },
  76: { num: 76, char: '欠', name: 'kakeru / akubi', meaning: 'lack / yawn' },
  77: { num: 77, char: '止', name: 'tomaru', meaning: 'stop' },
  78: { num: 78, char: '歹', name: 'gatsuhen', meaning: 'death / bad' },
  79: { num: 79, char: '殳', name: 'rumata', meaning: 'weapon' },
  80: { num: 80, char: '毋', name: 'nakare', meaning: 'do not / mother' },
  81: { num: 81, char: '比', name: 'kuraberu', meaning: 'compare' },
  82: { num: 82, char: '毛', name: 'ke', meaning: 'fur / hair' },
  83: { num: 83, char: '氏', name: 'uji', meaning: 'clan' },
  84: { num: 84, char: '气', name: 'kigamae', meaning: 'steam / spirit' },
  85: { num: 85, char: '水', variant: '氵', name: 'mizu / sanzui', meaning: 'water' },
  86: { num: 86, char: '火', variant: '灬', name: 'hi / renga', meaning: 'fire' },
  87: { num: 87, char: '爪', variant: '爫', name: 'tsume', meaning: 'claw' },
  88: { num: 88, char: '父', name: 'chichi', meaning: 'father' },
  89: { num: 89, char: '爻', name: 'kou', meaning: 'mix' },
  90: { num: 90, char: '爿', name: 'shouhen', meaning: 'split wood' },
  91: { num: 91, char: '片', name: 'kata / katahen', meaning: 'slice / one side' },
  92: { num: 92, char: '牙', name: 'kiba', meaning: 'fang' },
  93: { num: 93, char: '牛', variant: '牜', name: 'ushi / ushihen', meaning: 'cow' },
  94: { num: 94, char: '犬', variant: '犭', name: 'inu / kemonohen', meaning: 'dog / beast' },
  95: { num: 95, char: '玄', name: 'gen', meaning: 'profound / dark' },
  96: { num: 96, char: '玉', variant: '王', name: 'tama / tamahen', meaning: 'jade / jewel' },
  97: { num: 97, char: '瓜', name: 'uri', meaning: 'melon' },
  98: { num: 98, char: '瓦', name: 'kawara', meaning: 'tile' },
  99: { num: 99, char: '甘', name: 'amai', meaning: 'sweet' },
  100: { num: 100, char: '生', name: 'umareru', meaning: 'life / birth' },
  101: { num: 101, char: '用', name: 'mochiiru', meaning: 'use' },
  102: { num: 102, char: '田', name: 'ta / tahen', meaning: 'rice field' },
  103: { num: 103, char: '疋', name: 'hiki', meaning: 'bolt of cloth' },
  104: { num: 104, char: '疒', name: 'yamaidare', meaning: 'sickness' },
  105: { num: 105, char: '癶', name: 'hatsugashira', meaning: 'footsteps' },
  106: { num: 106, char: '白', name: 'shiro / shirohen', meaning: 'white' },
  107: { num: 107, char: '皮', name: 'kawa', meaning: 'skin / hide' },
  108: { num: 108, char: '皿', name: 'sara', meaning: 'dish / plate' },
  109: { num: 109, char: '目', name: 'me / mehen', meaning: 'eye' },
  110: { num: 110, char: '矛', name: 'hoko', meaning: 'spear' },
  111: { num: 111, char: '矢', name: 'ya / yahen', meaning: 'arrow' },
  112: { num: 112, char: '石', name: 'ishi / ishihen', meaning: 'stone' },
  113: { num: 113, char: '示', variant: '礻', name: 'shimesu / shimesuhen', meaning: 'spirit / altar' },
  114: { num: 114, char: '禸', name: 'juu', meaning: 'track' },
  115: { num: 115, char: '禾', name: 'nogihen', meaning: 'grain' },
  116: { num: 116, char: '穴', name: 'ana / anakammuri', meaning: 'cave / hole' },
  117: { num: 117, char: '立', name: 'tatsu / tatsuhen', meaning: 'stand' },
  118: { num: 118, char: '竹', variant: '⺮', name: 'take / takekammuri', meaning: 'bamboo' },
  119: { num: 119, char: '米', name: 'kome / komehen', meaning: 'rice' },
  120: { num: 120, char: '糸', name: 'ito / itohen', meaning: 'thread / silk' },
  121: { num: 121, char: '缶', name: 'hotogi / kan', meaning: 'jar / can' },
  122: { num: 122, char: '网', variant: '罒', name: 'amigashira', meaning: 'net' },
  123: { num: 123, char: '羊', name: 'hitsuji', meaning: 'sheep' },
  124: { num: 124, char: '羽', name: 'hane', meaning: 'feather / wing' },
  125: { num: 125, char: '老', name: 'oigashira', meaning: 'old' },
  126: { num: 126, char: '而', name: 'shikashite', meaning: 'and / beard' },
  127: { num: 127, char: '耒', name: 'sukihen', meaning: 'plow' },
  128: { num: 128, char: '耳', name: 'mimi / mimihen', meaning: 'ear' },
  129: { num: 129, char: '聿', name: 'fudezukuri', meaning: 'brush' },
  130: { num: 130, char: '肉', variant: '⺼', name: 'niku / nikuzuki', meaning: 'meat / body' },
  131: { num: 131, char: '臣', name: 'shin', meaning: 'minister' },
  132: { num: 132, char: '自', name: 'mizukara', meaning: 'self' },
  133: { num: 133, char: '至', name: 'itaru', meaning: 'arrive' },
  134: { num: 134, char: '臼', name: 'usu', meaning: 'mortar' },
  135: { num: 135, char: '舌', name: 'shita', meaning: 'tongue' },
  136: { num: 136, char: '舛', name: 'maiashi', meaning: 'oppose' },
  137: { num: 137, char: '舟', name: 'fune / funehen', meaning: 'boat / ship' },
  138: { num: 138, char: '艮', name: 'kon / ushitora', meaning: 'stopping' },
  139: { num: 139, char: '色', name: 'iro', meaning: 'color' },
  140: { num: 140, char: '艸', variant: '艹', name: 'kusakammuri', meaning: 'grass / plant' },
  141: { num: 141, char: '虍', name: 'torakammuri', meaning: 'tiger' },
  142: { num: 142, char: '虫', name: 'mushi / mushihen', meaning: 'insect' },
  143: { num: 143, char: '血', name: 'chi', meaning: 'blood' },
  144: { num: 144, char: '行', name: 'yukigamae', meaning: 'go / row' },
  145: { num: 145, char: '衣', variant: '衤', name: 'koromo / koromohen', meaning: 'clothes' },
  146: { num: 146, char: '襾', variant: '西', name: 'nishi / ooikammuri', meaning: 'cover / west' },
  147: { num: 147, char: '見', name: 'miru', meaning: 'see' },
  148: { num: 148, char: '角', name: 'tsuno', meaning: 'horn / corner' },
  149: { num: 149, char: '言', name: 'koto / gonben', meaning: 'speech / word' },
  150: { num: 150, char: '谷', name: 'tani', meaning: 'valley' },
  151: { num: 151, char: '豆', name: 'mame', meaning: 'bean' },
  152: { num: 152, char: '豕', name: 'inoko', meaning: 'pig' },
  153: { num: 153, char: '豸', name: 'mujinahen', meaning: 'badger' },
  154: { num: 154, char: '貝', name: 'kai / kaihen', meaning: 'shell / money' },
  155: { num: 155, char: '赤', name: 'aka', meaning: 'red' },
  156: { num: 156, char: '走', name: 'hashiru / sounyou', meaning: 'run' },
  157: { num: 157, char: '足', variant: '⻊', name: 'ashi / ashihen', meaning: 'foot / leg' },
  158: { num: 158, char: '身', name: 'mi / mihen', meaning: 'body' },
  159: { num: 159, char: '車', name: 'kuruma / kurumahen', meaning: 'car / wheel' },
  160: { num: 160, char: '辛', name: 'karai', meaning: 'bitter' },
  161: { num: 161, char: '辰', name: 'tatsu', meaning: 'morning / dragon' },
  162: { num: 162, char: '辵', variant: '⻌', name: 'shinnyou', meaning: 'walk / road' },
  163: { num: 163, char: '邑', variant: '阝', name: 'oozato', meaning: 'town / village' },
  164: { num: 164, char: '酉', name: 'tori / torihen', meaning: 'wine / alcohol' },
  165: { num: 165, char: '釆', name: 'nogome', meaning: 'distinguish' },
  166: { num: 166, char: '里', name: 'sato', meaning: 'village / mile' },
  167: { num: 167, char: '金', name: 'kane / kanehen', meaning: 'gold / metal' },
  168: { num: 168, char: '長', name: 'nagai', meaning: 'long / leader' },
  169: { num: 169, char: '門', name: 'mon / mongamae', meaning: 'gate' },
  170: { num: 170, char: '阜', variant: '阝', name: 'kozatohen', meaning: 'mound / hill' },
  171: { num: 171, char: '隶', name: 'reitsukuri', meaning: 'servant' },
  172: { num: 172, char: '隹', name: 'furutori', meaning: 'short-tailed bird' },
  173: { num: 173, char: '雨', name: 'ame / amekammuri', meaning: 'rain' },
  174: { num: 174, char: '青', name: 'ao', meaning: 'blue / green' },
  175: { num: 175, char: '非', name: 'arazu', meaning: 'wrong / not' },
  176: { num: 176, char: '面', name: 'men', meaning: 'face / surface' },
  177: { num: 177, char: '革', name: 'kawa / kawahen', meaning: 'leather' },
  178: { num: 178, char: '韋', name: 'nameshigawa', meaning: 'tanned leather' },
  179: { num: 179, char: '韭', name: 'nira', meaning: 'leek' },
  180: { num: 180, char: '音', name: 'oto', meaning: 'sound' },
  181: { num: 181, char: '頁', name: 'oogai', meaning: 'head / page' },
  182: { num: 182, char: '風', name: 'kaze', meaning: 'wind' },
  183: { num: 183, char: '飛', name: 'tobu', meaning: 'fly' },
  184: { num: 184, char: '食', variant: '飠', name: 'shoku / shokuhen', meaning: 'eat / food' },
  185: { num: 185, char: '首', name: 'kubi', meaning: 'neck / head' },
  186: { num: 186, char: '香', name: 'kaori', meaning: 'fragrance' },
  187: { num: 187, char: '馬', name: 'uma / umahen', meaning: 'horse' },
  188: { num: 188, char: '骨', name: 'hone', meaning: 'bone' },
  189: { num: 189, char: '高', name: 'takai', meaning: 'tall / high' },
  190: { num: 190, char: '髟', name: 'kamigashira', meaning: 'hair' },
  191: { num: 191, char: '鬥', name: 'tougamae', meaning: 'fight' },
  194: { num: 194, char: '鬼', name: 'oni', meaning: 'ghost / demon' },
  195: { num: 195, char: '魚', name: 'uo / uohen', meaning: 'fish' },
  196: { num: 196, char: '鳥', name: 'tori', meaning: 'bird' },
  198: { num: 198, char: '鹿', name: 'shika', meaning: 'deer' },
  199: { num: 199, char: '麥', name: 'mugi', meaning: 'wheat' },
  200: { num: 200, char: '麻', name: 'asa', meaning: 'hemp' },
  201: { num: 201, char: '黃', name: 'ki', meaning: 'yellow' },
  202: { num: 202, char: '黍', name: 'kibi', meaning: 'millet' },
  203: { num: 203, char: '黑', name: 'kuro', meaning: 'black' },
};

export function getRadicalMeta(rn?: number): RadicalMeta | null {
  if (!rn) return null;
  return KANGXI_RADICALS[rn] || null;
}

export const VARIANT_GLOSS: Record<string, string> = {
  '氵': 'water splashes',
  '亻': 'person standing',
  '扌': 'hand',
  '忄': 'heart / feelings',
  '灬': 'fire flames',
  '艹': 'grass / plants',
  '⻌': 'road / movement',
  '⺼': 'body / flesh',
  '⺮': 'bamboo',
  '阝': 'hill / town',
  '刂': 'knife / blade',
  '攵': 'strike / action',
  '犭': 'animal / beast',
  '礻': 'altar / spirit',
  '衤': 'clothing',
  '⻊': 'foot / step',
  '牜': 'cow',
  '飠': 'food',
  '彳': 'step / walking',
  '宀': 'roof / house',
  '广': 'shelter / building',
  '疒': 'illness / bed',
  '囗': 'enclosure / border',
  '門': 'gate / doors',
  '雨': 'rain / weather',
  '言': 'words / speech',
  '糸': 'thread / string',
  '金': 'metal / gold',
  '木': 'tree / wood',
  '日': 'sun / day',
  '月': 'moon / month',
  '火': 'fire',
  '水': 'water',
  '土': 'earth / ground',
  '口': 'mouth / opening',
  '目': 'eye',
  '耳': 'ear',
  '手': 'hand',
  '足': 'foot',
  '心': 'heart / mind',
  '女': 'woman',
  '子': 'child',
  '力': 'power / strength',
  '田': 'rice field',
  '山': 'mountain',
  '川': 'river',
  '車': 'car / wheel',
  '馬': 'horse',
  '魚': 'fish',
  '鳥': 'bird',
  '石': 'stone',
  '竹': 'bamboo',
  '米': 'rice',
  '貝': 'shell / money',
  '刀': 'sword / cut',
  '弓': 'bow',
  '矢': 'arrow',
  '立': 'stand',
  '白': 'white',
  '大': 'big',
  '小': 'small',
};

export const CURATED_KANJI_VISUALS: Record<string, { visual: string; trick: string }> = {
  日: {
    visual: 'Yeh gol Suraj ki shakl thi jise likhne ke liye chaukoor khidki jaisa bana diya gaya hai.',
    trick: 'Socho khidki ke andar se roz Suraj chamak raha hai — reading: "hi" (suraj/din) ya "nichi".',
  },
  月: {
    visual: 'Yeh raat ke aasmaan mein khada aadha Chaand hai jis par do baadal ki lakeerein hain.',
    trick: 'Aasmaan mein chamakta Chaand har mahine ginta hai — reading: "tsuki" (chaand) ya "getsu / gatsu".',
  },
  水: {
    visual: 'Beech mein behti hui nadi aur dono taraf udte hue paani ke cheente dikh rahe hain.',
    trick: 'Behti nadi se dono taraf paani ke cheente ud rahe hain — yaad rakho "mizu" (paani) ya "sui".',
  },
  火: {
    visual: 'Beech mein oopar uthta hua aag ka shola aur dono taraf chingariyan udti dikhti hain.',
    trick: 'Chulhe ki tez aag aur udti chingariyan — reading: "hi" (aag) ya "ka".',
  },
  木: {
    visual: 'Beech mein seedha tana, oopar phaili shaakhein, aur neeche zameen mein jati jalein hain.',
    trick: 'Tana + shaakhein + jalein mil kar ek mazboot darakht (tree) banta hai — reading: "ki" ya "moku".',
  },
  林: {
    visual: 'Do darakht (木 + 木) ek saath bagal mein khade hain.',
    trick: 'Jab do darakht saath hon toh chhota jangal/baagh banta hai — reading: "hayashi" ya "rin".',
  },
  森: {
    visual: 'Teen poore darakht (木) ek saath jode gaye hain — ek oopar aur do neeche.',
    trick: '1 darakht 木 (ki), 2 darakht 林 (hayashi = baagh), 3 darakht 森 (mori = gehra jangal)!',
  },
  山: {
    visual: 'Zameen par teen oonche pahaad ki chotiyan hain, jin mein beech wali sab se oonchi hai.',
    trick: 'Teen pahaadi chotiyan aasmaan ko chhooti hui — reading: "yama" ya "san" (jaise Fuji-san).',
  },
  川: {
    visual: 'Teen seedhi lehraati lakeerein jaise pahadon se neeche behti hui nadi ki dhaarein.',
    trick: 'Paani ki teen behti dhaarein = nadi (river) — reading: "kawa" ya "sen".',
  },
  人: {
    visual: 'Do taangon par aage ki taraf qadam badhate hue ek insaan ki simple tasveer hai.',
    trick: 'Do taangon par chalta hua insaan — reading: "hito" (insaan) ya "jin / nin".',
  },
  口: {
    visual: 'Ek khule hue munh ki gol/chaukoor shakl hai.',
    trick: 'Khula hua chaukoor munh (mouth) ya darwaze ka rasta — reading: "kuchi" ya "kou".',
  },
  目: {
    visual: 'Ek aankh ki shakl hai jise seedha khada karke andar putli ki lakeerein banayi gayi hain.',
    trick: 'Seedhi khadi aankh jis ke andar do hisse hain — reading: "me" (aankh) ya "moku".',
  },
  耳: {
    visual: 'Kaan ke bahari gheray aur andar ke hisson ki seedhi lakeeron se bani tasveer hai.',
    trick: 'Sar ke side mein laga hua kaan — reading: "mimi" (kaan) ya "ji".',
  },
  手: {
    visual: 'Upar paanch ungliyon ki lakeerein aur neeche kalai ka hook dikhta hai.',
    trick: 'Haath ki hatheli aur ungliyan khuli hui — reading: "te" (haath) ya "shu".',
  },
  足: {
    visual: 'Upar ghutna (口) aur neeche chalti hui taang aur paon ki shakl hai.',
    trick: 'Ghutne se neeche chalne wala paon — reading: "ashi" (paon) ya "tariru" (kaafi hona) / "soku".',
  },
  心: {
    visual: 'Dil ke andar ke hisse aur uske chaaron taraf dhadkan ke teen nuqte dikh rahe hain.',
    trick: 'Seene ke andar dhadakta hua dil aur jazbaat — reading: "kokoro" ya "shin".',
  },
  女: {
    visual: 'Narmi se baithi hui ek khatoon (aurat) ki jhuki aur graceful shakl hai.',
    trick: 'Baithi hui aurat ki narm shakl — reading: "onna" ya "jo".',
  },
  子: {
    visual: 'Ek chhote bachche ki shakl jis ke dono baazu side mein khule hue hain.',
    trick: 'Baazu phaila kar muskurata hua bachcha — reading: "ko" (bachcha) ya "shi".',
  },
  明: {
    visual: 'Baayein taraf Suraj (日) aur daayein taraf Chaand (月) ek saath khade hain.',
    trick: 'Jab Suraj (日) aur Chaand (月) dono saath chamkein toh dugni roshni hoti hai — "akarui" (roshan) ya "mei".',
  },
  休: {
    visual: 'Ek insaan (亻) ek darakht (木) ke saath tek laga kar khada hai.',
    trick: 'Insaan (亻) + Darakht (木) = dhoop se bach kar darakht ke neeche aaraam karna — "yasumu" (aaraam) ya "kyuu".',
  },
  好: {
    visual: 'Ek aurat/maa (女) apne chhote bachche (子) ko pyaar se paas liye hue hai.',
    trick: 'Maa (女) aur Bachcha (子) ek saath = mohabbat aur pasand — "suki" (pasand) ya "kou".',
  },
  男: {
    visual: 'Oopar khet (田) hai aur neeche taqat/zor (力) laga hua hai.',
    trick: 'Khet (田) mein taqat (力) se kaam karne wala = mard (man) — "otoko" ya "dan".',
  },
  本: {
    visual: 'Ek darakht (木) ke bilkul neeche jad (root) par ek nishan laga hua hai.',
    trick: 'Darakht ki jad = asal/buniyad ya kitaab — reading: "hon" (kitaab) ya "moto" (asal).',
  },
  学: {
    visual: 'Chhat (冖) ke neeche teen seekhne ke nishan aur ek bachcha (子) baitha hai.',
    trick: 'Chhat ke neeche baith kar padhne wala bachcha (子) = seekhna / padhai — "manabu" ya "gaku".',
  },
  校: {
    visual: 'Baayein taraf lakdi/darakht (木) aur daayein taraf milna-julna (交) hai.',
    trick: 'Jahan log seekhne ke liye ek jagah milte hain = school — reading: "kou" (jaise gakkou).',
  },
  車: {
    visual: 'Oopar se dekhi gayi gaadi (cart) ki shakl, beech mein box aur dono taraf pahiye hain.',
    trick: 'Do pahiyon ke beech chalne wali gaadi — reading: "kuruma" (gaadi) ya "sha" (jaise densha).',
  },
  道: {
    visual: 'Baayein taraf chalne ka rasta (⻌) aur daayein taraf sar/rehnumai (首) hai.',
    trick: 'Jis raste (⻌) par dimaag/sar (首) aage le jaye = rasta/tariqa — "michi" ya "dou".',
  },
  時: {
    visual: 'Baayein taraf Suraj/din (日) aur daayein taraf mandir (寺) hai jahan ghanta bajta tha.',
    trick: 'Suraj (日) ke hisaab se mandir (寺) mein waqt bataya jata tha = waqt/ghanta — "toki" ya "ji".',
  },
  間: {
    visual: 'Do darwazon (門) ke beech mein se Suraj (日) ki roshni andar aa rahi hai.',
    trick: 'Darwaze (門) ke beech ki khali jagah mein Suraj (日) = darmiyan/faasla — "aida / ma" ya "kan".',
  },
  見: {
    visual: 'Oopar badi aankh (目) aur neeche chalne wali do taangein (儿) hain.',
    trick: 'Taangon par chal kar aankh (目) se dekhna = dekhna — "miru" ya "ken".',
  },
  食: {
    visual: 'Oopar chhat (𠆢) ke neeche achhe khaane ka bartan (良) rakha hua hai.',
    trick: 'Chhat ke neeche baith kar lazeez khaana khaana — "taberu" (khaana) ya "shoku".',
  },
  飲: {
    visual: 'Baayein taraf khaana/peena (飠) aur daayein taraf munh khol kar peene wala (欠) hai.',
    trick: 'Munh khol kar kuch peena — reading: "nomu" (peena) ya "in".',
  },
  泳: {
    visual: 'Baayein taraf paani ke cheente (氵) aur daayein taraf lamba bahao (永) hai.',
    trick: 'Paani (氵) mein lamba aur musalsal bahao (永) = tairna (swim) — "oyogu" ya "ei".',
  },
  海: {
    visual: 'Paani ke cheente (氵) aur "har ek" (毎) saath mil kar ek jagah jama ho rahe hain.',
    trick: 'Duniya ka har (毎) paani (氵) jahan jama ho wo samandar hai — "umi" ya "kai".',
  },
  雨: {
    visual: 'Aasmaan aur baadal ki chhat ke neeche baarish ki chaar boondein gir rahi hain.',
    trick: 'Baadal se girne wali boondein = baarish — reading: "ame" (baarish) ya "u".',
  },
  電: {
    visual: 'Oopar baarish ke baadal (雨) hain aur neeche bijli ki chamak ki poonch gir rahi hai.',
    trick: 'Baarish ke baadlon (雨) se girne wali bijli = electricity — reading: "den" (jaise denki / densha).',
  },
  駅: {
    visual: 'Baayein taraf tez ghoda (馬) hai aur daayein taraf naap/faasla (尺) hai.',
    trick: 'Purane waqt mein ghodon (馬) ke rukne ke thikane ko naapa jata tha — aaj wahi train station ("eki") hai.',
  },
  語: {
    visual: 'Baayein taraf alfaaz/baat (言) aur daayein taraf bolne wale (吾) hain.',
    trick: 'Bolne wale alfaaz (言) mil kar zubaan (language) banate hain — reading: "go" (jaise Nihon-go / Eigo).',
  },
  話: {
    visual: 'Baayein taraf alfaaz (言) aur daayein taraf zubaan/tongue (舌) hai.',
    trick: 'Zubaan (舌) se alfaaz (言) bolna = baat karna / kahani — "hanasu" ya "wa".',
  },
  読: {
    visual: 'Baayein taraf alfaaz (言) aur daayein taraf bechna/phailana (売) hai.',
    trick: 'Kitaab ke alfaaz (言) ko padh kar samajhna — reading: "yomu" (padhna) ya "doku".',
  },
  書: {
    visual: 'Haath mein qalam (肀) pakad kar neeche kaaghaz (日) par likhne ki tasveer hai.',
    trick: 'Qalam se din (日) bhar kaaghaz par likhna — reading: "kaku" (likhna) ya "sho".',
  },
  聞: {
    visual: 'Do khule darwazon (門) ke beech mein ek kaan (耳) dhyan se laga hua hai.',
    trick: 'Darwaze (門) par kaan (耳) laga kar sunna — reading: "kiku" (sunna) ya "bun".',
  },
  花: {
    visual: 'Oopar ghaas/paudhe (艹) hain aur neeche badal kar (化) rangin phool khil rahe hain.',
    trick: 'Paudhe (艹) jab badal (化) kar khilte hain toh phool bante hain — reading: "hana" ya "ka".',
  },
  空: {
    visual: 'Oopar gufa/chhat (穴) aur neeche kaam/jagah (工) — yaani khuli khali fiza.',
    trick: 'Oopar khula aasmaan aur khali jagah — reading: "sora" (aasmaan), "aku" (khali), ya "kuu".',
  },
  気: {
    visual: 'Bhaap aur hawa ki lahrein jo har taraf phail rahi hain.',
    trick: 'Hawa, taaqat aur dil ka mizaaj — reading: "ki" ya "ke" (jaise genki / tenki).',
  },
  天: {
    visual: 'Ek bade insaan (大) ke sar ke bilkul oopar ek lakeer yaani ooncha aasmaan hai.',
    trick: 'Sab se oopar jo aasmaan/jannat hai — reading: "ten" ya "ama".',
  },
};

export interface VisualMnemonicResult {
  visualConcept: string;
  memoryTrick: string;
  partsWithGloss: Array<{ symbol: string; gloss: string }>;
}

export function buildKanjiVisualMnemonic(
  kanji: { c: string; m: string[]; on: string[]; kun: string[]; rn?: number; pts?: string[] },
  partLookup: (ch: string) => { m: string[] } | null,
  toRomajiFn: (kana: string) => string
): VisualMnemonicResult {
  const radical = getRadicalMeta(kanji.rn);
  const meaning = kanji.m[0] || 'concept';
  const romajiHint = [
    kanji.kun[0] ? toRomajiFn(kanji.kun[0]).replace(/\./g, '') : null,
    kanji.on[0] ? toRomajiFn(kanji.on[0]) : null,
  ]
    .filter(Boolean)
    .join(' / ');

  const rawParts = kanji.pts && kanji.pts.length > 0 ? kanji.pts : [];
  const partsWithGloss = rawParts.map((sym) => {
    if (VARIANT_GLOSS[sym]) {
      return { symbol: sym, gloss: VARIANT_GLOSS[sym] };
    }
    const found = partLookup(sym);
    if (found && found.m.length > 0) {
      return { symbol: sym, gloss: found.m[0] };
    }
    if (radical && (radical.char === sym || radical.variant === sym)) {
      return { symbol: sym, gloss: radical.meaning };
    }
    return { symbol: sym, gloss: 'shape component' };
  });

  const curated = CURATED_KANJI_VISUALS[kanji.c];
  if (curated) {
    return {
      visualConcept: curated.visual,
      memoryTrick: curated.trick,
      partsWithGloss,
    };
  }

  if (partsWithGloss.length >= 2) {
    const partNames = partsWithGloss
      .map((p) => `${p.symbol} (${p.gloss})`)
      .join(' aur ');
    const radHint = radical
      ? `Is mein ${radical.variant || radical.char} (${radical.meaning}) ka radical buniyadi hissa hai.`
      : '';
    return {
      visualConcept: `Yeh Kanji ${partNames} ko mila kar bani hai. ${radHint}`.trim(),
      memoryTrick: `Zehan mein ${partsWithGloss
        .map((p) => `"${p.gloss}"`)
        .join(' + ')} ki tasveer jodein toh "${meaning}" matlab foran yaad aayega${
        romajiHint ? ` — reading: "${romajiHint}"` : ''
      }.`,
      partsWithGloss,
    };
  }

  if (radical) {
    return {
      visualConcept: `Yeh ${radical.char}${
        radical.variant ? ` (${radical.variant})` : ''
      } radical par bani hai jiska matlab "${radical.meaning}" (${radical.name}) hai.`,
      memoryTrick: `"${radical.meaning}" wale radical ki shakl ko seedha "${meaning}" se jodein${
        romajiHint ? ` aur "${romajiHint}" bol kar yaad karein` : ''
      }.`,
      partsWithGloss,
    };
  }

  return {
    visualConcept: `Yeh ek akeli buniyadi Kanji shakl hai jiska matlab "${meaning}" hai.`,
    memoryTrick: `Iski strokes ko aahista likh kar ${kanji.c} ki shakl ko "${meaning}" se jodein${
      romajiHint ? ` (reading: ${romajiHint})` : ''
    }.`,
    partsWithGloss,
  };
}

