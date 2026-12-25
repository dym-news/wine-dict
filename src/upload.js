/* PC 폴더의 내용을 GitHub에 올려 앱에 반영합니다. 업데이트올리기.bat이 실행합니다. */
const SITE = 'https://dym-news.github.io/wine-dict/';
const WAIT_SEC = 5, WAIT_TIMES = 40;             // 반영 확인: 5초 간격으로 최대 40번
const NAME = 'dym-news', MAIL = '354316482+dym-news@users.noreply.github.com'; // 공개 저장소라 실제 이메일 대신 씁니다
const BUILT = ['index.html', 'sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', '.nojekyll'];

const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const color = (n, t) => console.log(`\x1b[${n}m${t}\x1b[0m`);
const stop = (why, detail) => {
  color(31, '\n멈췄습니다: ' + why);
  if (detail) console.log(detail.trim());
  console.log('이 화면을 사진으로 찍어 Claude에게 보내 주세요.');
  process.exit(1);
};
const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', stdio: ['inherit', 'pipe', 'pipe'] });
  return { ok: r.status === 0, out: (r.stdout || '').trim(), err: r.error ? r.error.message : (r.stderr || '') + (r.stdout || '') };
};
const git = (...a) => run('git', ['-c', 'user.name=' + NAME, '-c', 'user.email=' + MAIL, '-c', 'core.quotepath=false', ...a]);
const must = (why, r) => r.ok ? r.out : stop(why, r.err);
const text = s => s.replace(/\r/g, '').trim();

/* 이미 저장소에 있는 파일의 변경만 담습니다. 폴더에 넣어 둔 개인 파일은 올라가지 않습니다. */
function commit(message) {
  must('바뀐 파일을 모으지 못했습니다.', git('add', '-u'));
  if (git('diff', '--cached', '--quiet').ok) return false;
  must('바뀐 내용을 저장하지 못했습니다.', git('commit', '-q', '-m', message));
  return true;
}

(async () => {
  if (!run('git', ['--version']).ok) stop('git이 설치되어 있지 않습니다.');

  console.log('1/4 최신 내용을 받습니다...');
  must('앱 파일을 정리하지 못했습니다.', git('checkout', 'HEAD', '--', ...BUILT)); // 어차피 다시 만드는 파일이라 되돌려 충돌을 막습니다
  commit('PC에서 원본 수정');
  const pull = git('pull', '--rebase', '-q', 'origin', 'main');
  if (!pull.ok) { git('rebase', '--abort'); stop('최신 내용을 받지 못했습니다. 인터넷이 끊겼거나 같은 곳을 양쪽에서 고쳤을 수 있습니다.', pull.err); }

  console.log('2/4 앱 파일을 만듭니다...');
  console.log('    ' + must('앱 파일을 만들지 못했습니다. src 폴더의 내용을 확인해야 합니다.', run(process.execPath, [path.join(__dirname, 'build.js')])));
  const ver = /const VER='([^']+)'/.exec(fs.readFileSync(path.join(__dirname, 'build.js'), 'utf8'))[1];
  const built = commit('앱 업데이트 ' + ver);
  const fresh = git('ls-files', '--others', '--exclude-standard').out;
  if (fresh) color(33, '    새 파일은 올리지 않았습니다:\n    ' + fresh.replace(/\n/g, '\n    '));

  console.log('3/4 GitHub에 올립니다...');
  if (must('올릴 내용을 확인하지 못했습니다.', git('rev-list', '--count', 'origin/main..HEAD')) === '0') console.log('    달라진 내용이 없어 올리지 않았습니다.');
  else {
    const push = git('push', '-q', 'origin', 'HEAD:main');
    if (!push.ok) {
      if (built) git('reset', '-q', 'HEAD~1'); // 만든 파일의 저장만 취소해 다음 실행 때 충돌을 막습니다. 고친 원본은 그대로입니다
      stop('GitHub에 올리지 못했습니다. 고친 내용은 PC에 그대로 있으니 다시 실행하면 됩니다.', push.err);
    }
  }

  console.log('4/4 앱 주소에 반영됐는지 확인합니다...');
  const mine = text(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'));
  for (let i = 0; i < WAIT_TIMES; i++) {
    if (i) await new Promise(r => setTimeout(r, WAIT_SEC * 1000));
    const now = await fetch(SITE + 'index.html?t=' + Date.now(), { cache: 'no-store' }).then(r => r.text()).catch(() => '');
    if (text(now) === mine) {
      color(32, `\n완료했습니다. ${ver} 버전이 ${SITE} 에 반영되어 있습니다.`);
      console.log("휴대폰에서 앱을 열면 '새 내용이 도착했습니다'가 뜹니다. '적용'을 누르세요.");
      return;
    }
  }
  color(33, `\n올리기는 끝났지만 아직 주소에 반영되지 않았습니다. 몇 분 뒤 ${SITE} 를 열어 확인해 주세요.`);
})();
