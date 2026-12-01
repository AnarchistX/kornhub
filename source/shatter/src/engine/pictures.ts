// The stained-glass pictures. Each is a small pixel map, 11 wide. A letter is a color of glass, '.' is a hole.
// The glass cutter turns each pixel into one hand-cut-looking pane.

export const PALETTE: Record<string, string> = {
  r: '#f03c58', // ruby
  k: '#ff86bf', // rose
  o: '#ff9a2e', // amber
  y: '#ffd43f', // gold
  g: '#2ecf74', // emerald
  l: '#a8e85c', // leaf
  t: '#27c8dc', // turquoise
  b: '#4a78ff', // sapphire
  n: '#6252e0', // indigo
  p: '#b26aff', // amethyst
  w: '#f3f1ff', // opal
  c: '#ffe4ad', // cream
  d: '#b27445', // walnut
  s: '#a6d9ff', // sky
  h: '#ffc6a1', // peach
  v: '#cfc0ff', // lavender
  e: '#6a6488', // slate
};

/** Pale colors are background glass: always one hit. */
export const PALE = new Set(['s', 'c', 'h', 'v']);

export interface Picture {
  id: string;
  name: string;
  rows: string[];
}

export const PICTURES: Record<string, Picture> = {
  heart: {
    id: 'heart',
    name: 'The Heart',
    rows: [
      '.rrr...rrr.',
      'rrkkr.rrrrr',
      'rkkrrrrrrrr',
      'rkrrrrrrrrr',
      'rrrrrrrrrrr',
      '.rrrrrrrrr.',
      '..rrrrrrr..',
      '...rrrrr...',
      '....rrr....',
      '.....r.....',
    ],
  },
  tulip: {
    id: 'tulip',
    name: 'The Tulip',
    rows: [
      '...o.o.o...',
      '..ooooooo..',
      '..oyooooo..',
      '..oyooooo..',
      '..ooyoooo..',
      '...ooooo...',
      '.....g.....',
      '.ll..g..ll.',
      '.lll.g.lll.',
      '..lllglll..',
      '....lgl....',
      '.....g.....',
    ],
  },
  sun: {
    id: 'sun',
    name: 'The Sun',
    rows: [
      'y....y....y',
      '.y..ooo..y.',
      '...ooooo...',
      '..ooyyyoo..',
      '.ooyyyyyoo.',
      'yooyywyyooy',
      '.ooyyyyyoo.',
      '..ooyyyoo..',
      '...ooooo...',
      '.y..ooo..y.',
      'y....y....y',
    ],
  },
  butterfly: {
    id: 'butterfly',
    name: 'The Butterfly',
    rows: [
      '.pppd.dppp.',
      'pkkpp.ppkkp',
      'pkykpdpkykp',
      'pkkkpdpkkkp',
      '.ppp.d.ppp.',
      '..pp.d.pp..',
      '.poopdpoop.',
      '.poopdpoop.',
      '..pp...pp..',
    ],
  },
  mushroom: {
    id: 'mushroom',
    name: 'The Mushroom',
    rows: [
      '...rrrrr...',
      '.rrwrrrwrr.',
      'rrwwrrrwwrr',
      'rrrrrwrrrrr',
      'rrrrwwwrrrr',
      '.rrrrrrrrr.',
      '....ccc....',
      '...ccccc...',
      '...ccccc...',
      '...ccccc...',
      '.ll.ccc.ll.',
      'lllllllllll',
    ],
  },
  bird: {
    id: 'bird',
    name: 'The Bluebird',
    rows: [
      '.....bbb...',
      '....bbebb..',
      '....bbbbbo.',
      '.bb.bbbbb..',
      'bbbbbbbbb..',
      '.bbbbccbb..',
      '..bbbcccb..',
      '...bbbbb...',
      '.....d.d...',
      'ddddddddddd',
      '..l.....l..',
    ],
  },
  tree: {
    id: 'tree',
    name: 'The Apple Tree',
    rows: [
      '...ggggg...',
      '.gggrgggll.',
      'gglggggrggg',
      'ggggglggggg',
      'grgggggglgg',
      '.ggglgrggg.',
      '...ggggg...',
      '.....d.....',
      '.....d.....',
      '....ddd....',
      'lllllllllll',
    ],
  },
  ladybug: {
    id: 'ladybug',
    name: 'The Ladybug',
    rows: [
      '..e.....e..',
      '...e...e...',
      '....eee....',
      '...eeeee...',
      '..rrrerrr..',
      '.rerrerrer.',
      '.rrrrerrrr.',
      '.rrerererr.',
      '..rrrerrr..',
      '...rrerr...',
      '..lllllll..',
      '.lllllllll.',
    ],
  },
  fish: {
    id: 'fish',
    name: 'The Goldfish',
    rows: [
      '.........w.',
      '.......w...',
      '....oooo...',
      'o..ooyoooo.',
      'oo.oyoooeoo',
      'ooooyoooooo',
      'oo.oyoooooo',
      'o..ooyoooo.',
      '....oooo...',
      'g.g.....g..',
      'ggg..g.ggg.',
    ],
  },
  whale: {
    id: 'whale',
    name: 'The Whale',
    rows: [
      '...t.t.....',
      '....t......',
      '..bbbbbb...',
      '.bbbbbbbb.b',
      'bbwbbbbbbbb',
      'bbbbbbbbbb.',
      '.ssssssbb..',
      '..sssss....',
      '.ttt.ttt.tt',
      'ttttttttttt',
    ],
  },
  shell: {
    id: 'shell',
    name: 'The Shell',
    rows: [
      '..kkkkkkk..',
      '.khkhkhkhk.',
      'khkhkhkhkhk',
      'khkhkhkhkhk',
      '.khkhkhkhk.',
      '..khkhkhk..',
      '...khkhk...',
      '....kkk....',
      '...kkkkk...',
      'ccccccccccc',
    ],
  },
  boat: {
    id: 'boat',
    name: 'The Sailboat',
    rows: [
      '.....dw....',
      '.....dww...',
      '....kdwww..',
      '...kkdwwww.',
      '..kkkdwwwww',
      '.kkkkdwwwww',
      '.....d.....',
      'rrrrrrrrrrr',
      '.rrrrrrrrr.',
      't.tt.tt.tt.',
      'ttttttttttt',
    ],
  },
  moon: {
    id: 'moon',
    name: 'The Moon',
    rows: [
      '...yyy.....',
      '..yyc....w.',
      '.yyc.......',
      '.yyc...w...',
      'yyyc.......',
      'yyyc.....w.',
      'yyyc...vvv.',
      '.yyc..vvvvv',
      '.yyyc......',
      '..yyyy...w.',
      '...yyy.....',
    ],
  },
  owl: {
    id: 'owl',
    name: 'The Owl',
    rows: [
      '.d.......d.',
      '.dd.....dd.',
      '.ddddddddd.',
      'dwwwdddwwwd',
      'dwewdodwewd',
      'dwwwdddwwwd',
      'ddcccccccdd',
      'ddcccccccdd',
      'ddcccccccdd',
      '.dcccccccd.',
      '..ddddddd..',
      'eeeeeeeeeee',
    ],
  },
  cat: {
    id: 'cat',
    name: 'The Cat',
    rows: [
      'o.........o',
      'oo.......oo',
      'oko.....oko',
      'ooooooooooo',
      'oggoooooggo',
      'ogeoooooego',
      'oooookooooo',
      'wooooooooow',
      '.ooyoooyoo.',
      '..ooooooo..',
    ],
  },
  star: {
    id: 'star',
    name: 'The Star',
    rows: [
      '.....y.....',
      '.....y.....',
      '....yyy....',
      'yyyyyyyyyyy',
      '.yyyywyyyy.',
      '..yyyyyyy..',
      '..yyyyyyy..',
      '.yyyy.yyyy.',
      '.yyy...yyy.',
      'yy.......yy',
    ],
  },
  crown: {
    id: 'crown',
    name: 'The Crown',
    rows: [
      'r....b....r',
      'y...yyy...y',
      'yy.yyyyy.yy',
      'yyyyyyyyyyy',
      'yryyybyyyry',
      'yyyyyyyyyyy',
      'ooooooooooo',
      '.ppppppppp.',
      '..ppppppp..',
    ],
  },
  rocket: {
    id: 'rocket',
    name: 'The Rocket',
    rows: [
      '.....r.....',
      '....rrr....',
      '....www....',
      '...wwwww...',
      '...wwbww...',
      '...wbbbw...',
      '...wwbww...',
      '...wwwww...',
      '..rwwwwwr..',
      '.rrwwwwwrr.',
      '.r..ooo..r.',
      '.....y.....',
    ],
  },
  rainbow: {
    id: 'rainbow',
    name: 'The Rainbow',
    rows: [
      '..rrrrrrr..',
      '.rooooooor.',
      'royyyyyyyor',
      'roygggggyor',
      'roygbbbgyor',
      'roygb.bgyor',
      'roygb.bgyor',
      'wwwwb.bwwww',
      '.www...www.',
    ],
  },
  gem: {
    id: 'gem',
    name: 'The Gem',
    rows: [
      '..bbsssbb..',
      '.bsswwwssb.',
      'bbbbbbbbbbb',
      '.sbbsbsbbs.',
      '..sbbsbbs..',
      '...sbbbs...',
      '....sbs....',
      '.....s.....',
    ],
  },
};
