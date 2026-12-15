import {useState} from 'react'
import {
    ArrowLeftRight,
    ChartNoAxesColumn,
    ChevronRight,
    Download,
    Eye,
    Flag,
    LockKeyhole,
    MapPin,
    Plus,
    Route,
    Swords,
} from 'lucide-react'
import {
    ban,
    blue,
    champs,
    locks,
    name,
    rank,
    roles,
    stats,
    team,
    unavailable,
    type Plan
} from './engine.ts'
import type {Props} from './Draft.tsx'
import {Logo, Modal, Portrait, Role, Select, pct, download} from './ui.tsx'

function Lineup({ids}: { ids: string[] }) {
    return <div className="lineup">{ids.map(id => <span title={name(id)} key={id}><Portrait id={id}/></span>)}</div>
}

function Opp({p, open}: Pick<Props, 'p' | 'open'>) {
    return <button className="opponent" onClick={() => open('new')} title="Start a series against another team"><Logo
        who={p.opp}/>{p.opp}<ArrowLeftRight size={15}/></button>
}

function Notice({n}: { n: number }) {
    return <span className={'muted ' + (n < 5 ? 'warn' : '')}>{n} games{n < 5 ? ' · Small sample' : ''}</span>
}

export function Scout({p, rows, open}: Props) {
    const [rival, choose] = useState(p.opp), [game, setGame] = useState('All games'), [side, setSide] = useState('Both sides'), [patch, setPatch] = useState('All patches'), [count, limit] = useState('All dates'), [sort, order] = useState('Picks'), [id, show] = useState(''), [player, focus] = useState('All players')
    const all = rows.filter(m => m.team === rival)
    const filtered = all.filter(m => (patch === 'All patches' || m.patch === patch) && (side === 'Both sides' || side === m.side) && (game === 'All games' || 'Game ' + m.n === game)).slice(0, Number(count.split(' ')[1]) || undefined)
    const players = [...new Set(all.flatMap(m => Object.values(m.players ?? {})))]
    const ms = player === 'All players' ? filtered : filtered.filter(m => m.picks.some(c=>m.players?.[c]===player)).map(m => ({
        ...m,
        picks: m.picks.filter(x => m.players?.[x] === player),
        bans: [], opening:m.picks[0]
    }))
    const n = ms.length,
        table = stats(ms).filter(x => x.p + x.b > 0).sort((a, b) => sort === 'Bans' ? b.b - a.b : sort === 'First pick' ? b.first - a.first : b.p - a.p)
    const top = [...table].sort((a,b)=>b.p-a.p)[0], bans = [...table].sort((a, b) => b.b - a.b)[0],
        first = [...table].sort((a, b) => b.first - a.first)[0]
    const selected = ms.filter(x => x.picks.includes(id)), pairs = stats(filtered.filter(m=>selected.some(s=>s.id===m.id&&s.series===m.series))).filter(c => c.id !== id && c.p),
        alternates = stats(ms.filter(m => !m.picks.includes(id))).filter(x => x.p && champs[x.id].roles.some(k => champs[id]?.roles.includes(k)))
    return <>
        <div className="filters"><Logo who={rival}/><Select label="Scout team"
                                                            options={[...new Set(rows.map(x => x.team))]} value={rival}
                                                            onChange={x => {
                                                                choose(x);
                                                                focus('All players');
                                                                setPatch('All patches')
                                                            }}/><Select label="Game" value={game}
                                                                        options={['All games', ...roles.map((_, i) => 'Game ' + (i + 1))]}
                                                                        onChange={setGame}/><Select label="Side"
                                                                                                    value={side}
                                                                                                    options={['Both sides', 'Blue', 'Red']}
                                                                                                    onChange={setSide}/><Select
            label="Patch" value={patch} options={['All patches', ...new Set(all.map(x => x.patch))]}
            onChange={setPatch}/><Select label="Recent matches" value={count}
                                         options={['All dates', 'Last 5', 'Last 10', 'Last 20']}
                                         onChange={limit}/>{players.length > 0 &&
            <Select label="Player" value={player} options={['All players', ...players]} onChange={focus}/>}<Notice
            n={n}/></div>
        {!n ? <section className="panel block">No matches in this selection. Widen the filters to see
            results.</section> : <>
            <div
                className="metrics">{[[top, 'Most picked', top.p], [bans, 'Most banned', bans.b], [first, 'Opening pick', first.first]].map(([x, l, v]: any) =>
                <button key={l} disabled={!v} className="panel metric" onClick={() => show(x.id)}>{!!v &&
                    <Portrait id={x.id}/>}
                    <div><small>{l}</small><h3>{v ? name(x.id) : '—'}</h3></div>
                    <b>{pct(v, n)}</b></button>)}</div>
            <div className="split">
                <section className="panel block">
                    <div className="spread"><h3>Champion tendencies</h3><Select label="Rank by"
                                                                                options={['Picks', 'Bans', 'First pick']}
                                                                                value={sort} onChange={order}/></div>
                    <div className="scroll">
                        <table>
                            <thead>
                            <tr>
                                <th>Champion</th>
                                <th>Picks</th>
                                <th>Bans</th>
                                <th>First pick</th>
                                <th>Win rate</th>
                            </tr>
                            </thead>
                            <tbody>{table.map(x => <tr key={x.id} onClick={() => show(x.id)}>
                                <td>
                                    <button><Portrait id={x.id}/>{name(x.id)}</button>
                                </td>
                                <td><b>{pct(x.p, n)}</b> <small>{x.p}/{n}</small></td>
                                <td>{pct(x.b, n)}</td>
                                <td>{pct(x.first, n)}</td>
                                <td>{pct(x.w, x.known)}</td>
                            </tr>)}</tbody>
                        </table>
                    </div>
                </section>
                <section className="panel block"><h3><ChartNoAxesColumn/>Priority by game</h3><p>Most frequent picks by
                    game number across this team's history. Percentage shows the leading pick.</p>
                    {roles.map((_, i) => {
                        const set = all.filter(m => m.n === i + 1), best = stats(set).filter(x => x.p).slice(0, 3);
                        return <button className="shift" key={i} onClick={() => {
                            setGame('Game ' + (i + 1));
                            setSide('Both sides');
                            setPatch('All patches');
                            limit('All dates');
                            focus('All players')
                        }}>
                            <div>Game {i + 1}<small>{set.length} games</small></div>
                            <Lineup ids={best.map(x => x.id)}/><b>{best.length ? pct(best[0].p, set.length) : '—'}</b>
                        </button>
                    })}
                    <p><strong>{name(top.id)}</strong> appeared in {top.p} of {n} filtered
                        games. {top.first ? 'Prepare a first-rotation response.' : 'Check same-role alternatives before spending a ban.'}
                    </p></section>
            </div>
        </>}
        {id &&
            <Modal title={name(id) + ' · ' + rival} close={() => show('')}><p>Picked in {selected.length} of {n} games.
                Banned by {rival} in {ms.filter(m => m.bans.includes(id)).length}.</p>
                {[[pairs, 'Common pairings'], [alternates, 'Same-role picks when absent']].map(([set, title]: any) =>
                    <div key={title}><h3>{title}</h3>{set.slice(0, 3).map((x: any) => <button key={x.id}
                                                                                              className="rowbtn"
                                                                                              onClick={() => show(x.id)}>
                        <Portrait id={x.id}/>{name(x.id)}<span>{x.p} games</span></button>)}{!set.length &&
                        <p>No observations.</p>}</div>)}<h3>Match
                    evidence</h3>{ms.filter(m => m.picks.includes(id) || m.bans.includes(id)).map(m => <p
                    key={m.id + m.series}>{m.date} · vs {m.vs} ·
                    G{m.n} · {m.side} · {m.picks.includes(id) ? 'Picked' : 'Banned'} {m.players?.[id] || ''}<small>{m.series} / {m.id}</small>
                </p>)}</Modal>}
    </>
}

export function Series({p, edit, rows, go, open, stored}: Props & { stored: { p: Plan, label: string }[] }) {
    const [other, compare] = useState('Current scenario'), [who, view] = useState('Cloud9')
    const locked = locks(p), blocked = unavailable(p)
    const pool = [...new Set(rows.filter(m => m.team === who).flatMap(m => m.picks))]
    const choices = ['Current scenario', ...stored.map((s, k) => (k + 1) + '. ' + s.label)]
    const alt = stored[choices.indexOf(other) - 1]?.p
    return <>
        <div className="filters"><Opp p={p} open={open}/><span>Best of {p.format}</span><span>{locked.length} prior locks</span><Select
            label="Compare scenario" value={other} options={choices} onChange={compare}/>
            <button className="btn" onClick={() => open('new')}><Plus/>New series</button>
        </div>
        <div className="split">
            <section className="panel block"><h3><Layers/>Series timeline</h3>
                {p.games.map((x, k) => <button className={'timeline ' + (k === p.g ? 'playing' : '')} key={k}
                                               disabled={k > 0 && p.games[k - 1].a.length < 20} onClick={() => {
                    edit(d => {
                        d.g = k
                    });
                    go(0)
                }}>
                    <div>Game {k + 1}<small>{x.win ? x.win + ' won' : x.a.length === 20 ? 'Draft complete' : x.a.length ? x.a.length + ' / 20 actions' : 'Upcoming'}</small>
                    </div>
                    <div>{[true, false].map(t => <div className="line" key={String(t)}><Logo
                        who={t ? 'Cloud9' : p.opp}/><Lineup ids={team(x, t)}/></div>)}</div>
                    <span><LockKeyhole size={14}/>{locks(p, k).length}</span><ChevronRight size={18}/></button>)}
            </section>
            <section className="panel block">
                <div className="spread"><h3>Pool depth</h3><Select label="Team" options={['Cloud9', p.opp]} value={who}
                                                                   onChange={view}/></div>
                <p>Distinct historical picks still available in Game {p.g + 1}. Flex picks count in each supported
                    role.</p>
                {roles.map((r, k) => {
                    const total = pool.filter(x => champs[x].roles.includes(k)),
                        left = total.filter(x => !blocked.has(x));
                    return <div key={r} className="depth">
                        <div className="spread"><h4><Role r={k}/>{r}</h4><b
                            className={left.length <= 2 ? 'warn' : ''}>{left.length} / {total.length}</b></div>
                        <div className="bar"><i style={{width: pct(left.length, total.length)}}/></div>
                        <small>{left.map(name).join(', ') || 'No observed alternatives'}</small></div>
                })}</section>
        </div>
        {alt && <section className="panel block comparison"><h3>Scenario comparison</h3>{[p, alt].map((s, k) => <div
            key={k}><p>{k ? other : 'Current scenario'} · vs {s.opp} · G{s.g + 1} · {locks(s).length} locks
            · {pool.filter(id => !unavailable(s).has(id)).length} {who} options remaining</p><Lineup
            ids={s.games[s.g].a.filter((_, j) => !ban(j))}/></div>)}</section>}</>
}

function Layers() {
    return <Swords size={19}/>
}

export function Macro({p, rows, open}: Props) {
    const grid=rows.some(m=>m.macro?.some(x=>x.kind==='Level'||x.kind==='Scuttle'))
    const [t, time] = useState(600), [layer, select] = useState(grid?'Dragon':'Ward'), [n, game] = useState('All games')
    const ms = rows.filter(m => m.team === p.opp && (n === 'All games' || n === 'Game ' + m.n))
    const traces = ms.map(m => m.macro?.filter(x => x.kind === layer && x.time <= t).sort((a, b) => a.time - b.time) ?? []).filter(a => a.length)
    const events = traces.flat(), low = events.filter(x => x.y > .5).length
    return <>
        <div className="filters"><Opp p={p} open={open}/><Select label="Macro game" value={n}
                                                                 options={['All games', 'Game 1', 'Game 2', 'Game 3', 'Game 4', 'Game 5']}
                                                                 onChange={game}/><Notice n={ms.length}/></div>
        <div className="split macro">
            <section className="panel block">
                <div className="spread">{(grid?['Level','Scuttle','Dragon']:['Ward', 'Path', 'Dragon']).map((s, k) => <button key={k}
                                                                                          className={'btn ' + (layer === s ? 'active' : '')}
                                                                                          onClick={() => select(s)}>{[
                    <Eye/>, <Route/>, <Flag/>][k]}{(grid?['Level-ups','Scuttle','Dragon']:['Wards', 'Jungle paths', 'Dragon'])[k]}</button>)}</div>
                <div className="rift"><img src="./map.png" alt="Summoner's Rift"/>
                    <svg viewBox="0 0 100 100">
                        <defs>
                            <radialGradient id="heat">
                                <stop stopColor="#ffdb62" stopOpacity=".9"/>
                                <stop stopColor="#ff6240" offset=".45" stopOpacity=".56"/>
                                <stop offset="1" stopColor="#f84432" stopOpacity="0"/>
                            </radialGradient>
                        </defs>
                        {layer === 'Path' ? traces.map((a, k) => <polyline key={k}
                                                                           points={a.map(pt => pt.x * 100 + ',' + pt.y * 100).join(' ')}
                                                                           fill="none" stroke="#64eaff"
                                                                           strokeWidth=".55"
                                                                           opacity=".5"/>) : events.map((e, k) =>
                            <circle key={k} cx={e.x * 100} cy={e.y * 100} r={layer==='Level'?1.3:layer === 'Ward' ? 2.1 : 4}
                                    fill="url(#heat)"/>)}</svg>
                </div>
                <div className="line"><b>0:00</b><input aria-label="Time window" type="range" min="0" max="1200"
                                                        step="15" value={t}
                                                        onChange={e => time(+e.target.value)}/><b>{Math.floor(t / 60)}:{String(t % 60).padStart(2, '0')}</b>
                </div>
            </section>
            <section className="panel block"><h3><MapPin/>{p.opp} · {layer} analysis</h3>{events.length ? <><h1
                    className="big">{events.length}</h1>
                    <p>{layer==='Level'?'Player level-ups':layer==='Scuttle'?'Scuttle captures':layer === 'Ward' ? 'Ward placements' : layer === 'Path' ? 'Jungle position samples' : 'Dragon events'} in {traces.length} games
                        through {Math.floor(t / 60)}:{String(t % 60).padStart(2, '0')}.</p>{layer !== 'Dragon' ? <>
                        <p>{pct(low, events.length)} of observations fall on the bottom half of the map.</p><h3>Draft
                        implication</h3><p>Test a {low > events.length / 2 ? 'bot' : 'top'} lane with early wave control.
                        Review the routes before committing to a river fight.</p></> : <p>Median observed dragon time
                        is {Math.round(events.map(x => x.time).sort((a, b) => a - b)[Math.floor(events.length / 2)])} seconds.
                        Check lane priority before the setup window.</p>}</> :
                <p>No {layer.toLowerCase()} events for this window. Extend the time range or import positioned
                    events.</p>}<small>{grid?'Markers use the acting player’s position at the event. Level-ups show activity, not ward placements.':'The map uses the same orientation for both sides.'} Overlapping observations appear
                brighter.</small></section>
        </div>
    </>
}

export function Prep({p, rows, edit, open}: Props) {
    const ms = rows.filter(m => m.team === p.opp), best = stats(ms).filter(x => x.p), g = p.games[p.g],
        rec = rank(p, rows)
    return <>
        <div className="filters"><Opp p={p} open={open}/><span>Best of {p.format}</span><Notice n={ms.length}/>
            <button className="btn" onClick={() => download('match-plan.json', p)}><Download/>Export plan</button>
        </div>
        <section className="panel block report"><h2>Cloud9 vs {p.opp}</h2><p>{p.fearless ? 'Fearless' : 'Standard'} ·
            Game {p.g + 1} · Cloud9 on {g.side ? 'blue' : 'red'} side
            · {rows === sampleRows ? 'Simulated history' : rows[0]?.source==='GRID starter'?'GRID starter':'Imported history'}</p>
            <h3>Opponent priorities</h3>
            <div className="recs">{best.slice(0, 3).map(x => <div key={x.id}><Portrait id={x.id}/>
                <div>{name(x.id)}<small>{x.p} picks · {x.first} openers</small></div>
            </div>)}</div>
            {g.a.length < 20 &&
                <p>{g.side === blue[g.a.length] ? 'Cloud9' : p.opp} to {ban(g.a.length) ? 'ban' : 'pick'} · Shortlist
                    — {rec.slice(0, 3).map(x => name(x.id)).join(', ')}</p>}
            {p.games.map((x, i) => <div className="note" key={i}>
                <h3>Game {i + 1} {x.win ? ' · ' + x.win + ' won' : ''}</h3>{[true, false].map(t => <p key={String(t)}>
                <b>{t ? 'Cloud9' : p.opp}</b> · {team(x, t).map(name).join(', ') || 'No picks'}<br/>Bans
                · {team(x, t, true).map(name).join(', ') || '—'}</p>)}<textarea
                aria-label={'Game ' + (i + 1) + ' notes'} placeholder="Priority bans, lane matchups, contingencies…"
                value={p.notes[i]} onChange={e => {
                const value = e.target.value;
                edit(d => {
                    d.notes[i] = value
                })
            }}/>
                <div className="print">{p.notes[i]}</div>
            </div>)}</section>
    </>
}

import {sample as sampleRows} from './engine.ts'
