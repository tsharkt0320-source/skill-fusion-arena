# 스킬 퓨전 아레나

친구들과 휴대폰(가로 화면)으로 하는 1:1 3D 라인전 게임입니다.

- **게임 주소:** https://tsharkt0320-source.github.io/skill-fusion-arena/
- 링크를 열면 바로 시작돼요. 따로 받을 것은 없습니다.

## 파일 구성

| 파일 | 하는 일 |
| --- | --- |
| `index.html` | 화면 껍데기와 스타일. 아래 js 파일을 순서대로 불러옵니다 |
| `js/rules.js` | 게임 규칙(판정): 스킬, 속성 상성, 카드, 전직, 미니언, 타워 |
| `js/net.js` | 연결(PeerJS). 서버를 바꾸면 이 파일만 바꿉니다 |
| `js/game.js` | 게임 진행: 방 만들기·들어가기·봇 연습, 방장 판정, 상태 주고받기 |
| `js/input.js` | 입력(키보드·조이스틱), 1/30초 시계, 연결 상태 표시 |
| `js/render.js` | 3D 화면(three.js), 캐릭터, 이펙트 |
| `js/ui.js` | 시간·레벨·카드·스킬 버튼, 매 프레임 그리기, 조작 연결 |
| `js/skills.js` | 스킬 카드 (스킬 하나 = 카드 한 장) |
| `js/monsters.js` · `js/hero.js` | 몬스터 모양, 영웅 모양(3D 모델·동작) |
| `js/feel.js` | 손맛: 번쩍·멈칫·흔들림·효과음·진동·시전 바 (수치는 맨 위 `FEEL` 한곳에) |
| `js/round.js` | 아레나 라운드 사이: 쓰러뜨림 카메라·금 간 땅·스탯 찍기 판 (수치는 `rules.js`의 `ARENA_ST` 한곳에) |

## 받아서 열기

저장소 화면의 **Code → Download ZIP**으로 받고, 압축을 푼 뒤 `index.html`을 열면 됩니다.

## 예전 버전

올린 버전은 모두 GitHub 기록(커밋)에 남아 있습니다. 저장소의 **Commits**에서 날짜별로 볼 수 있습니다.

## 사용한 무료 모델

- `models/kaykit/Knight.glb`, `Mage.glb`, `Rogue_Hooded.glb`: KayKit Adventurers Character Pack 1.0, Kay Lousberg (www.kaylousberg.com). CC0 (출처 표기 의무 없음). 원본: https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0 . v39부터 사자 기사·별빛 마녀·숲 사냥꾼 모습으로 쓴다. 쓰는 동작·무기만 남겨 파일을 줄였다(약 3.6MB → 1.3MB).

## 사용한 무료 라이브러리

- `js/vendor/plinkfx/`: plinkfx 0.3.0, Maximilian Feix. 코드 MIT(`LICENSE`), 효과음 CC0(`LICENSE-SOUNDS`). 원본: https://github.com/maximilianfeix/plinkfx . v39부터 게임 효과음으로 쓴다(`js/feel.js`).
