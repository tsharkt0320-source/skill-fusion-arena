// 시안 24. 게임 전역은 이 독립 페이지 안에서만 쓰고 실제 설정 저장 키에는 접근하지 않는다.
function resize(){if(rd){VW=cv.clientWidth||1;VH=cv.clientHeight||1;rd.setSize(VW,VH,false)}}
window.initStudio=function(){
'use strict';
const clone=structuredClone, storageKey='sfa-sian24-v1', modes={pvp:'라인전',wave:'혼자 웨이브',arena:'아레나'},heroNames={lion:'사자 기사',star:'별빛 마녀',hunter:'숲 사냥꾼'};
const tabs=['맵','스킬','폰 UI','규칙'],tabKeys=['map','skill','phone','rules'], colors=['#61adff','#ff747d','#ffe878','#c193ff'];
const paths=['M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16M15 5v16','M14 2L4 14h7l-1 8 10-12h-7z','M6 4q0-2 2-2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2zM11 18h2','M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4h4v4H8zM14 10h4v4h-4zM6 16h4v4H6z'];
const icon=i=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg>';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;');
const $p=$('panel'), $t=$('tools'),stage=$('stage'),view=$('view'),ink=$('ink'),ctx=ink.getContext('2d'),touch=$('touch');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),round=v=>Math.round(v*10)/10;
const at=(obj,path)=>path.split('.').reduce((o,k)=>o[k],obj);
const gameCards=clone(SK), defaults=clone(CFG_DEF);
const options={hero:'영웅',tower:'타워',m:'근접 미니언',r:'원거리 미니언',j:'젤리',K:'두꺼비 왕',z:'돌게',a:'가시 복어',c:'그림자 늑대',e:'뿔 짐승',B:'이끼 골렘',gate:'출현구',pillar:'기둥',brick:'벽돌'};
function layout(portrait){
 const list={},add=(id,n,x,y,size=100)=>list[id]={n,x,y,size};
 add('hp','체력',portrait?25:14,portrait?5:8);add('mp','마나',portrait?25:14,portrait?9:15);
 add('clock','시간',portrait?70:50,portrait?5:7);
 add('exp','경험치',portrait?50:45,portrait?71:94);
 add('joy','이동 스틱',portrait?18:12,portrait?81:78);
 for(let i=0;i<3;i++)add('card'+i,'카드 '+(i+1),portrait?19+31*i:33+17*i,portrait?18:21);
 for(let i=0;i<8;i++)add('btn'+i,'스킬 '+'QWERASDF'[i],portrait?41+16*(i%4):70+8*(i%4),portrait?81+9*(i>>2):69+18*(i>>2));
 return list;
}
function mapDefault(key){
 const s=newState(key),[w,h]=defaults.map.size[key],units=[];
 function add(type,n,x,y,tm,extra={}){units.push({type,n,x,y,tm,scale:100,r:type==='hero'?20:type==='tower'?34:type==='gate'?72:defaults.mon[type].r,...extra})}
 s.p.filter(p=>p.hp).forEach((p,i)=>add('hero',i?'상대 영웅':'내 영웅',p.x,p.y,i,{hero:i?'star':'lion'}));
 s.t.forEach((t,i)=>add('tower',key==='wave'?'중앙 타워':i?'상대 본진':'우리 본진',t.x,t.y,i,{hp:t.hp,range:230}));
 if(key==='pvp'){
   spawnWave(s);
   // 첫 무리가 본진을 벗어난 3초 뒤의 실제 위치. 시작 영웅과 겹치지 않게 한다.
   for(let t=0;t<90;t++)stepMinions(s,[]);
   s.m.forEach((m,i)=>add(m.ty,(m.tm?'적 ':'우리 ')+options[m.ty]+' '+(i%2+1),Math.round(m.x),Math.round(m.y),m.tm,{sample:true}));
 }
 for(const [i,[x,y,ty]] of (defaults.camp.at[key]||[]).entries())add(ty,ty==='j'?'젤리 캠프 '+(i+1):'두꺼비 왕',x,y,2,{sample:true,camp:i});
 if(key==='wave'){
   GATES.forEach(([x,y],i)=>add('gate',GATE_N[i]+'쪽 출현구',x,y,3,{gate:i}));
   [['z',-300,0],['a',0,335],['c',310,0],['B',0,-320],['e',-180,0]].forEach(([type,x,y])=>add(type,options[type],w/2+x,h/2+y,1,{sample:true}));
 }
 return {w,h,units,safe:440,out:520};
}
const rules={
 time:['라인전 제한 시간 · 초',600,60,1800],escort:['호위 없이 타워 피해 · %',30,0,100],waves:['웨이브 수',20,1,60],
 gap:['다음 무리 대기 · 초',6,0,60],wins:['아레나 선승',2,1,10],points:['라운드당 점수',15,0,100],
 lava:['용암 피해 · %/초',10,0,100],shrink:['축소 시작 · 초',15,0,120]
};
const questions={
 size:['크기를 변경할 때','외형만 변경','판정도 비례해서 변경'],mirror:['라인전 배치','각 진영 따로','영웅·본진 좌우 대칭'],
 collision:['배치한 장애물','이동만 차단','이동과 투사체 차단','장식으로 사용'],tie:['라인전 동점','무승부 유지','서든데스'],
 rest:['웨이브 정비','현재 진행 유지','매 웨이브 정비','보스 직후 정비'],master:['궁극기 해금','스킬 5레벨 도달','마스터 후 직접 선택'],
 room:['방장 설정이 다를 때','설명 후 입장 확인','방 기본값으로 자동 전환'],aim:['조준 방식','자동 조준 유지','탭 자동 · 끌어서 직접 조준'],note:['추가로 정할 내용']
};
const base={maps:Object.fromEntries(Object.keys(modes).map(k=>[k,mapDefault(k)])),hud:{land:layout(false),port:layout(true)},
 skills:{},rules:Object.fromEntries(Object.entries(rules).map(([k,v])=>[k,v[1]])),decisions:Object.fromEntries(Object.keys(questions).map(k=>[k,'']))};
for(const id of SK2){
 const d=gameCards[id],o={desc:d.desc};
 for(const k of ['mana','cd','d','rng','wind','delay','val','t','dist','life','hp','amt','inv','push','v','rec','r','cnt','d2'])if(typeof d[k]==='number')o[k]=d[k];
 if(id==='magma')o.push=60;
 if(d.st)o.summonRange=defaults.mon[d.st].rng;
 if(KB[id]!=null)o.knock=-1;
 base.skills[id]=o;
}
let data=clone(base),saved=JSON.stringify(base),history=[],tab='map',mode='pvp',variant=0,orientation='land',sel=0,hudSel='hp',skill='drop',group='all',filter='',showSamples=true;
let grid=false,hit=false,labels=true,zoom=1,focus=null,pan=[0,0],drag=null,timer,frameJob=0,run=0,gifURL='',gifTimer,dirty=false;
try{const raw=localStorage.getItem(storageKey);if(raw){const tmp=JSON.parse(raw);if(tmp.maps&&tmp.skills?.drop&&tmp.hud&&tmp.decisions){data=tmp;saved=raw}}}catch{}
const map=()=>data.maps[mode],unit=()=>map().units[sel],hud=()=>data.hud[orientation],isMap=()=>tab==='map'||tab==='rules';
function msg(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2400)}
function snapshot(){return JSON.stringify(data)}
function remember(){const state=snapshot();if(history.at(-1)!==state)history.push(state);if(history.length>40)history.shift();$('undo').disabled=false}
function status(){
 dirty=snapshot()!==saved;$('saved').textContent=dirty?'● 저장 전 변경 있음 · 게임 미반영':saved===JSON.stringify(base)?'시안 전용 · 게임 미반영':'이 브라우저에 저장됨 · 게임 미반영';
 $('undo').disabled=!history.length;
}
function mark(path){return at(data,path)!==path.split('.').reduce((o,k)=>o?.[k],base)?'changed':''}
function field(label,path,lo,hi,step=1){
 const val=at(data,path);
 return '<label><span>'+label+'</span><input type="number" aria-label="'+label+'" class="'+mark(path)+'" data-path="'+path+'" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+val+'"></label>';
}
function dropdown(path,label,entries,value){
 return '<label><span>'+label+'</span><select aria-label="'+label+'" '+(path.includes('.')?'data-path="'+path+'" class="'+mark(path)+'"':'id="'+path+'"')+'>'+entries.map(([k,n])=>'<option value="'+esc(k)+'" '+(String(value)===String(k)?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>'
}
const button=(a,t,on=false)=>'<button data-act="'+a+'" class="'+(on?'on':'')+'" aria-pressed="'+!!on+'">'+t+'</button>';
const segment=(action,items,value)=>'<div class="seg">'+items.map(([k,n])=>button(action+':'+k,n,k==value)).join('')+'</div>';
const title=(n,extra='')=>'<div class="title"><strong>'+n+'</strong>'+extra+'</div>';
const cols=content=>'<div class="cols">'+content+'</div>';
const ck=(k,label,on)=>'<label class="check"><input type="checkbox" data-toggle="'+k+'" '+(on?'checked':'')+'>'+label+'</label>';
const dot=(i,n)=>'<span><i class="dot" style="background:'+colors[i]+'"></i>'+n+'</span>';
function chrome(){
 document.body.className=['','wide','precise'][variant];
 $('variants').innerHTML=segment('variant',[['0','가 · 기본'],['1','나 · 확대'],['2','다 · 정밀']],variant).slice(17,-6);
 $('tabs').innerHTML=tabKeys.map((k,i)=>button('tab:'+k,icon(i)+tabs[i],tab===k)).join('');
 const mp=isMap();
 $('zoom').hidden=!mp;$('hint').hidden=$('info').hidden=tab==='phone';touch.hidden=tab!=='phone';
 stage.classList.toggle('phone',tab==='phone');
 $t.innerHTML=tab==='phone'?segment('orientation',[['land','가로 844 × 390'],['port','세로 390 × 844']],orientation)+'<div class="row">'+button('expand',document.body.classList.contains('expand')?'편집 복귀':'크게 보기')+'</div>':
 tab==='skill'?'<div class="row"><strong>스킬 연습장</strong><span class="badge">실제 효과</span></div><div class="row">'+button('play','▶ 다시 재생')+button('pause','Ⅱ 멈춤')+'</div>':
 segment('mode',Object.entries(modes),mode)+'<div class="row">'+button('grid','격자',grid)+button('hit','판정',hit)+button('labels','이름',labels)+'</div>';
 $('legend').innerHTML=mp?dot(0,'우리 팀')+dot(1,'상대 팀')+(mode!=='arena'?dot(2,'숲 캠프'):'')+(mode==='wave'?dot(3,'출현구'):'')+'<span class="grow"></span><span id="scaleText"></span>':tab==='skill'?'실제 게임의 시전과 판정 · 단일 스킬 반복 연습':'버튼을 끌어 옮기세요. 가로와 세로는 별도로 저장됩니다.';
}
function mapPanel(){
 const m=map(),o=unit(),key='maps.'+mode+'.',p=key+'units.'+sel+'.';
 $p.innerHTML='<section>'+title('배치 편집',button('unitreset',o.extra?'삭제':'대상 초기화'))+
 dropdown('target','선택한 대상',m.units.map((u,i)=>[i,u.n+(u.sample?' · 예시':'')]),sel)+
 (o.hero?'<div style="margin-top:10px">'+dropdown(p+'hero','영웅 모델',Object.entries(heroNames),o.hero)+'</div>':'')+
 cols(field('X 좌표',p+'x',-2000,6000)+field('Y 좌표',p+'y',-2000,6000))+
 cols(field('모델 크기 (%)',p+'scale',10,500)+field('판정 반지름',p+'r',1,500))+
 '<input aria-label="모델 크기 조절" type="range" min="10" max="500" data-path="'+p+'scale" value="'+o.scale+'">'+
 (o.type==='tower'?cols(field('타워 체력',p+'hp',1,99999)+field('공격 사거리',p+'range',1,1500)):'')+
 '<p>맵에서 대상을 끌어도 움직입니다. '+(o.sample?'경기 시작 후 등장하는 위치 예시입니다.':o.type==='gate'?'바깥에서 진입하는 출현구입니다.':'좌표는 왼쪽 위를 기준으로 합니다.')+'</p>'+
 ck('link','크기와 판정 함께 조절',data.decisions.size===questions.size[2])+(mode==='pvp'?ck('mirror','영웅과 본진 좌우 대칭',data.decisions.mirror===questions.mirror[2]):'')+'</section>'+
 '<section>'+title('맵 크기',button('mapreset','맵 초기화'))+cols(field('가로',key+'w',500,4000)+field('세로',key+'h',500,4000))+
 (mode==='arena'?cols(field('안전 반지름',key+'safe',60,1900)+field('바깥 벽 반지름',key+'out',80,2000)):ck('sample',mode==='pvp'?'등장 예시 · 출발 3초 후 미니언과 숲 캠프':'등장 예시 · 방향별 몬스터와 숲 캠프',showSamples))+
 '<p>크기를 바꿔도 배율은 유지됩니다. 전체 보기로 다시 맞추세요.</p></section>'+
 '<section>'+title('배치 추가')+'<div class="row">'+button('add:pillar','＋ 기둥')+button('add:brick','＋ 벽돌')+button('add:copy','선택 복사')+'</div><p>장애물은 배치와 범위만 표시합니다. 충돌 규칙은 규칙 탭에서 고르세요.</p></section>';
 if(!['hero','tower','gate'].includes(o.type))return;
 $p.querySelector('[data-act="add:copy"]').disabled=true;
}
function rulesPanel(){
 const entries=Object.entries(rules).map(([k,[n,v,l,h]])=>field(n,'rules.'+k,l,h));
 $p.innerHTML='<section>'+title('경기 규칙 초안',button('rulereset','초기화'))+'<p>수치는 검토용으로 저장합니다. 현재 게임과 스킬 연습장에는 적용되지 않습니다.</p>'+cols(entries.join(''))+'</section><section>'+title('결정할 규칙','<em id="count"></em>')+Object.entries(questions).map(([k,[n,...list]])=>'<div style="margin-bottom:13px">'+(list.length?dropdown('decisions.'+k,n,[['','미결정'],...list.map(t=>[t,t])],data.decisions[k]):'<label><span>'+n+'</span><textarea data-path="decisions.note" maxlength="800" placeholder="여기에 원하는 규칙을 적으세요.">'+esc(data.decisions.note)+'</textarea></label>')+'</div>').join('')+'</section>';count();
}
function count(){if($('count'))$('count').textContent=Object.keys(questions).filter(k=>k!=='note'&&!data.decisions[k]).length+'개 미결정'}
function phonePanel(){
 const k='hud.'+orientation+'.'+hudSel+'.';
 $p.innerHTML='<section>'+title('폰 화면 배치',button('hudone','대상 초기화'))+dropdown('hudTarget','선택한 화면 요소',Object.entries(hud()).map(([k,e])=>[k,e.n]),hudSel)+
 cols(field('가로 X (%)',k+'x',0,100,.1)+field('세로 Y (%)',k+'y',0,100,.1))+
 field('크기 (%)',k+'size',45,180)+'<input aria-label="버튼 크기 조절" type="range" min="45" max="180" value="'+hud()[hudSel].size+'" data-path="'+k+'size">'+
 '<p>중심 위치를 화면 너비와 높이의 비율로 저장합니다. 카드와 스킬 버튼을 각각 옮길 수 있습니다.</p></section><section>'+title('터치 점검',button('hudreset','배치 초기화'))+'<div id="audit"></div><p>겹치거나 화면을 벗어나는 항목을 빨간색으로 표시합니다. 버튼은 기준 화면에서 44px 이상을 권장합니다.</p></section><section>'+title('화면 구성')+'<p>체력 · 마나 · 경기 시간 · 경험치 · 이동 스틱 · 카드 3장 · 스킬 8칸<br>현재 맵 위의 전투 예시로 편집합니다. 길게 누를 필요 없이 바로 끌어 보세요.</p></section>';
}

// 원래 게임의 맵과 모델을 편집용 정지 장면으로 구성한다.
let actors=[],fixed=null,project,scale=1,anchor=null,mapDirty=true,sceneKey='';
const overlay=new T3.Group();
function removeWorld(){
 if(!world)return;
 // 모드 전환 시 맵마다 만들어진 지형과 텍스처만 해제한다.
 const shared=new Set([...Object.values(G),...Object.values(TREE)]);
 world.traverse(o=>{if(o.geometry&&!shared.has(o.geometry))o.geometry.dispose();if(o.material?.map){o.material.map.dispose();o.material.dispose()}else if(o.material?.userData?.own)o.material.dispose()});
}
function clearScene(){
 syncSpecial(null);resetScene();overlay.clear();actors=[];mapDirty=true;sceneKey='';
}
function setupMap(){
 const m=map(),key=[mode,m.w,m.h,m.safe,m.out].join('/');
 if(sceneKey!==key){
   removeWorld();clearScene();cfgSet();cfgSet({map:{size:{[mode]:[m.w,m.h,mode==='arena'?40:100,m.h-(mode==='arena'?40:100)]}},arena:{r0:m.safe,out:m.out}});
   Game.s=newState(mode);Game.role='preview';buildWorld(mode==='pvp'?'':mode);sceneKey=key;
   // 같은 지형의 받침대·캠프 원·출현구 표식도 해당 대상과 함께 이동한다.
   const decorations=world.children.slice();let j=0;
   fixed=m.units.map(u=>{
     if(u.extra)return [];
     if(u.type==='tower'){
       const v=TV[j++];v.g.visible=false;
       return decorations.filter(o=>o.geometry?.type==='CylinderGeometry'&&Math.abs(o.geometry.parameters.radiusTop-2.6)<.001&&Math.abs(o.position.x-X(v.x))<.01)
     }
     if(u.camp!=null){const [x,y]=defaults.camp.at[mode][u.camp];return decorations.filter(o=>o.position.x===X(x)&&o.position.z===Z(y)&&o.geometry===G.disc||o.position.x===X(x)&&o.position.z===Z(y)&&o.geometry===G.thin)}
     if(u.type==='gate'){const [x,y]=GATES[u.gate],gx=X(clamp(x,20,W-20)),gz=Z(clamp(y,LANE_T-10,LANE_B+10));return decorations.filter(o=>Math.abs(o.position.x-gx)<.01&&Math.abs(o.position.z-gz)<.01)}
     return [];
   });
   syncArena(Game.s);
 }
 if(!mapDirty)return;
 overlay.clear();actors=[];
 let ti=0;
 m.units.forEach((u,i)=>{
   const g=new T3.Group();overlay.add(g);
   if(u.hero){
     const model=mkHero(u.hero,TEAMC[u.tm],0x8a8f98);model.kn?.mixer.update(.1);g.add(model.g);model.g.rotation.y=u.tm?-.98:.98;
   }else if(u.type==='tower'){
     const t=TV[ti++];t.g.visible=true;t.g.position.set(0,0,0);g.add(t.g)
   }else if(u.type==='pillar'||u.type==='brick'){
     const pillar=u.type==='pillar';
     const block=pillar?mesh(new T3.CylinderGeometry(.9,1,2.6,8),0x8796aa):box(2.7,1.6,1.25,0xa36852);
     block.position.y=pillar?1.3:.8;g.add(block);
     const top=box(pillar?2.1:2.85,.24,pillar?2.1:1.36,0xd3c7b3);top.position.y=pillar?2.6:1.6;g.add(top)
   }else if(u.type!=='gate'){
     for(const k of u.type==='j'?[-1,1]:[0]){
       const mon=mkMinion({ty:u.type,tm:u.tm});mon.rotation.y=u.tm===1?-1:u.tm===2?-.3:1;mon.position.x=k*.57;g.add(mon)
     }
   }
   actors.push(g);
 });mapDirty=false;
}
function camera(x,y,per,angle,portrait=false){
 scale=per;const sx=VW/(2*per*U),sy=VH/(2*per*U);
 cam.left=-sx;cam.right=sx;cam.top=sy;cam.bottom=-sy;
 const cx=X(x),cy=Z(y),c=Math.cos(angle)*60;
 cam.position.set(cx+(portrait?-c:0),Math.sin(angle)*60,cy+(portrait?0:c));
 cam.lookAt(cx,0,cy);cam.updateProjectionMatrix();cam.updateMatrixWorld();
 sun.position.set(cx+8,22,cy+10);sun.target.position.set(cx,0,cy);
 project=(xx,yy,z=0)=>scr(X(xx),z,Z(yy));
 anchor=[x,y,Math.sin(angle)];
}
function fitMap(){
 const m=map(),a=variant===2?1.39:.89;
 const pad=mode==='wave'?140:mode==='arena'?28:80;
 return Math.min(VW/(m.w+pad),VH/(m.h*Math.sin(a)+115))
}
function tag(txt,x,y,col='#fff',big=false){
 ctx.font=(big?'bold 13px':'bold 11px')+' "Malgun Gothic",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 const w=ctx.measureText(txt).width+16;
 x=clamp(x,w/2+3,VW-w/2-3);y=clamp(y,14,VH-14);
 ctx.fillStyle='#0e1a23ed';ctx.beginPath();ctx.roundRect(x-w/2,y-11,w,22,6);ctx.fill();ctx.fillStyle=col;ctx.fillText(txt,x,y+.5)
}
function strokeCircle(x,y,r,color,fill,line=1.5){
 ctx.beginPath();ctx.ellipse(x,y,r,r*anchor[2],0,0,Math.PI*2);ctx.lineWidth=line;ctx.strokeStyle=color;ctx.stroke();if(fill){ctx.fillStyle=fill;ctx.fill()}
}
function drawMap(){
 setupMap();
 const m=map(),o=unit(),ui=tab==='phone',portrait=ui&&orientation==='port';
 if(!focus)focus=fitMap();
 const a=ui?.91:variant===2?1.39:.89;
 if(ui)camera(m.w/2,m.h/2,(portrait?VH:VW)/910,a,portrait);
 else camera(m.w/2+pan[0],m.h/2+pan[1],focus*zoom,a);
 ctx.clearRect(0,0,VW,VH);
 const list=[];
 m.units.forEach((u,i)=>{
   const g=actors[i],sc=u.scale/100,visible=ui||!u.sample||showSamples;
   // 폰에서는 중앙에서 교전하는 모습을 배경으로 쓴다. 시작 좌표에는 쓰지 않는다.
   const battleX=ui&&u.hero&&mode!=='wave'?m.w/2+(u.tm?92:-92):u.x;
   g.visible=visible;g.position.set(X(battleX),0,Z(u.y));g.scale.setScalar(sc);
   for(const f of fixed[i]||[]){
     if(!f.userData.initial)f.userData.initial=f.scale.clone();
     f.visible=visible;f.position.x=X(u.type==='gate'?clamp(u.x,20,m.w-20):u.x);f.position.z=Z(u.type==='gate'?clamp(u.y,90,m.h-90):u.y);f.scale.copy(f.userData.initial).multiplyScalar(sc)
   }
   if(!visible)return;
   const [x,y]=project(u.x,u.y),height=(u.type==='tower'?5.2:u.hero?2.4:u.type==='gate'?1.1:MLY[u.type]||1.45)*sc*U*scale*Math.cos(a);
   list.push({x,y,height,i,u})
 });
 rd.render(scene,cam);
 if(ui){drawPhone();return}
 const [x0,y0]=project(0,0),[x1,y1]=project(m.w,m.h);
 if(grid){
   ctx.save();ctx.lineWidth=1;ctx.strokeStyle='#12293845';ctx.fillStyle='#132b41';ctx.font='bold 11px monospace';ctx.beginPath();
   const spacing=scale<.4?200:scale>1.5?40:100;
   for(let x=0;x<=m.w;x+=spacing){const px=project(x,0)[0];ctx.moveTo(px,y0);ctx.lineTo(px,y1);ctx.fillText(x,px+3,Math.max(15,y0+15))}
   for(let y=0;y<=m.h;y+=spacing){const py=project(0,y)[1];ctx.moveTo(x0,py);ctx.lineTo(x1,py);ctx.fillText(y,Math.max(4,x0+4),py-3)}
   ctx.stroke();ctx.restore();
 }
 ctx.strokeStyle='#fff9';ctx.lineWidth=1;ctx.setLineDash([6,6]);ctx.strokeRect(x0,y0,x1-x0,y1-y0);ctx.setLineDash([]);
 for(const {x,y,height,i,u} of list){
   const selected=i===sel&&tab==='map',col=colors[u.tm],r=u.r*scale;
   if(hit||selected)strokeCircle(x,y,Math.max(r,2),selected?'#ffef8c':col,selected?'#fff98d22':'#1b22222b',selected?2.3:1.6);
   if(hit&&u.type==='tower'){ctx.setLineDash([5,5]);strokeCircle(x,y,u.range*scale,col);ctx.setLineDash([])}
   if(selected){strokeCircle(x,y,Math.max(17,r+5),'#ffffce',null,2);ctx.fillStyle='#fff3a3';ctx.beginPath();ctx.moveTo(x-6,y-height-9);ctx.lineTo(x+6,y-height-9);ctx.lineTo(x,y-height-2);ctx.fill()}
 }
 for(const {x,y,height,i,u} of list.sort((a,b)=>(a.i===sel)-(b.i===sel))){
   const selected=i===sel&&tab==='map';
   if(x<-8||x>VW+8||y<-5||y>VH+10)continue;
   if(selected||labels&&(u.hero||u.type==='tower'||u.type==='K'||u.type==='B'||u.type==='gate'||u.camp!=null&&VW>650)){
   const below=!selected&&(u.type==='tower'||u.camp!=null&&u.type!=='K');
   tag(selected&&u.hero?heroNames[u.hero]:u.n,x,below?y+30:y-height-(selected?23:14),selected?'#fff29a':colors[u.tm],selected)
   }
 }
 drawMap.hits=list;
 $('info').innerHTML='<b>'+modes[mode]+'</b><span>'+m.w+' × '+m.h+'　·　'+list.length+'개 대상</span>';
 $('hint').textContent=tab==='map'?o.n+'　 X '+o.x+'　 Y '+o.y+'　 '+o.scale+'%':'규칙을 고르면 시안에 기록됩니다';
 $('ratio').textContent=Math.round(zoom*100)+'%';
 $('scaleText').textContent=showSamples&&mode!=='arena'?(mode==='pvp'?'미니언 출발 3초 후 · 캠프 예시':'방향별 몬스터 예시')+' · 끌어서 이동':'끌어서 이동 · 휠로 확대';
 const outside=m.units.filter(v=>v.type!=='gate'&&(v.x-v.r<0||v.y-v.r<0||v.x+v.r>m.w||v.y+v.r>m.h||mode==='arena'&&Math.hypot(v.x-m.w/2,v.y-m.h/2)+v.r>m.out));
 $('warning').textContent=outside.length?'경계 밖 · '+outside.map(v=>v.n).join(', '):mode==='arena'&&m.safe>=m.out?'안전 반지름은 바깥 벽보다 작게 설정하세요.':'';
}
function requestDraw(){if(frameJob||tab==='skill')return;frameJob=requestAnimationFrame(()=>{frameJob=0;if(tab!=='skill')drawMap()})}
function measure(){
 const ui=tab==='phone',port=orientation==='port',ratio=port?390/844:844/390;
 if(ui){
   const w=Math.min(view.clientWidth-32,(view.clientHeight-32)*ratio);
   stage.style.width=w+'px';stage.style.height=w/ratio+'px';
 }else{stage.style.width=stage.style.height=''}
 resize();const d=Math.min(devicePixelRatio||1,2);
 ink.width=VW*d;ink.height=VH*d;ctx.setTransform(d,0,0,d,0,0);requestDraw();
}
function drawPhone(){
 const a=orientation==='port',w=a?390:844,h=a?844:390,k=VW/w;
 const records=[],alerts=new Set(),tiny=[];
 const specs=[['강타','⚔','#b3633e'],['마력탄','✦','#5365c9'],['낙하','☄','#cf6436'],['보호막','⬡','#458fa8'],['구르기','➤','#249672'],['갈고리','⚓','#8f67c7'],['소환','♞','#965cbb'],['회전','✧','#be7339']];
 touch.replaceChildren();
 for(const [id,q] of Object.entries(hud())){
   let width=a?143:169,height=21,txt=q.n,cls='bar',c='#15916b';
   if(id==='mp'){c='#2376c2';txt='마나　73 / 100'}
   else if(id==='hp')txt='체력　73 / 100';
   else if(id==='clock'){cls='clock';txt='08:42　라인전';width=105;height=26}
   else if(id==='exp'){txt='Lv. 4　　경험치　73%';width=145;height=18;c='#927135'}
   else if(id==='joy'){width=height=a?94:108;txt='';cls='stick'}
   else if(id.startsWith('btn')){const s=specs[+id.slice(3)];width=height=a?53:58;txt='<b>'+s[1]+'</b>'+s[0];cls='btn';c=s[2]}
   else if(id.startsWith('card')){const i=+id.slice(4);width=a?112:132;height=56;cls='card';c=['#ffc579','#76d9ff','#89e4b6'][i];txt='<b>'+['강타 · 위력','마력탄 · 효율','체력 강화'][i]+'</b>'+['피해 +15%','마나 −10%','체력 +30'][i]}
   width*=q.size/100;height*=q.size/100;
   const x=w*q.x/100,y=h*q.y/100,btn=document.createElement('button');
   btn.className='hud '+cls+(hudSel===id?' selected':'');btn.dataset.hud=id;btn.setAttribute('aria-label',q.n);btn.innerHTML=txt;
   btn.style.cssText='--c:'+c+';width:'+(width*k)+'px;height:'+(height*k)+'px;left:'+q.x+'%;top:'+q.y+'%;font-size:'+((cls==='btn'?10:12)*k*q.size/100)+'px';
   if(x<width/2||x>w-width/2||y<height/2||y>h-height/2){alerts.add(q.n+' 경계 밖');btn.classList.add('fault')}
   if(['btn','stick','card'].includes(cls)&&Math.min(width,height)<44)tiny.push(q.n);
   for(const r of records)if(Math.abs(r.x-x)<(r.width+width)/2-1&&Math.abs(r.y-y)<(r.height+height)/2-1){
      alerts.add(r.n+' · '+q.n+' 겹침');btn.classList.add('fault');r.btn.classList.add('fault')
   }
   records.push({btn,n:q.n,x,y,width,height});touch.append(btn)
 }
 $('audit').innerHTML=(alerts.size?'<p style="color:#ffae91">'+[...alerts].slice(0,6).join('<br>')+'</p>':'<em>✓ 겹치거나 잘린 요소 없음</em>')+'<p>'+(tiny.length?'44px 미만 · '+tiny.join(', '):'터치 버튼 44px 이상')+'</p>';
}

const skillFields={
 wind:['인챈트 · 준비 (초)',0,5,.05],delay:['인챈트 · 준비 (초)',0,5,.01],cd:['쿨타임 (초)',0,180,.1],d:['데미지',0,9999],mana:['마나',0,100],
 rng:['사거리',10,3000],knock:['넉백 · -1 자동',-1,2000,.1],val:['효과 기본값',0,5,.01],dist:['이동 거리',10,1000],v:['속도',5,2500],t:['지속 (초)',.05,60,.05],life:['소환 시간 (초)',1,90],hp:['소환 체력',1,10000],amt:['보호량',1,2000],inv:['무적 (초)',.05,5,.05],push:['밀기 기본 거리',0,1000],rec:['후딜 (초)',0,5,.01],r:['범위 반지름',1,900],cnt:['횟수 · 개수',1,20],d2:['분열 피해',0,999],summonRange:['소환수 사거리',0,1500]
};
function skillPanel(){
 const model=data.skills[skill],key='skills.'+skill+'.',d=gameCards[skill];
 const rows=Object.keys(skillFields).filter(k=>k in model).map(k=>{
   let [name,l,h,st]=skillFields[k];
   if(k==='d'&&skill==='ward')name='초당 회복량';
   if(k==='d'&&skill==='split')l=1;
   if(k==='wind'&&skill==='tele')l=.05;
   if(k==='cnt'&&d.st)h=5;
   if(k==='val'&&skill!=='aHp')h=.95;
   return field(name,key+k,l,h,st)
 });
 $p.innerHTML='<section>'+title('스킬 편집 · 56종',button('skillreset','스킬 초기화'))+
 '<div class="row"><input id="search" type="search" aria-label="스킬 검색" placeholder="이름 검색" value="'+esc(filter)+'">'+
 '<select aria-label="스킬 분류" id="group">'+Object.entries({all:'전체',atk:'공격',def:'방어',sum:'소환',pas:'패시브',uti:'유틸'}).map(([k,v])=>'<option value="'+k+'" '+(group===k?'selected':'')+'>'+v+'</option>').join('')+'</select></div>'+
 '<div style="margin:9px 0"><select id="pickSkill" aria-label="스킬 선택"></select></div>'+
 '<div id="gifWrap"><img id="clip" alt="선택 스킬 GIF"><div id="progress">GIF 준비 중</div></div>'+
 '<div class="line"><span id="clipTitle">'+esc(d.n)+' · GIF</span><a id="download" class="mini" hidden>GIF 저장 ↓</a></div></section>'+
 '<section>'+title(d.n,d.cat==='aura'?'<em>상시 효과</em>':'<em>시전 연습</em>')+
 '<label><span>스킬 설명</span><textarea maxlength="240" data-path="'+key+'desc">'+esc(model.desc)+'</textarea></label>'+cols(rows.join(''))+
 '<p id="kbNote"></p><p>해당 기술이 쓰는 수치만 표시합니다. 설명은 직접 편집합니다. 쿨타임과 마나는 왼쪽에 표시하며 반복 시전마다 연습 상태를 초기화합니다.</p></section>';
 filterSkills();
}
function filterSkills(){
 const list=SK2.filter(id=>(group==='all'||SKILL_CARDS[id].tab===group)&&SK[id].n.includes(filter.trim()));
 $('pickSkill').innerHTML=list.length?list.map(id=>'<option value="'+id+'" '+(id===skill?'selected':'')+'>'+SK[id].n+'</option>').join(''):'<option value="">검색 결과 없음</option>';
 return list;
}
let sim,paused=false,capture=null,nextTick=0;
function stopPlay(){cancelAnimationFrame(run);clearTimeout(gifTimer);capture=null;if(gifURL)URL.revokeObjectURL(gifURL);gifURL=''}
function skillInit(){
 if(sceneKey!=='skill'){removeWorld();clearScene();cfgSet();setMap('arena');buildWorld('arena');sceneKey='skill'}
 for(const id of SK2)Object.assign(SK[id],gameCards[id]);
 const q=data.skills[skill],d=SK[skill];Object.assign(d,q);
 if(skill==='fissure')d.len=d.rng;
 cfgSet({kb:{magma:skill==='magma'?q.push:defaults.kb.magma}});
 if(d.st)MT[d.st].rng=q.summonRange;
 buildKB();if(q.knock>=0)KB[skill]=q.knock;
 $('kbNote').textContent=q.knock!=null?'현재 타격당 넉백 '+round(KB[skill])+' · −1이면 준비 시간에 맞춰 계산합니다.':d.cat==='aura'?'패시브는 직접 시전하지 않습니다. 몸에 생기는 장착 효과를 보여 줍니다.':'';
}
function restart(){
 syncSpecial(null);resetScene();
 const s=Game.s=newState('arena',[skill],['mbolt']),d=SK[skill],p=s.p[0],t=s.p[1];
 s.hold=0;Game.me=0;Game.role='preview';
 const dist0=Math.max(65,Math.min(230,(d.rng||160)*.72));
 p.x=600-dist0/2;t.x=600+dist0/2;p.y=t.y=600;
 if(['guard','mirror','barrier','roll','rewind'].includes(skill)){p.x=545;t.x=655}
 if(skill==='bounce'){p.x=880;t.x=660;s.peace=[true,false]}
 if(skill==='ward')p.hp=45;
 t.hp=t.mhp=20000;
 sim={n:0,s,d,p,t,life:Math.ceil(30*Math.max(2.8,(d.wind||d.delay||0)+1.9)),maxHit:0};
 for(let i=0;i<2;i++){syncHero(i,s.p[i],.033);heroAnim(i,s.p[i],.033)}
 syncArena(s)
}
function tick(){
 const {s,p,t,n,d}=sim,events=[],incoming=['guard','mirror','barrier','roll','rewind'].includes(skill);
 const walk=['sprint','ghost','stealth','rewind'].includes(skill)&&n>=9&&n<30;
 const input={mx:walk?.65:0,my:walk?.32:0,sk:n===(skill==='roll'?8:3)?0:-1};
 stepMove(p,input,DT);useSkill(s,0,input,events);
 const opp={mx:0,my:0,sk:incoming&&n===3?0:-1};
 stepMove(t,opp,DT);useSkill(s,1,opp,events);
 stepWorld(s,events);
 for(const e of events){onEvFx(e);heroAnimEv(e)}
 for(let i=0;i<2;i++){syncHero(i,s.p[i],DT);heroAnim(i,s.p[i],DT)}
 syncMinions(s,DT);syncProj(s,performance.now());syncZones(s,performance.now(),DT);syncSpecial(s,performance.now(),DT);
 stepFx(DT);partStep(DT);starStep(DT);flashL.intensity*=.88;sim.n++;
 sim.maxHit=Math.max(sim.maxHit,t.mhp-t.hp);
}
function renderSkill(){
 const {s,p,t,n,d,maxHit}=sim;
 const center=skill==='bounce'?795:600;
 camera(center,550,Math.min(VW/670,VH/430),.72);rd.render(scene,cam);
 ctx.clearRect(0,0,VW,VH);
 for(const [i,pl] of [p,t].entries()){
   const [x,y]=project(pl.x,pl.y,2.65);
   if(x>0&&x<VW)tag(i?(maxHit>0?'−'+round(maxHit):'연습 상대'):'마나 '+Math.round(p.mp),x,y,colors[i],true)
 }
 $('info').innerHTML='<b>'+d.n+'</b><span>'+(d.cat==='aura'?'패시브 · 상시 발동':'준비 '+(d.wind||d.delay||0)+'초　쿨 '+round(p.sk[0].cd)+'초')+'</span>';
 $('hint').textContent='누적 피해 '+round(maxHit)+'　·　'+(n/30).toFixed(1)+'초';
 if(capture&&n%3===0){
   const {c,enc}=capture;
   
   c.fillStyle='#111b27';c.fillRect(0,0,320,180);
   const sc=Math.min(320/VW,180/VH);c.drawImage(cv,(320-VW*sc)/2,(180-VH*sc)/2,VW*sc,VH*sc);
   c.fillStyle='#0c1723db';c.fillRect(0,157,320,23);c.fillStyle='white';c.font='bold 12px Malgun Gothic, sans-serif';c.fillText(d.n,8,173);
   c.fillStyle='#7bf2d6';c.fillText(d.cat==='aura'?'패시브':('피해 '+round(maxHit)+'   MP '+Math.round(p.mp)+'   쿨 '+round(p.sk[0].cd)+'s'),135,173);
   enc.frame(c.getImageData(0,0,320,180).data,10);
   $('progress').textContent='GIF 생성 중　'+Math.round(n/sim.life*100)+'%';
 }
}
function loop(now){
 if(tab!=='skill'||paused)return;
 if(!nextTick)nextTick=now;
 let steps=0;
 while(now>=nextTick&&steps++<4){tick();nextTick+=1000/30;if(capture&&sim.n%3===0)break}
 if(steps){
   renderSkill();
   if(sim.n>=sim.life){
     if(capture){
       gifURL=URL.createObjectURL(capture.enc.finish());capture=null;
       $('clip').src=gifURL;$('download').href=gifURL;$('download').download='SFA-'+skill+'.gif';$('download').hidden=false;$('progress').hidden=true;
     }
     restart();nextTick=0;
   }
 }
 run=requestAnimationFrame(loop)
}
function play(record=true){
 cancelAnimationFrame(run);paused=false;nextTick=0;skillInit();restart();
 if(record){
   stopPlay();const tmp=document.createElement('canvas');tmp.width=320;tmp.height=180;
   capture={c:tmp.getContext('2d',{willReadFrequently:true}),enc:studioGIF(320,180)};
   $('progress').hidden=false;$('download').hidden=true;$('progress').textContent='GIF 준비 중';
 }
 $t.querySelector('[data-act="pause"]').textContent='Ⅱ 멈춤';run=requestAnimationFrame(loop);
}

function refresh(){
 stopPlay();$('warning').textContent='';chrome();
 if(tab==='map')mapPanel();else if(tab==='skill')skillPanel();else if(tab==='phone')phonePanel();else rulesPanel();
 measure();status();
 if(tab==='skill')play();
}
function switchTab(k){
 if(tab==='skill'||k==='skill')clearScene();
 tab=k;$p.scrollTop=0;refresh();
}
function selectUnit(i){
 sel=i;
 if(unit().sample&&!showSamples){showSamples=true;chrome()}
 mapPanel();requestDraw()
}
function syncInputs(){
 $p.querySelectorAll('[data-path]').forEach(el=>{
   const k=el.dataset.path;
   if(el!==document.activeElement||el.type==='range')el.value=at(data,k);
   el.classList.toggle('changed',!!mark(k))
 });
}
function constrain(){
 const m=map();
 if(!unit())sel=0;
 if(tab==='map'&&unit().sample&&!showSamples)sel=0;
}
function alter(k,val){
 const parts=k.split('.'),last=parts.pop(),q=at(data,parts.join('.'));
 if(q[last]===val)return;
 const old=q[last];q[last]=val;
 if(k.startsWith('maps.')){
   if(last==='hero')mapDirty=true;
   if(last==='scale'&&data.decisions.size===questions.size[2]){
     const u=unit(),src=base.maps[mode].units[sel];u.r=clamp(Math.round((src?.r??u.originR??20)*val/100),1,500);hit=true;
   }
   if(last==='r'||last==='range')hit=true;
   if((last==='w'||last==='h')&&mode==='wave')for(const v of q.units)if(v.type==='gate'){
     if(last==='w'&&v.gate===0)v.x+=val-old;
     if(last==='h'&&v.gate===3)v.y+=val-old;
     if(last==='w'&&v.gate>=2)v.x+=(val-old)/2;
     if(last==='h'&&v.gate<2)v.y+=(val-old)/2;
   }
   if(last==='w'||last==='h'){
     const axis=last==='w'?'x':'y';
     for(const v of q.units){
       if(mode==='arena'&&v.hero||mode==='wave'&&(v.hero||v.type==='tower'))v[axis]+=(val-old)/2;
       if(mode==='pvp'&&['hero','tower'].includes(v.type))v[axis]+=last==='h'?(val-old)/2:v.tm?(val-old):0;
     }
   }
   if(mode==='pvp'&&data.decisions.mirror===questions.mirror[2]&&['hero','tower'].includes(q.type)&&['x','y'].includes(last)){
     const other=map().units.find(u=>u.type===q.type&&u!==q);other.x=map().w-q.x;other.y=q.y;
   }
   if(hit)$t.querySelector('[data-act=hit]')?.classList.add('on');
 }
 if(tab==='skill'){
   clearTimeout(gifTimer);cancelAnimationFrame(run);$('progress').hidden=false;$('progress').textContent='변경값 반영 중…';$('download').hidden=true;
   gifTimer=setTimeout(()=>{if(tab==='skill')play()},220)
 }
 syncInputs();count();status();requestDraw();
}
$p.addEventListener('focusin',e=>{if(e.target.dataset.path)e.target.dataset.start=snapshot()});
$p.addEventListener('input',e=>{
 const el=e.target,path=el.dataset.path;
 if(el.id==='search'||el.id==='group'){
   filter=$('search').value;group=$('group').value;const a=filterSkills();
   if(a.length&&!a.includes(skill)){
     skill=a[0];const was=el.id,where=el.selectionStart;refresh();
     if(was==='search'){$('search').focus();$('search').setSelectionRange(where,where)}
   }return;
 }
 if(!path)return;
 let v=el.value;
 if(el.type==='number'||el.type==='range'){
   if(!v||!Number.isFinite(+v)||+v<+el.min||+v>+el.max||(+el.step===1&&!Number.isInteger(+v)))return;
   v=+v;
 }
 if(el.dataset.start){remember();el.dataset.start=''}else if(el.tagName==='SELECT')remember();
 alter(path,v);
});
$p.addEventListener('focusout',e=>{
 const el=e.target;
 if(el.dataset.path&&el.type==='number'){
   const value=at(data,el.dataset.path);if(el.value===''||Number(el.value)!==value)msg('입력 범위 '+el.min+' ~ '+el.max+' · 이전 유효값 유지');el.value=value
 }
});
$p.addEventListener('change',e=>{
 const el=e.target;
 if(el.id==='target'){selectUnit(+el.value);if(zoom>1)recenter()}
 if(el.id==='hudTarget'){hudSel=el.value;phonePanel();requestDraw()}
 if(el.id==='pickSkill'&&el.value){skill=el.value;refresh()}
 if(el.dataset.toggle==='sample'){showSamples=el.checked;constrain();mapPanel();requestDraw()}
 if(['link','mirror'].includes(el.dataset.toggle)){
   remember();const k=el.dataset.toggle==='link'?'size':'mirror';alter('decisions.'+k,questions[k][el.checked?2:1]);
   if(k==='mirror'&&el.checked){for(const i of [0,2]){const a=map().units[i],b=map().units[i+1];b.x=map().w-a.x;b.y=a.y}syncInputs()}
 }
});
function recenter(){pan=[unit().x-map().w/2,unit().y-map().h/2];requestDraw()}
function preset(){
 zoom=variant===1?2.4:1;focus=null;grid=hit=variant===2;labels=true;pan=[0,0];if(variant===1)recenter()
}
function act(raw){
 const [key,arg]=raw.split(':');
 switch(key){
   case 'tab':switchTab(arg);return;
   case 'mode':mode=arg;sel=0;mapDirty=true;preset();break;
   case 'orientation':orientation=arg;break;
   case 'expand':{
     const large=document.body.classList.toggle('expand');
     $t.querySelector('[data-act=expand]').textContent=large?'편집 복귀':'크게 보기';measure();return;
   }
   case 'variant':variant=+arg;preset();msg(['가 · 한눈에 보는 전체 맵','나 · 선택한 대상 확대','다 · 격자와 판정 정밀 편집'][variant]);break;
   case 'grid':grid=!grid;break;
   case 'hit':hit=!hit;break;
   case 'labels':labels=!labels;break;
   case 'play':play(!gifURL);return;
   case 'pause':paused=!paused;cancelAnimationFrame(run);nextTick=0;$t.querySelector('[data-act="pause"]').textContent=paused?'▶ 계속':'Ⅱ 멈춤';if(!paused)run=requestAnimationFrame(loop);return;
   case 'unitreset':remember();if(unit().extra){map().units.splice(sel,1);sel=0}else map().units[sel]=clone(base.maps[mode].units[sel]);mapDirty=true;break;
   case 'mapreset':remember();data.maps[mode]=clone(base.maps[mode]);sel=0;mapDirty=true;preset();break;
   case 'hudreset':remember();data.hud[orientation]=clone(base.hud[orientation]);break;
   case 'hudone':remember();hud()[hudSel]=clone(base.hud[orientation][hudSel]);break;
   case 'skillreset':remember();data.skills[skill]=clone(base.skills[skill]);break;
   case 'rulereset':remember();data.rules=clone(base.rules);break;
   case 'add':{
     if(map().units.length>=65){msg('맵당 65개까지 배치할 수 있습니다');return}
     remember();const src=unit(),m=map(),o=arg==='copy'?clone(src):{n:options[arg],x:m.w/2,y:m.h/2,type:arg,tm:3,r:40,scale:100};
     if(arg==='copy'){delete o.camp;delete o.sample;o.x+=65}
     o.extra=true;o.originR=o.r;o.n=o.n.split(' #')[0]+' #'+(m.units.length+1);sel=m.units.push(o)-1;mapDirty=true;if(zoom>1)recenter();break;
   }
 }
 refresh();
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)act(b.dataset.act)});
function setZoom(n){zoom=clamp(n,.35,6);if(zoom<=1)pan=[0,0];requestDraw()}
$('minus').onclick=()=>setZoom(zoom/1.25);$('plus').onclick=()=>{if(zoom<=1)recenter();setZoom(zoom*1.25)};
$('fit').onclick=()=>{focus=null;setZoom(1)};
stage.addEventListener('wheel',e=>{if(!isMap())return;e.preventDefault();const r=stage.getBoundingClientRect(),f=clamp(zoom*(e.deltaY<0?1.13:1/1.13),.35,6);
 const k=(1-zoom/f)/scale;pan[0]+=(e.clientX-r.left-VW/2)*k;pan[1]+=(e.clientY-r.top-VH/2)*k/anchor[2];setZoom(f)},{passive:false});
stage.addEventListener('pointerdown',e=>{
 if(drag||!anchor||tab==='skill'||e.button!==0)return;
 const box=stage.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
 let q=null;
 if(tab==='phone'){
   if(!e.target.dataset.hud)return;
   hudSel=e.target.dataset.hud;q=hud()[hudSel];phonePanel();requestDraw()
 }else if(tab==='map'){
   let best=Infinity,idx=-1;
   for(const v of drawMap.hits||[]){
     const dx=x-v.x,dy=y-v.y,h=Math.max(10,v.height);
     const d=Math.hypot(dx,Math.max(0,Math.abs(dy+h/2)-h/2));
     if(d<Math.max(16,v.u.r*scale)&&d<best){best=d;idx=v.i}
   }
   if(idx>=0){selectUnit(idx);q=unit()}
 }
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox:q?q.x:pan[0],oy:q?q.y:pan[1],q,begin:false};
 stage.setPointerCapture(e.pointerId);e.preventDefault()
});
stage.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.begin){if(Math.hypot(dx,dy)<2)return;if(drag.q)remember();drag.begin=true}
 if(!drag.q){pan=[drag.ox-dx/scale,drag.oy-dy/scale/anchor[2]];requestDraw();return}
 const ui=tab==='phone',p=ui?'hud.'+orientation+'.'+hudSel+'.':'maps.'+mode+'.units.'+sel+'.';
 const xx=ui?round(clamp(drag.ox+dx/VW*100,0,100)):Math.round(clamp(drag.ox+dx/scale,-2000,6000));
 const yy=ui?round(clamp(drag.oy+dy/VH*100,0,100)):Math.round(clamp(drag.oy+dy/scale/anchor[2],-2000,6000));
 alter(p+'x',xx);alter(p+'y',yy)
});
for(const e of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(e,()=>drag=null);
window.addEventListener('blur',()=>drag=null);
$('undo').onclick=()=>{if(history.length){data=JSON.parse(history.pop());constrain();mapDirty=true;refresh();msg('이전 상태로 되돌렸습니다')}};
$('save').onclick=()=>{try{const raw=snapshot();localStorage.setItem(storageKey,raw);saved=raw;status();msg('시안만 이 브라우저에 저장했습니다')}catch{msg('브라우저 저장 실패 · 변경 내역에서 파일로 저장하세요')}};
function differences(){
 const changes=[];
 function compare(a,b,label){
   if(a===undefined){changes.push(label+' 추가 · '+b.n);return}
   if(b&&typeof b==='object'){for(const [k,v] of Object.entries(b)){
     const n=v?.n||modes[k]||rules[k]?.[0]||questions[k]?.[0]||skillFields[k]?.[0]||gameCards[k]?.n||({maps:'맵',hud:'폰 UI',skills:'스킬',rules:'규칙',decisions:'결정',land:'가로',port:'세로',w:'너비',h:'높이',x:'X',y:'Y',size:'크기',scale:'모델 크기',safe:'안전 반지름',out:'바깥 벽',units:'배치',hero:'영웅 모델',range:'사거리',desc:'설명'})[k]||k;
     compare(a?.[k],v,label+' '+n)
   }}else if(a!==b)changes.push(label+'　'+(a===''?'미결정':a)+' → '+(b||b===0?b:'미결정'))
 }
 compare(base,data,'');return changes;
}
$('changes').onclick=()=>{const list=differences();$('diff').innerHTML=list.length?list.map(v=>'<li>'+esc(v)+'</li>').join(''):'기본값과 같습니다.';$('review').showModal()};
$('close').onclick=()=>$('review').close();
$('reset').onclick=()=>{remember();data=clone(base);sel=0;mapDirty=true;preset();$('review').close();refresh();msg('초기화했습니다. 되돌리기로 복구할 수 있습니다.')};
$('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'SFA-sian24',...data},null,2)],{type:'application/json'}));a.download='스킬퓨전아레나-시안24.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
init3D();rd.setPixelRatio(Math.min(devicePixelRatio,1.6));scene.fog=null;cam=new T3.OrthographicCamera(-10,10,10,-10,.1,200);scene.add(overlay);
// 고정 시점의 밝은 바닥에서도 팀 색과 타워의 면을 구분한다.
scene.children.filter(o=>o.isHemisphereLight||o.isDirectionalLight).forEach(l=>l.intensity*=.71);
const query=new URLSearchParams(location.search);
if(tabKeys.includes(query.get('tab')))tab=query.get('tab');
if(Object.hasOwn(modes,query.get('mode')))mode=query.get('mode');
if(query.get('layout')==='port')orientation='port';
if(SK2.includes(query.get('skill')))skill=query.get('skill');
variant=clamp(parseInt(query.get('v'))||0,0,2);preset();refresh();$('load').hidden=true;
new ResizeObserver(()=>{focus=null;measure()}).observe(view);
// GLB 비동기 로딩이 끝난 후 임시 모델을 원본으로 교체한다.
const loader=T3.DefaultLoadingManager,prev=loader.onLoad;
loader.onLoad=()=>{prev?.();mapDirty=true;requestDraw()};
setTimeout(()=>{mapDirty=true;requestDraw()},600);
};
