# 공유하기 · 노트북에서 열기

앱(옷 스와이프 + 코디 보드)을 친구에게 보여 주거나, 다른 컴퓨터(노트북)에서 보고 이어서 작업하는 방법.

## 1. 맥에서 공유 주소 만들기 (친구·노트북에서 바로 보기)

맥미니 터미널에서:

```bash
cd ~/viet && npm run share
```

- 1~2분 뒤 `공유 주소: https://○○○.trycloudflare.com` 이 나온다. 이 주소를 친구에게 보내거나 노트북 브라우저에서 연다.
- **맥이 켜져 있고 이 창이 열려 있는 동안만** 열린다. 공유하는 동안 맥 잠자기는 자동으로 막힌다.
- 끝내려면 그 터미널 창에서 `Ctrl + C`.
- 주소는 켤 때마다 바뀐다. 다시 켜면 새 주소를 보낸다.
- 주소를 아는 사람은 누구나 열 수 있다 (무작위 주소라 추측은 어렵다). 앱 안의 상품 사진·가격은 쇼핑몰(클래식블랑) 것이므로 **필요한 사람에게만** 보낸다.
- 무료 임시 주소(Cloudflare Quick Tunnel)라 가끔 한 번에 안 열린다. 스크립트가 3번까지 다시 시도하고, 그래도 안 되면 잠시 뒤 다시 실행한다.
- 완성본(빌드)만 공개하고 개발 서버는 공개하지 않는다. 보는 사람마다 보관함·코디 선택은 각자의 브라우저에 따로 저장된다.

준비물(맥미니에는 이미 있음): Node.js(`npm install` 한 번), cloudflared(`brew install cloudflared`), 상품 데이터(`public/catalog`, 아래 3번).

## 2. 노트북에서 보기만 할 때

맥에서 1번으로 공유 주소를 만든 뒤, 노트북 브라우저에서 그 주소를 연다. 노트북에 설치할 것은 없다.

## 3. 노트북에서 직접 실행·작업할 때

코드와 작업 기록(CLAUDE.md)은 GitHub에 있다. **상품 사진·카탈로그는 저작권 때문에 GitHub에 올리지 않았으므로** 노트북에서 한 번 다시 받는다.

맥 노트북 기준 (터미널에서 순서대로):

```bash
git clone https://github.com/kjd1374/viet.git ~/viet && cd ~/viet && npm install
```

```bash
cd ~/viet/factory && python3 -m pip install pillow numpy
```

```bash
cd ~/viet/factory && python3 crawl_cafe24.py --site https://classic-blanc.com --cat top=25 --cat bottom=58 --cat dress=26 --cat outer=57 --per 5 --out in-sample/real --source-name 클래식블랑
```

```bash
cd ~/viet/factory && python3 publish_board.py --items in-sample/real/items.json
```

```bash
cd ~/viet && npm run dev
```

- 마지막 명령 뒤 브라우저에서 http://localhost:5173 을 연다.
- 상품 받기(세 번째 명령)는 약 15분. 쇼핑몰 상품 목록이 바뀌었으면 고르는 상품이 맥미니와 조금 다를 수 있다.
- 이미 받은 적이 있으면 `cd ~/viet && git pull` 로 최신 코드만 받으면 된다.
- 노트북에서도 공유하려면 cloudflared 설치 후 `npm run share` (Windows는 Git Bash에서).
- Claude에게 이어서 시킬 때: "CLAUDE.md 읽고 이어서 하자". 작업 후에는 commit·push 해야 다른 컴퓨터에서 보인다.
