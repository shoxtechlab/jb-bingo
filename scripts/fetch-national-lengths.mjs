import fs from 'node:fs/promises';
const result={};
for(let start=1;start<=58;start+=25){
 const nums=Array.from({length:Math.min(25,59-start)},(_,i)=>start+i),titles=nums.map(n=>`国道${n}号`).join('|');
 const url=`https://ja.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2&titles=${encodeURIComponent(titles)}`;
 const response=await fetch(url,{headers:{'User-Agent':'jb-bingo/1.0 (route metadata generator)'}}),data=await response.json();
 for(const page of data.query.pages){const n=Number(page.title.match(/\d+/)?.[0]),text=page.revisions?.[0]?.slots?.main?.content||'',raw=text.match(/総延長\s*=\s*([^\n]+)/)?.[1]||'',value=parseFloat(raw.replace(/\{\{[^}]+\}\}/g,'').replace(/<[^>]+>/g,'').replace(/[^\d.]/g,''));if(n&&Number.isFinite(value))result[n]=value}
}
await fs.mkdir('route-assets/national',{recursive:true});await fs.writeFile('route-assets/national/lengths.json',JSON.stringify(result,null,2));console.log(`lengths ${Object.keys(result).length}/58`);
