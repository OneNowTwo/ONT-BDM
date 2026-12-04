const test=require('node:test');
const assert=require('node:assert/strict');
const auth=require('../middleware/crmAuth');
function fakeReq(path,body={},cookie='',origin='https://ont-crm-private-live.onrender.com'){
 return {path,method:path==='/crm/login'||path==='/crm/logout'?'POST':'GET',ip:'203.0.113.52',body,
 headers:{cookie},
 get(name){if(name==='origin')return origin;if(name==='host')return 'ont-crm-private-live.onrender.com';return ''}};
}
function fakeRes(){
 return {code:200,headers:{},cookieToken:'',cleared:false,body:null,
 set(k,v){this.headers[k]=v;return this},
 status(n){this.code=n;return this},
 json(v){this.body=v;return this},
 cookie(name,value){assert.equal(name,'ont_crm');this.cookieToken=value;return this},
 clearCookie(){this.cleared=true;return this}};
}
function login(role,password){
 const req=fakeReq('/crm/login',{role,password}),res=fakeRes();
 let passed=false;auth.guard(req,res,()=>{passed=true});
 if(passed)auth.login(req,res);
 return res;
}
test('owner and guest sessions have different roles and guest cannot read any private API',()=>{
 const prev={owner:process.env.CRM_DASHBOARD_PASSWORD,guest:process.env.CRM_GUEST_PASSWORD,enabled:process.env.CRM_GUEST_ENABLED,expiry:process.env.CRM_GUEST_EXPIRES_AT};
 try{
  process.env.CRM_DASHBOARD_PASSWORD='unit-owner-example-passphrase';
  process.env.CRM_GUEST_PASSWORD='unit-guest-example-passphrase';
  process.env.CRM_GUEST_ENABLED='true';
  process.env.CRM_GUEST_EXPIRES_AT='2099-01-01T00:00:00Z';
  const owner=login('owner','unit-owner-example-passphrase');
  const guest=login('guest','unit-guest-example-passphrase');
  assert.equal(owner.code,200);
  assert.equal(owner.body.role,'owner');
  assert.equal(guest.code,200);
  assert.equal(guest.body.role,'guest');
  assert.equal(owner.cookieToken.length,64);
  assert.equal(guest.cookieToken.length,64);
  assert.notEqual(owner.cookieToken,guest.cookieToken);
  const ownerReq=fakeReq('/crm/snapshot',{},'ont_crm='+owner.cookieToken),ownerRes=fakeRes();
  let ownerNext=false;auth.guard(ownerReq,ownerRes,()=>ownerNext=true);
  assert.equal(ownerNext,true);
  const guestReq=fakeReq('/crm/snapshot',{},'ont_crm='+guest.cookieToken),guestRes=fakeRes();
  let guestNext=false;auth.guard(guestReq,guestRes,()=>guestNext=true);
  assert.equal(guestNext,false);
  assert.equal(guestRes.code,403);
  assert.equal(guestRes.headers['Cache-Control'],'no-store, private');
  const guestArbitrary=fakeReq('/custom/private',{},'ont_crm='+guest.cookieToken),res=fakeRes();
  auth.guard(guestArbitrary,res,()=>assert.fail('Guest must not bypass the global guard.'));
  assert.equal(res.code,403);
  const infoReq=fakeReq('/crm/session',{},'ont_crm='+guest.cookieToken),infoRes=fakeRes();
  auth.session(infoReq,infoRes);
  assert.equal(infoRes.body.role,'guest');
  assert.ok(!('password' in infoRes.body));
  assert.equal(infoRes.body.guestAvailable,true);
  // Rotating the guest credential must revoke already-issued tokens immediately.
  process.env.CRM_GUEST_PASSWORD='rotated-guest-password';
  assert.equal(auth.sessionInfo(guestReq),null);
  assert.equal(auth.sessionInfo(ownerReq)?.role,'owner');
  // Disabling guest access also prevents a newly issued guest credential.
  process.env.CRM_GUEST_ENABLED='false';
  assert.equal(login('guest','rotated-guest-password').code,401);
  assert.equal(auth.sessionInfo(ownerReq)?.role,'owner');
 }finally{
  for(const [k,v] of [['CRM_DASHBOARD_PASSWORD',prev.owner],['CRM_GUEST_PASSWORD',prev.guest],['CRM_GUEST_ENABLED',prev.enabled],['CRM_GUEST_EXPIRES_AT',prev.expiry]]){if(v==null)delete process.env[k];else process.env[k]=v;}
 }
});
test('cross-origin logins are denied before password handling',()=>{
 const request=fakeReq('/crm/login',{role:'owner',password:'anything'},'','https://malicious.example');
 const response=fakeRes();let next=false;
 auth.guard(request,response,()=>next=true);
 assert.equal(next,false);
 assert.equal(response.code,403);
});
test('an expired guest passphrase is rejected even with the right password',()=>{
 const prev={owner:process.env.CRM_DASHBOARD_PASSWORD,guest:process.env.CRM_GUEST_PASSWORD,enabled:process.env.CRM_GUEST_ENABLED,expiry:process.env.CRM_GUEST_EXPIRES_AT};
 try{
  process.env.CRM_DASHBOARD_PASSWORD='unit-owner-pass';
  process.env.CRM_GUEST_PASSWORD='unit-guest-pass';
  process.env.CRM_GUEST_ENABLED='true';
  process.env.CRM_GUEST_EXPIRES_AT='2020-01-01T00:00:00Z';
  const result=login('guest','unit-guest-pass');
  assert.equal(result.code,401);
  assert.equal(login('owner','unit-owner-pass').code,200);
 }finally{for(const [k,v] of [['CRM_DASHBOARD_PASSWORD',prev.owner],['CRM_GUEST_PASSWORD',prev.guest],['CRM_GUEST_ENABLED',prev.enabled],['CRM_GUEST_EXPIRES_AT',prev.expiry]]){if(v==null)delete process.env[k];else process.env[k]=v;}}
});
