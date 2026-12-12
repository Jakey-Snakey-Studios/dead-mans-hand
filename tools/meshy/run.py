import json,subprocess,threading,time,sys,os
from concurrent.futures import ThreadPoolExecutor
exec(open('assets.py').read())
SF='state.json'; L=threading.Lock()
S=json.load(open(SF)) if os.path.exists(SF) else {}
def save():
    with L: json.dump(S,open(SF,'w'),indent=1)
def M(*a):
    for t in range(3):
        p=subprocess.run(['meshy',*a,'--output-schema','v1','--format','json','--no-update-check'],capture_output=True,text=True)
        try: d=json.loads(p.stdout)
        except Exception: d={'ok':False,'error':p.stdout[-300:]+p.stderr[-300:]}
        if d.get('ok') or 'insufficient' in str(d.get('error')): return d
        if 'wait' in a and 'timeout' in str(d.get('error')).lower(): continue
        time.sleep(5)
    return d
def create(res,*a):
    d=M(res,'create',*a,'--async')
    if not d.get('ok'): raise RuntimeError(f'{res} create: {str(d.get("error"))[:300]}')
    r=d['result']; return (r.get('submission') or {}).get('task_id') or r.get('task_id') or r.get('id')
def wait(res,tid):
    d=M(res,'wait',tid,'--timeout','1200')
    if not d.get('ok'): raise RuntimeError(f'{res} wait {tid}: {str(d.get("error"))[:300]}')
    return d['result']
def step(st,name,res,fn):
    if st.get(name+'_done'): return st[name]
    if not st.get(name): st[name]=fn(); save()
    wait(res,st[name]); st[name+'_done']=True; save(); return st[name]
def job(a):
    k=a['game']+'/'+a['key']; st=S.setdefault(k,{}); 
    try:
        char=a['kind']=='char'
        if a['key'] in IMG: src=['--image-url',IMG[a['key']]]
        else:
            img=step(st,'img','text-to-image',lambda: create('text-to-image','--ai-model','nano-banana-2','--prompt',a['prompt'],'--aspect-ratio','3:4' if char else '1:1',*(['--pose-mode','a-pose'] if char else [])))
            src=['--input-task-id',img]
        if a['q']=='hero':
            m=step(st,'model','image-to-3d',lambda: create('image-to-3d',*src,'--model-type','standard','--should-texture','true','--enable-pbr','true','--texture-resolution','2k','--pose-mode','a-pose','--target-formats','glb'))
            m=step(st,'remesh','remesh',lambda: create('remesh','--input-task-id',m,'--topology','triangle','--target-polycount','30000','--target-formats','glb'))
            last=('remesh',m)
        else:
            m=step(st,'model','image-to-3d',lambda: create('image-to-3d',*src,'--model-type','smart-topology','--target-polycount',str(a['poly']),'--should-texture','true','--enable-pbr','true','--texture-resolution','2k','--target-formats','glb',*(['--pose-mode','a-pose'] if char else [])))
            last=('image-to-3d',m)
        st['final']=list(last); save()
        if char and a.get('h') and a['key']!='alien_brute':
            step(st,'rig','rigging',lambda: create('rigging','--input-task-id',last[1],'--height-meters',str(a['h'])))
        st['status']='done'; save(); print('DONE',k,flush=True)
    except Exception as e:
        st['status']='error'; st['err']=str(e)[:400]; save(); print('ERR',k,str(e)[:200],flush=True)
only=sys.argv[1:] 
todo=[a for a in A if (not only or a['key'] in only) and S.get(a['game']+'/'+a['key'],{}).get('status')!='done']
with ThreadPoolExecutor(10) as ex: list(ex.map(job,todo))
print('ALL FINISHED',flush=True)
