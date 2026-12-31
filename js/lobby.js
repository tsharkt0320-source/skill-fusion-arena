// 로비(영웅 무대)와 스킬 고르기(스킬 책). 시안 36 가 + 시안 37 라. ui.js보다 먼저 불러온다.
// 맵·영웅을 더할 때: 맵은 LB_MODES에 한 줄, 영웅은 LB_HERO에 한 줄과 img/에 그림을 넣으면 화살표로 넘어간다.

// ---- 스킬 그림 (직접 그린 SVG, 24×24). 새 스킬 카드를 더하면 여기에도 그림을 하나 넣는다. 없으면 별 모양이 나온다 ----
const SKICON = (() => {
const p = d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`,f=d=>`<path d="${d}" fill-rule="evenodd"/>`,c=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`,o=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="currentColor" stroke-width="2.3"/>`;
const SH='M12 2l8 3v6c0 5.5-3.500 9-8 11-4.500-2-8-5.500-8-11V5z',DR='M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z';
return {smash:f('M10.600 2h2.800v3h3.600v2.200h-3.600v7.800L12 17.500 10.600 15V7.200H7V5h3.600z')+p('M4 21l3-3M12 22v-1M20 21l-3-3'),
whirl:p('M20 13a8 8 0 1 1-3-7')+f('M20 2v7h-7z')+f('M11 8h2v6l-1 2.500-1-2.500z'),mbolt:c(16,8,5)+p('M10 14l-6 6M8 9l-5 5M15 16l-5 5'),
arrows:p('M3 5h15M15 2l3 3-3 3M6 12h15M18 9l3 3-3 3M3 19h15M15 16l3 3-3 3'),strike:f('M14 1L5 13h6l-2 10 10-13h-6z'),
aPow:f('M12 1l2 3v10h4v2.500h-4V22h-4v-5.500H6V14h4V4z'),aHp:f('M12 21C5 15.500 2 12 2 8.200 2 5 4.300 3 7 3c2 0 3.800 1 5 3 1.200-2 3-3 5-3 2.700 0 5 2 5 5.200 0 3.800-3 7.300-10 12.800z'),
turret:f('M4 22h16l-2-5H6zM8 16v-5h8v5z')+c(12,8,4)+p('M15 7l7-3'),tele:o(5,18,3)+o(19,6,3)+p('M8.500 15.500L15 10M10.500 9l5 .500-.500 5'),
barrier:o(12,12,10)+c(12,8.500,2.700)+f('M6.500 18c0-4 2-6 5.500-6s5.500 2 5.500 6z'),rush:p('M2 7h7M2 12h4M2 17h5')+f('M9 21l2-6L21 3l1 5-9 10z'),
hammer:f('M4 2h16v8H4zM10.500 10h3v8h-3z')+p('M3 22h18'),buck:p('M12 20L4 7M12 20V5M12 20l8-13')+c(4,5,2.300)+c(12,3.500,2.300)+c(20,5,2.300),
aSpd:f('M7 3h7v9l7 4v5H7z')+p('M2 8h2M1 13h3M2 18h2'),aLeech:f(DR),skel:f('M12 2a9 9 0 0 0-9 9c0 3 1.500 5 3.500 6.200V22h11v-4.800C19.500 16 21 14 21 11a9 9 0 0 0-9-9zM8.500 8.500a2.400 2.400 0 1 1 0 4.800 2.400 2.400 0 0 1 0-4.800zm7 0a2.400 2.400 0 1 1 0 4.800 2.400 2.400 0 0 1 0-4.800zM12 14l1.400 2.600h-2.800z'),
sprite:p('M7 2c9 3 9 17 0 20zM2 12h19M18 9l3 3-3 3'),sprint:f('M3 4l8 8-8 8h4.500l8-8-8-8zM11 4l8 8-8 8h4.500l7.500-8-7.500-8z'),
shout:f('M2 9h5l9-6v18l-9-6H2z')+p('M19.500 8c2 2.500 2 5.500 0 8'),stab:f('M1 3h10l5 2.500L11 8H1zM6 9.500h11l6 2.500-6 2.500H6zM1 16h10l5 2.500L11 21H1z'),
fissure:f('M1 2l9 3 1 5 6 1 1 5 5 6-10-4-1-5-6-1-1-5z'),boomer:f('M3 3c11-1 19 6 18 18l-4.500 0C16.500 13 11 8 3 8z')+p('M4 13c1 4 3 6 7 7'),
aDef:f(SH),aMana:f('M12 1l8 11-8 11-8-11z'),aCd:f('M5 2h14v3l-5 7 5 7v3H5v-3l5-7-5-7z'),
wolf:f('M2 1l7 6h6l7-6-1 12-4 4-2 6H9l-2-6-4-4zM7 11l4 2-2.500 1.500zM17 11l-4 2 2.500 1.500z'),guard:p(SH)+f('M12 2l8 3v6c0 5.500-3.500 9-8 11z'),
hook:o(16,4,2)+p('M16 6v8a6 6 0 0 1-12 0M4 14l-2 3M4 14l3.500 2'),tremor:p('M2 7c3-5 5 4 8 0s5 4 8 0l3-1M2 13c3-5 5 4 8 0s5 4 8 0l3-1M2 19c3-5 5 4 8 0s5 4 8 0l3-1'),
drop:c(8,16,6)+p('M12 9l8-7M16 14l6-6M6 8l5-5'),snipe:o(12,12,7)+p('M12 1v6M12 17v6M1 12h6M17 12h6')+c(12,12,1.800),aAtk:p('M4 3l14 15M20 3L6 18M3 14l7 7M21 14l-7 7'),
pThird:p('M5.9 5.4A9 9 0 0 1 18.1 5.4M20.8 10.0A9 9 0 0 1 14.6 20.6M9.4 20.6A9 9 0 0 1 3.2 10.0')+c(12,12,3.600),pRun:f('M14 1L4 14h6l-2 9 11-14h-7z'),pMana:f(DR)+p('M19 3v5M16.500 5.500h5'),pHeart:f('M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'),pLegacy:f(SH+'M12 6.500l1.600 3.600 3.900.4-2.900 2.600.8 3.900-3.400-2-3.400 2 .8-3.900-2.900-2.600 3.900-.4z'),pPair:f('M7 8h4v3H7a1.500 1.500 0 0 0 0 3h4v3H7a4.500 4.500 0 0 1 0-9zM17 8h-4v3h4a1.500 1.500 0 0 1 0 3h-4v3h4a4.500 4.500 0 0 0 0-9zM9 11h6v3H9z'),
aThorn:f('M12 1l2.500 6.500L21 4l-3.500 6.500L23 12l-5.500 1.500L21 20l-6.500-3.500L12 23l-2.500-6.500L3 20l3.500-6.500L1 12l5.500-1.500L3 4l6.500 3.500z'),aRes:f(SH+'M10.500 7v3.500H7v3h3.500V17h3v-3.500H17v-3h-3.500V7z'),
golem:f('M8 1h8v6H8zM3 8h18v9h-4v-4h-1v10h-3v-6h-2v6H8V13H7v4H3z'),ward:c(12,7,3.600)+f('M8 10L1 5c0 7 3 10 8 10zM16 10l7-5c0 7-3 10-8 10zM12 12l3.500 10h-7z'),
stealth:p('M2 12c5-8 15-8 20 0-5 8-15 8-20 0zM4 21L20 3')+c(12,12,3),mirror:f('M16 2h4v20h-4z')+p('M3 5l10 7-10 7M3 14v5h5'),roll:p('M20 12a8 8 0 1 1-3-6.200M18 1v6h-6')+c(12,12,3),
thrust:f('M2 8h10V2l10 10-10 10v-6H2z'),magma:f('M12 1c1 4 8 6 8 14a8 8 0 0 1-16 0c0-4 2-5 2-8 2 1 3 2 3 4 2-3 3-6 3-10z'),bolt:p('M1 12h4l3-7 4 14 4-11 2 4h5'),
homing:p('M3 20c0-9 4-13 11-13')+f('M13 1l9 6-9 6z')+c(3,20,2),split:p('M2 12h7M11 12l9-8M11 12h11M11 12l9 8')+c(10,12,3),
drain:f('M15 14c-5-3.500-7-5.500-7-8C8 3.500 9.700 2 11.800 2c1.300 0 2.500.700 3.200 2 .700-1.300 1.900-2 3.200-2C20.300 2 22 3.500 22 6c0 2.500-2 4.500-7 8z')+p('M9 15l-6 6M3 15v6h6'),
blink2:p('M2 17c1-10 8-10 9 0 1-10 8-10 9 0M17 14l3 4 3-4'),ghost:f('M12 1a9 9 0 0 0-9 9v13l3.500-3L9 23l3-3 3 3 2.500-3 3.500 3V10a9 9 0 0 0-9-9zM8.500 8a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4z'),
swap:p('M3 7h17M16 3l4 4-4 4M21 17H4M8 13l-4 4 4 4'),leap:p('M3 20C5 7 13 5 18 10M20 3v8h-8')+c(3,20,2),gravity:p('M12 12a2 2 0 1 1 2 2c-4 1-7-2-6-6 1-4 7-6 11-2 4 5 1 13-6 14-5 0-9-3-10-8'),
chain:p('M9 7l2-2a4 4 0 0 1 6 0l2 2a4 4 0 0 1 0 6l-2 2M15 17l-2 2a4 4 0 0 1-6 0l-2-2a4 4 0 0 1 0-6l2-2M9 15l6-6'),silence:p('M2 3h20v13H12l-6 5v-5H2zM9 7l6 5M15 7l-6 5'),
freeze:p('M12 2v20M3.300 7l17.400 10M3.300 17L20.700 7M9 3l3 3 3-3M9 21l3-3 3 3'),rewind:p('M4 12a8.500 8.500 0 1 1 3 6.500M4 5v7h7M13 8v5l3 2'),
tBolt:o(15,9,7)+c(15,9,3)+p('M8 16l-6 6'),tCurse:f('M12 1l11 21H1zM10.800 8v7h2.400V8zM10.800 17v2.500h2.400V17z'),tStun:f('M12 1l3.200 7.500 8 .700-6 5.300 1.800 8L12 18.300 5 22.500l1.800-8-6-5.300 8-.700z'),
tBurn:p(DR+'M8.500 15h7'),tZap:p('M3 3l6 6-2 3 6 2M13 14l7-4M13 14l3 6')+c(13,14,2.500)+c(20.500,9.500,2.300)+c(16.500,21,2.300),
anti:p('M12 2l9 5v10l-9 5-9-5V7z')+f('M12 7l4.500 2.500v5L12 17l-4.500-2.500v-5z'),dispel:f('M14 1c10 6 10 16 0 22 4-8 4-14 0-22z')+p('M2 7h11M5 12h10M2 17h11')};
})();

Object.assign(SKICON, {   // 동물 변신 (morph.js)
  spirit: '<ellipse cx="12" cy="3.200" rx="4.600" ry="1.700" fill="none" stroke="currentColor" stroke-width="1.700"/><path d="M12 6.500a4.700 4.700 0 0 1 4.700 4.700c0 3.300-2.200 5.600-4.700 11.300-2.500-5.700-4.700-8-4.700-11.300A4.700 4.700 0 0 1 12 6.500z" fill="currentColor"/><path d="M6 13.500C2.500 13 .8 10.500.8 6.500 4 7 6.200 9 6.700 11.500zM18 13.500c3.500-.5 5.200-3 5.200-7-3.200.5-5.400 2.500-5.900 5z" fill="currentColor"/><path d="M10.900 9h2.200v1.700h1.700v2.200h-1.700v1.700h-2.200v-1.700H9.200v-2.200h1.700z" fill="#0b1a3a"/>',
  eagle: '<path d="M12 21l-2.600-4.500C5 16 2 12 1 5.500c4 .3 7 1.800 8.600 4.500 0-2.500.8-4 2.400-5.500 1.600 1.500 2.400 3 2.400 5.500C16 7.300 19 5.800 23 5.500 22 12 19 16 14.600 16.500z" fill="currentColor"/><path d="M10.500 8.500l1.500 3 1.500-3z" fill="#0b1a3a"/>',
  leo: '<path d="M4 3.500l4.200 2.200a9 9 0 0 1 7.600 0L20 3.500l.6 6.300c.9 5.200-3.400 11-8.600 11S2.500 15 3.400 9.800z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M6.800 10.200l3.400 1.500-2.600 1zM17.200 10.200l-3.400 1.500 2.600 1zM10.600 14.300h2.800L12 16zM12 5.800a1 1 0 1 0 .01 0zM8.600 7.400a.8.8 0 1 0 .01 0zM15.400 7.400a.8.8 0 1 0 .01 0z" fill="currentColor"/><path d="M8.800 17.300q1.700 1.300 3.200-.5 1.500 1.800 3.200.5" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round"/>',
  bear: '<circle cx="5.600" cy="5.800" r="3" fill="currentColor"/><circle cx="18.400" cy="5.800" r="3" fill="currentColor"/><circle cx="12" cy="13" r="8.300" fill="none" stroke="currentColor" stroke-width="2.200"/><path d="M7.200 9.600l3 1.300M16.800 9.600l-3 1.300" stroke="currentColor" stroke-width="1.800" stroke-linecap="round"/><path d="M12 13.200c2.600 0 4 1.700 4 3.300s-1.600 2.700-4 2.700-4-1.100-4-2.700 1.400-3.300 4-3.300zm0 1.200c-1 0-1.500.5-1.500 1s.8 1 1.500 1 1.500-.5 1.500-1-.500-1-1.500-1z" fill="currentColor" fill-rule="evenodd"/>',   // 시안 40 새 스킬
  twist: '<path d="M3 4h18M5 9h14M8 14h9M10 18h5M12 22h1" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>',
  rain: '<path d="M6 2v8M3.500 7.500L6 10l2.500-2.500M13 5v8M10.500 10.500L13 13l2.500-2.500M19 2v8M16.500 7.500L19 10l2.500-2.500M4 20h16" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>',
  wall: '<path d="M2 21V9l3-4 3 4v12zM9 21V6l3-5 3 5v15zM16 21V9l3-4 3 4v12z" fill-rule="evenodd"/>',
  hold: '<path d="M12 21C5 15.500 2 12 2 8.200 2 5 4.300 3 7 3c2 0 3.800 1 5 3 1.200-2 3-3 5-3 2.700 0 5 2 5 5.200 0 3.800-3 7.300-10 12.800zM11 8v7h2.500V8z" fill-rule="evenodd"/>',
  counter: '<path d="M4 20L18 6M14 4l6-1-1 6M3 14l7 7M4 6a7 7 0 0 1 7-3" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>',
  dummy: '<circle cx="12" cy="5" r="4"/><path d="M12 9v13M4 13h16M8 22h8" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>',
  shadow: '<circle cx="8" cy="6" r="4"/><path d="M2 21c0-7 2-10 6-10s6 3 6 10z" fill-rule="evenodd"/><path d="M15 3a4 4 0 0 1 1 7.500c3.500.500 5.500 4 5.500 10" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>',
  hawk: '<path d="M1 7c5-2 8 0 11 5 3-5 6-7 11-5-3 1-4 4-6 7l-3 1-2 6-2-6-3-1C5 11 4 8 1 7z" fill-rule="evenodd"/>',
  trap: '<path d="M2 15a10 5 0 0 0 20 0" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 15l2-9 3 7 3-9 2 9 2-9 3 9 3-7 2 9z" fill-rule="evenodd"/>'
});
{   // 시안 44 타워 스킬
const PA = d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`, FI = d => `<path d="${d}" fill-rule="evenodd"/>`;
Object.assign(SKICON, {
  tnt: '<circle cx="10" cy="14.500" r="7.500"/>' + PA('M14 8l3-3M17 5c2-2 3 0 4-1M20 8l1.500 1M16.500 1.500V3'),
  maul: FI('M3 3h13v8H3z') + PA('M12 11l8 10M19 4l2-1M19.500 8h2'), jam: PA('M5 3v9a7 7 0 0 0 14 0V3M10 3v9a2 2 0 0 0 4 0V3') + PA('M4 7h7M13 7h7'),
  spread: FI('M7 6c1 3 4 4 4 8a4.500 4.500 0 0 1-9 0c0-3 3-4 5-8zM17 1c1 5 5 7 5 13a5 5 0 0 1-9 2.500c1.500-4 0-6 .500-8C15 8 16 5 17 1z') + PA('M3 22h18'),
  rebuild: FI('M9 10h12v3h-1.500l1.500 9H9l1.500-9H9zM9 6h3v3H9zM13.500 6h3v3h-3zM18 6h3v3h-3zM1 3h6v3.500H1zM2 9h5v3.500H2z'),
  siege: FI('M3 5h14l5 5-5 5H3z') + '<circle cx="6" cy="19" r="3"/><circle cx="15" cy="19" r="3"/>', tide: PA('M2 21h20M3 17C3 8 9 3 15 4c4 .700 6 4 4 7-1.500 2.200-5 1.500-4.500-1M8 17c0-4 2-6 4-6.500')
});
}
{   // 시안 46 새 스킬 20개
const PA = d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`, FI = d => `<path d="${d}" fill-rule="evenodd"/>`, CI = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
Object.assign(SKICON, {
  stars: ['12,4.500', '4.500,18.500', '19.500,18.500'].map(p => { const [x, y] = p.split(','); return `<circle cx="${+x}" cy="${+y}" r="3.2" fill="none" stroke="currentColor" stroke-width="2.2"/>` + CI(+x, +y, 1.1); }).join('') + PA('M10.200 8L6.500 15M13.800 8l3.700 7M8.500 18.500h7'), finish: FI('M21 4C14 0 6 1 2 9c5-4 11-4 16-1z') + PA('M19.500 5L9 22'),
  flip: PA('M20 19C20 8 12 3 5 9M4 3v7h7') + CI(5, 17, 3.5) + PA('M2 22h7'), ember: FI('M7 8c1 3 4 4 4 7.500a4 4 0 0 1-8 0C3 12 6 11 7 8zM17 1c1 3 4 4 4 7.500a4 4 0 0 1-8 0C13 5 16 4 17 1z') + PA('M4 22h6M14 15h6'),
  rope: PA('M2 6c4 0 5 3 8 3M2 18c4 0 5-3 8-3') + '<ellipse cx="16" cy="12" rx="6" ry="8" fill="none" stroke="currentColor" stroke-width="2.3"/>' + PA('M10.500 10h11M10.500 14h11'), wire: PA('M4 3v18M20 3v18M4 8h16M4 15h16') + FI('M8 8l2-4 2 4zM13 15l2-4 2 4z'),
  pass: CI(6, 15, 4.5) + PA('M10 7c4-4 8-3 10 1M21 3v6h-6') + CI(18, 17, 2), rooted: PA('M12 2v11M12 13c-1 5-5 4-9 8M12 13c1 5 5 4 9 8M12 13v9') + FI('M12 8c-5 0-7-2-7-6 5 0 7 2 7 6zM12 11c5 0 7-2 7-6-5 0-7 2-7 6z'),
  ward: '<circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2.3"/>' + FI('M12 17C8 14 6.500 12 6.500 9.800c0-3.200 4-3.800 5.500-1 1.500-2.800 5.500-2.200 5.500 1C17.500 12 16 14 12 17z'), gates: FI('M2 22V9a3 3 0 0 1 6 0v13zM9 22V6a3 3 0 0 1 6 0v16zM16 22V9a3 3 0 0 1 6 0v13z'),
  drum: PA('M4 11c0-3 16-3 16 0v7c0 4-16 4-16 0zM4 11c0 3 16 3 16 0') + PA('M8 7L4 2M16 7l4-5'), pal: CI(5, 17, 3.5) + CI(19, 17, 3.5) + PA('M5 10c3-7 11-7 14 0M19 4v6h-6'),
  orb: CI(12, 6, 4.5) + PA('M2 21l5-7 5 7 5-7 5 7'), fwork: FI('M12 1l2.500 5.500L20 3l-1.500 6L23 12l-4.500 3L20 21l-5.500-3.500L12 23l-2.500-5.500L4 21l1.500-6L1 12l4.500-3L4 3l5.500 3.500zM12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z'),
  frog: FI('M7 4a3.500 3.500 0 0 1 3.400 3h3.200A3.500 3.500 0 1 1 19.500 9.500C21 11 22 13 22 15c0 4-4 6-10 6S2 19 2 15c0-2 1-4 2.500-5.500A3.500 3.500 0 0 1 7 4zM7 14.500c2 3 8 3 10 0v2c-2 2.500-8 2.500-10 0z'), revw: PA('M3 8h15M13 3l5 5-5 5') + PA('M21 16H6M11 11.500L6 16l5 5'),
  heavy: CI(7, 17, 5) + PA('M11 13l2.500-2.500') + '<circle cx="17" cy="7" r="4.6" fill="none" stroke="currentColor" stroke-width="2.6"/>' + PA('M3 8v3M8 6v3'), icetag: PA('M12 2v13M6 5l12 7M18 5L6 12') + FI('M2 22l3-7 3 4 4-6 4 6 3-4 3 7z'),
  backst: FI('M20 2l2 2-10 11-3-3zM8 12l4 4-2 2-1.500-1.500L5 20l-2-2 3.500-3.500L5 13z') + PA('M14 20h7M18 16l3 4'), giant: CI(12, 5, 4) + FI('M4 10h16v7h-3v5h-4v-4h-2v4H7v-5H4z'),
  lens: '<circle cx="14.500" cy="8.500" r="6" fill="none" stroke="currentColor" stroke-width="2.6"/>' + PA('M10 13l-3 3.500M12 7.500a3 3 0 0 1 3-2.300') + FI('M2 22l2.200-6 3.800 3.800z'),
  recoil: PA('M13 4a8 8 0 0 1 8 8 8 8 0 0 1-8 8zM13 12h8M16.500 5.500v13') + PA('M10 12H2M6 8l-4 4 4 4'), fstar: PA('M2 22L13 11M2 17v5h5') + FI('M16 1l1.900 4.600 5 .4-3.800 3.200 1.200 4.800L16 11.400l-4.300 2.600 1.200-4.800L9.100 6l5-.4z'),
  pillar: FI('M2 22v-5h5v5zM8.500 22V11h6v11zM16 22V4h6v18z') + PA('M2 13l3-3M8 7l3.500-3.500M11.500 7V3.500H8') + PA('M1 22h22'),
  duel: '<circle cx="12" cy="12" r="10.300" fill="none" stroke="currentColor" stroke-width="2"/>' + PA('M7 17L17 7M7 7l10 10M6 13.500l4.500 4.500M18 13.500L13.500 18'), cage: '<circle cx="12" cy="12" r="10.300" fill="none" stroke="currentColor" stroke-width="2"/>' + CI(12, 12, 2.500) + PA('M12 3v4M9.800 5.500L12 7.500l2.200-2M12 21v-4M9.800 18.500l2.200-2 2.200 2M3 12h4M5.500 9.800l2 2.200-2 2.200M21 12h-4M18.500 9.800l-2 2.200 2 2.200'),
  mire: '<circle cx="12" cy="12" r="10.300" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="4 2.500"/>' + PA('M8 6h8M8 18h8M8.500 6c0 4 7 8 7 12M15.500 6c0 4-7 8-7 12'), bare: '<circle cx="12" cy="12" r="10.300" fill="none" stroke="currentColor" stroke-width="2"/>' + FI('M7 11V9a1.500 1.500 0 0 1 3 0 1.500 1.500 0 0 1 3 0 1.500 1.500 0 0 1 3 0 1.300 1.300 0 0 1 2 1v4c0 3-2 4.500-5 4.500S7 16.500 7 14z'),
  veil: FI('M2 20a10 11 0 0 1 20 0zM8.500 13.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM15.500 13.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z') + PA('M12 2v4M4 5l2.500 3M20 5l-2.500 3'),
  iorb: '<circle cx="15" cy="9" r="6.500" fill="none" stroke="currentColor" stroke-width="2.3"/>' + CI(15, 9, 2.500) + PA('M2 22c2-5 5-7 8-8M2 16v6h6'), cloud: FI('M7 13a4.500 4.500 0 0 1-.5-9A6 6 0 0 1 18 5a4 4 0 0 1 0 8z') + PA('M7 16l-1.500 5M12.500 16L11 21M18 16l-1.500 5'),
  ball: FI('M12 1a6.500 7.500 0 0 1 2 14.600l1 2.400H9l1-2.400A6.500 7.500 0 0 1 12 1z') + PA('M12 18c-3 2 3 3 0 5M2 6l2 1M2 12l2-.500M22 6l-2 1M22 12l-2-.500'), black: PA('M2 22L15 9M2 17v5h5') + FI('M16 1a6 6 0 0 1 4 10.500V14h-8v-2.500A6 6 0 0 1 16 1zM13.800 5.500a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600zM18.200 5.500a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600z')
});
}
Object.assign(SKICON, {   // 크리티컬 (시안 127). aCr은 영웅 스탯
  edge: '<path d="M20.500 2.500l-1.200 6L10 17.800 6.200 14l9.300-9.300z" fill="currentColor"/><path d="M4.500 12.500l7 7M7 17l-3.500 3.500" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.500 2l.9 2.600L8 5.500l-2.600.9L4.500 9l-.9-2.600L1 5.500l2.600-.9zM20 14l.7 2.300L23 17l-2.300.7L20 20l-.7-2.300L17 17l2.300-.7z" fill="currentColor"/>',
  vital: '<path d="M12 1.500v5M12 17.500v5M1.500 12h5M17.500 12h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 4.800a7.200 7.200 0 1 1 0 14.400 7.200 7.200 0 0 1 0-14.400z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 8.200l3.200 3.800-3.200 3.800L8.800 12z" fill="currentColor"/>',
  zeal: '<path d="M9 3.500L20.500 9 9 14.500l2-5.500z" fill="currentColor"/><path d="M2 7h4.500M1.500 11h4M11.500 20.500l3-3 3 3M11.500 16.800l3-3 3 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  pEye: '<path d="M1.500 12S5.500 5 12 5s10.500 7 10.500 7-4 7-10.500 7S1.500 12 1.500 12z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z" fill="currentColor"/>',
  pBlood: '<path d="M10 2c4.800 6 7.500 9.200 7.500 12.700a7.500 7.500 0 0 1-15 0C2.500 11.200 5.200 8 10 2z" fill="currentColor"/><path d="M20 3v6M17 6h6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  pBig: '<path d="M12 .8l2.600 5.500L20 3.500l-1.500 6 5 2.500-5 2.500 1.500 6-5.400-2.800L12 23.200l-2.600-5.500L4 20.500l1.500-6-5-2.500 5-2.500L4 3.500l5.400 2.800zM10.800 7l.5 6.500h1.400l.5-6.500zM12 14.800a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600z" fill="currentColor" fill-rule="evenodd"/>',
  aCr: '<path d="M12 1l2.300 6.200L20.500 5l-3 5.700 5.500 3.300-6.400 1 .6 6.500L12 17.300 6.800 21.500l.6-6.500L1 14l5.500-3.300-3-5.700 6.200 2.200z" fill="currentColor"/>'
});
const icon = id => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (SKICON[bid(id)] || SKICON.aThorn) + '</svg>';
const sym = n => '<svg aria-hidden="true"><use href="#i-' + n + '"/></svg>';

// ---- 로비 ----
// room·bot: openPick에 넘기는 시작 종류. off = 아직 못 하는 맵
const LB_MODES = [
  { id: 'lane', n: '라인전', img: 'lane', bg: 'bg-lane', room: 'host', bot: 'bot' },
  { id: 'arena', n: '아레나', img: 'arena', bg: 'bg', room: 'hostA', bot: 'botA' },
  { id: 'wave', n: '웨이브', img: 'wave', bg: 'bg-wave', room: 'hostW', bot: 'wave', alone: 1 },   // alone: 봇 연습 대신 혼자 하기
  { id: 'boss', n: '보스전', img: 'fire', bg: 'bg-fire', room: 'hostB', bot: 'boss' },
  // 보스전 단계와 아레나 맵은 방 만들기·봇 연습을 누르면 고른다 (stage.js). off: 1을 넣으면 '준비 중'으로 잠긴다
];
// face: 동그란 얼굴 그림을 자르는 자리 [왼쪽 %, 위 %, 높이 %]
const LB_HERO = {
  star: { who: '세라', face: [-42, -42, 230], story: '별 관측탑의 막내 제자. 사라진 스승을 찾아 조각이 모이는 곳으로 떠난다.' },
  lion: { who: '갈리온', face: [-46, -6, 215], story: '부하를 지키려 명령을 어긴 기사. 전쟁 대신 결투로 끝나는 세상을 지킨다.' },
  hunter: { who: '키트', face: [-54, -45, 270], story: '협곡에서 조각을 주워 팔던 아이. 숲 야영지 동생들을 위해 용병이 되었다.' },
  nea: { who: '네아', face: [-34, -2, 215], story: '투기장 뒷골목에서 자란 암살자. 원형장 결계가 막을 지우는 틈을 노려 치고 빠진다.' },
  tor: { who: '브로크', face: [-26, -4, 200], story: '솔렌의 성문지기. 방어 조각만 모아 온 괴짜이고, 갈리온의 옛 동료다.' },
  ori: { who: '오린', face: [-35, -30, 230], story: '모르반의 묘지기. 피리로 꼬마 혼을 깨운다. 무서워 보이지만 겁이 많다.' },
};
const heroImg = id => 'img/' + id + '.webp', heroTitle = id => window.HERO_INFO ? HERO_INFO(id).n : '';
const Lobby = { m: 1, sheet: '', code: '', noGame: false, noNet: false };
try { const k = LB_MODES.findIndex(x => x.id === localStorage.getItem('sfa-mode') && !x.off); if (k >= 0) Lobby.m = k; } catch (er) {}
const wrapIdx = (k, n) => (k % n + n) % n;
function lobbyOff(kind) { if (kind === 'all') Lobby.noGame = true; Lobby.noNet = true; drawLobby(); }
function setMode(k) {
  Lobby.m = wrapIdx(k, LB_MODES.length);
  const M = LB_MODES[Lobby.m];
  if (!M.off) try { localStorage.setItem('sfa-mode', M.id); } catch (er) {}
  drawLobby();
}
function setHero(k) {
  Game.myHero = HEROS[wrapIdx(k, HEROS.length)];
  try { localStorage.setItem('sfa-hero', Game.myHero); } catch (er) {}
  drawLobby();
}
// 옆으로 밀어서 넘기기. 밀었으면 바로 뒤에 오는 누르기는 무시한다
function bindSwipe(el, go) {
  let x0 = null, id = -1, skip = 0;
  el.addEventListener('pointerdown', e => { if (e.button) return; x0 = e.clientX; id = e.pointerId; });
  addEventListener('pointerup', e => {
    if (x0 === null || e.pointerId !== id) return;
    const d = e.clientX - x0; x0 = null;
    if (Math.abs(d) > 40) { skip = performance.now(); go(d < 0 ? 1 : -1); }
  });
  addEventListener('pointercancel', e => { if (e.pointerId === id) x0 = null; });
  el.addEventListener('click', e => { if (performance.now() - skip < 80) { e.stopPropagation(); e.preventDefault(); } }, true);
}
(() => {
  LB_MODES.forEach((M, k) => {
    $('lbBg').append(document.createElement('i'));
    const b = document.createElement('button');
    b.className = 'lb-map'; b.style.backgroundImage = 'url(img/' + M.img + '.jpg)';
    b.innerHTML = (M.off ? '<i class="lb-lock">' + sym('lock') + '준비 중</i>' : '') + '<span>' + sym(M.id) + M.n + '</span>';
    b.onclick = () => setMode(k); $('lbMaps').append(b);
    $('lbDots').append(document.createElement('i'));
  });
  HEROS.forEach((id, k) => {
    const b = document.createElement('button'), im = new Image(), f = LB_HERO[id].face;
    im.src = heroImg(id); im.alt = ''; im.draggable = false; im.style.cssText = 'left:' + f[0] + '%;top:' + f[1] + '%;height:' + f[2] + '%';
    b.setAttribute('aria-label', heroTitle(id)); b.append(im); b.onclick = () => setHero(k); $('lbFaces').append(b);
  });
  const hero = d => setHero(HEROS.indexOf(Game.myHero) + d), map = d => setMode(Lobby.m + d);
  $('lbHeroL').onclick = () => hero(-1); $('lbHeroR').onclick = () => hero(1);
  $('lbMapL').onclick = () => map(-1); $('lbMapR').onclick = () => map(1);
  bindSwipe($('lbStage'), hero); bindSwipe($('lbCar'), map);
  $('lbStory').onclick = () => openSheet('story'); $('lbJoin').onclick = () => { Lobby.code = ''; $('lobbyMsg').textContent = ''; openSheet('join'); };
  $('lbSnd').onclick = () => openSnd(true);
  $('lbRoom').onclick = () => { const M = LB_MODES[Lobby.m]; const m = { hostA: 'arena', hostB: 'boss', hostW: 'wave' }[M.room] || ''; if (!M.off) Stage.open(m, k => { mapSet(m, k); openSheet(''); startHost(null, m); }); };   // 방부터 만들고 스킬은 모두 모인 뒤에 함께 고른다 (시안 107)
  $('lbBot').onclick = () => { const M = LB_MODES[Lobby.m]; if (M.bot) { const m = M.id === 'lane' ? '' : M.id; Stage.open(m, k => { mapSet(m, k); openPick(M.bot); }); } };
  $('lbSheet').onclick = e => { if (e.target === $('lbSheet')) openSheet(''); };
})();
// 고른 맵의 그림을 뒷배경으로. 다 받은 뒤에 바꿔서 빈 화면이 안 보인다
const bgSrc = M => 'img/' + M.bg + '.jpg';
function drawBg(M) {
  const im = new Image();
  im.onload = () => { if (LB_MODES[Lobby.m] === M) [...$('lbBg').children].forEach((e, k) => { const on = k === Lobby.m; if (on) e.style.backgroundImage = 'url(' + bgSrc(M) + ')'; e.classList.toggle('on', on); }); };
  im.src = bgSrc(M);
}
setTimeout(() => LB_MODES.forEach(M => { new Image().src = bgSrc(M); }), 2500);   // 나머지 배경은 미리 받아 둔다
function drawLobby() {
  const M = LB_MODES[Lobby.m], n = LB_MODES.length, hero = Game.myHero;
  if (Lobby.bg !== M.bg) { Lobby.bg = M.bg; drawBg(M); }
  if (!$('lbHero').src.endsWith(heroImg(hero))) $('lbHero').src = heroImg(hero);
  $('lbHero').alt = $('lbName').textContent = heroTitle(hero);
  [...$('lbFaces').children].forEach((b, k) => { const on = HEROS[k] === hero; b.setAttribute('aria-pressed', String(on)); if (on) $('lbFaces').scrollLeft = b.offsetLeft - $('lbFaces').clientWidth / 2 + 25; });
  [...$('lbMaps').children].forEach((b, k) => {
    let d = k - Lobby.m; if (d > n / 2) d -= n; if (d < -n / 2) d += n;
    b.style.setProperty('--d', d); b.style.opacity = Math.abs(d) > 1 ? 0 : d ? .62 : 1; b.style.zIndex = d ? 1 : 2; b.inert = Math.abs(d) > 1;
    b.setAttribute('aria-pressed', String(!d));
  });
  if (window.Past81) Past81.lobby();   // 보스전 칸의 별 (시안 98)
  [...$('lbDots').children].forEach((e, k) => e.classList.toggle('on', k === Lobby.m));
  const room = $('lbRoom');
  room.innerHTML = M.off ? sym('lock') + '준비 중' : M.solo ? sym(M.id) + '시작' : sym('two') + '방 만들기';
  room.disabled = !!M.off || Lobby.noGame || (!M.solo && Lobby.noNet);
  $('lbBot').lastChild.textContent = M.alone ? '혼자 하기' : '봇 연습';
  $('lbBot').disabled = !M.bot || Lobby.noGame; $('lbJoin').disabled = Lobby.noNet;
  $('lbSnd').firstElementChild.innerHTML = sym('gear'); $('lbSnd').setAttribute('aria-label', '설정');
}
// 펼침 창: 이야기 · 방 번호 넣기
function openSheet(kind) {
  Lobby.sheet = kind; const box = $('lbSheet'); box.hidden = !kind; box.innerHTML = '';
  if (!kind) return;
  const p = document.createElement('div'); p.className = 'lb-sheet'; box.append(p);
  const head = (ic, t) => { p.innerHTML = '<h3>' + sym(ic) + t + '</h3><button class="lb-x" aria-label="닫기">✕</button>'; p.querySelector('.lb-x').onclick = () => openSheet(''); };
  if (kind === 'story') {
    const h = LB_HERO[Game.myHero]; head('book', h.who + ' 이야기'); setTimeout(() => { const b = document.createElement('button'); b.className = 'end-o'; b.innerHTML = '결말 책 <b>' + Ending.cnt() + '</b>'; b.onclick = () => openSheet('ends'); p.append(b); });   // 웨이브에서 본 결말 (ending.js)
    p.insertAdjacentHTML('beforeend', '<div class="lb-pic"><img src="' + heroImg(Game.myHero) + '" alt=""></div><p>' + h.story + '</p>' + '<p class="lb-tr"><b>패시브</b>' + heroPsTxt(Game.myHero) + '</p>' + (st => '<p class="lb-tr"><b>기본 공격</b>회피 ' + Math.round((st.ev || 0) * 100) + '% · 크리티컬 ' + Math.round((st.cr || 0) * 100) + '% (' + CFG.hero.crK + '배)</p>')(CFG.hero.st[HERO_CLS[Game.myHero]] || {}));
  } else if (kind === 'ends') { head('book', '결말 책 ' + Ending.cnt()); Ending.book(p);
  } else if (kind.startsWith('end:')) { const k = kind.slice(4); head('book', Ending.SC[k].n); Ending.page(p, k);
  } else if (kind === 'name') { head('two', '이름 바꾸기'); nameSheet(p);
  } else {
    head('door', '친구 방 번호');
    p.insertAdjacentHTML('beforeend', '<div class="lb-code" aria-live="polite">' + '<b></b>'.repeat(4) + '</div><div class="lb-keys"></div>');
    for (const k of [1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '입장']) {
      const b = document.createElement('button'); b.textContent = k; if (k === '입장') b.className = 'ok'; if (k === '⌫') b.setAttribute('aria-label', '지우기');
      b.onclick = () => codeKey(k === '⌫' ? 'Backspace' : k === '입장' ? 'Enter' : String(k)); p.querySelector('.lb-keys').append(b);
    }
    drawCode();
  }
}
function drawCode() {
  [...document.querySelectorAll('.lb-code b')].forEach((e, k) => { e.textContent = Lobby.code[k] || ''; });
  const ok = document.querySelector('.lb-keys .ok'); if (ok) ok.disabled = Lobby.code.length < 4;
}
function codeKey(k) {
  if (/^\d$/.test(k)) { Lobby.code = Lobby.code.length < 4 ? Lobby.code + k : k; } else if (k === 'Backspace') Lobby.code = Lobby.code.slice(0, -1); else if (k === 'Enter') { if (Lobby.code.length === 4) startJoin(Lobby.code); return; } else return;
  $('lobbyMsg').textContent = ''; drawCode();
}
addEventListener('keydown', e => {
  if ($('lobby').hidden || !Lobby.sheet) return;
  if (e.key === 'Escape') openSheet('');
  else if (Lobby.sheet === 'join' && /^(\d|Backspace|Enter)$/.test(e.key)) { e.preventDefault(); codeKey(e.key); }
});

// ---- 로비: 스킬 고르기. 아레나 8개, 웨이브·보스 6개, 라인전 시작 2개를 따로 기억한다 (묶음 3개씩, 기기에 저장) ----
// 아레나 라운드 사이의 스킬 바꾸기 판(mode 'swap', 시안 40)도 같은 책을 쓴다: sw = 고르는 중인 8칸, used = 이미 써서 잠긴 스킬
const Pick = { books: { '': { 2: [[], [], []], 6: [[], [], []], 8: [[], [], []] }, '-far': { 2: [[], [], []], 6: [[], [], []], 8: [[], [], []] } }, get all() { return this.books[bookOf()]; }, n: 6, cur: 0, sw: [], used: [], get key() { return pickBoss() ? 'b' : this.n; }, get loads() { return this.all[this.key] = this.all[this.key] || [[], [], []].map(() => Array(this.n).fill(null)); }, get sel() { return this.mode === 'swap' ? this.sw : this.loads[this.cur]; } };
const NMODE = { 2: '', 6: 'wave', 8: 'arena', b: 'boss' };   // 묶음 이름(크기, b는 보스전 6개) → 그 묶음을 쓰는 모드
const pickMode = () => Pick.n === 6 ? pickBoss() ? 'boss' : 'wave' : NMODE[Pick.n];
// 고르는 영웅의 직업, 그 영웅이 쓰는 책. 근접 영웅과 먼 거리 영웅은 묶음을 따로 기억한다 (잘 맞는 스킬이 달라서)
const pickCls = () => HERO_CLS[/^join[BW]$/.test(Pick.mode) && Game.coHero || Game.myHero], bookOf = () => isNear(pickCls()) ? '' : '-far';
const cleanLoads = (L, n, cls) => L.map(a => {
  const seen = new Set(), ok = (Array.isArray(a) ? a : []).map(id => myOk(id, NMODE[n], 0) ? seen.has('my') ? null : (seen.add('my'), id) : SK2.includes(id) && okIn(id, NMODE[n], cls) && !seen.has(id) ? (seen.add(id), id) : null);
  return sortLoad(ok, n === 'b' ? 6 : n);
});
// 누르는 스킬은 앞 6칸, 오라는 아레나의 맨 위 두 칸(7·8번째)에만 들어간다. 예전에 저장한 묶음도 여기서 맞춘다
const slotFor = (id, k) => isAura(id) === k >= PRESS_N;
function sortLoad(a, n) {
  const out = Array(n).fill(null), rest = [];
  a.forEach((id, k) => { if (!id) return; if (k < n && slotFor(id, k)) out[k] = id; else rest.push(id); });
  for (const id of rest) { const k = out.findIndex((x, j) => !x && slotFor(id, j)); if (k >= 0) out[k] = id; }
  return out;
}
try {
  const get = k => { const L = JSON.parse(localStorage.getItem(k) || 'null'); return Array.isArray(L) && L.length === 3 ? L : null; };
  for (const [bk, cls] of [['', 'war'], ['-far', 'arch']]) {   // 먼 거리 영웅의 책은 처음에 예전 묶음에서 근접 스킬만 빼고 가져온다
    const B = Pick.books[bk], old = k => get(k + bk) || get(k), L8 = old('sfa-loads'), L6 = old('sfa-loads6') || L8;   // 처음에는 예전 8개 묶음의 앞 6개를 가져온다
    if (L8) B[8] = cleanLoads(L8, 8, cls);
    if (L6) B[6] = cleanLoads(L6, 6, cls); const LB = old('sfa-loadsb') || L6; if (LB) B.b = cleanLoads(LB, 'b', cls);   // 보스전 묶음: 처음에는 웨이브와 같이 쓰던 것을 가져온다
    const L2 = old('sfa-loads2') || (L6 && B[6].map(a => a.filter(Boolean).slice(0, 2))); if (L2) B[2] = cleanLoads(L2, 2, cls);   // 라인전 시작 2개: 처음에는 6개 묶음의 앞 2개
  }
  Pick.cur = Math.min(2, Math.max(0, +localStorage.getItem('sfa-loadi') || 0));
} catch (er) {}
for (const bk of ['', '-far']) for (const n of [2, 6, 8]) if (!Pick.books[bk][n].some(a => a.some(Boolean))) Pick.books[bk][n][0] = (bk ? ['mbolt', 'arrows', 'strike', 'split', 'tele', 'barrier', 'aPow', 'aHp'] : n === 2 ? ['smash', 'mbolt'] : ['smash', 'whirl', 'mbolt', 'strike', 'tele', 'barrier', 'aPow', 'aHp']).slice(0, n);
function savePick() {
  if (Pick.mode === 'swap') return stDo(['load', Pick.sw]); if (Game.ph) pickSay();   // 바꾸기 판: 고를 때마다 방장에게 알린다 (시간이 끝나면 여기까지 고른 것으로)
  try { const bk = bookOf(); localStorage.setItem('sfa-loads2' + bk, JSON.stringify(Pick.all[2])); localStorage.setItem('sfa-loads' + bk, JSON.stringify(Pick.all[8])); localStorage.setItem('sfa-loads6' + bk, JSON.stringify(Pick.all[6])); if (Pick.all.b) localStorage.setItem('sfa-loadsb' + bk, JSON.stringify(Pick.all.b)); localStorage.setItem('sfa-loadi', String(Pick.cur)); } catch (er) {}
}

// 내가 만드는 스킬 (my.js): 비운 칸의 스킬은 저장해 둔 묶음에서도 뺀다
function dropMy() {
  for (const bk of ['', '-far']) for (const [n, key] of [[8, 'sfa-loads'], ['b', 'sfa-loadsb']]) { const L = Pick.books[bk][n]; if (!L) continue; L.forEach(a => a.forEach((id, k) => { if (MY_ID.includes(id) && !isMy(id)) a[k] = null; })); try { localStorage.setItem(key + bk, JSON.stringify(L)); } catch (er) {} }
}
const myAll = () => [0, 1, 2].map(i => MY_ID[(Pick.mode === 'swap' ? Game.me * 3 : 0) + i]).filter(isMy), myList = () => myMd(pickMode()) ? myAll() : [];   // 저장한 내 스킬과, 그중 이 모드에서 담을 수 있는 것. 싸우는 중의 손님은 뒤 세 번호
function openPick(mode) {
  Load.want(/A$/.test(mode) ? 'arena' : /B$/.test(mode) || mode === 'boss' ? 'boss' : /W$/.test(mode) || mode === 'wave' ? 'wave' : '', [Game.myHero]);   // 스킬을 고르는 동안 이 모드에 필요한 것을 미리 받는다 (load.js)
  Pick.mode = mode; Pick.n = loadN(/A$/.test(mode) ? 'arena' : /B$/.test(mode) ? 'boss' : /W$/.test(mode) ? 'wave' : mode === 'wave' || mode === 'boss' ? mode : ''); Pick.detail = null; Pick.more = false;
  openSheet(''); $('lobbyMsg').textContent = '';
  $('lobby').hidden = true; $('pickRoom').hidden = false; drawPick();
}
// ---- 스킬 책 ----
const NOKEY = !matchMedia('(any-hover:hover) and (any-pointer:fine)').matches;   // 폰에서는 글쇠를 안 보인다
const PKTABS = [['atk', '공격', 'smash'], ['def', '방어', 'aDef'], ['sum', '소환', 'skel'], ['uti', '유틸', 'sprint'], ['pas', '오라', 'aThorn'], ['my', '융합', 'my']];   // 융합 탭(2026-12-28 사용자, 미리 만든 융합 스킬): 아레나와 보스전에서 담는다. 라인전과 웨이브는 싸우면서 합친다(fuse.js)
const tabOf = id => isMy(id) ? 'my' : SKILL_CARDS[id].tab, PEN = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 21l1-5L14.500 5.500l4 4L8 20z"/><path d="M19 1l1 2.500L22.500 4.500 20 5.500 19 8l-1-2.500L15.500 4.500 18 3.500z"/></svg>';
$('bReset').onclick = () => { Pick.sel.fill(null); Pick.detail = null; savePick(); drawPick(); };   // 한 번 누르면 모두 빠진다 (2026-12-28 사용자)
$('bRandom').onclick = () => {
  const sel = Pick.sel, pool = shuffle(poolOf(pickMode(), pickCls()).filter(id => !sel.includes(id) && !isUsed(id)));
  if (pickBoss() && !loadOk(sel, 'boss')) { const k = sel.indexOf(null), j = pool.findIndex(isMove); if (k >= 0 && j >= 0) [sel[k]] = pool.splice(j, 1); }   // 보스전: 이동 스킬부터 하나
  for (let k = 0; k < Pick.n; k++) if (!sel[k]) { const j = pool.findIndex(id => slotFor(id, k)); if (j >= 0) [sel[k]] = pool.splice(j, 1); }
  savePick(); drawPick();
};
const BASIC = ['edge', 'vital', 'zeal', 'drum', 'roll', 'backst', 'guard', 'sprint', 'barrier'], BASIC_AU = ['aAtk', 'pEye', 'pBlood', 'aLeech', 'aPow', 'aSpd', 'aDef'];   // 앞에서부터 담는다. 그 모드에 없는 스킬은 건너뛴다
$('bBasic').onclick = () => {
  const sel = Pick.sel, P0 = poolOf(pickMode(), pickCls()), L = BASIC.concat(BASIC_AU).filter(id => P0.includes(id) && !sel.includes(id) && !isUsed(id)); if (pickBoss() && !sel.some(id => id && isMove(id))) L.sort((a, b) => isMove(b) - isMove(a));
  for (let k = 0; k < Pick.n; k++) if (!sel[k]) { const j = L.findIndex(id => slotFor(id, k)); if (j >= 0) [sel[k]] = L.splice(j, 1); } savePick(); drawPick();
};
const pickBoss = () => /^(boss|hostB|joinB)$/.test(Pick.mode);
const isUsed = id => Pick.mode === 'swap' && Pick.used.some(u => u === id || myTwin(u, id));
function pickSel(id) {
  if (isUsed(id)) return;
  const sel = Pick.sel, i = sel.indexOf(id);
  const my = isMy(id) ? sel.findIndex(isMy) : -1;   // 내가 만든 스킬은 한 번에 하나: 다른 것을 누르면 그 자리에서 바뀐다
  if (i >= 0) sel[i] = null; else if (my >= 0) sel[my] = id; else { const k = sel.findIndex((x, j) => !x && slotFor(id, j)); if (k >= 0) sel[k] = id; }   // 빼면 그 자리만 비고, 담으면 첫 빈칸에
  Pick.detail = id; savePick(); drawPick();
}
// 내 스킬 자리: 끌어서 다른 칸에 놓으면 서로 바꾼다. 살짝 누르면(끌지 않으면) 뺀다
function bindPadDrag(b, k, id) {
  let sx = 0, sy = 0, drag = false, to = -1, down = false;
  const cells = () => [...$('pkPad').children].slice(0, Pick.n);
  const mark = n => { to = n; cells().forEach((c, j) => c.classList.toggle('drop', j === n && n !== k)); };
  const end = () => { down = drag = false; b.classList.remove('drag'); b.style.translate = ''; mark(-1); };
  b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); down = true; drag = false; sx = e.clientX; sy = e.clientY; b.setPointerCapture(e.pointerId); });
  b.addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!drag && Math.hypot(dx, dy) < 9) return;
    drag = true; b.classList.add('drag'); b.style.translate = dx + 'px ' + dy + 'px';
    let best = -1, bd = 44;   // 손가락에서 가장 가까운 칸 (44px 안)
    cells().forEach((c, j) => {
      if (j === k || !slotFor(id, j) || j < PRESS_N && (!Pick.sel[j] || aimed(Pick.sel[j]) !== aimed(id))) return;   // 자리는 종류가 정한다: 같은 종류끼리만 바꾼다
      const r = c.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY);
      if (d < bd) { bd = d; best = j; }
    });
    mark(best);
  });
  b.addEventListener('pointerup', () => {
    if (!down) return;
    const was = drag, t = to; end();
    if (!was) return pickSel(id);
    if (t < 0) return;
    const sel = Pick.sel; [sel[k], sel[t]] = [sel[t], sel[k]];
    Pick.detail = id; savePick(); drawPick();
  });
  b.addEventListener('pointercancel', end);
  b.addEventListener('click', e => { if (e.detail === 0) pickSel(id); });   // 키보드로 누를 때
}

// 책 아래쪽 설명. 누르면 자세한 설명이 펼쳐진다
function drawPickDetail() {
  const box = $('pkDetail'), id = Pick.detail; box.innerHTML = '';
  box.classList.toggle('more', !!Pick.more && !!id); box.disabled = !id;
  if (!id) { box.innerHTML = '<p>' + (pickBoss() && !loadOk(Pick.sel, 'boss') ? '보스전에는 "이동" 스킬이 하나 꼭 필요해요.' + (Pick.sel.includes(null) ? ICEB ? ' 미끄러운 얼음에서 빠져나올 때 써요.' : ' 보라색 공격은 이동 스킬로만 넘겨요.' : ' 동그란 버튼을 하나 눌러 빼고 넣어 주세요.') : Pick.mode === 'swap' ? '오른쪽 동그란 버튼을 눌러 빼고, 새 스킬을 눌러 넣어요. 쓴 스킬은 이번 경기에서 다시 못 써요.' : /^join[BW]$/.test(Pick.mode) && Game.coHero ? '친구가 ' + heroTitle(Game.myHero) + (Game.myHero === 'hunter' ? '을' : '를') + ' 골랐어요. 이번 판에는 ' + heroTitle(Game.coHero) + ' 모습으로 함께 싸워요.' : '스킬을 누르면 담아요. 끄는 스킬은 왼쪽부터, 바로 나가는 스킬은 오른쪽부터 놓여요.') + '</p>'; return; }
  const D = SK[id], base = id === 'dispel' || id === 'anti';
  const act = id === 'dispel' ? '앞으로 쏘아 상대의 안티·보호막·강화를 벗긴다' : id === 'anti' ? D.t + '초 동안 스킬과 상태 이상을 막는다' : SKILL_CARDS[id].act + (isGnd(id) ? ' (땅 스킬: 하늘 몬스터에게는 안 맞음)' : '');
  box.innerHTML = '<span class="bk-ic bk-' + (base ? 'fix' : tabOf(id)) + '"' + MySk.css(id) + '>' + icon(id) + MySk.badge(id) + '</span><span class="bk-tx"><b></b>' +
    (D.cat === 'aura' ? '<i class="bk-st">' + (D.psv ? '패시브' : '오라') + '</i>' : '<i class="bk-st">' + sym('drop') + (D.kind === 'beam' ? '초당 ' + NM(D.mps) : NM(D.mana)) + '</i><i class="bk-st cd">' + sym('clk') + D.cd + '초' + (!CLS_ONLY ? '' : SKILL_CARDS[id].melee ? ' · 근접 영웅만' : SKILL_CARDS[id].far ? ' · 먼 거리 영웅만' : '') + '</i>') + '<span class="bk-act"></span></span>';
  box.querySelector('b').textContent = skName(id, HERO_CLS[Game.myHero], Game.myHero);
  box.querySelector('.bk-act').textContent = Pick.more ? act + '. ' + D.desc + (D.d ? ' · 피해 ' + NH(D.d) + (D.cnt > 1 ? '×' + D.cnt : '') : '') : act;
  box.setAttribute('aria-expanded', String(!!Pick.more));
}
$('pkDetail').onclick = () => { if (Pick.detail) { Pick.more = !Pick.more; drawPickDetail(); } };
function drawPick() {
  const sel = Pick.sel, swap = Pick.mode === 'swap', box = $('loads'), arena = Pick.n > PRESS_N, solo = /^(wave|hostW|joinW)$/.test(Pick.mode); box.innerHTML = '';
  const M = LB_MODES.find(x => x.id === (arena ? 'arena' : solo ? 'wave' : pickBoss() ? 'boss' : 'lane')), at = Stage.now(M.id);
  $('pickRoom').classList.toggle('swap', swap); $('pickRoom').classList.toggle('few', Pick.n < PRESS_N); $('pkTip').hidden = Pick.n >= PRESS_N; $('bBack').hidden = swap;   // few = 라인전: 처음에는 2개만 고른다
  const tog = !!Game.ph && !swap; if (tog) $('pkTip').hidden = true; $('pickRoom').classList.toggle('few', Pick.n < PRESS_N && !tog); $('pickRoom').classList.toggle('mt', tog);   // 함께 고르기: 안내 자리에 친구들 줄이 온다 (friend.js의 mateRow)
  $('pkMode').innerHTML = swap ? Game.s.rd + '라운드 스킬' : sym(M.id) + (at ? at.n : M.n); $('pkHero').src = heroImg(/^join[BW]$/.test(Pick.mode) && Game.coHero || Game.myHero);
  $('pkClk').hidden = !swap; if (!swap) Pick.loads.forEach((a, k) => {
    const b = document.createElement('button'); b.textContent = k + 1; b.setAttribute('aria-label', '묶음 ' + (k + 1) + ', ' + a.filter(Boolean).length + '개');
    b.setAttribute('aria-pressed', String(k === Pick.cur));
    b.onclick = () => { Pick.cur = k; Pick.detail = null; savePick(); drawPick(); }; box.append(b);
  });
  const tabs = PKTABS.filter(([k]) => k !== 'pas' || arena), full = [0, 1].map(a => !sel.some((x, k) => !x && (k >= PRESS_N) === !!a));
  const cur = tabs.some(([k]) => k === Pick.tab) ? Pick.tab : 'atk', remaining = sel.filter(id => !id).length;
  const tb = $('pkTabs'); tb.innerHTML = ''; tb.classList.toggle('six', arena);
  for (const [k, n, ic] of tabs) {
    const got = sel.filter(id => id && tabOf(id) === k).length, b = document.createElement('button');
    b.className = 'bk-' + k; b.setAttribute('aria-pressed', String(k === cur));
    b.innerHTML = (k === 'my' ? PEN : icon(ic)) + n + (got ? '<i>' + got + '</i>' : '');
    b.onclick = () => { Pick.tab = k; drawPick(); $('skgrid').scrollTop = 0; }; tb.append(b);
  }
  const cell = PadE.plan(sel), free = PadE.spare(cell, PRESS_N - cell.filter(Boolean).length), keyOf = k => k < PRESS_N ? cell[k] && !NOKEY ? cell[k].q : '✓' : '✓';   // 싸움 화면과 같은 배치 (pad.js)
  const g = $('skgrid'), scroll = g.scrollTop; g.innerHTML = '';
  if (cur === 'my') {   // 내가 만든 스킬: 로비의 내 스킬과 같은 세 칸. 누르면 담기고, 만들고 고치는 것도 여기서 연다
    const n = myAll().length, h = document.createElement('div'); h.className = 'bk-kind'; h.textContent = !myMd(pickMode()) ? '이 모드는 싸우면서 3레벨 스킬 둘을 합쳐요. 여기서 만든 것은 아레나와 보스전에서 써요' : swap && !n ? '만들어 온 스킬이 없어요' : '한 경기에 하나만 담아요'; g.append(h);
    if (!swap) { const b = document.createElement('button'); b.className = 'bk-ln mk'; b.innerHTML = '<span class="bk-ic">' + (n < 3 ? '+' : PEN) + '</span><span><b>' + (n < 3 ? '스킬 만들기' : '고치기') + '</b><small>' + n + ' / 3</small></span>'; b.onclick = () => MySk.open(Pick.mode); g.append(b); }
  }
  // 끌어 쓰는 스킬은 위, 누르면 바로 나가는 스킬은 아래 (시안 108 다)
  const inTab = cur === 'my' ? myAll() : poolOf(pickMode(), pickCls()).filter(id => tabOf(id) === cur); let kind = null;
  for (const id of [...inTab.filter(aimed), ...inTab.filter(id => !aimed(id))]) {
    if (cur !== 'pas' && cur !== 'my' && kind !== aimed(id)) { kind = aimed(id); const h = document.createElement('div'); h.className = 'bk-kind'; h.innerHTML = kind ? '<i class="aimk"></i>끌어서 쓰는 스킬' : '누르면 바로 나가는 스킬'; g.append(h); }
    const D = SK[id], on = sel.includes(id), us = isUsed(id), no = cur === 'my' && !myMd(pickMode()), b = document.createElement('button');
    b.disabled = us || no; b.className = 'bk-ln' + (us || no ? ' used' : on ? ' on' : full[+isAura(id)] && !(isMy(id) && sel.some(isMy)) ? ' full' : ''); b.setAttribute('aria-pressed', String(on));
    b.innerHTML = '<span class="bk-ic bk-' + cur + (aimed(id) ? ' aimk' : '') + '"' + MySk.css(id) + '>' + icon(id) + MySk.badge(id) + '</span><span><b></b>' + (us ? '<small>사용함</small>' : no ? '<small>아레나·보스</small>' : D.cat === 'aura' ? D.psv ? '<small>패시브</small>' : '' : '<small>' + (pickBoss() && isMove(id) ? '이동 · ' : '마나 ') + NM(D.mana) + '</small>') + '</span>' + (on ? '<em>' + keyOf(sel.indexOf(id)) + '</em>' : '') + mateTag(id);
    b.querySelector('b').textContent = skName(id, HERO_CLS[Game.myHero], Game.myHero);
    b.onclick = () => pickSel(id); g.append(b);
  }
  g.scrollTop = scroll;
  drawPickDetail();
  const pd = $('pkPad'); pd.innerHTML = '';
  SLOTS.forEach((_, k) => {
    const base = k >= Pick.n ? BASE_SLOTS.indexOf(k) : -1, id = base >= 0 ? BASE_SK[base] : sel[k], aura = k >= PRESS_N && base < 0;
    const later = !id && k >= Pick.n && k < PRESS_N;   // 라인전: 싸우면서 카드로 채울 칸
    const b = document.createElement('button'), key = NOKEY || aura ? '' : k >= PRESS_N ? KEYS[k] : cell[k] ? cell[k].q : '', [x, y] = PadE.book(k >= PRESS_N ? k : cell[k] ? cell[k].c : free.shift());
    b.type = 'button'; b.className = 'sk ' + (later ? 'empty later' : id ? 'bk-' + (base >= 0 ? 'fix' : tabOf(id)) + (base < 0 && aimed(id) ? ' aimk' : '') : 'empty'); b.disabled = !id && !later;
    b.style.setProperty('--pad-x', x + 'px'); b.style.setProperty('--pad-y', y + 'px'); if (key) b.setAttribute('aria-keyshortcuts', key);
    b.innerHTML = (id ? icon(id) + MySk.badge(id) : later ? '' : '<span>+</span>') + (key ? '<em>' + key + '</em>' : '');
    b.setAttribute('aria-label', (key || (aura ? '오라' : '')) + ' ' + (id ? SK[id].n : aura ? '오라 빈칸' : later ? '지금은 못 골라요. 레벨업 카드로 채우는 칸' : '빈칸') + (base >= 0 ? ' 고정' : ''));
    if (base >= 0) b.onclick = () => { Pick.detail = id; drawPickDetail(); };
    else if (id) bindPadDrag(b, k, id);
    else if (later) b.onclick = () => { if (Game.ph) { const h = $('pkDetail'); h.classList.remove('more'); h.innerHTML = '<p>처음엔 스킬 2개만 골라요. 나머지는 레벨업 카드로 채워요.</p>'; return; } const t = $('pkTip'); t.classList.remove('hey'); void t.offsetWidth; t.classList.add('hey'); };   // 자물쇠 칸(img/lock.svg, 시안 53 나)을 누르면 안내가 톡 튄다
    pd.append(b);
  });
  $('bRandom').disabled = $('bBasic').disabled = !remaining; $('bReset').disabled = remaining === sel.length;
  const lock = swap && Game.s && Game.s.p[Game.me].rdy || !!Game.ph && !!Game.load; $('pickRoom').classList.toggle('lock', !!lock);
  const go = $('bGo'), host = /^host/.test(Pick.mode), join = /^join/.test(Pick.mode);
  go.innerHTML = remaining ? sel.length - remaining + ' / ' + sel.length : host ? '방 만들기' : sym(join ? 'door' : 'rt') + (join ? '입장' : '시작');
  if (!remaining && pickBoss() && !loadOk(sel, 'boss')) go.textContent = '이동 필요';   // 누르면 이동 스킬이 있는 쪽을 펼친다
  if (swap && !remaining) go.innerHTML = lock ? '기다리는 중' : '준비 끝';
  go.disabled = !!remaining || !!lock;
  if (Game.ph && !swap) { if (lock) go.innerHTML = '레디 취소'; else if (!remaining && !/필요/.test(go.textContent)) go.innerHTML = '레디'; go.classList.toggle('un', lock); if (lock) go.disabled = false; } else go.classList.remove('un');
  mateRow();
}
// ---- 아레나 라운드 사이: 스킬 모두 바꾸기 (시안 40 나). round.js가 s.gp === 3 동안 매 장면 부른다 ----
function swapFrame(s) {
  const p = s.p[Game.me];
  if (Pick.mode !== 'swap') {
    if (!p.nx) return;
    Object.assign(Pick, { mode: 'swap', n: LOAD_N, sw: p.nx.slice(), used: p.usd.slice(), detail: null, more: false, tab: 'atk', rdy: 0, sec: -1 });
    $('pickRoom').hidden = false; drawPick(); $('skgrid').scrollTop = 0;
  }
  if (Pick.rdy !== p.rdy) { Pick.rdy = p.rdy; drawPick(); Pick.sec = -1; }
  const sec = Math.max(0, Math.ceil(s.gt || 0)), c = $('pkClk');
  if (Pick.sec !== sec) { Pick.sec = sec; c.textContent = sec; c.classList.toggle('hot', sec <= 10); }
}
function swapClose() { if (Pick.mode !== 'swap') return; Pick.mode = ''; $('pickRoom').hidden = true; $('pickRoom').classList.remove('swap', 'lock'); $('bBack').hidden = false; }
$('bGo').onclick = () => {
  const sel = Pick.sel; if (sel.includes(null)) return;
  if (pickBoss() && !loadOk(sel, 'boss')) { Pick.tab = 'uti'; Pick.detail = null; drawPick(); $('skgrid').scrollTop = 0; return; }
  if (Pick.mode === 'swap') { stDo(['load', sel]); stDo(['go']); return; }
  if (Game.ph) return pickReady(sel.slice());
  $('pickRoom').hidden = true; const l = sel.slice(), m = Pick.mode || 'wave', host = /^host/;
  if (m === 'wave') startWave(l); else if (m === 'boss') startBoss(l); else if (m === 'bot' || m === 'botA') startBot(l, m === 'botA' ? 'arena' : ''); else if (host.test(m)) startHost(l, m === 'hostA' ? 'arena' : m === 'hostB' ? 'boss' : m === 'hostW' ? 'wave' : ''); else { $('lobby').hidden = false; joinLoad(l); }
};
$('bBack').onclick = () => { if (/^join/.test(Pick.mode)) return showLobby(); if (Game.ph) return roomBack(); $('pickRoom').hidden = true; $('lobby').hidden = false; drawLobby(); };
$('lobbyMsg').textContent = '';   // '불러오는 중…' 지우기
drawLobby();
