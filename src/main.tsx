import React, {useState, useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {
    Swords,
    ScanEye,
    Layers3,
    Map,
    NotebookPen,
    Settings,
    Database,
    ChevronDown,
    Undo2,
    Redo2,
    RotateCcw,
    Save,
    Plus,
    Upload,
    Download,
    Trash2,
    Printer,
    FolderOpen,
    RefreshCw,
    Shield,
    ArrowLeftRight,
} from 'lucide-react'
import {blank, example, put, rewind, sample, validatePlan, type Plan, type Match} from './engine.ts'
import {readHistory,starter} from './import.ts'
import {Draft, type Edit} from './Draft.tsx'
import {Scout, Series, Macro, Prep} from './Views.tsx'
import {Modal, Select, Logo, download} from './ui.tsx'
import '@fontsource-variable/inter/index.css'
import './style.css'

const pages = ['Draft Room', 'Scouting', 'Series Planner', 'Macro Map', 'Match Prep'],
    icons = [Swords, ScanEye, Layers3, Map, NotebookPen]
type SavePoint = { label: string, p: Plan, at: string }

function read<T, >(key: string, def: T): T {
    try {
        return JSON.parse(localStorage.getItem('draftroom-' + key) ?? 'null') ?? def
    } catch {
        return def
    }
}

function App() {
    const [p, set] = useState<Plan>(() => read('plan', example())), [stored, save] = useState<SavePoint[]>(() => read('saved', [])), [records, data] = useState<Match[]>(() => read('history', []))
    const [page, go] = useState(0), [modal, open] = useState(''), [notice, notify] = useState(''), [err, error] = useState('')
    const [opp, setOpp] = useState(p.opp), [format, fmt] = useState(p.format), [fearless, mode] = useState(p.fearless), [side, blue] = useState(true), [label, setLabel] = useState('')
    const g = p.games[p.g], rows = records.length ? records : sample,
        teams = [...new Set(rows.map(x => x.team))].filter(t => t !== 'Cloud9'), close = () => {cancel.current?.abort();open('')}
    const edit: Edit = fn => {
        set(prev => {
            const n = structuredClone(prev);
            fn(n);
            return n
        })
    }
    const [busy,progress]=useState('')
    const cancel=React.useRef<AbortController|null>(null)
    const official=records.length>0&&records.every(m=>m.source==='GRID starter')
    const source=official?'GRID starter':records.length?'Imported data':'Demo data'
    const useRows=(rows:Match[])=>{
        const rival=rows.find(x=>x.team===p.opp)?.team??rows.find(x=>x.team!=='Cloud9')?.team
        if(!rival)throw Error('Include at least one opponent.')
        localStorage.setItem('draftroom-history',JSON.stringify(rows))
        data(rows)
        if(p.opp!==rival)newPlan(blank(rival))
        close()
        notify('Loaded '+rows.length+' team drafts. Previous plan saved.')
    }
    const loadStarter=async()=>{
        const control=new AbortController()
        cancel.current=control
        error('');progress('Reading series index…')
        try{
            const history=await starter((k,n)=>progress('Processing series '+k+' of '+n),control.signal)
            control.signal.throwIfAborted()
            useRows(history)
            save([{p,label:'Before GRID · '+p.opp,at:new Date().toLocaleString()},...stored])
        }catch(e){if(!control.signal.aborted)error('Could not load GRID. '+(e as Error).message+' Try the local import described in Setup.')}
        finally{progress('');cancel.current=null}
    }
    const props = {p, edit, rows, open, go}
    useEffect(() => {
        try {
            localStorage.setItem('draftroom-plan', JSON.stringify(p));
            localStorage.setItem('draftroom-saved', JSON.stringify(stored))
        } catch {
            notify('Storage full. Export the draft to keep your changes.')
        }
    }, [p, stored])
    useEffect(() => {
        if (notice) {
            const t = setTimeout(() => notify(''), 3300);
            return () => clearTimeout(t)
        }
    }, [notice])
    useEffect(() => {
        error('');
        setLabel('');
        setOpp(p.opp);
        fmt(p.format);
        mode(p.fearless);
        blue(g.side)
    }, [modal])
    useEffect(() => {
        window.scrollTo(0, 0)
    }, [page])
    const newPlan = (d: Plan) => {
        set(d);
        go(0);
        close()
    }
    const start = () => {
        const d = blank(opp, format, fearless);
        d.games[0].side = side;
        newPlan(d)
    }

    function changeGame(k: number) {
        if (k > 0 && p.games[k - 1].a.length < 20) {
            notify('Complete Game ' + k + ' before drafting Game ' + (k + 1) + '.');
            return
        }
        edit(d => {
            d.g = k
        })
    }

    const later = p.games.slice(p.g + 1).some(x => x.a.length)
    const result = (win: string) => {
        edit(d => {
            d.games[d.g].win = win;
            if (d.g < d.format - 1 && d.games.filter(x => x.win === win).length < Math.ceil(d.format / 2)) d.g++
        });
        close();
        notify('Result recorded for ' + win)
    }
    const backup = () => {
        save([{p, label: label.trim() || p.opp + ' · Game ' + (p.g + 1), at: new Date().toLocaleString()}, ...stored]);
        close();
        notify('Draft saved to your library')
    }
    const load = async (f: File, history = false) => {
        try {
            if (history) {
                useRows(await readHistory(f))
            } else {
                newPlan(validatePlan(JSON.parse(await f.text())));
                notify('Draft imported')
            }
            save([{p, label: 'Before import · ' + p.opp, at: new Date().toLocaleString()}, ...stored])
        } catch (e) {
            error((e as Error).message)
        }
    }
    const upload = (history = false) => <label className="btn file"><Upload
        size={17}/>{history ? 'Import match history' : 'Import draft'}<input type="file" accept=".json,.jsonl,.zst"
                                                                             onChange={e => {
                                                                                 const f = e.target.files?.[0];
                                                                                 if (f) load(f, history);
                                                                                 e.target.value = ''
                                                                             }}/></label>
    const tabs = <div className="games">{p.games.map((game, k) => <button key={k} className={p.g === k ? 'current' : ''}
                                                                          onClick={() => changeGame(k)}
                                                                          title={game.win ? game.win + ' won' : game.a.length + ' actions'}>
        <span>Game </span>{k + 1}{game.win && <i className={game.win === 'Cloud9' ? 'win' : 'loss'}/>}</button>)}</div>
    return <>
        <header>
            <div className="nav">
                <button className="brand" onClick={() => go(0)}><Logo who="Cloud9"/>Draftroom</button>
                <nav>{pages.map((x, k) => {
                    const Icon = icons[k];
                    return <button className={page === k ? 'on' : ''} onClick={() => go(k)} key={x}><Icon size={18}/>{x}
                    </button>
                })}</nav>
                <div className="navright">
                    <button className="data" onClick={() => open('data')}><Database
                        size={15}/>{source}<ChevronDown size={14}/></button>
                    <button className="icon" aria-label="Settings" title="Series settings"
                            onClick={() => open('settings')}><Settings size={20}/></button>
                </div>
            </div>
        </header>
        <main>
            <div className="heading">
                <div className="title"><h1>{pages[page]}</h1>
                    <button className="badge" onClick={() => open('settings')}><Shield
                        size={15}/>{p.fearless ? 'Fearless' : 'Standard'}</button>
                </div>
                {(page === 0 || page === 2) && tabs}
                <div className="actions">{page === 0 && <>
                    <button className="icon" title="Undo" aria-label="Undo" disabled={!g.a.length}
                            onClick={() => later ? open('undo') : edit(d => rewind(d))}><Undo2/></button>
                    <button className="icon" title="Redo" aria-label="Redo" disabled={!g.future.length}
                            onClick={() => edit(d => {
                                put(d, g.future.at(-1)!, true)
                            })}><Redo2/></button>
                    <button className="icon" title="Reset game" aria-label="Reset game" onClick={() => open('reset')}>
                        <RotateCcw/></button>
                    <div className="sep"/>
                </>}
                    {page === 4 ?
                        <button className="primary" onClick={() => window.print()}><Printer/>Print report</button> : <>
                            <button className="icon outline" title="Draft library" aria-label="Draft library"
                                    onClick={() => open('library')}><FolderOpen/></button>
                            <button className="primary" onClick={() => open('save')}><Save size={17}/>Save draft
                            </button>
                        </>}</div>
            </div>
            {page === 0 ? <Draft key={p.g + '-' + p.opp + '-' + p.fearless} {...props}/> : page === 1 ?
                <Scout {...props}/> : page === 2 ? <Series {...props} stored={stored}/> : page === 3 ?
                    <Macro {...props}/> : <Prep {...props}/>}
            <footer>
                <span>{source} · {rows.filter(m => m.team === p.opp).length} {p.opp} games</span>
                <button onClick={() => open('method')}>Methodology & sources</button>
            </footer>
        </main>
        {notice && <div className="toast" role="status">{notice}</div>}
        {modal && <Modal title={({
            settings: 'Series settings',
            save: 'Save draft',
            library: 'Draft library',
            reset: 'Reset game?',
            undo: 'Undo earlier pick?',
            method: 'Methodology & sources',
            data: 'Match data',
            result: 'Who won Game ' + (p.g + 1) + '?',
            new: 'Start a new series',
            example: 'Restore demo series?'
        } as Record<string, string>)[modal]} close={close}>
            {modal === 'save' && <form onSubmit={e => {
                e.preventDefault();
                backup()
            }}><p>Keep a snapshot of all games and coaching notes in this browser.</p><label>Scenario name<input
                autoFocus maxLength={70} value={label} placeholder={p.opp + ' · Game ' + (p.g + 1)}
                onChange={e => setLabel(e.target.value)}/></label>
                <div className="buttons">
                    <button type="button" className="btn" onClick={() => download('draftroom.json', p)}><Download/>Export
                        JSON
                    </button>
                    <button className="primary"><Save/>Save draft</button>
                </div>
            </form>}
            {modal === 'library' && <>
                <div className="buttons">{upload()}
                    <button className="primary" onClick={() => open('new')}><Plus/>New series</button>
                </div>
                {!stored.length &&
                    <p>Save a scenario to reopen it here and compare it in Series Planner.</p>}{stored.map((s, i) =>
                <div className="saved" key={i}>
                    <button onClick={() => newPlan(s.p)}>{s.label}<small>{s.at}</small></button>
                    <button title="Export" onClick={() => download('draftroom.json', s.p)}><Download/></button>
                    <button title="Delete snapshot" onClick={() => save(stored.filter((_, k) => k !== i))}><Trash2/>
                    </button>
                </div>)}</>}
            {modal === 'settings' && <><p>Cloud9 vs {p.opp} · Best
                of {p.format} · {p.fearless ? 'Fearless' : 'Standard'}</p>
                <button className="rowbtn" disabled={!!g.a.length} onClick={() => edit(d => {
                    d.games[d.g].side = !g.side
                })}><ArrowLeftRight/>Swap sides<span>Cloud9 · {g.side ? 'Blue' : 'Red'}</span></button>
                {!!g.a.length && <small>Reset this game before changing sides.</small>}
                <button className="rowbtn" onClick={() => open('new')}><Plus/>New series</button>
                <button className="rowbtn" onClick={() => open('library')}><FolderOpen/>Draft library</button>
                <button className="rowbtn" onClick={() => open('data')}><Database/>Match data</button>
                <button className="rowbtn" onClick={() => open('example')}><RefreshCw/>Restore demo series</button>
            </>}
            {modal === 'new' && <><p>This replaces the open draft. Save a snapshot first to keep it.</p>
                <label>Opponent<Select label="Opponent" value={opp} options={teams} onChange={setOpp}/></label><label>Format<Select
                    label="Format" value={'Best of ' + format} options={['Best of 3', 'Best of 5']}
                    onChange={v => fmt(Number(v.at(-1)))}/></label><label>Rules<Select label="Rules"
                                                                                       options={['Fearless', 'Standard']}
                                                                                       value={fearless ? 'Fearless' : 'Standard'}
                                                                                       onChange={x => mode(x === 'Fearless')}/></label><label>Cloud9
                    starting side<Select label="Starting side" options={['Blue', 'Red']} value={side ? 'Blue' : 'Red'}
                                         onChange={x => blue(x === 'Blue')}/></label>
                <button className="primary full" onClick={start}>Start series</button>
            </>}
            {modal === 'result' && <>{['Cloud9', p.opp].map(who => <button className="rowbtn" key={who}
                                                                           onClick={() => result(who)}><Logo
                who={who}/>{who}</button>)}<p>The planner keeps all {p.format} games available for what-if
                scenarios.</p></>}
            {['reset', 'undo', 'example'].includes(modal) && <>
                <p>{modal === 'example' ? 'This replaces the active draft and switches to demo data.' : (modal === 'reset' ? 'Clear all actions in Game ' + (p.g + 1) + '?' : 'Remove the last selection?') + (later ? ' Later drafts will also be cleared to keep picks legal.' : '')}</p>
                <div className="buttons">
                    <button className="btn" onClick={close}>Cancel</button>
                    <button className="primary" onClick={() => {
                        if (modal === 'example') {
                            data([]);
                            localStorage.removeItem('draftroom-history');
                            newPlan(example())
                        } else edit(d => rewind(d, modal === 'reset'));
                        close()
                    }}>Confirm
                    </button>
                </div>
            </>}
            {modal === 'data' && <>
                <p>{official?'Official GRID starter · '+new Set(records.map(r=>r.series)).size+' series · '+new Set(records.map(r=>r.series+'/'+r.id)).size+' games. The board is a practice scenario.':records.length?'Using '+records.length+' imported team drafts.':'Demo mode uses simulated matches. Load the official history for scouting.'}</p>
                <h3>Cloud9 × GRID</h3>
                <p>For authorized hackathon participants and judges. Download Cloud9 and FlyQuest series directly from the <a href="https://github.com/cloud9esports/stl-hackathon-2026-grid-starter" target="_blank" rel="noreferrer">official starter</a> under its data license. About 45 MB. Processing and storage stay in this browser.</p>
                <button className="primary full" disabled={!!busy} onClick={loadStarter}><Database/>{busy||'Load GRID starter'}</button>
                {busy?<button className="rowbtn" onClick={close}>Cancel download</button>:<>
                <p>Alternatively, import a local series (.jsonl.zst) or prepared JSON history. Import saves the current plan.</p>
                <div className="buttons">{upload(true)}
                    <button className="btn" onClick={() => download('sample-history.json', sample.slice(0, 10))}>Sample
                        JSON
                    </button>
                </div>
                <button className="rowbtn" onClick={() => open('example')}>Load demo series</button></>}
            </>}
            {modal === 'method' && <><p>Champion art, map and names come from Riot Data Dragon 16.24.1. Role tags are
                curated and can be reassigned. Team marks are used for identification.</p><p>Pick and ban rates use the
                selected team’s filtered games. The planner counts distinct picks by role. Low samples are flagged below
                five games.</p><p>Priority favors open positions, past picks, pairings, game number and opponent denial.
                Bans favor frequent rival picks and discount Cloud9 comfort. These are planning heuristics, not win
                probabilities. A star marks each of the top three suggestions.</p><p>Fearless removes both teams’
                previous picks for the series. Bans expire after each game.</p></>}
            {err && <p className="error" role="alert">{err}</p>}
        </Modal>}
    </>
}

createRoot(document.getElementById('root')!).render(<App/>)
