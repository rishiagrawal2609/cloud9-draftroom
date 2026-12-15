import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {example,validatePlan,locks,put,rewind,team,blue,ids,blank,ban,rank,stats,unavailable,sample,assign,futurePool} from '../src/engine.ts'
import {parseHistory} from '../src/import.ts'
const game=p=>p.games[p.g]
function complete(p){
 while(game(p).a.length<20)assert.ok(put(p,ids.find(c=>!unavailable(p).has(c))))
}
test('20 ordered actions and role assignment on both sides',()=>{
 assert.equal(blue.map(x=>x?'B':'R').join(''),'BRBRBR'+'BRRBBR'+'RBRB'+'RBBR')
 const p=example();complete(p)
 for(const side of [true,false]){
 assert.equal(team(game(p),side).length,5);assert.equal(team(game(p),side,true).length,5)
 assert.equal(new Set(assign(game(p),side)).size,5)}
 assert.equal(put(p,'Zoe'),false)
})
test('Game 5 has 40 Fearless locks and ordinary bans return',()=>{
 const p=blank()
 for(let i=0;i<5;i++){p.g=i;assert.equal(locks(p).length,i*10)
 if(i){assert.ok(!unavailable(p).has(p.games[i-1].a[0]));assert.ok(!put(p,p.games[i-1].a[6]))}
 complete(p)}
 assert.deepEqual(validatePlan(p),p)
})
test('Standard mode permits previous picks and still rejects duplicates',()=>{
 const p=blank('FlyQuest',3,false);complete(p);p.g++;assert.ok(put(p,p.games[0].a[6]));assert.ok(!put(p,p.games[0].a[6]))
})
test('rewind discards dependent actions, preserves notes and supports redo',()=>{
 const p=example();p.g=0;p.notes[1]='Hold';rewind(p);assert.equal(p.games[1].a.length,0);assert.equal(p.notes[1],'Hold');assert.equal(game(p).win,undefined)
 assert.ok(put(p,game(p).future.at(-1),true));assert.equal(game(p).future.length,0)
})
test('reject illegal or incomplete series imports',()=>{
 const p=example();p.games[1].a[0]=p.games[0].a[6];assert.throws(()=>validatePlan(p))
 p.games[0].a=[];assert.throws(()=>validatePlan(p))
})
test('recommendations remain legal and preserve future alternatives',()=>{
 const p=example(),blocked=unavailable(p),rec=rank(p,sample)
 assert.ok(rec.every(c=>!blocked.has(c.id)));assert.equal(rec[0].id,'Jinx')
 const f=futurePool(p,sample,'Cloud9','Jinx');assert.equal(f.role,3);assert.ok(!f.left.includes('Jinx'));assert.ok(f.left.includes('Ashe'))
})
test('simulated match history has no cross-team duplicates or reused picks',()=>{
 for(let i=0;i<sample.length;i+=2){
 const pair=sample.slice(i,i+2)
 assert.equal(new Set(pair.flatMap(x=>[...x.picks,...x.bans])).size,20)
 const past=sample.slice(0,i).filter(x=>x.series===pair[0].series).flatMap(m=>m.picks)
 assert.ok(pair.every(m=>[...m.picks,...m.bans].every(c=>!past.includes(c))))
 }
})
test('GRID fixture deduplication, draft order, side and win counts',()=>{
 const event=fs.readFileSync('tests/simulated-state.json','utf8')
 const rows=parseHistory(event+event);assert.equal(rows.length,2)
 const c=rows.find(x=>x.team==='Cloud9');assert.equal(c.side,'Red');assert.equal(c.win,true)
 assert.deepEqual(c.picks,team(example().games[0],true))
 assert.equal(stats(rows).find(x=>x.id==='Xayah').w,1)
 assert.throws(()=>parseHistory('[]'))
})
test('assets match complete catalog',()=>{for(const id of ids){assert.ok(fs.existsSync('public/champions/'+id+'.png'));assert.ok(fs.existsSync('public/splash/'+id+'.webp'))}})
test('real envelope layout only consumes the terminal valid state and resets sessions',async()=>{
 const {feedReader}=await import('../src/import.ts')
 const reader=feedReader(),state=JSON.parse(fs.readFileSync('tests/simulated-state.json','utf8')).seriesState
 state.valid=true;state.finished=true
 const send=e=>reader.line(JSON.stringify({seriesId:state.id,events:[e]}))
 send({type:'series-ended-game',includesFullState:true,seriesState:state})
 send({type:'grid-ended-feed',includesFullState:true})
 assert.equal(reader.finish().length,2)
 send({type:'grid-started-feed',includesFullState:true})
 assert.throws(()=>reader.finish())
 send({type:'series-ended-game',includesFullState:true,seriesState:{...state,valid:false}})
 assert.throws(()=>reader.finish())
})
