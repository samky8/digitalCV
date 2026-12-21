"use strict";
const $=id=>document.getElementById(id);
function decodePetBody(body){
 let pos=0,scalars=new Map(),names=[],fields=0;const fail=()=>{throw Error("Unsupported or incomplete saved pet snapshot.");};
 const wanted=new Set([2,3,8,19,21,23,24]);
 function varint(){let v=0n;for(let i=0;i<10;i++){if(pos>=body.length)fail();const b=body[pos++];if(i===9&&b>1)fail();v|=BigInt(b&127)<<BigInt(i*7);if(!(b&128))return v;}fail();}
 while(pos<body.length){if(++fields>4096)fail();const tag=varint();if(tag===0n||tag>0xffffffffn)fail();const f=Number(tag>>3n),w=Number(tag&7n);
 if(w===0){const v=varint();if(wanted.has(f)){if(f!==2&&v>0xffffffffn)fail();scalars.set(f,v);}}
 else if(w===2){const size=varint();if(size>BigInt(body.length-pos))fail();const n=Number(size);if(f===11){const str=new TextDecoder("utf-8",{fatal:true}).decode(body.subarray(pos,pos+n)).trim();if(str)names.push(str.slice(0,100));}pos+=n;}
 else if(w===1)pos+=8;else if(w===5)pos+=4;else fail();if(pos>body.length)fail();}
 const def=Number(scalars.get(3)),pet=Number(scalars.get(19)),stage=def===4948?0:Number(scalars.get(23));
 if(!scalars.get(2)||![4948,4681].includes(def)||(def===4681&&!pet)||![0,1,2,3].includes(stage))fail();
 const breed=({3:"catalana",4:"silkie",5:"polish"})[pet]||null,style=Number(scalars.get(21)),range=({catalana:13,silkie:9,polish:12})[breed],coat=stage>=2&&breed&&Number.isInteger(style)&&style>=1&&style<=range?style:null;
 const food=Number(scalars.get(24)),expiry=Number.isInteger(food)&&food>=10&&food!==2147483647?food*1000:null;
 const seed=scalars.has(8)?Number(scalars.get(8)):null;
 const unique=[...new Set(names)];
 return {stage,breed:coat?breed:null,style:coat,name:unique.length===1?unique[0]:null,nameAmbiguous:unique.length>1,expiry,seed,importedAt:Date.now()};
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

const storage="cc-web-care-v1",checkKey="cc-web-checklist-v1";let pet=null,revision=0;
const stages=["Egg","Chick","Pullet","Hen"];
const catalog=[{"breed":"catalana","style":1,"name":"Tan"},{"breed":"catalana","style":2,"name":"Black with white head"},{"breed":"catalana","style":3,"name":"White"},{"breed":"catalana","style":4,"name":"Yellow and red"},{"breed":"catalana","style":5,"name":"Light blue and red"},{"breed":"catalana","style":6,"name":"Black with red head"},{"breed":"catalana","style":7,"name":"Blue"},{"breed":"catalana","style":8,"name":"Dark orange"},{"breed":"catalana","style":9,"name":"Blue and light orange"},{"breed":"catalana","style":10,"name":"Orange with blue neck"},{"breed":"catalana","style":11,"name":"Yellow-red gradient"},{"breed":"catalana","style":12,"name":"Grey"},{"breed":"catalana","style":13,"name":"Black"},{"breed":"silkie","style":1,"name":"White"},{"breed":"silkie","style":2,"name":"Splash"},{"breed":"silkie","style":3,"name":"Blue with red beard"},{"breed":"silkie","style":4,"name":"Leopard"},{"breed":"silkie","style":5,"name":"Red"},{"breed":"silkie","style":6,"name":"Red beetle"},{"breed":"silkie","style":7,"name":"Orange"},{"breed":"silkie","style":8,"name":"Purple"},{"breed":"silkie","style":9,"name":"Aqua with yellow"},{"breed":"polish","style":1,"name":"Black with white head"},{"breed":"polish","style":2,"name":"Brown"},{"breed":"polish","style":3,"name":"White with black wing tips"},{"breed":"polish","style":4,"name":"Brown with black wing tips"},{"breed":"polish","style":5,"name":"White with black head"},{"breed":"polish","style":6,"name":"Blue"},{"breed":"polish","style":7,"name":"Green with red head"},{"breed":"polish","style":8,"name":"Green"},{"breed":"polish","style":9,"name":"Pink"},{"breed":"polish","style":10,"name":"Blue and yellow"},{"breed":"polish","style":11,"name":"Orange, white and blue"},{"breed":"polish","style":12,"name":"Orange with black stripes"}];
const friendly=d=>new Date(d).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"});
function render(){
 const p=pet;$("care-result").hidden=!p;if(!p)return;
 $("care-name").textContent=p.name|| (p.nameAmbiguous?"Name varies by stage":"Unnamed or name unavailable");
 $("care-stage").textContent=stages[p.stage];$("care-seed").textContent=p.seed===null?"Unavailable":String(p.seed);
 $("care-source").textContent="File imported "+friendly(p.importedAt)+" · saved snapshot, not live verified.";
 const row=catalog.find(r=>r.breed===p.breed&&r.style===p.style),image=$("care-art");
 if(row){image.src="../coats/"+p.breed+"-"+p.style+".png";image.alt=row.name+" base coat";image.hidden=false;$("care-coat").textContent=p.breed[0].toUpperCase()+p.breed.slice(1)+" · "+row.name+" · style "+p.style;$("care-rarity").href="../?breed="+p.breed+"&style="+p.style+"#checker";$("care-rarity").hidden=false;}else{image.hidden=true;$("care-coat").textContent=p.stage<2?"Coat not yet visible":"Coat unavailable in this file";$("care-rarity").hidden=true;}
 document.querySelectorAll("[data-life-stage]").forEach(el=>{const v=Number(el.dataset.lifeStage);el.classList.toggle("stage-current",v===p.stage);el.classList.toggle("stage-complete",v<p.stage);el.setAttribute("aria-current",v===p.stage?"step":"false")});
 $("care-calendar").disabled=!p.expiry||p.expiry<=Date.now();tick();
}
function tick(){if(!pet)return;const expiry=pet.expiry;
 if(!expiry){$("care-remaining").textContent="Unknown";$("care-expiry").textContent="No finite food expiry in the snapshot.";return;}
 const delta=expiry-Date.now(),s=Math.max(0,Math.floor(delta/1000)),days=Math.floor(s/86400),hours=Math.floor(s%86400/3600),minutes=Math.floor(s%3600/60);
 $("care-remaining").textContent=delta<=0?"Past recorded expiry":days+"d "+hours+"h "+minutes+"m";
 $("care-expiry").textContent="Recorded expiry: "+friendly(expiry)+". Check CS2 for the latest value.";
 $("care-calendar").disabled=delta<=0;
}
$("care-file").addEventListener("change",async e=>{const f=e.target.files?.[0];if(!f)return;const v=++revision;$("care-status").textContent="Reading on this device…";try{const p=await decodePetFile(f);if(v!==revision)return;pet=p;render();$("care-status").textContent="Snapshot imported. Nothing was uploaded.";}catch(err){if(v===revision)$("care-status").textContent=err.message;}finally{if(v===revision)e.target.value="";}});
$("care-save").addEventListener("click",()=>{if(pet)try{localStorage.setItem(storage,JSON.stringify(pet));$("care-status").textContent="Saved in this browser.";}catch{$("care-status").textContent="Browser storage is unavailable."}});
$("care-clear").addEventListener("click",()=>{revision++;pet=null;try{localStorage.removeItem(storage)}catch{}render();$("care-status").textContent="Local chicken snapshot cleared.";});
const stamp=d=>new Date(d).toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
$("care-calendar").addEventListener("click",()=>{if(!pet?.expiry)return;const now=Date.now(),expiry=pet.expiry,start=Math.max(now+60000,expiry-24*3600000);if(start>=expiry)return;
 const ics=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Chicken Companion//Feed reminder//EN","BEGIN:VEVENT","UID:"+crypto.randomUUID()+"@chicken-companion","DTSTAMP:"+stamp(now),"DTSTART:"+stamp(start),"DTEND:"+stamp(Math.min(expiry,start+15*60000)),"SUMMARY:Check CS2 chicken feed","DESCRIPTION:Saved snapshot expiry "+stamp(expiry)+". Verify food in CS2.","BEGIN:VALARM","TRIGGER:-PT0M","ACTION:DISPLAY","DESCRIPTION:Check your chicken feed","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");const u=URL.createObjectURL(new Blob([ics],{type:"text/calendar;charset=utf-8"})),a=document.createElement("a");a.href=u;a.download="cs2-chicken-feed-reminder.ics";a.click();setTimeout(()=>URL.revokeObjectURL(u),10000);$("care-status").textContent="Calendar event downloaded. Open it in your calendar and enable reminders.";});
try{const saved=JSON.parse(localStorage.getItem(storage)||"null");if(saved&&[0,1,2,3].includes(saved.stage)&&Number.isFinite(saved.importedAt))pet=saved;}catch{}render();setInterval(tick,1000);
const checks=[...document.querySelectorAll("[data-check]")];let checked={};try{checked=JSON.parse(localStorage.getItem(checkKey)||"{}")||{}}catch{}
function progress(){const n=checks.filter(x=>x.checked).length;$("check-progress").textContent=n+" of "+checks.length+" marked complete";$("check-bar").value=n;$("check-bar").max=checks.length;}
for(const c of checks){c.checked=checked[c.dataset.check]===true;c.addEventListener("change",()=>{checked[c.dataset.check]=c.checked;try{localStorage.setItem(checkKey,JSON.stringify(checked))}catch{}progress()})}progress();
