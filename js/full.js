// ---------- 폰 전체화면 (시안 100 가가, v82). 규칙과 통신은 모른다 ----------
// 안드로이드: 꽉 찬 화면이 기본이다. 어디든 처음 누르는 순간 저절로 꽉 차고, 풀렸으면 방 만들기·방 입장·봇 연습·스킬 연습·시작을 누를 때 다시 찬다 (브라우저가 누르기 전에는 못 하게 한다). 뒤로 밀어 풀리면 위쪽 ⛶ 단추로 다시 켠다. 설정에서 끄면 그 기기는 저절로 안 켠다 (sfa-full '0')
// 아이폰·아이패드: 사파리가 막아 두었거나(아이폰) 아래로 끌면 풀려서(아이패드) 홈 화면 아이콘(manifest.webmanifest)으로 열게 알려 준다. 안내는 한 번만 (sfa-full-tip)
// 카카오톡 같은 앱 안의 화면에서 전체화면이 안 되면 브라우저로 여는 방법을 한 번 알려 준다
const FullE = (() => {
  const de = document.documentElement, ua = navigator.userAgent, get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const IOS = /iPhone|iPod|iPad/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, KAKAO = /KAKAOTALK/i.test(ua), INAPP = KAKAO || /Instagram|FBAN|FBAV|Line\/|NAVER\(|; wv\)/.test(ua);
  const icon = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;   // 홈 화면 아이콘으로 열었다
  const req = de.requestFullscreen || de.webkitRequestFullscreen, can = !IOS && !!req && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const mode = !NOKEY || icon ? '' : can ? 'api' : INAPP ? 'app' : IOS ? 'ios' : '';   // PC와 아이콘으로 연 화면은 할 일이 없다
  const on = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  let auto = get('sfa-full') !== '0';
  function go() { if (mode !== 'api' || on()) return; try { const r = req.call(de, { navigationUI: 'hide' }); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
  function off() { const f = document.exitFullscreen || document.webkitExitFullscreen; if (on() && f) { const r = f.call(document); if (r && r.catch) r.catch(() => {}); } }
  let fresh = true;
  if (mode === 'api') document.addEventListener('click', e => { const t = e.target; if (!auto || !t.closest || t.closest('input,textarea')) return; if (fresh || t.closest('#lbRoom,#lbBot,#lbJoin,#lbTu,#bGo,#coRoom .go')) { fresh = false; go(); } }, true);

  // 위쪽 ⛶ 단추 (싸우는 중에 풀렸을 때)와 설정 창 단추
  const b = document.createElement('button'), st = document.createElement('button'); b.id = 'btnFull'; b.className = 'small'; b.type = 'button'; b.setAttribute('aria-label', '꽉 찬 화면');
  b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
  st.id = 'fsSet'; st.type = 'button'; $('btnSnd').before(b); $('sndBtns').append(st);
  function draw() { b.hidden = mode !== 'api' || on(); st.hidden = !mode; st.textContent = mode === 'api' ? on() ? '꽉 찬 화면 끄기' : '꽉 찬 화면 켜기' : '주소창 없이 하는 방법'; }
  b.onclick = go;
  st.onclick = () => { if (mode !== 'api') { openSnd(false); return how(); } auto = !on(); put('sfa-full', auto ? '1' : '0'); if (auto) go(); else off(); };
  for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { draw(); setTimeout(() => dispatchEvent(new Event('resize')), 350); });   // 늦게 바뀌는 폰도 있어 한 번 더 맞춘다

  // 방법 창
  const box = document.createElement('div'); box.id = 'fsHow'; box.className = 'lb-dim'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '주소창 없이 하는 방법'); document.body.append(box);
  const seen = () => { put('sfa-full-tip', '1'); if (tip) tip.remove(); };
  const first = () => { try { return performance.getEntriesByType('navigation')[0].name; } catch (e) { return location.href; } };   // 친구가 보낸 방 번호가 든 처음 주소
  function out() {   // 브라우저로 열기: 여기서 잡은 자리는 비우고 나간다
    const u = first(); if (!Game.s || Game.waiting) showLobby('');
    location.href = KAKAO && IOS ? 'kakaotalk://web/openExternal?url=' + encodeURIComponent(u) : 'intent://' + u.replace(/^https?:\/\//, '') + '#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end';
  }
  function how() {
    const app = mode === 'app', open = app && (!IOS || KAKAO); if (app) try { history.replaceState(null, '', first()); } catch (e) {}   // 메뉴로 열어도 친구 방으로 가게 방 번호를 되돌려 둔다
    box.innerHTML = '<div class="lb-sheet"><h3>' + (app ? '브라우저로 열어 주세요' : '주소창 없이 하는 방법') + '</h3>' + (app
      ? '<p>' + (KAKAO ? '카카오톡' : '이 앱') + ' 안에서는 주소창이 안 없어져요.</p><p class="s">' + (open ? '단추가 안 되면 ' : '') + '메뉴에서 "' + (IOS ? 'Safari로 열기' : '다른 브라우저로 열기') + '"를 눌러요.</p>'
      : '<ol><li>공유 단추 <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8.500 12 4.500l4 4M12 5v10M7 11H5.500v9.500h13V11H17"/></svg> 를 눌러요. 안 보이면 ⋯ 안에 있어요</li><li>"홈 화면에 추가"를 눌러요</li><li>생긴 아이콘으로 게임을 열어요</li></ol><p class="s">아이콘으로 열면 친구 방에는 번호 네 자리로 들어가요.</p>') +
      (open ? '<button class="lb-gold" data-o>브라우저로 열기</button>' : '') + '<button class="lb-cancel">' + (app ? '그냥 하기' : '닫기') + '</button></div>'; box.hidden = false;
  }
  box.addEventListener('click', e => { if (e.target.closest('[data-o]')) { seen(); box.hidden = true; out(); } else if (e.target === box || e.target.closest('.lb-cancel')) { seen(); box.hidden = true; } });

  // 처음 한 번 알려 주기
  let tip = null;
  if (mode === 'ios' && !get('sfa-full-tip')) {
    tip = document.createElement('div'); tip.id = 'fsTip'; tip.innerHTML = '<span>주소창 없이 하기</span><button type="button" class="y">방법 보기</button><button type="button" class="x" aria-label="닫기">✕</button>';
    tip.querySelector('.y').onclick = how; tip.querySelector('.x').onclick = seen; $('lobby').append(tip);
  } else if (mode === 'app' && !get('sfa-full-tip')) how();
  addEventListener('beforeinstallprompt', e => e.preventDefault());   // 크롬의 "앱 설치" 띠가 싸우는 중에 뜨지 않게
  draw();
  return { mode, on, go, how, draw };
})();
