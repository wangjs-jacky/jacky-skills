// Append linked learning cards to a JSON Canvas without rewriting existing cards.
import { readFile, writeFile, mkdir, open, rename, unlink, stat } from 'node:fs/promises';
import { join, resolve, relative, isAbsolute } from 'node:path';
import { randomUUID } from 'node:crypto';
const [library, input] = process.argv.slice(2);
if (!library) throw Error('Usage: node canvas.mjs SERIES_DIR|- [CARDS.json]');
let folder=library;
if (library==='-') {
  folder=process.env.MOTION_VIDEO_SERIES;
  if (!folder) {
    const config=await readFile(new URL('../studio.local.json',import.meta.url),'utf8').catch(()=>null);
    if (config) folder=JSON.parse(config).seriesDir;
  }
  if (!folder) throw Error('Supply a series directory or set MOTION_VIDEO_SERIES');
}
const root=resolve(folder), canvas=join(root,'series.canvas');
if (!input) { console.log(canvas); process.exit(0); }
const cards=JSON.parse(await readFile(input,'utf8'));
if (!Array.isArray(cards) || !cards.length) throw Error('Expected an array of new cards');
await mkdir(root,{recursive:true});
const lock=await open(canvas+'.lock','wx');
const temp=canvas+'.'+randomUUID()+'.tmp';
try {
  const raw=await readFile(canvas,'utf8').catch(error=>{if (error.code!=='ENOENT') throw error;return null;});
  const board=raw?JSON.parse(raw):{nodes:[],edges:[]};
  const lanes=['source','pattern','shot','feedback'];
  const colors=['4','5','2','3'];
  const used=new Set(board.nodes.map(n=>n.id));
  const newIds=new Set();
  for (const c of cards) {
    const lane=lanes.indexOf(c.kind);
    if (lane<0 || typeof c.id!=='string' || !/^[a-z0-9][a-z0-9_-]{0,80}$/.test(c.id) || used.has(c.id) || !c.title?.trim() || !c.body?.trim()) throw Error('Invalid or existing card: '+c.id);
    const x=lane*510;
    const y=Math.max(0,...board.nodes.filter(n=>n.x<x+440 && n.x+n.width>x).map(n=>n.y+n.height+52));
    const lines=c.body.split('\n').reduce((n,s)=>n+Math.max(1,Math.ceil(s.length/22)),0);
    board.nodes.push({id:c.id,type:'text',x,y,width:440,height:Math.max(180,82+lines*27),color:colors[lane],text:'## '+c.title+'\n\n'+c.body});
    used.add(c.id);newIds.add(c.id);
    if (c.file) {
      const path=relative(root,resolve(root,c.file));
      if (!path || path.startsWith('..') || isAbsolute(path) || !(await stat(join(root,path))).isFile()) throw Error('Expected existing file within series directory: '+c.file);
      const id=c.id+'-media';
      if(used.has(id)) throw Error('Duplicate media card: '+id);
      const text=board.nodes[board.nodes.length-1];
      board.nodes.push({id,type:'file',file:path,x,y:y+text.height+36,width:440,height:255});
      used.add(id);
      board.edges.push({id:randomUUID(),fromNode:c.id,fromSide:'bottom',toNode:id,toSide:'top',label:'片段'});
    }
  }
  for (const c of cards) for (const link of c.from??[]) {
    if (!used.has(link.id) || link.id===c.id || !link.label?.trim()) throw Error('Invalid incoming link: '+c.id);
    board.edges.push({id:randomUUID(),fromNode:link.id,fromSide:'right',toNode:c.id,toSide:'left',label:link.label});
  }
  await writeFile(temp,JSON.stringify(board,null,2)+'\n',{flag:'wx'});
  const check=await readFile(canvas,'utf8').catch(error=>{if(error.code!=='ENOENT')throw error;return null;});
  if (check!==raw) throw Error('Canvas changed while preparing cards. Reload it and retry.');
  await rename(temp,canvas);
  console.log(JSON.stringify({canvas,added:[...newIds]}));
} finally {
  await unlink(temp).catch(()=>{});
  await lock.close(); await unlink(canvas+'.lock');
}
