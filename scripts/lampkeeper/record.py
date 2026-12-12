"""Create local voice takes on macOS. Existing files are reused."""
from pathlib import Path
import json, subprocess, tempfile
root=Path(__file__).resolve().parents[2]
out=root/'public/lampkeeper/voices'
out.mkdir(exist_ok=True)
for key,(lang,text,*_) in json.loads((root/'src/lampkeeper/voices.json').read_text()).items():
    dst=out/(key+'.mp3')
    if dst.exists(): continue
    with tempfile.TemporaryDirectory() as folder:
        tmp=folder+'/take.aiff'
        subprocess.run(['say','-v',{'el':'Melina','it':'Alice','tr':'Yelda'}[lang],'-r','156','-o',tmp,text],check=True)
        subprocess.run(['ffmpeg','-loglevel','error','-i',tmp,'-af','highpass=f=75,loudnorm=I=-16:LRA=9:TP=-2','-ar','32000','-ac','1','-b:a','72k','-y',str(dst)],check=True)
        print(key,dst.stat().st_size)
