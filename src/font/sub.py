import subprocess
S='/home/user/wine/src/'
txt=''.join(open(S+f,encoding='utf8').read() for f in ['app.js','study.js','wines.txt','sources.txt','vintage.txt','build.js'])
ks=''.join(bytes([a,b]).decode('euc-kr') for a in range(0xB0,0xC9) for b in range(0xA1,0xFF))
asc=''.join(map(chr,range(32,127)))+'·‘’“”…–—−×°℃€£¥₩→←↑↓•'+''.join(map(chr,range(0xC0,0x17F)))
han=set(c for c in txt if c>' ')
open('body.txt','w').write(ks+asc+''.join(han)); open('disp.txt','w').write(asc+''.join(han)+'가나다라마바사아자차카타파하ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ')
def r(i,t,o,*x): subprocess.run(['pyftsubset',i,'--text-file='+t,'--output-file='+o,'--flavor=woff2','--no-hinting','--desubroutinize',*x],check=True)
r('a/package/dist/public/variable/PretendardVariable.ttf','body.txt','ui.woff2','--layout-features=kern,tnum,calt,ccmp,mark,mkmk,locl')
r('c/package/src/MaruBuri-Bold.ttf','disp.txt','title.woff2','--layout-features=kern,ccmp')
