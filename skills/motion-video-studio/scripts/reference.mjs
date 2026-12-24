// Index a reference interval using its presentation timestamps and extract checkable neighbors.
import { spawn, execFileSync } from 'node:child_process';
import { createInterface } from 'node:readline';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const [input, startArg, endArg, directory, ...frameArgs]=process.argv.slice(2);
const start=Number(startArg), end=Number(endArg), picked=frameArgs.map(Number);
if (!directory || !Number.isFinite(start) || !Number.isFinite(end) || start<0 || end<=start ||
    picked.some(f=>!Number.isInteger(f)||f<0)) throw Error('Usage: reference.mjs VIDEO START_SECONDS END_SECONDS NEW_DIRECTORY [GLOBAL_FRAME ...]');
const source=resolve(input), output=resolve(directory);
const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=time_base','-of','json',source],{encoding:'utf8'}));
const timeBase=meta.streams[0]?.time_base;
if (!timeBase) throw Error('Missing first video stream');
const [num,den]=timeBase.split('/').map(Number);
const probe=spawn('ffprobe',['-v','error','-select_streams','v:0','-show_frames','-show_entries','frame=best_effort_timestamp','-of','compact=p=1:nk=0',source],{stdio:['ignore','pipe','inherit']});
const done=new Promise((accept,reject)=>{probe.on('close',accept);probe.on('error',reject);});
let count=0, firstPts;
const interval=[];
for await (const line of createInterface({input:probe.stdout})) {
  if (!line.startsWith('frame|')) continue;
  const match=line.match(/(?:^|\|)best_effort_timestamp=(-?\d+)/);
  if(!match) {probe.kill();throw Error('Untraceable source timestamp at frame '+count);}
  const pts=Number(match[1]);
  if(firstPts===undefined) firstPts=pts;
  const seconds=(pts-firstPts)*num/den;
  if(seconds>=start && seconds<end) interval.push({frame:count,pts,seconds});
  count++;
}
if(await done!==0 || !interval.length) throw Error('No decoded frames in requested interval');
const first=interval[0].frame,last=interval.at(-1).frame;
if(picked.some(f=>f<first||f>last))throw Error('Requested frame is outside selected interval');
const keys=picked.length?picked:[first,interval[Math.floor(interval.length/2)].frame,last];
const selected=[...new Set(keys.flatMap(n=>[n-1,n,n+1]).filter(n=>n>=0&&n<count))].sort((a,b)=>a-b);
await mkdir(output);
const filter='select='+selected.map(n=>'eq(n\\,'+n+')').join('+')+',scale=640:-2';
execFileSync('ffmpeg',['-nostdin','-v','error','-i',source,'-map','0:v:0','-vf',filter,'-fps_mode','vfr','-frames:v',String(selected.length),join(output,'view-%03d.jpg')]);
const screenshots=selected.map((frame,i)=>({frame,file:'view-'+String(i+1).padStart(3,'0')+'.jpg'}));
const report={source,timeBase,firstPts,totalDecodedFrames:count,start,end,interval,screenshots,review:'candidate frames, awaiting visual interpretation'};
await writeFile(join(output,'reference.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({intervalFrames:interval.length,selectedFrames:selected,output}));
