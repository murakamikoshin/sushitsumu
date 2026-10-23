/* ゲーム（index.html）と、番付サーバーの検算（server/verify.js）で、点に関わる定数が同じか見る。

       node tools/verify-sync.mjs

   片方だけ変えると、正しく遊んだ記録が「辻褄が合わない」と弾かれて、番付に載らなくなる
   （W 金の桶の褒美を 8000 → 25000 にした時、検算側を直し忘れて起きた）。 */
import { readFileSync } from 'node:fs';

const ROOT = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const game = readFileSync(ROOT + '/index.html', 'utf8');
const verify = readFileSync(ROOT + '/server/verify.js', 'utf8');

const NAMES = ['MERGE_SCORE', 'GOLDEN_BONUS', 'GARI_SCORE', 'GARI_RATE', 'CHAIN_CAP',
               'CHAIN_WINDOW', 'DROP_INTERVAL', 'REC_MAX'];
const grab = (src, kw, name) => {
  const m = src.match(new RegExp('^\\s*' + kw + '\\s+' + name + '\\s*=\\s*([^;]+);', 'm'));
  return m ? m[1].replace(/\s+/g, '') : null;
};
const LAST_V = grab(verify, 'const', 'LAST');
const LAST_G = game.match(/LAST\s*=\s*(\d+)/);

let bad = 0;
for (const n of NAMES) {
  const g = grab(game, 'var', n), v = grab(verify, 'const', n);
  if (g === null || v === null) { console.log(`× ${n}: 見つからない（game=${g} verify=${v}）`); bad++; continue; }
  if (g !== v) { console.log(`× ${n}: game=${g} verify=${v}`); bad++; } else console.log(`○ ${n} = ${g}`);
}
if (LAST_G && LAST_V && LAST_G[1] !== LAST_V) { console.log(`× LAST: game=${LAST_G[1]} verify=${LAST_V}`); bad++; }

/* 式で書いてある所（連鎖の倍率・注文の褒美・注文の連続倍率）も、同じ形か */
const SAME = [
  [/function chainMult\(n\)\s*\{[^}]*\}/, 'chainMult'],
  [/function orderReward\(L\)\s*\{[^}]*\}/, 'orderReward'],
];
for (const [re, name] of SAME) {
  const g = (game.match(re) || [''])[0].replace(/\s+/g, ''), v = (verify.match(re) || [''])[0].replace(/\s+/g, '');
  if (!g || g !== v) { console.log(`× ${name}: game=${g || '無し'} verify=${v || '無し'}`); bad++; } else console.log(`○ ${name}`);
}
if (!/Math\.min\(3,\s*1 \+ orderStreak \* 0\.5\)/.test(game) || !/Math\.min\(3,\s*1 \+ orderStreak \* 0\.5\)/.test(verify)) {
  console.log('× 注文の連続倍率の式が、どちらかで変わっている'); bad++;
} else console.log('○ 注文の連続倍率');

if (bad) { console.error(`\n${bad} 件、食い違いがあります。両方を同じ値にしてください。`); process.exit(1); }
console.log('\n点の定数は、ゲームと検算で一致しています。');
