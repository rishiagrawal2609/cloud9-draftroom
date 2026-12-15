// Package the static interface for direct file:// use. No match history is copied into a judge build.
import fs from 'node:fs'
import path from 'node:path'
const local=process.argv[2]==='--local'
const dest=path.resolve(local?'../Local-only':'../Submission/Draftroom')
fs.mkdirSync(dest,{recursive:true})
const built=fs.readFileSync('dist/index.html','utf8')
const js=fs.readFileSync('dist/'+built.match(/src="\.\/(assets\/index-.*?\.js)"/)[1],'utf8')
const css=fs.readFileSync('dist/'+built.match(/href="\.\/(assets\/index-.*?\.css)"/)[1],'utf8')
const cssInline=css.replace(/url\(\.\/([^)]+\.woff2)\)/g,(_,font)=>'url(data:font/woff2;base64,'+fs.readFileSync('dist/assets/'+font,'base64')+')')
let head=built.split('<script type=')[0]
let localOnly=''
if(local){
 const input=path.resolve(process.env.STL_DATA_DIR||'../stl-hackathon-2026-grid-starter','draftroom-local.json')
 const rows=JSON.parse(fs.readFileSync(input,'utf8'))
 if(!rows.every(m=>m.source==='GRID starter'))throw Error('Expected GRID records')
 const encoded=Buffer.from(JSON.stringify(rows)).toString('base64')
 localOnly='<script>try{if(!localStorage.getItem("draftroom-history")&&!localStorage.getItem("draftroom-local-seeded")){localStorage.setItem("draftroom-history",new TextDecoder().decode(Uint8Array.from(atob("'+encoded+'"),x=>x.charCodeAt(0))));localStorage.setItem("draftroom-local-seeded","true")}}catch{}</script>'
}
for(const item of ['champions','splash','logos','map.png'])fs.cpSync('dist/'+item,path.join(dest,item),{recursive:true})
const html=head+'<style>'+cssInline+'</style></head><body><div id="root"></div>'+localOnly+'<script type="module">'+js.replaceAll('</script','<\\/script')+'</script></body></html>'
fs.writeFileSync(path.join(dest,'index.html'),html)
console.log('Portable build ready',dest)
