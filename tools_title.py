# makes snap/title.html, the title and loading screen: real footage of the game. python3 tools/title.py film/final [kbit]
import sys,base64,io,glob,subprocess,os
from PIL import Image
D=sys.argv[1]; KB=int(sys.argv[2]) if len(sys.argv)>2 else 2300; O='/home/claude/film/title'; os.makedirs(O,exist_ok=True); F=[f for s in 'abcde' for f in sorted(glob.glob(f'{D}/{s}_*.jpg'))]
open(O+'/l.txt','w').write(''.join("file '%s'\nduration 0.0416667\n"%os.path.abspath(f) for f in F)); V='format=yuv420p,hqdn3d=1.4:1.4:3:3,eq=contrast=1.05:saturation=1.07'
C=['ffmpeg','-y','-v','error','-r','24','-f','concat','-safe','0','-i',O+'/l.txt','-vf',V,'-r','24','-c:v','libx264','-preset','slow','-profile:v','high','-level','4.0','-pix_fmt','yuv420p','-b:v','%dk'%KB,'-maxrate','%dk'%int(KB*1.7),'-bufsize','%dk'%(KB*2),'-g','48','-passlogfile',O+'/p']
if '--html' not in sys.argv: subprocess.run(C+['-pass','1','-an','-f','null','/dev/null'],check=True); subprocess.run(C+['-pass','2','-an','-movflags','+faststart',O+'/t.mp4'],check=True)
mp4=open(O+'/t.mp4','rb').read()
def uri(f,w=1024,q=62): im=Image.open(f).convert('RGB'); im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS); b=io.BytesIO(); im.save(b,'WEBP',quality=q,method=6); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
A={s:sorted(glob.glob(f'{D}/{s}_*.jpg')) for s in 'abcde'}; ST=[uri(A['a'][0])]+[uri(A[s][int(len(A[s])*k)]) for s,k in (('b',.55),('d',.4),('e',.5))]
word=''.join('<span style="--n:%d">%s</span>'%(i,c) for i,c in enumerate('VIEWPOINT')); FN="'Manrope','Inter','Helvetica Neue',Arial,sans-serif"
FT=base64.b64encode(open('/home/claude/film/manrope.woff2','rb').read()).decode() # Manrope, SIL Open Font License 1.1
html='''<style>
@font-face{font-family:Manrope;font-weight:200 800;font-display:block;src:url(data:font/woff2;base64,@@FONT@@) format('woff2')}
#slt{position:fixed;inset:0;z-index:99990;background:#0b0e14;overflow:hidden;color:#fff;font-family:FN;transition:opacity .7s,transform .9s cubic-bezier(.4,0,.6,1);user-select:none;-webkit-user-select:none}#slt.out{opacity:0;transform:scale(1.07);pointer-events:none}
#slt .ph,#slt .ph i,#slt video,#slt .sh{position:absolute;inset:0}#slt .ph i{background:50% 45%/cover no-repeat;opacity:0;animation:slP 20s linear infinite;will-change:transform,opacity}@keyframes slP{0%{opacity:0;transform:scale(1)}3%,25%{opacity:1}29%{opacity:0;transform:scale(1.12)}100%{opacity:0;transform:scale(1.12)}}
#slt video{width:100%;height:100%;object-fit:cover;object-position:50% 45%;opacity:0;pointer-events:none}#slt video.on{opacity:1;transition:opacity .25s}
#slt .sh{background:linear-gradient(0deg,#070a10d9 0,#070a1073 24%,#070a1000 52%),linear-gradient(75deg,#070a10a6 0,#070a1000 48%)}
#slt .in{position:absolute;left:max(6vw,calc(env(safe-area-inset-left,0px) + 20px));right:20px;bottom:max(8vh,calc(env(safe-area-inset-bottom,0px) + 26px))}
#slt h1{font:200 min(9vw,19vh,112px)/1 FN;letter-spacing:.17em;margin:0 0 min(4vh,26px) -.05em;color:#fff;text-shadow:0 2px 24px #0007;white-space:nowrap}#slt h1 span{display:inline-block;animation:slW 1s calc(.05s*var(--n) + .05s) cubic-bezier(.2,.75,.2,1) both}@keyframes slW{from{opacity:0;transform:translate3d(0,26%,0)}to{opacity:1;transform:none}}
#slt .ft{position:relative;min-height:52px}#slt .ld{pointer-events:none;position:absolute;left:2px;top:14px;font:500 16px/1.4 FN;color:#e6e9ee;transition:opacity .3s;text-shadow:0 1px 6px #000a}#slt.ok .ld{opacity:0}
#slt .bt{position:relative;z-index:1;display:flex;flex-wrap:wrap;align-items:center;gap:12px;opacity:0;transform:translateY(10px);transition:opacity .5s .1s,transform .6s .1s cubic-bezier(.2,.75,.2,1);pointer-events:none}#slt.ok .bt{opacity:1;transform:none;pointer-events:auto}
#slt .go{font:600 17px FN;min-height:52px;padding:0 34px;border-radius:12px;border:0;background:#fff;color:#0d1016;cursor:pointer;transition:transform .15s}#slt .go:active{transform:scale(.96)}#slt .fr{background:#ffffff26;color:#fff;box-shadow:inset 0 0 0 1px #ffffff47}#slt .fr[hidden]{display:none}
#slt input{width:150px;margin-left:10px;font:500 16px FN;color:#fff;background:none;border:0;border-bottom:1px solid #ffffff73;border-radius:0;padding:10px 2px;outline:none;user-select:text;-webkit-user-select:text}#slt input::placeholder{color:#ffffffb8}#slt input:focus{border-color:#fff}
#slt .br{position:absolute;left:0;right:0;bottom:0;height:4px;background:#ffffff24;transition:opacity .6s .5s}#slt.ok .br{opacity:0}#slt .br i{display:block;height:100%;background:#fff;transform:scaleX(0);transform-origin:0 50%;will-change:transform}
@media (prefers-reduced-motion:reduce){#slt h1 span,#slt .ph i{animation:none}#slt .ph i:first-child{opacity:1}#slt video{display:none}}
</style>
<div id="slt"><div class="ph">@@STILLS@@</div><video muted playsinline webkit-playsinline loop autoplay preload="auto" tabindex="-1" aria-hidden="true"></video><div class="sh"></div><div class="in"><h1 aria-label="VIEWPOINT">@@WORD@@</h1><div class="ft"><div class="ld">Loading the city</div><div class="bt"><button class="go" disabled>Begin</button><button class="go fr" disabled>Free roam</button><input maxlength="14" placeholder="Your name" aria-label="Your name"></div></div></div><div class="br"><i></i></div></div>
<script type="text/plain" id="sltv">@@MP4@@</script>
<script>(function(){var v=document.querySelector('#slt video'),e=document.getElementById('sltv');try{var b=atob(e.textContent.trim()),n=b.length,a=new Uint8Array(n);for(var i=0;i<n;i++)a[i]=b.charCodeAt(i);e.remove();v.muted=v.defaultMuted=true;v.addEventListener('playing',function(){v.className='on'});v.addEventListener('error',function(){v.style.display='none'});v.src=URL.createObjectURL(new Blob([a],{type:'video/mp4'}));var p=v.play();p&&p.catch(function(){})}catch(x){}})()</script>'''
html=html.replace('FN;',FN+';').replace('FN}',FN+'}').replace('@@FONT@@',FT).replace('@@WORD@@',word).replace('@@STILLS@@',''.join('<i style="background-image:url(%s);animation-delay:%.1fs"></i>'%(u,-0.7 if i==0 else i*5-0.7) for i,u in enumerate(ST))).replace('@@MP4@@',base64.b64encode(mp4).decode())
open('/home/claude/snap/title.html','w').write(html); print(len(F),'frames',round(len(F)/24,1),'s, film',len(mp4)//1024,'KB, page',len(html)//1024,'KB')
