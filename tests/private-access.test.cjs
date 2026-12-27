const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/../app.js','utf8');
function fixture(){
 const mem=new Map(),env={localStorage:{getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)},Date:{now:()=>env.time},time:1,ready:true,user:{id:'a'},offlineAccess:false,navigator:{onLine:true},supabase:{rpc:async()=>env.reply},offlineField:{cancel(){},async remove(){env.deleted=true}},parkImagery:{clear(){}},structuredClone,seed:{},document:{querySelectorAll:()=>[]},render(){}};
 mem.set('sb-oimiygdkrnsjzlivwafs-auth-token',JSON.stringify({user:{id:'a'}}));
 vm.runInNewContext(src.slice(src.indexOf('const leaseKey='),src.indexOf('function savedParkButton')),env);return env;
}
test('A local copy requires a matching account and a current grant',()=>{
 const e=fixture();assert.equal(e.validLease(),false);e.grantLease('a');assert.ok(e.validLease());assert.equal(e.validLease('other'),false);e.time+=86400000;assert.equal(e.validLease(),false);
});
test('Connection failure preserves the download, server denial clears it',async()=>{
 const e=fixture();e.grantLease('a');e.reply={error:{message:'unreachable'}};await e.checkAccess();assert.ok(e.ready&&!e.deleted);e.reply={data:null,error:null};await e.checkAccess();assert.ok(e.deleted&&!e.ready&&!e.validLease());
});
test('Offline mode cannot renew an expired grant',async()=>{
 const e=fixture();e.grantLease('a');e.navigator.onLine=false;e.time+=86400000;await e.checkAccess();assert.ok(!e.ready&&!e.deleted);
});
