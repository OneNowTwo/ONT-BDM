// Public UI preview only: fictional demonstration records. Never import live CRM data.
export const demoData = {
  source: 'Fictional demonstration records',
  syncedAt: new Date('2026-12-02T00:00:00Z').toISOString(),
  sheetUrl: 'https://docs.google.com/spreadsheets/d/1c7Z5RujELg_R1SmQSLlNKBnabdM5LTrZOn8Fa8BA7uw/edit',
  stats: { contacts: 508, agencies: 50, contactedAgencies: 7, agencyReplies: 3, secured: 26545, open: 41222.73, total: 67767.73, dueReviews: 0 },
  contacts: [
    {id:2,name:'Alex Morgan',company:'Northstar Property',role:'Head of Marketing',contact:'alex@example.com',status:'Conversation',lastContact:'2026-12-01',reviewDate:'2026-12-09',notes:'Fictional demo record. Good initial discussion about a new property campaign. Await a project brief before sending further work.',linkedinStatus:'Connected',temperature:'Hot'},
    {id:3,name:'Sam Bennett',company:'Harbour Projects',role:'Creative Director',contact:'sam@example.com',status:'Replied',lastContact:'2026-12-01',reviewDate:'2026-12-10',notes:'Fictional demo record. Interested in high-end office films; requested example budgets. Scope reply sent.',linkedinStatus:'Connection pending',temperature:'Warm'},
    {id:4,name:'Taylor Reed',company:'Summit Industrial',role:'Sales Director',contact:'taylor@example.com',status:'Nurture / Trigger only',lastContact:'2026-11-16',reviewDate:null,notes:'Fictional demo record. Only reconnect if a suitable new industrial campaign appears.',linkedinStatus:'Connected',temperature:'Warm'},
    {id:5,name:'Jordan Lee',company:'Fieldwork Studio',role:'Founder',contact:'jordan@example.com',status:'Messaged',lastContact:'2026-12-01',reviewDate:'2026-12-16',notes:'Fictional demo record. Personalised introduction using relevant film example.',linkedinStatus:'Invited - pending',temperature:'Cold'},
  ],
  agencies:[
    {id:7,priority:'A — Priority',agency:'Fieldwork Studio',location:'Sydney',profile:'Commercial property branding',evidence:'Fictional projects',fit:'Multiple office and industrial campaigns; potential specialist production partnership.',buyer:'Jordan Lee — Founder',email:'jordan@example.com',linkedin:'',website:'',portfolio:'',history:'Fictional demonstration account.',status:'Sent',lastTouch:'2026-12-01',reviewDate:'2026-12-16',nextAction:'Wait for reply; no duplicate introduction.',notes:'Illustrative opportunity only.'},
    {id:8,priority:'A — Priority',agency:'Harbour Projects',location:'Sydney',profile:'Office and precinct marketing',evidence:'Fictional projects',fit:'Potential for repeat project-by-project film production.',buyer:'Sam Bennett — Creative Director',email:'sam@example.com',linkedin:'',website:'',portfolio:'',history:'Fictional demonstration account.',status:'Replied',lastTouch:'2026-12-01',reviewDate:'2026-12-10',nextAction:'Budget response supplied; await any live brief.',notes:'Fictional account.'},
    {id:9,priority:'B — Explore',agency:'Northline Creative',location:'Melbourne',profile:'Industrial marketing',evidence:'Fictional projects',fit:'Could use specialist cinematography and aerial production.',buyer:'Contact needed',email:'',linkedin:'',website:'',portfolio:'',history:'No outreach sent in demo.',status:'Contact needed',lastTouch:null,reviewDate:null,nextAction:'Identify a verified relevant decision-maker.',notes:'Fictional account.'},
    {id:10,priority:'A — Priority',agency:'Studio Atlas',location:'Sydney',profile:'Asset and investment marketing',evidence:'Fictional projects',fit:'Commercial office campaign work; relevant production partner.',buyer:'Mia Clarke — Director',email:'mia@example.com',linkedin:'',website:'',portfolio:'',history:'Fictional demonstration account.',status:'Replied',lastTouch:'2026-12-01',reviewDate:'2027-02-02',nextAction:'Review future opportunities after summer.',notes:'Fictional account.'}
  ],
  jobs:[
    {id:7,section:'secured',client:'Northstar Property',project:'CBD office film',value:10000,status:'Approved / final delivery',timing:'December',contact:'Alex Morgan',nextAction:'Confirm the final delivery links.',notes:'Fictional demonstration project.'},
    {id:8,section:'secured',client:'Harbour Events',project:'Annual event highlights',value:2750,status:'Booked / production scheduled',timing:'11 December',contact:'Events team',nextAction:'Check final run sheet and crew access.',notes:'Fictional demonstration project.'},
    {id:18,section:'open',client:'Summit Industrial',project:'Eastern logistics campaign',value:5950,status:'Quote sent / owners considering',timing:'December',contact:'Taylor Reed',nextAction:'Await owners’ decision. No second chase.',notes:'Fictional demonstration project.'},
    {id:19,section:'open',client:'Fieldwork Studio',project:'Development campaign',value:5500,status:'Open / budget pending',timing:'Early 2027',contact:'Jordan Lee',nextAction:'Wait for scope and budget sign-off.',notes:'Fictional demonstration project.'},
  ],
  today:[
    {id:'job-18',type:'Opportunity review',title:'Summit Industrial',subtitle:'Eastern logistics campaign',detail:'Owners are reviewing a quote. Await a genuine decision; no automatic chase.',priority:1},
    {id:'job-8',type:'Delivery / operations',title:'Harbour Events',subtitle:'Annual event highlights',detail:'Check run sheet and crew arrangements.',priority:2},
    {id:'agency-8',type:'Agency review — not automatic follow-up',title:'Harbour Projects',subtitle:'Sam Bennett — Creative Director',detail:'Review recent pricing conversation before any next step.',priority:2},
    {id:'contact-2',type:'CRM history review',title:'Alex Morgan',subtitle:'Northstar Property',detail:'Final delivery approved; confirm links only.',priority:3}
  ],
};
