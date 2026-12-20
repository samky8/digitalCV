"use strict";
const rows=[{"breed":"catalana","name":"Tan","style":1,"p":0.06060606060606061},{"breed":"catalana","name":"Black with white head","style":2,"p":0.015151515151515152},{"breed":"catalana","name":"White","style":3,"p":0.045454545454545456},{"breed":"catalana","name":"Yellow and red","style":4,"p":0.015151515151515152},{"breed":"catalana","name":"Light blue and red","style":5,"p":0.015151515151515152},{"breed":"catalana","name":"Black with red head","style":6,"p":0.030303030303030304},{"breed":"catalana","name":"Blue","style":7,"p":0.015151515151515152},{"breed":"catalana","name":"Dark orange","style":8,"p":0.045454545454545456},{"breed":"catalana","name":"Blue and light orange","style":9,"p":0.030303030303030304},{"breed":"catalana","name":"Orange with blue neck","style":10,"p":0.015151515151515152},{"breed":"catalana","name":"Yellow-red gradient","style":11,"p":0.015151515151515152},{"breed":"catalana","name":"Grey","style":12,"p":0.015151515151515152},{"breed":"catalana","name":"Black","style":13,"p":0.015151515151515152},{"breed":"silkie","name":"White","style":1,"p":0.07407407407407407},{"breed":"silkie","name":"Splash","style":2,"p":0.05555555555555555},{"breed":"silkie","name":"Blue with red beard","style":3,"p":0.018518518518518517},{"breed":"silkie","name":"Leopard","style":4,"p":0.037037037037037035},{"breed":"silkie","name":"Red","style":5,"p":0.037037037037037035},{"breed":"silkie","name":"Red beetle","style":6,"p":0.018518518518518517},{"breed":"silkie","name":"Orange","style":7,"p":0.05555555555555555},{"breed":"silkie","name":"Purple","style":8,"p":0.018518518518518517},{"breed":"silkie","name":"Aqua with yellow","style":9,"p":0.018518518518518517},{"breed":"polish","name":"Black with white head","style":1,"p":0.020833333333333332},{"breed":"polish","name":"Brown","style":2,"p":0.041666666666666664},{"breed":"polish","name":"White with black wing tips","style":3,"p":0.020833333333333332},{"breed":"polish","name":"Brown with black wing tips","style":4,"p":0.020833333333333332},{"breed":"polish","name":"White with black head","style":5,"p":0.041666666666666664},{"breed":"polish","name":"Blue","style":6,"p":0.020833333333333332},{"breed":"polish","name":"Green with red head","style":7,"p":0.020833333333333332},{"breed":"polish","name":"Green","style":8,"p":0.020833333333333332},{"breed":"polish","name":"Pink","style":9,"p":0.0625},{"breed":"polish","name":"Blue and yellow","style":10,"p":0.020833333333333332},{"breed":"polish","name":"Orange, white and blue","style":11,"p":0.020833333333333332},{"breed":"polish","name":"Orange with black stripes","style":12,"p":0.020833333333333332}];
const min=Math.min(...rows.map(r=>r.p)),max=Math.max(...rows.map(r=>r.p));
const $=id=>document.getElementById(id), cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const scoreFor=p=>Math.round(100*Math.log(max/p)/Math.log(max/min));
const params=new URLSearchParams(location.search), coat=$("coat"), breedButtons=[...document.querySelectorAll("[data-breed][aria-pressed]")];
const remembered={catalana:1,silkie:1,polish:1};
const artFor=(b,s)=>`coats/${b}-${s}.png`;
let breed=Object.hasOwn({catalana:1,silkie:1,polish:1},params.get("breed"))?params.get("breed"):"catalana",filter="all",stats=null,current;
function choose(b,style,replace=true){breed=b;breedButtons.forEach(btn=>btn.setAttribute("aria-pressed",String(btn.dataset.breed===b)));coat.replaceChildren();rows.filter(r=>r.breed===b).forEach(r=>{const option=document.createElement("option");option.value=String(r.style);option.textContent=r.name+" · Style "+r.style;coat.append(option);});if([...coat.options].some(o=>o.value===String(style)))coat.value=String(style);renderCoatChoices();update(replace);}
function renderCoatChoices(){const container=$("coat-options");container.replaceChildren();for(const r of rows.filter(r=>r.breed===breed)){const button=document.createElement("button");button.type="button";button.className="coat-thumb";button.dataset.style=r.style;button.title=r.name+" · Style "+r.style;button.setAttribute("aria-label",button.title);button.setAttribute("aria-pressed","false");const image=document.createElement("img");image.src=artFor(r.breed,r.style);image.alt="";image.loading="lazy";const label=document.createElement("span");label.textContent=r.style;button.append(image,label);button.addEventListener("click",()=>{coat.value=String(r.style);update();});container.append(button);}}
function syncArtwork(){remembered[current.breed]=current.style;for(const b of breedButtons){const img=b.querySelector("img");const url=artFor(b.dataset.breed,remembered[b.dataset.breed]);if(img.getAttribute("src")!==url)img.src=url;}const preview=$("result-art"),url=artFor(current.breed,current.style);if(preview.getAttribute("src")!==url)preview.src=url;preview.alt=cap(current.breed)+" "+current.name+" base coat";$("result-style").textContent="STYLE "+current.style;$("coat-options").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.style)===current.style)));}
function countFor(row){return stats?.coats.find(c=>c.breed===row.breed&&c.style===row.style)?.count;}
function update(replace=true){current=rows.find(r=>r.breed===breed&&r.style===Number(coat.value));if(!current)return;syncArtwork();const n=scoreFor(current.p);$("result-name").textContent=current.name;$("result-breed").textContent=cap(current.breed).toUpperCase();$("score").textContent=n;$("score-ring").style.setProperty("--score",n);$("frequency").textContent=(current.p*100).toFixed(2)+"%";$("odds").textContent="1 in "+Math.round(1/current.p);$("tier").textContent=n>=90?"Rarest tier":n>=65?"Rare":n>=35?"Uncommon":"Common";$("rarity-caption").textContent=n>=90?"Among the rarest modeled coats.":n>=65?"A less frequently modeled coat.":n>=35?"In the middle of the modeled range.":"Among the more common modeled coats.";$("result-count").textContent=countFor(current)?.toLocaleString()??"—";$("share-feedback").textContent="";if(replace){const url=new URL(location.href);url.searchParams.set("breed",current.breed);url.searchParams.set("style",current.style);history.replaceState(null,"",url);}}
choose(breed,params.get("style")||1,false);
breedButtons.forEach(btn=>btn.addEventListener("click",()=>choose(btn.dataset.breed,remembered[btn.dataset.breed])));coat.addEventListener("change",()=>update());
const tableRows=[...document.querySelectorAll("tbody tr")];
function filterRows(){const q=$("search").value.trim().toLowerCase();let n=0;tableRows.forEach(tr=>{const visible=(filter==="all"||tr.dataset.breed===filter)&&(!q||(tr.dataset.name+" "+tr.dataset.breed).includes(q));tr.hidden=!visible;if(visible)n++;});$("match-count").textContent=n===1?"1 coat":n+" coats";$("empty-state").hidden=n!==0;}
document.querySelectorAll("[data-filter]").forEach(btn=>btn.addEventListener("click",()=>{filter=btn.dataset.filter;document.querySelectorAll("[data-filter]").forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));filterRows();}));
$("search").addEventListener("input",filterRows);
tableRows.forEach(tr=>tr.querySelector(".coat-link").addEventListener("click",e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();choose(tr.dataset.breed,Number(tr.dataset.style));location.hash="checker";$("coat").focus({preventScroll:true});}));
$("share").addEventListener("click",async()=>{if(!current)return;const text=cap(current.breed)+" · "+current.name+" — "+scoreFor(current.p)+"/100 coat rarity, 1 in "+Math.round(1/current.p)+" estimated. Check yours with Chicken Companion.";const url=new URL(location.href);url.searchParams.set("breed",current.breed);url.searchParams.set("style",current.style);url.hash="checker";try{if(navigator.share){await navigator.share({title:"CS2 chicken rarity",text,url:url.href});}else if(navigator.clipboard){await navigator.clipboard.writeText(text+" "+url.href);$("share-feedback").textContent="Result and link copied.";}else{$("share-feedback").textContent="Copy this result’s URL from your address bar.";history.replaceState(null,"",url);}}catch(e){if(e.name!=="AbortError"){$("share-feedback").textContent="Sharing unavailable. Copy the URL from your address bar.";history.replaceState(null,"",url);}}});
async function loadStats(){try{const res=await fetch("https://rtizkcrxiynkfvsybrfp.supabase.co/functions/v1/chicken-stats",{signal:AbortSignal.timeout(10000)});if(!res.ok)throw Error();const value=await res.json();if(!Number.isSafeInteger(value.total)||value.total<0||!Array.isArray(value.coats)||value.coats.length!==34||!rows.every(r=>value.coats.filter(c=>c.breed===r.breed&&c.style===r.style&&Number.isSafeInteger(c.count)&&c.count>=0).length===1)||value.coats.reduce((n,c)=>n+c.count,0)!==value.total)throw Error();stats=value;$("registry-total").textContent=stats.total.toLocaleString();$("community-total").textContent=stats.total.toLocaleString();$("registry-status").textContent="Registry online";$("registry-dot").classList.add("online");tableRows.forEach(tr=>{const n=countFor({breed:tr.dataset.breed,style:Number(tr.dataset.style)});tr.querySelector("[data-registry-count]").textContent=n?.toLocaleString()??"—";});update(false);}catch{$("registry-status").textContent="Registry unavailable";$("registry-dot").classList.add("offline");}}

// Saved pet-file parser: based on the existing Chicken Companion PetFileDecoder.
// Only read the framed protobuf; skip archive photos and do not upload the file.
function decodePetBody(body){
  let pos=0;const fields=new Map(),wanted=new Set([2,3,4,8,13,14,19,21,23]);
  const fail=()=>{throw Error("This pet snapshot is incomplete or unsupported.");};
  function varint(){let value=0n;for(let i=0;i<10;i++){if(pos>=body.length)fail();const b=body[pos++];if(i===9&&b>1)fail();value|=BigInt(b&127)<<BigInt(7*i);if(!(b&128))return value;}fail();}
  while(pos<body.length){let tag=varint();if(tag===0n||tag>0xffffffffn)fail();const f=Number(tag>>3n),w=Number(tag&7n);
    if(w===0){const value=varint();if(wanted.has(f)){if(fields.has(f))fail();if(f!==2&&value>0xffffffffn)fail();fields.set(f,value);}}
    else if(w===1){pos+=8;}else if(w===2){const size=varint();if(size>BigInt(body.length-pos))fail();pos+=Number(size);}else if(w===5){pos+=4;}else fail();if(pos>body.length)fail();
  }
  const definition=Number(fields.get(3)),stage=Number(fields.get(23));
  if(definition===4948)throw Error("This is an egg. Its adult coat isn't available yet.");
  if(definition!==4681)throw Error("This file does not identify a chicken pet.");
  if(!fields.get(2))fail();
  if(stage===0||stage===1)throw Error("This chicken has not reached the adult coat stage yet.");
  if(stage!==2&&stage!==3)throw Error("The chicken's growth stage is missing or unsupported.");
  const b=({3:"catalana",4:"silkie",5:"polish"})[Number(fields.get(19))],style=Number(fields.get(21));
  if(!b||!Number.isSafeInteger(style)||style<1||style>({catalana:13,silkie:9,polish:12})[b])throw Error("The saved breed or style is unavailable or not recognized. Select it manually below.");
  return {breed:b,style};
}

async function decodePetFile(file){
  const fail=()=>{throw Error("This is not a supported CS2 pet.bin or PET2 HatchBook file.");};
  if(file.size>64*1024*1024)throw Error("This file is larger than 64 MB. Try the smaller local pet.bin.");
  if(file.size<5)fail();
  const prefix=new Uint8Array(await file.slice(0,Math.min(file.size,32780)).arrayBuffer());
  const magic=[80,69,84,50],cloud=magic.every((b,i)=>prefix[i]===b);
  const view=new DataView(prefix.buffer);
  const length=at=>{if(at+4>prefix.length)fail();return view.getUint32(at,true);};
  const start=cloud?8:0,snapshotCount=cloud?length(4):file.size;
  if(snapshotCount<=4||snapshotCount>32772||start+snapshotCount>file.size)fail();
  if(cloud){
    if(file.size<start+snapshotCount+6)fail();
    const trailer=new Uint8Array(await file.slice(file.size-6).arrayBuffer());
    if(![4,12,...magic].every((b,i)=>trailer[i]===b))fail();
  }
  const payloadCount=length(start);
  if(payloadCount!==snapshotCount-4||payloadCount<=0||payloadCount>32768||start+4+payloadCount>prefix.length)fail();
  return decodePetBody(prefix.subarray(start+4,start+4+payloadCount));
}
const petFile=$("pet-file"),inspectStatus=$("inspect-status");let importVersion=0;
petFile.addEventListener("change",async()=>{const file=petFile.files?.[0];if(!file)return;const version=++importVersion;inspectStatus.hidden=false;inspectStatus.dataset.kind="";inspectStatus.textContent="Reading saved pet data…";try{const parsed=await decodePetFile(file);if(version!==importVersion)return;choose(parsed.breed,parsed.style);inspectStatus.dataset.kind="success";inspectStatus.textContent="Imported "+cap(parsed.breed)+" · "+current.name+" (Style "+parsed.style+"). This is a saved snapshot, not a live Steam lookup.";}catch(e){if(version!==importVersion)return;inspectStatus.dataset.kind="error";inspectStatus.textContent=e.message||"Unable to read pet file. Select your coat manually."; }finally{if(version===importVersion)petFile.value="";}});

loadStats();