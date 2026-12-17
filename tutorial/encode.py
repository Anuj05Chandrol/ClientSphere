import imageio_ffmpeg,json,subprocess,wave,math,os,textwrap,sys
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
ff=imageio_ffmpeg.get_ffmpeg_exe()
def run(*args):
    subprocess.run([ff,'-hide_banner','-loglevel','error','-y',*map(str,args)],check=True)
def stamp(t):
    m,s=divmod(round(t*1000),60000)
    return f'{m//60:02}:{m%60:02}:{s//1000:02},{s%1000:03}'
def ms(n):return round(n*1000/6)
lessons=json.loads(Path('work/data.json').read_text('utf8'))
t=0
subs=[]
chap=[';FFMETADATA1','title=ClientSphere | From source code to sales workflow']
index=['# ClientSphere | Video chapters','','Open ClientSphere.mp4 with English captions enabled. Chapter times use minutes and seconds. The PDF starts with the overview on page 1 and the contents on page 2.','']
parts=[]
with wave.open('work/narration.wav','wb') as out:
    out.setparams((1,2,22050,0,'NONE','NONE'))
    for i,l in enumerate(lessons):
        start=t
        index.append(f"- {stamp(t/6)[3:8]}  {l['title']}  (PDF p. {i+2 if i else 1})")
        frames=[]
        for j,(label,script) in enumerate(l['steps']):
            n=i*3+j
            with wave.open(f'work/{n}.wav') as wav:
                assert wav.getframerate()==22050 and wav.getnchannels()==1
                length=wav.getnframes()
                data=wav.readframes(length)
            duration=math.ceil(length/3675)+4
            frames.append(duration)
            lead=3675
            out.writeframes(bytes(lead*2)+data+bytes((duration*3675-length-lead)*2))
            cues=textwrap.wrap(script,74,break_long_words=False)
            pos=0
            for cue in cues:
                a=(t+1)/6+pos/len(script)*length/22050
                pos+=len(cue)+1
                b=(t+1)/6+min(1,pos/len(script))*length/22050
                caption=textwrap.fill(cue,39)
                subs.append(f'{len(subs)+1}\n{stamp(a)} --> {stamp(b)}\n{caption}\n')
            t+=duration
        chap.extend(['[CHAPTER]','TIMEBASE=1/1000',f'START={ms(start)}',f'END={ms(t)}','title='+l['title']])
        part=f'work/part{i}.mp4'
        parts.append(f"file 'part{i}.mp4'")
        if Path(part).exists() and '--resume' in sys.argv:continue
        args=[]
        for j,k in enumerate(frames):
            args+=['-loop','1','-framerate',6,'-t',k/6,'-i',f'work/{i*3+j}.png']
        graph='[0:v][1:v][2:v]concat=n=3:v=1:a=0,fps=6,format=yuv420p[base]'
        dest='[base]'
        if l.get('clip'):
            a,b=map(int,l['clip'].split(','))
            args+=['-i','../evidence/demo-recordings/walkthrough.mp4']
            scale=min(3,(frames[0]-6)/(b-a))
            graph+=f';[3:v]trim=start_frame={a}:end_frame={b},setpts=(PTS-STARTPTS)*{scale},scale=1024:640,fps=6[clip];[base][clip]overlay=518:210:eof_action=pass:repeatlast=0[done]'
            dest='[done]'
        run(*args,'-filter_complex',graph,'-map',dest,'-frames:v',t-start,'-c:v','libx264','-threads',5,'-preset','ultrafast','-crf',15,'-pix_fmt','yuv420p','-r',6,part)
        print(i+1,l['title'],stamp(t/6),flush=True)
Path('work/parts.txt').write_text('\n'.join(parts))
Path('work/metadata.txt').write_text('\n'.join(chap),encoding='utf8')
Path('Chapters.md').write_text('\n'.join(index)+'\n',encoding='utf8')
Path('ClientSphere.srt').write_text('\n'.join(subs),encoding='utf8')
run('-f','concat','-safe',0,'-i','work/parts.txt','-i','work/narration.wav','-i','ClientSphere.srt','-f','ffmetadata','-i','work/metadata.txt','-map','0:v','-map','1:a','-map','2:s','-map_metadata',3,'-map_chapters',3,'-metadata:s:s:0','language=eng','-metadata:s:a:0','language=eng','-c:v','copy','-c:a','aac','-b:a','96k','-af','loudnorm=I=-17:TP=-2:LRA=8,aresample=44100','-c:s','mov_text','-movflags','+faststart','ClientSphere.mp4')
run('-xerror','-i','ClientSphere.mp4','-f','null','-')
print('Decoded successfully',t,'frames expected',len(subs),'cues',flush=True)
