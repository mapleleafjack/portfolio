// The eight trigrams. `lines` are ordered bottom → top, 1 = yang, 0 = yin.
export const TRIGRAMS = {
  qian: { key: 'qian', name: 'Qian', chinese: '乾', image: 'Heaven', imageChinese: '天', symbol: '☰', lines: '111' },
  dui: { key: 'dui', name: 'Dui', chinese: '兌', image: 'Lake', imageChinese: '澤', symbol: '☱', lines: '110' },
  li: { key: 'li', name: 'Li', chinese: '離', image: 'Fire', imageChinese: '火', symbol: '☲', lines: '101' },
  zhen: { key: 'zhen', name: 'Zhen', chinese: '震', image: 'Thunder', imageChinese: '雷', symbol: '☳', lines: '100' },
  xun: { key: 'xun', name: 'Xun', chinese: '巽', image: 'Wind', imageChinese: '風', symbol: '☴', lines: '011' },
  kan: { key: 'kan', name: 'Kan', chinese: '坎', image: 'Water', imageChinese: '水', symbol: '☵', lines: '010' },
  gen: { key: 'gen', name: 'Gen', chinese: '艮', image: 'Mountain', imageChinese: '山', symbol: '☶', lines: '001' },
  kun: { key: 'kun', name: 'Kun', chinese: '坤', image: 'Earth', imageChinese: '地', symbol: '☷', lines: '000' },
};

export const TRIGRAM_BY_LINES = Object.fromEntries(
  Object.values(TRIGRAMS).map((trigram) => [trigram.lines, trigram]),
);
