import json,subprocess,threading,time,os
from concurrent.futures import ThreadPoolExecutor
SETS={
 'dmh':[0,232,170,177,183,426,165],
 'mi_soldier':[0,98,234,170,177,184,426],
 'alien':[0,234,177,183],
 'zombie':[386,0,178,184],
 'baller':[0,16,13,61],
 'dmh_cover':[258,279,239,524,189,2,292],
 'dmh_hits':[185,180,188,178,179,171],  # round 3: more deaths and hit reactions  # round 2: cover idle, crouch aim, dynamite, crouch walk, death, alert, hand on gun
}
def setfor(k):
    g,n=k.split('/')
    if g=='dead-mans-hand': return SETS['dmh']
    if g=='slam-squad': return SETS['baller']
    if 'zombie' in n: return SETS['zombie']
    if 'alien' in n: return SETS['alien']
    return SETS['mi_soldier']
AF='anims.json'; L=threading.Lock()
AN=json.load(open(AF)) if os.path.exists(AF) else {}
def M(*a):
    p=subprocess.run(['meshy',*a,'--output-schema','v1','--format','json','--no-update-check'],capture_output=True,text=True)
    try: return json.loads(p.stdout)
    except Exception: return {'ok':False,'error':p.stdout[-200:]+p.stderr[-200:]}
def one(arg):
    k,rig,aid=arg; key=f'{k}#{aid}'
    with L: st=AN.setdefault(key,{})
    if st.get('done'): return
    if not st.get('id'):
        d=M('animate','create','--rig-task-id',rig,'--action-id',str(aid),'--async')
        if not d.get('ok'): st['err']=str(d.get('error'))[:200]; return
        r=d['result']; st['id']=(r.get('submission') or {}).get('task_id') or r.get('task_id')
        with L: json.dump(AN,open(AF,'w'),indent=1)
    d=M('animate','wait',st['id'],'--timeout','1200')
    st['done']=bool(d.get('ok')); 
    if not d.get('ok'): st['err']=str(d.get('error'))[:200]
    with L: json.dump(AN,open(AF,'w'),indent=1)
S=json.load(open('state.json'))
import sys
if len(sys.argv)>2 and sys.argv[1]=='--set':
    keys=sys.argv[3:]; jobs=[(k,S[k]['rig'],a) for k in keys for a in SETS[sys.argv[2]]]
else:
    jobs=[(k,v['rig'],a) for k,v in S.items() if v.get('rig_done') for a in setfor(k)]
print(len(jobs),'animations',flush=True)
with ThreadPoolExecutor(10) as ex: list(ex.map(one,jobs))
print('ANIM FINISHED',sum(1 for v in AN.values() if v.get('done')),flush=True)
