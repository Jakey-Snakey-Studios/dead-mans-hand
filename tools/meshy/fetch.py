# Download finished Meshy assets (needs assets.meshy.ai allowed), then optimize for iPad mini.
import json,subprocess,os
from concurrent.futures import ThreadPoolExecutor
S=json.load(open('state.json')); AN=json.load(open('anims.json'))
def M(*a):
    p=subprocess.run(['meshy',*a,'--output-schema','v1','--format','json','--no-update-check'],capture_output=True,text=True)
    try: return json.loads(p.stdout)
    except Exception: return {'ok':False,'error':p.stderr[-200:]}
jobs=[]
for k,v in S.items():
    g,n=k.split('/'); d=f'out/{g}/{n}'; os.makedirs(d,exist_ok=True)
    res,tid=v['final']
    jobs.append(('--resource',res,'--task-id',tid,'--asset','thumbnail.primary','--output',f'{d}/thumb.png'))
    jobs.append(('--resource',res,'--task-id',tid,'--model-format','glb','--output',f'{d}/model.glb'))
    if v.get('rig_done'):
        jobs.append(('--resource','rigging','--task-id',v['rig'],'--asset','result.rigged_character_glb_url','--output',f'{d}/rigged.glb'))
for key,a in AN.items():
    if not a.get('done'): continue
    k,aid=key.split('#'); g,n=k.split('/')
    jobs.append(('--resource','animate','--task-id',a['id'],'--asset','result.animation_glb_url','--output',f'out/{g}/{n}/anim_{aid}.glb'))
def dl(j):
    if os.path.exists(j[-1]): return 'skip'
    d=M('download',*j); return 'ok' if d.get('ok') else 'ERR '+j[-1]+' '+str(d.get('error'))[:120]
with ThreadPoolExecutor(8) as ex: r=list(ex.map(dl,jobs))
print(len(jobs),'files;',sum(x!='skip' and x.startswith('ok') for x in r),'downloaded;',[x for x in r if x.startswith('ERR')][:5])
