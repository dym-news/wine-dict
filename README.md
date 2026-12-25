# 와인 백과사전

인터넷 없이도 볼 수 있는 와인 사전입니다. https://dym-news.github.io/wine-dict/ 를 폰에서 열어 홈 화면에 추가해 쓰세요.
마신 기록과 보유 목록은 쓰는 사람의 폰에만 저장되며 이곳에 올라오지 않습니다.

- 맨 위 폴더의 `index.html`, `sw.js`, `manifest.webmanifest`, `icon-*.png`: 폰에서 열리는 앱 파일
- `src/`: 고칠 때 쓰는 원본. 와인은 `wines.txt`, 가격은 `prices.txt`·`prices2.txt`, 정보원은 `sources.txt`, 화면은 `app.js`, 색과 글자는 `design.css` 맨 위
- `최신내용받기.bat`: 올라간 최신 내용을 PC 폴더로 받기
- 원본을 고친 뒤 `node src/build.js`를 실행하면 `out/web/`에 앱 파일이 새로 만들어집니다. 그 파일을 맨 위 폴더에 덮어쓰고 올리면 약 1분 안에 주소에 반영됩니다.
