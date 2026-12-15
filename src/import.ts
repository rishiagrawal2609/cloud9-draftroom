import {Decompress} from 'fzstd'
import {catalog, type Match} from './engine.ts'

const norm = (x: unknown) => String(x ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')
const identify = (x: any) => catalog.find(c => [c.name, c.id, c.key].map(norm).includes(norm(x?.name ?? x?.id ?? x)))?.id
const teamName = (s: string) => ['cloud9', 'c9', 'cloud9kia'].includes(norm(s)) ? 'Cloud9' : s

export function parseHistory(text: string) {
    let parsed: any
    try {
        parsed = JSON.parse(text)
    } catch {
        parsed = text.trim().split(/\r?\n/).map(l => JSON.parse(l))
    }
    const records = Array.isArray(parsed) ? parsed : parsed.matches ?? [parsed]
    const games = new Map<string, Match>()
    const add = (m: Match) => {
        if (!m.team || !m.id || !Number.isInteger(m.n) || m.n < 1 || m.n > 5 || !['Blue', 'Red'].includes(m.side) || typeof m.team !== 'string' || typeof m.vs !== 'string') throw Error('Missing game number, side or team')
        const picks = m.picks.map(identify), bans = m.bans.map(identify)
        if (picks.length !== 5 || bans.length > 5 || [...picks, ...bans].some(x => !x) || new Set([...picks, ...bans]).size !== 5 + bans.length) throw Error('Invalid champion list in ' + m.id)
        const macro = m.macro?.filter(t => ['Ward', 'Path', 'Dragon','Scuttle','Level'].includes(t.kind) && [t.x, t.y].every(c => Number.isFinite(c) && c >= 0 && c <= 1) && Number.isFinite(t.time)) || []
        const team = teamName(m.team)
        games.set(m.series + '|' + m.id + '|' + team, {
            ...m,
            team,
            picks: picks as string[],
            bans: bans as string[],
            win: typeof m.win === 'boolean' ? m.win : null,
            patch: String(m.patch || 'Unknown'),
            date: String(m.date || '').slice(0, 10),
            macro
        })
    }
    for (const r of records) {
        if (r.picks) {
            add(r);
            continue
        }
        const s = r.data?.seriesState ?? r.seriesState ?? r
        if(s.valid===false)continue
        for (const g of s.games ?? []) {
            if (g.finished===false||g.forfeited||!g.draftActions || g.teams?.length !== 2) continue
            const label = (t: any) => s.teams?.find((a: any) => String(a.id) === String(t.id))?.name ?? t.name
            for (const t of g.teams) {
                const actions = g.draftActions.filter((a: any) => String(a.drafter?.id ?? a.drafter?.teamId ?? a.teamId ?? a.actor?.id) === String(t.id)).sort((a: any, b: any) => a.sequenceNumber - b.sequenceNumber)
                const select = (type: string) => actions.filter((a: any) => norm(a.type ?? a.action).includes(type)).map((a: any) => a.draftable?.name ?? a.champion?.name ?? a.target?.name ?? a.draftable?.id)
                const picks = select('pick')
                if (picks.length !== 5) continue
                const players: Record<string, string> = {}
                for (const player of t.players || []) {
                    const id = identify(player.character ?? player.champion);
                    if (id && player.name) players[id] = String(player.name)
                }
                add({
                    team: label(t),
                    vs: label(g.teams.find((a: any) => a.id !== t.id)) || 'Unknown',
                    players,
                    id: String(g.id ?? g.sequenceNumber),
                    series: String(s.id ?? r.seriesId ?? ''),
                    n: Number(g.sequenceNumber),
                    side: norm(t.side) === 'blue' ? 'Blue' : norm(t.side) === 'red' ? 'Red' : '',
                    patch: g.titleVersion?.name ?? g.patch ?? s.patch,
                    date: g.startedAt ?? s.startedAt,
                    picks,
                    bans: select('ban'),
                    win: t.won
                })
            }
        }
    }
    if (!games.size) throw Error('No complete team drafts found. Include draftActions, teams and game numbers.')
    return [...games.values()].sort((a, b) => b.date.localeCompare(a.date))
}

// Read GRID envelopes incrementally. A feed can be hundreds of MB once inflated.
export function feedReader(){
    let terminal:any
    const points=new Map<string,NonNullable<Match['macro']>>()
    const line=(s:string)=>{
        if(!/"includesFullState":\s*true|player-completed-(slayDragon|slayRiftScuttler|increaseLevel)|grid-started-feed/.test(s))return
        for(const e of JSON.parse(s).events??[]){
            if(e.type==='grid-started-feed'){terminal=null;points.clear()}
            const state=e.seriesState
            if(e.includesFullState&&state?.games)terminal=state
            const kind=e.type==='player-completed-slayDragon'?'Dragon':e.type?.startsWith('player-completed-slayRiftScuttler')?'Scuttle':e.type==='player-completed-increaseLevel'?'Level':''
            if(!kind)continue
            const g=state?.games?.find((x:any)=>!x.finished&&x.clock)
            const a=e.actor?.state,pos=a?.game?.position,time=g?.clock.currentSeconds
            if(!g||!pos||!(time>0&&time<=1200))continue
            const key=g.id+'/'+a.teamId
            const bound=(n:number)=>Math.min(1,Math.max(0,Math.round(n*1000)/1000))
            if(!points.has(key))points.set(key,[])
            points.get(key)!.push({kind,x:bound(pos.x/15000),y:bound(1-pos.y/15000),time})
        }
    }
    const finish=()=>{
        if(!terminal?.valid||!terminal?.finished)throw Error('No valid, finished GRID session.')
        const rows=parseHistory(JSON.stringify(terminal))
        return rows.map(m=>{
            const game=terminal.games.find((x:any)=>x.id===m.id)
            const team=game.teams.find((x:any)=>norm(x.side)===norm(m.side))
            return {...m,source:'GRID starter',macro:points.get(m.id+'/'+team.id)??[]}
        })
    }
    return {line,finish}
}
export async function readHistory(f:Blob){
    const head=new Uint8Array(await f.slice(0,512).arrayBuffer())
    const zstd=head[0]===40&&head[1]===181
    if(!zstd&&!new TextDecoder().decode(head).includes('"events"'))return parseHistory(await f.text())
    const reader=feedReader(),decoder=new TextDecoder()
    let pending=''
    const handle=(part:Uint8Array)=>{
        const lines=(pending+decoder.decode(part,{stream:true})).split('\n')
        pending=lines.pop()!
        for(const s of lines)reader.line(s)
    }
    if(zstd){
        const inflater=new Decompress(handle)
        const bytes=new Uint8Array(await f.arrayBuffer())
        for(let i=0;i<bytes.length;i+=32768)inflater.push(bytes.subarray(i,i+32768),i+32768>=bytes.length)
    }else{
        const stream=f.stream().getReader()
        while(true){const chunk=await stream.read();if(chunk.done)break;handle(chunk.value)}
    }
    reader.line(pending+decoder.decode())
    return reader.finish()
}
export async function starter(progress:(count:number,total:number)=>void,signal:AbortSignal){
    const base='https://raw.githubusercontent.com/cloud9esports/stl-hackathon-2026-grid-starter/main/'
    const get=async(path:string)=>{
        const res=await fetch(base+path,{signal,credentials:'omit',referrerPolicy:'no-referrer'})
        if(!res.ok)throw Error('Starter download failed. Import from a local checkout instead.')
        return res
    }
    const csv=await (await get('lol/series.csv')).text()
    const files=csv.split(/\r?\n/).filter(x=>/Cloud9|FlyQuest/.test(x)).map(x=>x.match(/lol\/events_\d+_grid\.jsonl\.zst/)?.[0]).filter((x):x is string=>!!x)
    if(!files.length)throw Error('No matching series in the repository index.')
    const result:Match[]=[]
    for(let k=0;k<files.length;k+=3){
        const parts=await Promise.all(files.slice(k,k+3).map(async f=>(await get(f)).blob()))
        for(const [j,part] of parts.entries()){
            signal.throwIfAborted()
            result.push(...await readHistory(part))
            progress(k+j+1,files.length)
            await new Promise(resolve=>setTimeout(resolve,10))
        }
    }
    return result.sort((a,b)=>b.date.localeCompare(a.date))
}
