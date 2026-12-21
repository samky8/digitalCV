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
$("care-file").addEventListener("change",async e=>{const f=e.target.files?.[0];if(!f)return;const v=++revision;$("care-status").textContent="Reading on this device…";try{const p=await decodePetFile(f);if(v!==revision)return;pet=p;render();resetCard();$("care-status").textContent="Snapshot imported. Nothing was uploaded.";}catch(err){if(v===revision)$("care-status").textContent=err.message;}finally{if(v===revision)e.target.value="";}});
$("care-save").addEventListener("click",()=>{if(pet)try{localStorage.setItem(storage,JSON.stringify(pet));$("care-status").textContent="Saved in this browser.";}catch{$("care-status").textContent="Browser storage is unavailable."}});
$("care-clear").addEventListener("click",()=>{revision++;pet=null;resetCard();try{localStorage.removeItem(storage)}catch{}render();$("care-status").textContent="Local chicken snapshot cleared.";});
const stamp=d=>new Date(d).toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
$("care-calendar").addEventListener("click",()=>{if(!pet?.expiry)return;const now=Date.now(),expiry=pet.expiry,start=Math.max(now+60000,expiry-24*3600000);if(start>=expiry)return;
 const ics=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Chicken Companion//Feed reminder//EN","BEGIN:VEVENT","UID:"+crypto.randomUUID()+"@chicken-companion","DTSTAMP:"+stamp(now),"DTSTART:"+stamp(start),"DTEND:"+stamp(Math.min(expiry,start+15*60000)),"SUMMARY:Check CS2 chicken feed","DESCRIPTION:Saved snapshot expiry "+stamp(expiry)+". Verify food in CS2.","BEGIN:VALARM","TRIGGER:-PT0M","ACTION:DISPLAY","DESCRIPTION:Check your chicken feed","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");const u=URL.createObjectURL(new Blob([ics],{type:"text/calendar;charset=utf-8"})),a=document.createElement("a");a.href=u;a.download="cs2-chicken-feed-reminder.ics";a.click();setTimeout(()=>URL.revokeObjectURL(u),10000);$("care-status").textContent="Calendar event downloaded. Open it in your calendar and enable reminders.";});
try{const saved=JSON.parse(localStorage.getItem(storage)||"null");if(saved&&[0,1,2,3].includes(saved.stage)&&Number.isFinite(saved.importedAt))pet=saved;}catch{}render();setInterval(tick,1000);
const checks=[...document.querySelectorAll("[data-check]")];let checked={};try{checked=JSON.parse(localStorage.getItem(checkKey)||"{}")||{}}catch{}
function progress(){const n=checks.filter(x=>x.checked).length;$("check-progress").textContent=n+" of "+checks.length+" marked complete";$("check-bar").value=n;$("check-bar").max=checks.length;}
for(const c of checks){c.checked=checked[c.dataset.check]===true;c.addEventListener("change",()=>{checked[c.dataset.check]=c.checked;try{localStorage.setItem(checkKey,JSON.stringify(checked))}catch{}progress()})}progress();

/* Share card from the current local game snapshot; no registry or upload. */
const cardRows=[{"breed":"catalana","name":"Tan","style":1,"p":0.06060606060606061,"pair":"Safari Mesh"},{"breed":"catalana","name":"Black with white head","style":2,"p":0.015151515151515152,"pair":"Black Laminate"},{"breed":"catalana","name":"White","style":3,"p":0.045454545454545456,"pair":"Asiimov"},{"breed":"catalana","name":"Yellow and red","style":4,"p":0.015151515151515152,"pair":"The Empress"},{"breed":"catalana","name":"Light blue and red","style":5,"p":0.015151515151515152,"pair":"Point Disarray"},{"breed":"catalana","name":"Black with red head","style":6,"p":0.030303030303030304,"pair":"Redline"},{"breed":"catalana","name":"Blue","style":7,"p":0.015151515151515152,"pair":"Blue Laminate"},{"breed":"catalana","name":"Dark orange","style":8,"p":0.045454545454545456,"pair":"Safety Net"},{"breed":"catalana","name":"Blue and light orange","style":9,"p":0.030303030303030304,"pair":"Aquamarine Revenge"},{"breed":"catalana","name":"Orange with blue neck","style":10,"p":0.015151515151515152,"pair":"Searing Rage"},{"breed":"catalana","name":"Yellow-red gradient","style":11,"p":0.015151515151515152,"pair":"Fuel Injector"},{"breed":"catalana","name":"Grey","style":12,"p":0.015151515151515152,"pair":"Steel Delta"},{"breed":"catalana","name":"Black","style":13,"p":0.015151515151515152,"pair":"Slate"},{"breed":"silkie","name":"White","style":1,"p":0.07407407407407407,"pair":"Asiimov"},{"breed":"silkie","name":"Splash","style":2,"p":0.05555555555555555,"pair":"VariCamo Grey"},{"breed":"silkie","name":"Blue with red beard","style":3,"p":0.018518518518518517,"pair":"Point Disarray"},{"breed":"silkie","name":"Leopard","style":4,"p":0.037037037037037035,"pair":"Jaguar"},{"breed":"silkie","name":"Red","style":5,"p":0.037037037037037035,"pair":"Red Laminate"},{"breed":"silkie","name":"Red beetle","style":6,"p":0.018518518518518517,"pair":"Bloodsport"},{"breed":"silkie","name":"Orange","style":7,"p":0.05555555555555555,"pair":"Safety Net"},{"breed":"silkie","name":"Purple","style":8,"p":0.018518518518518517,"pair":"Baroque Purple"},{"breed":"silkie","name":"Aqua with yellow","style":9,"p":0.018518518518518517,"pair":"Ice Coaled"},{"breed":"polish","name":"Black with white head","style":1,"p":0.020833333333333332,"pair":"Black Laminate"},{"breed":"polish","name":"Brown","style":2,"p":0.041666666666666664,"pair":"Uncharted"},{"breed":"polish","name":"White with black wing tips","style":3,"p":0.020833333333333332,"pair":"Asiimov"},{"breed":"polish","name":"Brown with black wing tips","style":4,"p":0.020833333333333332,"pair":"Wasteland Rebel"},{"breed":"polish","name":"White with black head","style":5,"p":0.041666666666666664,"pair":"Asiimov"},{"breed":"polish","name":"Blue","style":6,"p":0.020833333333333332,"pair":"Blue Laminate"},{"breed":"polish","name":"Green with red head","style":7,"p":0.020833333333333332,"pair":"Wild Lotus"},{"breed":"polish","name":"Green","style":8,"p":0.020833333333333332,"pair":"Green Laminate"},{"breed":"polish","name":"Pink","style":9,"p":0.0625,"pair":"Neon Revolution"},{"breed":"polish","name":"Blue and yellow","style":10,"p":0.020833333333333332,"pair":"The Empress"},{"breed":"polish","name":"Orange, white and blue","style":11,"p":0.020833333333333332,"pair":"Point Disarray"},{"breed":"polish","name":"Orange with black stripes","style":12,"p":0.020833333333333332,"pair":"Safety Net"}];
let personalPhoto=null,cardVersion=0;
const cmin=Math.min(...cardRows.map(x=>x.p)),cmax=Math.max(...cardRows.map(x=>x.p));
function invalidateCard(){cardVersion++;$("care-canvas").hidden=true;$("card-download").disabled=true;}
function resetCard(){personalPhoto=null;$("card-photo").value="";$("card-photo-clear").hidden=true;invalidateCard();$("card-status").textContent="Images and cards stay on this device. No personal profile is published.";}
function loadCardArt(src){return new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(Error("Could not read image."));im.src=src;});}
$("card-photo").addEventListener("change",async e=>{const f=e.target.files?.[0];if(!f)return;invalidateCard();const v=cardVersion;
 if(!/^image\/(png|jpeg|webp)$/.test(f.type)||f.size>20*1024*1024){$("card-status").textContent="Choose a PNG, JPEG or WebP image up to 20 MB.";return;}
 const u=URL.createObjectURL(f);try{const im=await loadCardArt(u);if(v!==cardVersion||!pet)return;if(im.naturalWidth*im.naturalHeight>40000000)throw Error("Image is too large. Crop it first.");personalPhoto=im;$("card-photo-clear").hidden=false;$("card-status").textContent="Screenshot selected. Preview the card when ready.";}catch(err){if(v===cardVersion)$("card-status").textContent=err.message;}finally{URL.revokeObjectURL(u);e.target.value="";}});
$("card-photo-clear").addEventListener("click",()=>{resetCard();});
$("card-show-name").addEventListener("change",invalidateCard);$("card-show-seed").addEventListener("change",invalidateCard);
function fit(ctx,img,x,y,w,h){const r=Math.min(w/img.naturalWidth,h/img.naturalHeight);const a=img.naturalWidth*r,b=img.naturalHeight*r;ctx.drawImage(img,x+(w-a)/2,y+(h-b)/2,a,b);}
function cover(ctx,img,x,y,w,h){const r=Math.max(w/img.naturalWidth,h/img.naturalHeight),a=img.naturalWidth*r,b=img.naturalHeight*r;ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(img,x+(w-a)/2,y+(h-b)/2,a,b);ctx.restore();}
function fitText(ctx,text,maxWidth,start,min=20,weight="bold"){let size=start;ctx.font=weight+" "+size+"px system-ui, sans-serif";while(ctx.measureText(text).width>maxWidth&&size>min){size-=2;ctx.font=weight+" "+size+"px system-ui, sans-serif";}let s=text;while(ctx.measureText(s).width>maxWidth&&s.length>1)s=s.slice(0,-2)+"…";return s;}
$("card-preview").addEventListener("click",async()=>{if(!pet)return;const v=++cardVersion,p={...pet},photo=personalPhoto,cv=$("care-canvas"),ctx=cv.getContext("2d"),btn=$("card-preview");btn.disabled=true;$("card-download").disabled=true;$("card-status").textContent="Preparing card…";
 try{const row=cardRows.find(r=>r.breed===p.breed&&r.style===p.style),im=photo||(row?await loadCardArt("../coats/"+row.breed+"-"+row.style+".png"):null);if(v!==cardVersion||!pet)return;
 const bg=ctx.createLinearGradient(0,0,1080,1080);bg.addColorStop(0,"#1d2720");bg.addColorStop(.55,"#111713");bg.addColorStop(1,"#20201d");ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1080);
 ctx.fillStyle="#efb76b";ctx.font="bold 25px system-ui";ctx.fillText("CHICKEN COMPANION",54,65);
 ctx.fillStyle="#a8b0a6";ctx.font="22px system-ui";ctx.textAlign="right";ctx.fillText("SAVED GAME SNAPSHOT",1026,65);ctx.textAlign="left";
 const title=$("card-show-name").checked&&p.name?p.name:"My CS2 chicken";ctx.fillStyle="#f3f3e9";ctx.fillText(fitText(ctx,title,970,65,27),54,146);
 const stage=stages[p.stage];ctx.fillStyle="#a8b0a6";ctx.font="bold 25px system-ui";ctx.fillText(row?stage.toUpperCase()+" · "+row.breed.toUpperCase()+" · STYLE "+row.style:stage.toUpperCase(),57,194);
 ctx.fillStyle="#232d25";ctx.fillRect(54,224,972,472);if(im){if(photo)cover(ctx,im,54,224,972,472);else fit(ctx,im,78,234,924,450);}else{ctx.fillStyle="#a8b0a6";ctx.font="32px system-ui";ctx.textAlign="center";ctx.fillText("No coat render available",540,465);ctx.textAlign="left";}
 ctx.fillStyle="#131a15";ctx.fillRect(54,655,972,41);ctx.fillStyle="#e0e4db";ctx.font="18px system-ui";ctx.fillText(photo?"Player-provided screenshot · not verified":"Standard coat render · not seed-specific",72,683);
 ctx.fillStyle="#e9e9de";ctx.font="bold 30px system-ui";ctx.fillText(row?fitText(ctx,row.name,900,35):"Coat not yet available",55,746);
 if(row){const n=Math.round(100*Math.log(cmax/row.p)/Math.log(cmax/cmin)),label=n>=90?"Rarest tier":n>=65?"Rare":n>=35?"Uncommon":"Common",color=n>=90?"#f0a36e":n>=65?"#bd93f2":n>=35?"#90c8e9":"#a8b0a6";
 ctx.fillStyle=color;ctx.fillRect(55,764,7,98);ctx.font="bold 47px system-ui";ctx.fillText(n+"/100",76,814);ctx.font="bold 20px system-ui";ctx.fillText(label+" · modeled coat rarity",76,847);
 ctx.fillStyle="#efb76b";ctx.font="bold 34px system-ui";ctx.fillText("1 in "+Math.round(1/row.p),600,812);ctx.font="20px system-ui";ctx.fillText("Estimated coat odds",600,846);}
 else{ctx.fillStyle="#a8b0a6";ctx.font="23px system-ui";ctx.fillText("Coat rarity will be available once the coat is known.",55,807);}
 ctx.fillStyle="#a8b0a6";ctx.font="22px system-ui";let y=900;if($("card-show-seed").checked&&p.seed!==null){ctx.fillText("Raw seed: "+p.seed,55,y);y+=35;}if(row){ctx.fillStyle="#e0e4db";ctx.fillText(fitText(ctx,"Colour pairing: AK-47 | "+row.pair,945,23,17,"normal"),55,y);}
 ctx.strokeStyle="#414a40";ctx.beginPath();ctx.moveTo(54,970);ctx.lineTo(1026,970);ctx.stroke();ctx.fillStyle="#efb76b";ctx.font="bold 24px system-ui";ctx.fillText("samuelburke.ca/apps/chicken-companion/",55,1010);ctx.fillStyle="#a8b0a6";ctx.font="18px system-ui";ctx.fillText("Unofficial · local file snapshot, not server-verified · base art © Valve / CSSkinLab",55,1044);
 cv.hidden=false;$("card-download").disabled=false;$("card-status").textContent="Card ready. Review the recorded name and screenshot before sharing.";
 }catch(err){if(v===cardVersion)$("card-status").textContent=err.message;}finally{btn.disabled=false;}
});
$("card-download").addEventListener("click",()=>{$("care-canvas").toBlob(blob=>{if(!blob){$("card-status").textContent="Could not export PNG.";return;}const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download="my-cs2-chicken.png";a.click();setTimeout(()=>URL.revokeObjectURL(u),30000);},"image/png");});
