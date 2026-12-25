// ---------- 화면 숫자 (시안 85) ----------
// 규칙은 체력 100·마나 100 기준으로 계산하고, 화면에는 CFG.num을 곱한 큰 수(750·300)로 보여 준다. 숫자 하나는 NH(체력·피해)·NM(마나), 설명 글은 numTxt.
// 비율(%)·초·칸·횟수는 그대로 둔다. 새 카드의 설명은 예전처럼 규칙 숫자로 적으면 여기서 한꺼번에 바뀐다
const numTxt = t => t.replace(/(영웅|타워|하나에) (\d+)~(\d+)/g, (a, h, x, y) => h + ' ' + NH(+x) + '~' + NH(+y))
  .replace(/((?:피해|마나|번개|체력|타워) [+-]?|기본 공격 \+|보호막 \(최대 |초당 (?:체력 )?|1초마다 )(\d+(?:\.\d+)?)(?!\d|\.\d|~|%|초|번|칸|이 남|개)/g, (a, h, n) => h + (/^마나/.test(h) ? NM : NH)(+n))
  .replace(/\d+(?:→\d+)+/g, a => a.split('→').map(NH).join('→')).replace(/(나를|적은) (\d+) /g, (a, h, n) => h + ' ' + NH(+n) + ' ')
  .replace(/(\d+)을 태움/g, (a, n) => NH(+n) + '을 태움').replace(/(\d)[을를] /g, (a, n) => n + ('2459'.includes(n) ? '를 ' : '을 '));
for (const id in SK) if (SK[id].desc) SK[id].desc = numTxt(SK[id].desc);
for (const e in SOD) SOD[e] = SOD[e].map(numTxt);
