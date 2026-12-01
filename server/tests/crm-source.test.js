const test = require('node:test');
const assert = require('node:assert/strict');
const { _parsers: p } = require('../routes/crm');

test('dates and amounts preserve Australian source format',()=>{
 assert.equal(p.dateValue('01/12/26'),'2026-12-01');
 assert.equal(p.dateValue('02/02/2027'),'2027-02-02');
 assert.equal(p.dateValue(''),'null'.replace('null',null));
 assert.equal(p.dollars('$2,272.73'),2272.73);
});
test('CRM master parser preserves row number, date and followup',()=>{
 const out=p.parsedContacts([
  ['NAME','COMPANY','ROLE / NICHE','LINKEDIN / EMAIL','BDM STATUS','LAST CONTACT','FOLLOW UP ON','NOTES','','','','LEAD TEMP'],
  ['Alex Sample','Sample Company','Director','alex@example.com','Conversation','01/12/26','08/12/26','Owner has quote.','','','','Warm'],
  ['','','','','','',''],
 ]);
 assert.equal(out.length,1);
 assert.equal(out[0].id,2);
 assert.equal(out[0].reviewDate,'2026-12-08');
 assert.equal(out[0].temperature,'Warm');
});
test('job parser uses actual fixed secured and open rows without including summary headers',()=>{
 const rows=Array.from({length:24},()=>[]);
 rows[0]=['ONE NOW TWO — LIVE JOBS'];
 rows[1]=['TOTAL LIVE PIPELINE','$67,767.73'];
 rows[4]=['SECURED / ACTIVE'];
 rows[5]=['CLIENT','JOB','VALUE','STATUS'];
 rows[6]=['Paid Client','Office video','$10,000','Delivered'];
 rows[11]=['Delivered Client','Events','$2,750','Booked'];
 rows[16]=['OPEN PIPELINE'];
 rows[17]=['Held Client','Industrial edit','$5,000','On hold'];
 rows[22]=['Quoted Client','Sale campaign','$2,272.73','Client go-ahead / dates pending'];
 const jobs=p.parsedJobs(rows);
 assert.equal(jobs.length,4);
 assert.deepEqual(jobs.map(j=>[j.id,j.section,j.value]),[
  [7,'secured',10000],[12,'secured',2750],[18,'open',5000],[23,'open',2272.73]
 ]);
});
test('agency and event parsers align to exact sheet header offsets',()=>{
 const agencies=p.parsedAgencies([
  ['A — Priority','Studio Sample','Sydney','Office branding','Campaign proof','Film partner','Alex Sample','alex@example.com','','','','','Replied','01/12/26','08/12/26','Wait for answer']
 ]);
 assert.equal(agencies[0].id,7);
 assert.equal(agencies[0].agency,'Studio Sample');
 assert.equal(agencies[0].status,'Replied');
 const rows=Array.from({length:18},()=>[]);
 rows[16]=['DATE','CONTACT','COMPANY'];
 rows[17]=['01/12/26','Alex Sample','Studio Sample','Cold outbound','Email','Yes','N/A','Yes','Yes','No','No','Nurture','$0','$0','A reply was received'];
 const out=p.parsedActivities(rows);
 assert.equal(out.length,1);
 assert.equal(out[0].id,18);
 assert.equal(out[0].replied,'Yes');
 assert.equal(out[0].notes,'A reply was received');
});
test('accounts link only exact normalized companies, never guessed name variants',()=>{
 const contacts=[{id:2,company:'Studio Sample'},{id:3,company:'Studio Sample Pty Ltd'}];
 const agencies=[{id:7,agency:'Studio Sample'}];
 const jobs=[{id:21,client:'Studio Sample'}];
 const activity=[{date:'2026-12-01',company:'Studio Sample'}];
 const out=p.buildAccounts(contacts,agencies,jobs,activity);
 assert.equal(out.length,2);
 const exact=out.find(a=>a.name==='Studio Sample');
 assert.deepEqual(exact.contacts,[2]);
 assert.deepEqual(exact.agencies,[7]);
 assert.deepEqual(exact.jobs,[21]);
 assert.equal(exact.activityCount,1);
});
