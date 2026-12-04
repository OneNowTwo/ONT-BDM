// Entirely fictional review records. Not sampled from the ONT Google Sheet.
// Guest accounts never receive real client names, email, notes, financials,
// source tab contents, the activity log or the private Sheet snapshot.
const first=['Alex','Sam','Jordan','Taylor','Morgan','Riley','Charlie','Jamie','Avery','Casey','Robin','Drew','Parker','Quinn','Jules','Harper','Ellis','Cameron','Frankie','Rowan'];
const surnames=['Bennett','Mills','Foster','Reed','Morgan','Walsh','Lee','Brooks','Parker','Hughes','Stone','Carter','Grant','Shaw','Dean','Wells','Bell','King','Cooper','Hayes'];
const companies=['Northline Studio','Harbourfront Developments','Fieldwork Creative','Summit Commercial','Atlas Properties','Meridian Marketing','District Agency','Civic Property Group','Parkside Projects','Morrow Collective','Stonebridge Capital','Verge Campaigns'];
const status=['New','Messaged','Replied','Conversation','Nurture / Trigger only'];
const temp=['Warm','Cold','Warm','Hot','Warm'];
const contacts=Array.from({length:32},(_,i)=>({
  id:i+2,name:first[i%20]+' '+surnames[Math.floor(i/20)*7+i%20],
  company:companies[i%companies.length],
  role:['Marketing Director','Creative Partner','Development Manager','Head of Property','Campaign Manager'][i%5],
  contact:'review'+(i+1)+'@example.com',
  status:status[i%status.length],
  lastContact:['2026-12-01','2026-11-25','2026-12-03','2026-11-10'][i%4],
  reviewDate:['2026-12-12',null,'2026-12-18','2027-02-15'][i%4],
  notes:'Fictional example. This record demonstrates how ONT can keep project conversations, next steps and relationship context together. No actual contact information is shown.',
  linkedinNotes:'Example only — not a real LinkedIn message.',
  linkedinStatus:['Connected','Invited','Not connected'][i%3],
  temperature:temp[i%temp.length]
}));
const agencies=companies.slice(0,10).map((name,i)=>({
  id:i+7,agency:name,location:['Sydney','Melbourne','Brisbane'][i%3],
  priority:['A — Priority','B — Explore','C — Qualify'][i%3],
  profile:['Commercial property marketing','Precinct branding','Industrial campaigns'][i%3],
  evidence:'Fictional portfolio for reviewing the CRM interface.',
  fit:'Possible fit for high-end property film production and agency collaboration.',
  buyer:contacts[i].name+' — '+contacts[i].role,
  email:'agency'+(i+1)+'@example.com',
  website:'',linkedin:'',portfolio:'',
  history:'A fictional introductory conversation demonstrates the timeline.',
  status:['Research','Sent','Replied','Brief received','Research','Sent','Replied','Research','Sent','Research'][i],
  lastTouch:'2026-12-01',
  reviewDate:i%2?'2026-12-15':null,
  nextAction:'Review the example conversation before arranging any further outreach.',
  productionFit:'Fictional agency profile.',
  notes:'Guest demonstration only.'
}));
const jobs=[
  ['Northline Studio','CBD office campaign film',8250,'Quoted / client consideration','open'],
  ['Harbourfront Developments','Industrial estate overview',5700,'Client green light / dates pending','open'],
  ['Summit Commercial','Leasing campaign cutdowns',3200,'On hold until campaign launch','open'],
  ['Atlas Properties','Office tower video',10250,'Booked / in production','secured'],
  ['District Agency','Precinct development film',6900,'Delivered / approved','secured'],
  ['Parkside Projects','Hospitality asset film',4800,'Production scheduled','secured']
].map(([client,project,value,status,section],i)=>({
  id:section==='open'?i+18:i+4,client,project,value,status,section,
  timing:'Example production window',
  contact:contacts[i].name,
  nextAction:'This is a fictional job. Review the stage, deliverables and the example relationship.',
  notes:'No real ONT project, quote, client or financial amount is included.'
}));
const activities=Array.from({length:14},(_,i)=>({
  id:i+18,
  date:['2026-12-01','2026-11-25','2026-11-20'][i%3],
  contact:contacts[i].name,company:contacts[i].company,
  channel:['Email','LinkedIn','Meeting'][i%3],
  source:'Demonstration',outbound:i%3?'Yes':'No',connection:'N/A',
  replied:i%4===0?'Yes':'No',positive:i%5===0?'Yes':'No',meeting:i%3===2?'Yes':'No',
  opportunity:i%6===0?'Yes':'No',outcome:'Example interaction',
  opportunityValue:0,revenueWon:0,
  notes:'This is a fictional example of a logged production or relationship conversation.'
}));
const scorecard=companies.slice(0,3).map((account,i)=>({
  id:i+19,account,proof:'Fictional initial commission.',
  opportunity:'Another potential campaign film.',
  stage:['First job delivered','Conversation','Brief pending'][i],
  nextStep:'Review the example campaign trigger and client context.',
  successMeasure:'A second independently commissioned job.',
  review:'Example review only'
}));
const secured=jobs.filter(j=>j.section==='secured').reduce((sum,j)=>sum+j.value,0);
const open=jobs.filter(j=>j.section==='open').reduce((sum,j)=>sum+j.value,0);
export const guestData={
  source:'Fictional guest review dataset',version:2,
  capturedAt:null,syncedAt:'2026-12-04T00:00:00Z',
  contacts,agencies,jobs,archivedJobs:[],activities,scorecard,
  metricSummary:{'Outreach sent':'18','Replies to outbound':'4','Meetings booked':'2','Opportunities created':'2','Wins':'1'},
  stats:{contacts:contacts.length,agencies:agencies.length,
    contactedAgencies:6,agencyReplies:3,secured,open,total:secured+open,dueReviews:0},
  today:[],
  accounts:[],
  sheets:{},
  sheetUrl:''
};
