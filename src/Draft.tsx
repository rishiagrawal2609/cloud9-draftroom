import React, {useEffect, useState} from 'react'
import {
    Ban,
    Check,
    Clock3,
    Info,
    Lightbulb,
    LockKeyhole,
    Pause,
    Play,
    Plus,
    Search,
    Sparkles,
    X,
    LayoutGrid,
    Star,
    ArrowLeftRight
} from 'lucide-react'
import {
    assign, futurePool,
    ban,
    blue,
    catalog,
    champs,
    locks,
    name,
    put,
    rank,
    roles,
    team,
    unavailable,
    type Match,
    type Plan
} from './engine.ts'
import {Logo, Modal, Portrait, Role, Select} from './ui.tsx'

export type Edit = (fn: (d: Plan) => void) => void
export type Props = { p: Plan, edit: Edit, rows: Match[], open: (s: string) => void, go: (i: number) => void }

function Timer() {
    const [left, time] = useState(30), [running, toggle] = useState(false)
    useEffect(() => {
        if (!running || !left) return;
        const t = setTimeout(() => time(left - 1), 1000);
        return () => clearTimeout(t)
    }, [running, left])
    return <button className={'timer ' + (left < 6 ? 'red' : '')}
                   title={left === 0 ? 'Reset timer' : running ? 'Pause timer' : 'Start timer'} onClick={() => {
        if (!left) {
            time(30);
            toggle(false)
        } else toggle(!running)
    }}><Clock3 size={16}/> 0:{String(left).padStart(2, '0')}{running && left ? <Pause size={13}/> : <Play size={13}/>}
    </button>
}

const focus: Record<string, string> = {
    Gnar: '60% 62%',
    Vi: '57% 20%',
    Ahri: '62% 17%',
    Renekton: '57% 31%',
    Sejuani: '60% 7%',
    Azir: '60% 11%',
    Kaisa: '63% 8%',
    Jinx: '68% 27%',
    Braum: '56% 25%'
}

export function Draft({p, edit, rows, open, go}: Props) {
    const [q, search] = useState(''), [role, filter] = useState(-1), [sort, order] = useState('Priority'), [selected, choose] = useState(''), [swap, setSwap] = useState<{
        c: boolean,
        r: number
    } | null>(null), [showLocked, show] = useState(false)
    const g = p.games[p.g], i = g.a.length, done = i === 20, c9 = blue[i] === g.side, b = ban(i),
        active = c9 ? 'Cloud9' : p.opp
    const disabled = unavailable(p), prev = locks(p)
    const recommendations = React.useMemo(() => rank(p, rows), [p, rows])
    const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
    const sorted = sort === 'A–Z' ? catalog.map(c => c.id) : [...recommendations].sort((a, b) => sort === 'Opponent' ? (c9 ? b.threat - a.threat : b.p - a.p) : sort === 'C9 picks' ? (c9 ? b.p - a.p : b.threat - a.threat) : 0).map(x => x.id).concat([...disabled])
    const pool = sorted.filter(id => (role < 0 || champs[id].roles.includes(role)) && normalize(name(id) + id).includes(normalize(q)) && (!showLocked || prev.includes(id)))
    const grid = React.useRef<HTMLDivElement>(null)
    useEffect(() => {
        grid.current?.scrollTo(0, 0)
    }, [q, role, sort, i, showLocked])
    const pick = selected && !disabled.has(selected) ? selected : ''

    function confirm() {
        if (pick) {
            edit(d => put(d, pick));
            choose('');
            filter(-1);
            search('');
            show(false)
        }
    }

    const keys = (e: KeyboardEvent) => {
        if (document.querySelector('dialog')) return;
        if (e.key === 'Escape') {
            choose('');
            search('')
        }
        if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') {
            if (pick) confirm(); else if (pool.length === 1 && !disabled.has(pool[0])) choose(pool[0])
        }
    }
    useEffect(() => {
        window.addEventListener('keydown', keys);
        return () => window.removeEventListener('keydown', keys)
    })

    function panel(c: boolean) {
        const side = g.side === c, who = c ? 'Cloud9' : p.opp, slots = assign(g, c), bans = team(g, c, true),
            turn = c === c9 && !done
        const suggestion = pick && champs[pick].roles.find(r => !slots[r])
        const next = typeof suggestion === 'number' ? suggestion : slots.indexOf('')
        return <section className={'team panel ' + (side ? 'blue' : 'red')}>
            <div className="teamtitle"><Logo who={who}/>
                <div><h2>{who}</h2><span className="side"><i/>{side ? 'Blue' : 'Red'} side</span></div>
                <div className="wins" title="Games won">{Array.from({length: Math.ceil(p.format / 2)}, (_, k) => <i
                    key={k} className={p.games.filter(x => x.win === who).length > k ? 'won' : ''}/>)}</div>
            </div>
            <div className="bans">
                <div className="eyebrow">Bans</div>
                <div className="banlist">{roles.map((_, k) => <div key={k}
                                                                   className={'ban ' + (turn && b && bans.length === k ? 'turn' : '')}
                                                                   title={name(bans[k]) || 'Ban ' + (k + 1)}>{bans[k] ? <>
                    <Portrait id={bans[k]}/><i/></> : <Ban size={17}/>}</div>)}</div>
            </div>
            <div className="slots">{slots.map((id, r) => {
                const act = turn && !b && next === r, champ = id || (act ? pick : '')
                return <button key={r} className={'slot ' + (id ? 'filled' : act ? 'turn' : 'waiting')}
                               disabled={!id && !act}
                               title={id ? 'Reassign ' + name(id) : act ? 'Choose from the champion pool' : roles[r]}
                               onClick={() => id ? setSwap({c, r}) : document.getElementById('search')?.focus()}>
                    {champ && <img className="art" style={{
                        objectPosition: focus[champ] || '58% 30%',
                        width: focus[champ] ? '150%' : '116%',
                        left: ({
                            Gnar: -37,
                            Vi: -27,
                            Ahri: -18,
                            Sejuani: -12,
                            Azir: -35,
                            Kaisa: -4,
                            Renekton: -31
                        } as Record<string, number>)[champ] + '%'
                    }} src={'./splash/' + champ + '.webp'} alt=""/>}
                    <div className="shade"/>
                    <div className="slotcopy"><Role r={r}/>
                        <div>
                            <small>{roles[r]}</small><strong>{champ ? name(champ) : act ? 'Picking…' : 'Awaiting pick'}</strong>
                        </div>
                    </div>
                    {act && !champ && <span className="plus"><Plus size={18}/></span>}{id &&
                    <ArrowLeftRight className="swap" size={16}/>}</button>
            })}</div>
        </section>
    }

    const turnText = done ? 'Draft complete' : active + (b ? ' to ban' : ' to pick')
    const signal = recommendations.find(x => x.id === pick) ?? recommendations[0]
    const forecast=pick&&!b&&!done&&p.fearless&&p.g+1<p.format?futurePool(p,rows,active,pick):null
    return <>
        <div className="board">{panel(true)}
            <section className="pool panel">
                <div className="pooltitle spread">
                    <div className={'turnline ' + (blue[i] ? 'blue' : 'red')}>{done ? <Check/> : <i className="pulse"/>}
                        <h3>{turnText}</h3></div>
                    {!done && <Timer key={i}/>}</div>
                <div className="tools"><label className="search"><Search size={18}/><input id="search"
                                                                                           aria-label="Search champions"
                                                                                           value={q} onChange={e => {
                    search(e.target.value);
                    choose('')
                }} placeholder="Search champions..."/>{q &&
                    <button onClick={() => search('')} aria-label="Clear search"><X size={16}/></button>}</label>
                    <Select label="Sort champions" value={sort} onChange={order}
                            options={['Priority', 'A–Z', 'Opponent', 'C9 picks']}/></div>
                <div className="rolebar">{['All', ...roles].map((r, k) => <button title={r} key={r}
                                                                                  onClick={() => filter(k - 1)}
                                                                                  className={role === k - 1 ? 'active' : ''}>{k ?
                    <Role r={k - 1}/> : <LayoutGrid size={16}/>}<span>{r}</span></button>)}</div>
                <div className="gridwrap" ref={grid}>
                    <div className="grid">{pool.map(id => {
                        const locked = prev.includes(id), off = disabled.has(id),
                            priority = recommendations.slice(0, 3).some(x => x.id === id)
                        return <button key={id} className={'champ ' + (pick === id ? 'chosen' : '')}
                                       disabled={off || done}
                                       title={name(id) + (locked ? ' · Locked in game ' + (1 + Math.floor(prev.indexOf(id) / 10)) : off ? ' · Already drafted' : priority ? ' · Recommended' : '')}
                                       aria-label={name(id)} onClick={() => choose(id === pick ? '' : id)}>
                            <div><Portrait id={id}/>{locked ? <LockKeyhole/> : off ? <Ban/> : priority ?
                                <Star className="star" size={14}/> : null}</div>
                            <span>{name(id)}</span></button>
                    })}</div>
                    {!pool.length && <div className="empty">No matching champions.
                        <button onClick={() => {
                            filter(-1);
                            search('');
                            show(false)
                        }}>Clear filters
                        </button>
                    </div>}</div>
                <div className="poolbottom">{!done ? <>
                    <button className={'lockcount ' + (showLocked ? 'active' : '')} title="Filter by previous picks"
                            disabled={!prev.length} onClick={() => {
                        show(!showLocked);
                        filter(-1);
                        search('');
                        choose('')
                    }}><LockKeyhole size={16}/>{showLocked ? 'Show all' : prev.length + ' locked'}</button>
                    <button className="primary confirm" onClick={confirm} disabled={!pick}>{b ? <Ban size={17}/> :
                        <LockKeyhole
                            size={16}/>}{b ? 'Ban' : 'Lock in'} {pick ? name(pick) : b ? 'champion' : 'pick'}</button>
                </> : <button className="primary grow" onClick={() => open('result')}><Check size={18}/> Record result
                </button>}</div>
            </section>
            {panel(false)}</div>
        <div className="below">
            <section className="panel suggestion">
                <div className="spread"><h3><Sparkles
                    size={19}/> {done ? 'Draft review' : b ? 'Recommended bans' : 'Recommended picks'}</h3>
                    <button className="text" onClick={() => open('method')}><Info size={15}/> Method</button>
                </div>
                {done ? <p>Record a result or open the series plan to review both champion pools.</p> :
                    <div className="recs">{recommendations.slice(0, 3).map(x => <button key={x.id}
                                                                                        className={pick === x.id ? 'active' : ''}
                                                                                        onClick={() => {
                                                                                            choose(x.id);
                                                                                            filter(-1);
                                                                                            search('');
                                                                                            show(false)
                                                                                        }}><Portrait id={x.id}/>
                        <div>
                            <strong>{name(x.id)}</strong><small>{b ? x.threat + ' rival picks' : x.p + ' picks · ' + x.pair + ' paired'}</small>
                        </div>
                    </button>)}</div>}</section>
            <section className="panel insight">
                <div className="spread"><h3><Lightbulb size={19}/> Coach insight</h3>
                    <button className="text" onClick={() => go(1)}>View scouting</button>
                </div>
                {done ? <p>Both teams have locked their
                        compositions. {p.fearless ? 'All ten picks leave the pool for later games.' : 'Picks return next game.'}</p> :
                    <p>{b ? <>Consider banning <b>{name(signal.id)}</b>. {c9 ? p.opp : 'Cloud9'} picked it
                        in {signal.threat} of {signal.other} games, including {signal.late} in Game {p.g + 1}.</> : <>
                        <b>{name(signal.id)}</b> {signal.fit ? 'fills an open role' : 'requires a role swap'}. {active} picked
                        it
                        in {signal.p} of {signal.total} games{signal.pair ? ' and paired it with a current pick in ' + signal.pair + ' of them' : ''}.</>}</p>}
                {forecast && <small>After this pick, {active} retains {forecast.left.length} observed {roles[forecast.role].toLowerCase()} options for Game {p.g+2}, before further picks.</small>}
            </section>
        </div>
        {swap &&
            <Modal title={'Assign ' + name(assign(g, swap.c)[swap.r])} close={() => setSwap(null)}>{roles.map((r, k) =>
                <button key={r} className="rowbtn" onClick={() => {
                    edit(d => {
                        const game = d.games[d.g], slots = assign(game, swap.c);
                        [slots[k], slots[swap.r]] = [slots[swap.r], slots[k]];
                        slots.forEach((id, j) => {
                            if (id) game.slots[id] = j
                        })
                    });
                    setSwap(null)
                }}><Role r={k}/>{r}<span>{name(assign(g, swap.c)[k]) || 'Open'}</span></button>)}</Modal>}
    </>
}
