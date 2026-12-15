"""Local-only starter conversion. Reads indexed series one at a time, using only terminal full states."""
import os, csv, json, pathlib, collections, re, sys
try:
    from compression import zstd
except ImportError:
    import zstandard as zstd

root=pathlib.Path(os.getenv("STL_DATA_DIR","../stl-hackathon-2026-grid-starter")).resolve()
target=pathlib.Path(os.getenv("STL_OUTPUT",str(root/"draftroom-local.json")))
if pathlib.Path.cwd() in target.resolve().parents:
    raise SystemExit("Keep match extracts outside the project.")
def key(s):return re.sub('[^a-z0-9]','',s.lower())
names={key(c[k]):c['id'] for c in json.load(open("src/catalog.json")) for k in ('name','id')}
def champ(c):
    return names.get(key(c.get('name','')))
def team(t):
    return 'Cloud9' if key(t) in ['cloud9','cloud9kia','c9'] else t

def ingest(path):
    state=None
    points=collections.defaultdict(list)
    # Full states and a narrow set of position-bearing events are all that we consume.
    with zstd.open(path,'rb') as f:
        for line in f:
            if not any(token in line for token in (b'"includesFullState":true',b'"includesFullState": true',b'player-completed-increaseLevel',b'player-completed-slayDragon',b'player-completed-slayRiftScuttler',b'grid-started-feed')):continue
            for ev in json.loads(line)['events']:
                if ev['type']=='grid-started-feed':
                    points.clear()
                    state=None
                s=ev.get('seriesState',{})
                if ev.get('includesFullState') and 'games' in s:state=s
                typ=ev['type']
                kind='Dragon' if typ=='player-completed-slayDragon' else 'Scuttle' if typ.startswith('player-completed-slayRiftScuttler') else 'Level' if typ=='player-completed-increaseLevel' else None
                if not kind:continue
                actor=ev.get('actor',{}).get('state',{})
                pos=actor.get('game',{}).get('position',{})
                games=s.get('games',[])
                if not pos or not games:continue
                g=next((g for g in games if not g.get('finished') and 'clock' in g),None)
                if not g:continue
                time=g['clock'].get('currentSeconds',0)
                if 0<time<=1200:
                    points[(g['id'],actor.get('teamId'))].append(dict(kind=kind,x=round(max(0,min(1,pos['x']/15000)),3),y=round(max(0,min(1,1-pos['y']/15000)),3),time=time))
    return state,points

seen=collections.Counter()
rows=[]
with (root/'lol/series.csv').open() as index:
    selected=[r for r in csv.DictReader(index) if 'Cloud9' in r['teams'] or 'FlyQuest' in r['teams']]
for row in selected:
    path=root/row['file']
    if not path.exists():
        seen['missing file']+=1;continue
    state,points=ingest(path)
    if not state or state.get('valid')!=True or not state.get('finished'):
        seen['invalid or unfinished series']+=1;continue
    seen['valid series']+=1
    labels={t['id']:team(t['name']) for t in state['teams']}
    for g in state['games']:
        if not g.get('finished') or g.get('forfeited') or len(g.get('teams',[]))!=2:continue
        actions=sorted(g.get('draftActions',[]),key=lambda a:a['sequenceNumber'])
        match=[]
        for t in g['teams']:
            def choices(typ):return [champ(a['draftable']) for a in actions if a['drafter']['id']==t['id'] and a['type']==typ and a.get('draftable')]
            picks,bans=choices('pick'),choices('ban')
            if len(picks)!=5 or len(bans)>5 or None in picks+bans or len(set(picks+bans))!=len(picks+bans):break
            players={champ(p['character']):p['name'] for p in t.get('players',[]) if p.get('character') and champ(p['character'])}
            match.append(dict(id=g['id'],series=row['series_id'],team=labels[t['id']],vs=next(v for k,v in labels.items() if k!=t['id']),patch=(g.get('titleVersion') or {}).get('name','Unknown'),n=g['sequenceNumber'],date=(g.get('startedAt') or row['scheduled_start'])[:10],side=t['side'].title(),win=t.get('won'),picks=picks,bans=bans,players=players,macro=points[(g['id'],t['id'])],source='GRID starter'))
        if len(match)==2 and all(1<=m['n']<=5 and m['side'] in ('Blue','Red') for m in match):
            rows.extend(match)
        else:seen['incomplete game']+=1
if not rows:raise SystemExit('No usable drafts. Run fetch.py or check STL_DATA_DIR.')
rows.sort(key=lambda m:m['date'],reverse=True)
target.write_text(json.dumps(rows,separators=(',',':')))
print(seen, len(rows)//2,'games,',target.stat().st_size,'bytes')
for who in ['Cloud9','FlyQuest']:
    matches=[m for m in rows if m['team']==who]
    print(who,len(matches),collections.Counter(x['kind'] for m in matches for x in m['macro']))
    for n in range(1,6):
        sub=[m for m in matches if m['n']==n]
        print(n,len(sub),collections.Counter(x for m in sub for x in m['picks']).most_common(3))
