"use strict";
(() => {
const endpoint="https://rtizkcrxiynkfvsybrfp.supabase.co/functions/v1/chicken-passports";
const el=id=>document.getElementById(id),form=el("passport-form"),board=el("passport-board"),feedback=el("passport-feedback"),panel=el("passport"),sort=el("passport-sort"),storageKey="chicken-passport-v1";
const node=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
const lookup=p=>rows.find(r=>r.breed===p.breed&&r.style===p.style);
const urlFor=id=>{const u=new URL(location.pathname,location.origin);u.searchParams.set("passport",id);u.hash="passport";return u.href;};
let owner=null;try{owner=JSON.parse(localStorage.getItem(storageKey)||"null");}catch{}
let visibleId=new URLSearchParams(location.search).get("passport"),requestNumber=0;
async function api(query="",options={}){const r=await fetch(endpoint+query,options);const data=await r.json();if(!r.ok)throw Error(data.error||"Unable to connect.");return data;}
function localOwner(v){localStorage.setItem(storageKey,JSON.stringify(v));owner=v;}
function photo(p){const i=node("img");i.src=artFor(p.breed,p.style);i.alt=cap(p.breed)+" coat render";i.loading="lazy";return i;}
function pill(score){const [label,cls]=tierFor(score);return node("span","tier tier-"+cls,label);}
function syncSelection(){
 if(!current)return;
 const sel=el("passport-selection"),details=node("div");
 details.append(node("strong","",cap(current.breed)+" · "+current.name),node("p","passport-small","Style "+current.style+" · "+scoreFor(current.p)+"/100 coat rarity"));
 sel.replaceChildren(photo(current),details);el("passport-traits").disabled=!traitsActive;
 if(!traitsActive)el("passport-traits").checked=false;
}
function syncOwner(){const exists=!!owner?.id;el("passport-manage").hidden=!exists;el("passport-form-title").textContent=exists?"Manage your passport":"Publish your chicken";el("passport-submit").firstChild.textContent=exists?"Update passport ":"Publish passport ";if(exists)el("passport-own-link").href=urlFor(owner.id);}
document.addEventListener("coat-change",syncSelection);
document.addEventListener("click",e=>{if(e.target.closest?.("#enable-traits"))syncSelection();});
function tags(p){const t=[];if(p.hue>=80)t.push("Unusual colouring");if(p.saturation>=80)t.push("Ultra-saturated");else if(p.saturation!==null&&p.saturation<=20)t.push("Muted plumage");if(p.fullness>=80)t.push("Extremely chunky");else if(p.fullness!==null&&p.fullness<=20)t.push("Exceptionally slim");if(p.legs>=80)t.push("Exceptionally tall");else if(p.legs!==null&&p.legs<=20)t.push("Short-legged");if(p.tail>=80)t.push("Oversized tail");else if(p.tail!==null&&p.tail<=20)t.push("Compact tail");return t;}
function renderPassport(p){
 const r=lookup(p);if(!r)throw Error("Unknown coat.");
 const content=node("div"),title=node("h3","",p.nickname),subtitle=node("p","passport-small",cap(p.breed)+" · "+r.name+" · Style "+p.style+" · "+(p.stage==="hen"?"Adult hen":"Pullet"));
 const score=node("p","passport-score",p.coat_score+"/100"),label=node("p","passport-small","Modeled coat rarity · 1 in "+Math.round(1/r.p)+" estimated");
 content.append(pill(p.coat_score),title,subtitle,score,label);
 if(p.overall!==null){content.append(node("p","passport-small","Experimental appearance score: "+p.overall+"/100"));const group=node("div","passport-taglist");tags(p).forEach(t=>group.append(node("span","",t)));content.append(group);}
 content.append(node("p","passport-small","Self-reported community passport · Standard coat render"));
 const links=node("div","passport-links"),share=node("button","","Copy profile link"),check=node("a","primary","Check this coat");
 share.type="button";share.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(urlFor(p.id));share.textContent="Link copied";}catch{prompt("Copy your public link:",urlFor(p.id));}});
 const u=new URL(location.pathname,location.origin);u.searchParams.set("breed",p.breed);u.searchParams.set("style",p.style);u.hash="checker";check.href=u.href;
 links.append(share,check);content.append(links);panel.replaceChildren(photo(p),content);panel.hidden=false;
}
async function showPassport(id,scroll=false){try{const {passport}=await api("?id="+encodeURIComponent(id));renderPassport(passport);if(scroll)setTimeout(()=>panel.scrollIntoView({block:"start"}),40);}catch(e){panel.replaceChildren(node("p","passport-small",e.message));panel.hidden=false;}}
const field={rare:"coat_score",overall:"overall",chunky:"fullness",tall:"legs",tail:"tail",vivid:"saturation",recent:"coat_score"};
async function loadBoard(){const ticket=++requestNumber,mode=sort.value;board.replaceChildren(node("p","passport-small","Loading leaderboard…"));
 try{const data=await api("?sort="+encodeURIComponent(mode));if(ticket!==requestNumber)return;
 el("passport-total").textContent=data.total.toLocaleString()+" public passport"+(data.total===1?"":"s")+" · top 50";
 board.replaceChildren();if(!data.passports.length){board.append(node("div","passport-empty",data.total?"No appearance scores in this category yet.":"Be the first to publish your chicken."));return;}
 for(const [i,p] of data.passports.entries()){const r=lookup(p);if(!r)continue;const a=node("a","passport-entry");a.href=urlFor(p.id);
 const detail=node("div");detail.append(node("strong","",p.nickname),node("small","",cap(p.breed)+" · "+r.name),pill(p.coat_score));
 const val=node("div","passport-stat",String(p[field[mode]]??"—"));val.append(node("small","",mode==="rare"||mode==="recent"?"coat /100":mode==="overall"?"score /100":"trait /100"));a.append(node("span","passport-rank","#"+(i+1)),photo(p),detail,val);board.append(a);}
 }catch(e){if(ticket!==requestNumber)return;el("passport-total").textContent="Community temporarily unavailable";board.replaceChildren(node("p","passport-empty",e.message));}}
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("");
form.addEventListener("submit",async e=>{e.preventDefault();if(!current)return;const btn=el("passport-submit");btn.disabled=true;feedback.textContent="Publishing…";
 try{if(!owner?.token)localOwner({token:token()});
 const body={id:owner.id||null,token:owner.token,nickname:el("passport-name").value.trim(),breed:current.breed,style:current.style,stage:el("passport-stage").value,consent:el("passport-consent").checked,traits:el("passport-traits").checked&&traitsActive?readTraits():null};
 const data=await api("",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
 localOwner({token:owner.token,id:data.passport.id});visibleId=data.passport.id;syncOwner();renderPassport(data.passport);history.replaceState(null,"",urlFor(visibleId));feedback.textContent="Passport published. Your public link is ready.";loadBoard();panel.scrollIntoView({behavior:"smooth",block:"start"});
 }catch(e){feedback.textContent=e.message;}finally{btn.disabled=false;}});
el("passport-delete").addEventListener("click",async()=>{if(!owner?.id||!confirm("Delete your public passport and remove it from the leaderboard?"))return;const button=el("passport-delete");button.disabled=true;
 try{await api("",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify(owner)});if(visibleId===owner.id){panel.hidden=true;visibleId=null;history.replaceState(null,"",location.pathname+"#passports");}localStorage.removeItem(storageKey);owner=null;syncOwner();feedback.textContent="Passport deleted.";loadBoard();}catch(e){feedback.textContent=e.message;}finally{button.disabled=false;}});
sort.addEventListener("change",loadBoard);syncSelection();syncOwner();loadBoard();if(visibleId)showPassport(visibleId,true);
if(owner?.id)api("?id="+encodeURIComponent(owner.id)).then(({passport:p})=>{el("passport-name").value=p.nickname;el("passport-stage").value=p.stage;}).catch(()=>{feedback.textContent="Your saved passport could not be loaded.";});
})();