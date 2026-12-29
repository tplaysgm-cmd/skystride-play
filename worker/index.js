// The small helper behind the page: POST /api/suit {"idea":"ice wolf","suit":{...}} gives {"text": what the model said}. Everything else is the page itself.
// It runs on the free daily allowance of Workers AI. When that is used up, the answer is 429 until midnight UTC, nothing is ever charged on the free plan. No keys, nothing is stored.
// It only makes suits: the instructions stand here, the player sends no more than a short idea and the suit he has.
import GUIDE from './guide.js';
const MODELS=['@cf/google/gemma-4-26b-a4b-it','@cf/meta/llama-3.3-70b-instruct-fp8-fast'],HEAD={'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type','cache-control':'no-store'},say=(o,s=200)=>Response.json(o,{status:s,headers:HEAD}),seen=new Map();
const text=r=>{if(typeof r==='string')return r;const c=r&&r.choices&&r.choices[0],m=c&&c.message&&c.message.content;const t=m!==undefined&&m!==null?m:r&&r.response;return typeof t==='string'?t:t?JSON.stringify(t):''};
export default{async fetch(q,env){const u=new URL(q.url);if(u.pathname!=='/api/suit')return env.ASSETS.fetch(q);if(q.method==='OPTIONS')return new Response(null,{status:204,headers:HEAD});if(q.method!=='POST')return say({error:'post only'},405);
 const ip=q.headers.get('cf-connecting-ip')||'',now=Date.now(),L=(seen.get(ip)||[]).filter(t=>now-t<6e5);if(L.length>=12)return say({error:'too many, wait a few minutes'},429);L.push(now);seen.set(ip,L);if(seen.size>2000)seen.clear();
 let b;try{const t=await q.text();if(t.length>9000)return say({error:'too long'},413);b=JSON.parse(t)}catch(e){return say({error:'no json'},400)}
 const idea=typeof b.idea==='string'?b.idea.replace(/\s+/g,' ').trim().slice(0,240):'';if(idea.length<3)return say({error:'no idea'},400);const suit=b.suit&&typeof b.suit==='object'?JSON.stringify(b.suit).slice(0,6000):'';
 const messages=[{role:'system',content:GUIDE},{role:'user',content:(suit?'This is the suit now. Change it as asked and answer with the whole new JSON:\n'+suit+'\n\nThe change: ':'The idea: ')+idea}];let err='';
 for(const m of MODELS)try{const r=await env.AI.run(m,{messages,max_tokens:2200,temperature:.8,...(m.includes('gemma')?{chat_template_kwargs:{enable_thinking:false}}:{})}),t=text(r);if(t.includes('{'))return say({text:t.slice(0,20000),model:m});err='empty'}catch(e){err=String(e&&e.message||e).slice(0,200);if(/neurons|daily|allocation|4006/i.test(err))return say({error:'used up for today'},429)}
 return say({error:err||'no answer'},502)}};
