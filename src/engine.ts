import list from './catalog.json' with {type: 'json'}

export const catalog = list, ids = list.map(x => x.id), champs = Object.fromEntries(list.map(c => [c.id, c]))
export const name = (id: string) => champs[id]?.name || id
export const roles = ['Top', 'Jungle', 'Mid', 'Bot', 'Support']
export const blue = 'BRBRBRBRRBBRRBRBRBBR'.split('').map(x => x === 'B')
export const ban = (i: number) => i < 6 || i >= 12 && i < 16
export type Game = { a: string[], future: string[], side: boolean, slots: Record<string, number>, win?: string }
export type Plan = { opp: string, format: number, fearless: boolean, games: Game[], notes: string[], g: number }
export const empty = (side = true): Game => ({a: [], future: [], side, slots: {}})
export const blank = (opp = 'FlyQuest', format = 5, fearless = true): Plan => ({
    opp,
    format,
    fearless,
    g: 0,
    games: Array.from({length: format}, () => empty()),
    notes: Array(format).fill('')
})

export function example() {
    const p = blank()
    p.games[0] = {
        ...empty(false),
        a: 'Yone Azir Rumble Vi Poppy Varus Rell Xayah Rakan Jax MonkeyKing Maokai Tristana Syndra Ezreal Corki Jhin Orianna KSante Taliyah'.split(' '),
        win: 'Cloud9'
    }
    p.games[1].a = 'Aurora Skarner Kalista Yone Rumble Leona Ahri Kaisa Sejuani Gnar Vi Azir Nautilus Alistar Poppy Ashe Renekton'.split(' ')
    p.g = 1
    return p
}

export function team(g: Game, c9: boolean, b = false) {
    return g.a.filter((_, i) => (g.side === blue[i]) === c9 && ban(i) === b)
}

export function locks(p: Plan, g = p.g) {
    return p.fearless ? p.games.slice(0, g).flatMap(x => x.a.filter((_, i) => !ban(i))) : []
}

export function unavailable(p: Plan) {
    return new Set([...locks(p), ...p.games[p.g].a])
}

export function assign(g: Game, c9: boolean) {
    const result = Array<string>(5).fill(''), picks = team(g, c9)
    for (const id of picks) if (g.slots[id] != null) result[g.slots[id]] = id
    for (const id of picks) if (!result.includes(id)) {
        const r = champs[id].roles.find(r => !result[r])
        result[r ?? result.indexOf('')] = id
    }
    return result
}

export function put(p: Plan, id: string, redo = false) {
    const g = p.games[p.g]
    if (g.a.length >= 20 || !ids.includes(id) || unavailable(p).has(id) || !p.games.slice(0, p.g).every(x => x.a.length === 20)) return false
    g.a.push(id)
    if (redo) g.future.pop(); else g.future = []
    return true
}

export function rewind(p: Plan, reset = false) {
    const g = p.games[p.g]
    if (reset) p.games[p.g] = empty(g.side)
    else if (g.a.length) {
        const id = g.a.pop()!;
        g.future.push(id);
        delete g.slots[id];
        delete g.win
    }
    for (let i = p.g + 1; i < p.format; i++) p.games[i] = empty(p.games[i].side)
}

export function validatePlan(o: Plan) {
    if (![3, 5].includes(o.format) || o.games.length !== o.format || typeof o.opp !== 'string' || !o.opp.trim() || o.opp.length > 50 || typeof o.fearless !== 'boolean' || !Number.isInteger(o.g) || !o.games[o.g]) throw Error('Invalid series settings')
    const p = blank(o.opp, o.format, o.fearless)
    for (const [i, g] of o.games.entries()) {
        p.g = i
        if (!Array.isArray(g.a) || typeof g.side !== 'boolean' || typeof o.notes[i] !== 'string') throw Error('Incomplete game')
        const x = p.games[i];
        x.side = g.side
        for (const id of g.a) if (!put(p, id)) throw Error('Illegal action in game ' + (i + 1))
        for (const t of [true, false]) for (const id of team(x, t)) {
            const r = g.slots?.[id]
            if (Number.isInteger(r) && r >= 0 && r < 5 && !team(x, t).some(y => x.slots[y] === r)) x.slots[id] = r
        }
        if (g.a.length === 20 && [o.opp, 'Cloud9'].includes(g.win || '')) x.win = g.win
        p.notes[i] = o.notes[i]
    }
    p.g = o.g
    if (p.games.slice(0, p.g).some(g => g.a.length < 20)) throw Error('Earlier games are incomplete')
    return p
}

export type Match = {
    id: string,
    series: string,
    n: number,
    date: string,
    patch: string,
    team: string,
    vs: string,
    side: string,
    picks: string[],
    bans: string[],
    win: boolean | null,
    source?: string,
    opening?: string,
    players?: Record<string, string>,
    macro?: { kind: string, x: number, y: number, time: number }[]
}
export const opponents = ['FlyQuest', 'Team Liquid', 'Gen.G']
const pools = [
    'Gnar Renekton KSante Jax Rumble Ambessa Ornn Sion Camille Gwen Jayce Aatrox'.split(' '),
    'Vi Sejuani MonkeyKing Maokai XinZhao Skarner JarvanIV Nocturne Viego LeeSin Poppy Nidalee'.split(' '),
    'Ahri Azir Orianna Taliyah Yone Syndra Galio Aurora Corki Leblanc Viktor Akali'.split(' '),
    'Jinx Kaisa Varus Xayah Ezreal Ashe Kalista Jhin Zeri Lucian Caitlyn Sivir'.split(' '),
    'Rell Rakan Nautilus Leona Alistar Braum Renata Thresh Lulu Nami Milio Bard'.split(' ')]

export function demo() {
    let seed = 871
    const rand = () => ((seed = seed * 16807 % 2147483647) / 2147483647)
    const all: Match[] = []
    for (const [j, opp] of opponents.entries()) for (let s = 0; s < 12; s++) {
        const used = new Set<string>(), score = [0, 0]
        for (let n = 1; n <= 5; n++) {
            const series = 'Practice-' + j + '-' + s, id = series + '-' + n
            const pairs = [[], []] as string[][]
            for (const [r, pool] of pools.entries()) for (const t of [0, 1]) {
                const shift = t ? 0 : (j * 3 + (r === 4 ? 2 : 1))
                const options = pool.slice(shift).concat(pool.slice(0, shift)).filter(c => !used.has(c))
                const pick = options[Math.floor(rand() ** 2.7 * Math.min(5, options.length))]
                pairs[t].push(pick);
                used.add(pick)
            }
            const win = rand() < 0.52 ? 0 : 1;
            score[win]++
            const banned = new Set<string>()
            for (const t of [0, 1]) {
                const bans: string[] = []
                const candidates = pools.flat().filter(x => !used.has(x) && !banned.has(x)).sort()
                while (bans.length < 5) {
                    let k = Math.floor(rand() ** 1.8 * candidates.length);
                    let b = candidates.splice(k, 1)[0] || ids.find(x => !used.has(x) && !banned.has(x))!;
                    banned.add(b);
                    bans.push(b)
                }
                const bot = rand() < [.78, .41, .61][j]
                let macro: NonNullable<Match['macro']> = []
                for (let i = 0; i < 9; i++) macro.push({
                    kind: 'Path',
                    x: 0.28 + i * 0.045 + rand() * .08,
                    y: (bot ? .42 + i * .047 : .65 - i * .05) + rand() * .07,
                    time: 60 + i * 20
                })
                for (let i = 0; i < 18; i++) {
                    const lower = rand() < (bot ? .71 : .35);
                    macro.push({
                        kind: 'Ward',
                        x: (lower ? .62 : .36) + (rand() - .5) * .33,
                        y: (lower ? .68 : .34) + (rand() - .5) * .32,
                        time: 40 + rand() * 1140
                    })
                }
                macro.push({kind: 'Dragon', x: .66, y: .69, time: 315 + rand() * 270})
                const order = [1, 2, 3, 0, 4]
                const first = Math.floor(rand() ** 2 * 5);
                order.unshift(...order.splice(first, 1))
                all.push({
                    id,
                    series,
                    n,
                    team: t ? 'Cloud9' : opp,
                    vs: t ? opp : 'Cloud9',
                    date: new Date(Date.UTC(2026, 10, 28 - 2 * s)).toISOString().slice(0, 10),
                    patch: s < 6 ? '16.23' : '16.22',
                    side: (n + s + t) % 2 ? 'Blue' : 'Red',
                    picks: order.map(r => pairs[t][r]),
                    bans,
                    win: t === win,
                    macro: t ? [] : macro
                })
            }
            if (score.includes(3)) break
        }
    }
    return all
}

export const sample = demo()

export function stats(matches: Match[]) {
    return list.map(({id}) => {
        const picked = matches.filter(m => m.picks.includes(id))
        return {
            id,
            p: picked.length,
            b: matches.filter(m => m.bans.includes(id)).length,
            first: picked.filter(m => (m.opening ?? m.picks[0]) === id).length,
            w: picked.filter(m => m.win === true).length,
            known: picked.filter(m => m.win != null).length
        }
    }).sort((a, b) => b.p - a.p || b.first - a.first || b.b - a.b)
}

export function rank(p: Plan, rows: Match[]) {
    const g = p.games[p.g], i = g.a.length, c9 = blue[i] === g.side
    const filter = (team: string) => rows.filter(m => m.team === team)
    const us = filter(c9 ? 'Cloud9' : p.opp), them = filter(c9 ? p.opp : 'Cloud9')
    const own = stats(us), enemy = stats(them), pool = team(g, c9), opp = team(g, !c9)
    const taken = assign(g, c9), blocked = unavailable(p)
    return own.filter(x => !blocked.has(x.id)).map(x => {
        const y = enemy.find(z => z.id === x.id)!
        const fit = champs[x.id].roles.some(r => !taken[r])
        const pair = us.filter(m => m.picks.includes(x.id) && pool.some(c => m.picks.includes(c))).length
        const late = (ban(i) ? them : us).filter(m => m.n === p.g + 1 && m.picks.includes(x.id)).length
        const denial = them.filter(m => m.picks.includes(x.id) && opp.some(c => m.picks.includes(c))).length
        const score = ban(i) ? y.p * 3 + y.first + denial + late * 2 - x.p * .5 : (fit ? 500 : 0) + x.p * 2 + y.p * .65 + pair + late * 2
        return {...x, score, fit, pair, late, threat: y.p, total: us.length, other: them.length, c9}
    }).sort((a, b) => b.score - a.score)
}

// A prospective estimate excludes picks from both teams. Ordinary bans will return.
export function futurePool(p: Plan, rows: Match[], who: string, choice: string) {
    const current = p.games[p.g]
    const picked = new Set([...locks(p), ...current.a.filter((_,i)=>!ban(i)), choice])
    const role = champs[choice].roles.find(r=>!assign(current,who==='Cloud9')[r]) ?? champs[choice].roles[0]
    const seen = new Set(rows.filter(m=>m.team===who).flatMap(m=>m.picks))
    return {role, left:[...seen].filter(c=>champs[c].roles.includes(role)&&!picked.has(c))}
}
