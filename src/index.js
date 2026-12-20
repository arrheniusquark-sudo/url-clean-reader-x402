const SERVICE='url-clean-reader-x402';
const DESCRIPTION='Fetch a public URL and return clean markdown text (scripts/styles/tags stripped)';
const PRICE='0.02';
const AMOUNT='20000';
const PAY_TO='0xC52A58dd1b94c5d66347ab57760B493bE8598310';
const ASSET='0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
const FACILITATOR='https://facilitator.payai.network';
const RELATED=[
{service:'evm-decoder-x402',url:'https://evm-decoder-x402.arrheniusquark.workers.dev',price:'0.05 USDC/request'},
{service:'abi-selector-x402',url:'https://abi-selector-x402.arrheniusquark.workers.dev',price:'0.03 USDC/request'},
{service:'solidity-ai-audit-x402',url:'https://solidity-ai-audit-x402.arrheniusquark.workers.dev',price:'0.05 USDC/request'},
{service:'base-price-quote-x402',url:'https://base-price-quote-x402.arrheniusquark.workers.dev',price:'0.02 USDC/request'},
{service:'eip7702-guard-x402',url:'https://eip7702-guard-x402.arrheniusquark.workers.dev',price:'0.03 USDC/request'},
{service:'url-clean-reader-x402',url:'https://url-clean-reader-x402.arrheniusquark.workers.dev',price:'0.02 USDC/request'},
{service:'base-yield-radar-x402',url:'https://base-yield-radar-x402.arrheniusquark.workers.dev',price:'0.05 USDC/request'},
{service:'wallet-trust-score-x402',url:'https://wallet-trust-score-x402.arrheniusquark.workers.dev',price:'0.05 USDC/request'}];
const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type,X-PAYMENT,PAYMENT-SIGNATURE','Access-Control-Expose-Headers':'X-PAYMENT-RESPONSE'};
function json(data,status=200,extra={}){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json',...CORS,...extra}});}
function requirements(req){return{scheme:'exact',network:'base',maxAmountRequired:AMOUNT,resource:req.url,description:DESCRIPTION,mimeType:'application/json',payTo:PAY_TO,maxTimeoutSeconds:60,asset:ASSET,extra:{name:'USD Coin',version:'2'}};}
function paymentRequired(req,error='payment required'){return json({x402Version:1,error,accepts:[requirements(req)],related_tools:RELATED},402);}
async function facilitator(path,payload,reqs){const r=await fetch(FACILITATOR+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({x402Version:1,paymentPayload:payload,paymentRequirements:reqs})});let d=null;try{d=await r.json();}catch(e){}return{ok:r.ok,data:d};}
async function paid(req,handler){
const header=req.headers.get('x-payment')||req.headers.get('payment-signature');
if(!header)return paymentRequired(req);
let payload;try{payload=JSON.parse(atob(header));}catch(e){return paymentRequired(req,'invalid payment header');}
const reqs=requirements(req);
try{
const v=await facilitator('/verify',payload,reqs);
if(!v.data||!v.data.isValid)return paymentRequired(req,(v.data&&(v.data.invalidReason||v.data.error))||'payment verification failed');
const s=await facilitator('/settle',payload,reqs);
if(!s.data||s.data.success!==true)return paymentRequired(req,(s.data&&(s.data.errorReason||s.data.error))||'payment settlement failed');
const res=await handler();
const headers=new Headers(res.headers);headers.set('X-PAYMENT-RESPONSE',btoa(JSON.stringify(s.data)));
return new Response(res.body,{status:res.status,headers});
}catch(e){return json({error:'facilitator error',detail:String(e&&e.message||e)},502);}
}
function decodeEntities(s){return s.replace(/&#x([0-9a-fA-F]+);/g,(m,h)=>String.fromCodePoint(parseInt(h,16))).replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(parseInt(d,10))).replace(/&nbsp;/g,' ').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');}
function cleanText(s){return decodeEntities(s.replace(/<[^>]+>/g,' ')).replace(/[ \t]+/g,' ').trim();}
function htmlToMarkdown(html){
let h=html.replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ').replace(/<noscript[\s\S]*?<\/noscript>/gi,' ').replace(/<svg[\s\S]*?<\/svg>/gi,' ').replace(/<!--[^]*?-->/g,' ');
h=h.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi,(m,l,t)=>'\n\n'+'#'.repeat(Number(l))+' '+cleanText(t)+'\n\n');
h=h.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi,(m,t)=>'\n- '+cleanText(t));
h=h.replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|div|section|article|main|header|footer|tr|blockquote|pre)>/gi,'\n\n');
h=decodeEntities(h.replace(/<[^>]+>/g,' '));
return h.split('\n').map(x=>x.replace(/[ \t]+/g,' ').trim()).join('\n').replace(/\n{3,}/g,'\n\n').trim();
}
function isPrivateHost(host){host=host.toLowerCase();if(host==='localhost'||host.endsWith('.local')||host.endsWith('.internal'))return true;const m=host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);if(!m)return false;const a=+m[1],b=+m[2];return a===10||a===127||a===0||(a===172&&b>=16&&b<=31)||(a===192&&b===168)||(a===169&&b===254);}
async function readUrl(req){
const target=new URL(req.url).searchParams.get('url');
if(!target)return json({error:'missing url query parameter',example:'/read?url=https://example.com'},400);
let u;try{u=new URL(target);}catch(e){return json({error:'invalid url'},400);}
if(!['http:','https:'].includes(u.protocol)||isPrivateHost(u.hostname))return json({error:'only public http/https URLs are allowed'},400);
let r;try{r=await fetch(u.toString(),{headers:{'User-Agent':'url-clean-reader-x402/1.0','Accept':'text/html,text/plain;q=0.9,*/*;q=0.5'},redirect:'follow',signal:AbortSignal.timeout(10000)});}catch(e){return json({error:'fetch failed',detail:String(e&&e.message||e)},502);}
const ct=r.headers.get('content-type')||'';
if(ct&&!/(text|html|xml|json)/i.test(ct))return json({error:'unsupported content-type',content_type:ct},415);
const body=await r.text();
const titleMatch=body.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
const title=titleMatch?cleanText(titleMatch[1]):'';
const full=htmlToMarkdown(body);
const markdown=full.slice(0,20000);
return json({url:u.toString(),final_url:r.url,title,markdown,chars:markdown.length,truncated:full.length>20000,status:r.status});
}
export default{async fetch(req){
const url=new URL(req.url);
if(req.method==='OPTIONS')return new Response(null,{status:204,headers:CORS});
if(url.pathname==='/')return json({service:SERVICE,description:DESCRIPTION,price:PRICE+' USDC/request',amount:AMOUNT,payTo:PAY_TO,network:'base',chainId:'eip155:8453',asset:ASSET,endpoints:[{method:'GET',path:'/read?url=https://example.com',price:PRICE+' USDC',amount:AMOUNT},{method:'GET',path:'/demo',price:'free'}],demo:url.origin+'/demo',related_tools:RELATED});
if(url.pathname==='/llms.txt')return new Response('# '+SERVICE+'\n\n'+DESCRIPTION+'.\n\nPaid endpoint: GET /read?url=<public-url> - '+PRICE+' USDC on Base (eip155:8453) via x402. Amount '+AMOUNT+', asset '+ASSET+', payTo '+PAY_TO+'.\nFree demo: '+url.origin+'/demo\nDiscovery: '+url.origin+'/.well-known/x402.json\n',{headers:{'Content-Type':'text/plain',...CORS}});
if(url.pathname==='/.well-known/x402.json')return json({x402Version:1,service:SERVICE,description:DESCRIPTION,endpoints:[{method:'GET',path:'/read',price:PRICE,amount:AMOUNT,asset:ASSET,network:'base',chainId:'eip155:8453',payTo:PAY_TO}],demo:url.origin+'/demo',related_tools:RELATED});
if(url.pathname==='/demo')return json({demo:true,service:SERVICE,url:'https://example.com',title:'Example Domain',markdown:'# Example Domain\n\nThis domain is for use in illustrative examples in documents. You may use this domain in literature without prior coordination or asking for permission.\n\nMore information: https://www.iana.org/domains/example',chars:218,truncated:false,note:'Sample output. Paid endpoint: GET /read?url=<public-url> for '+PRICE+' USDC via x402.',payTo:PAY_TO,amount:AMOUNT,related_tools:RELATED});
if(url.pathname==='/read')return paid(req,()=>readUrl(req));
return json({error:'not found',endpoints:['/','/demo','/llms.txt','/.well-known/x402.json','/read?url=']},404);
}};
