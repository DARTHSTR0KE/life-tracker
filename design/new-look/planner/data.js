const DAY={start:11*60,end:23*60,share:.7,lunch:13*60+30,slump:17*60,events:[{title:'Team call',from:12*60,to:12*60+30},{title:'Client review',from:16*60,to:17*60},{title:'Dinner',from:20*60+30,to:22*60+15,leave:19*60+50,after:10}],walk:{min:30,before:20*60,at:18*60+40,note:'dry until 20:00'}};
const PAST={writing:{x:1.4,n:9},edit:{x:1.3,n:6},call:{x:1,n:12},admin:{x:1.2,n:8},home:{x:1,n:5}};
const TASKS=[
 {id:1,title:'Annual report, second draft',s:'the report',est:75,kind:'writing',due:0,wait:'stuck',who:'Meera',last:['Check names and numbers','Read it once, out loud','Send it to Meera'],parts:['The numbers page','The first paragraph','Just the headings']},
 {id:2,title:'Send Anil the shoot report',s:'the shoot report',est:2,kind:'admin',carried:4,wait:'stuck',who:'Anil',verb:'Sent'},
 {id:3,title:'Call the printer',s:'the printer',est:2,kind:'call',carried:2,wait:'stuck',who:'the printer',verb:'Called',call:['Paper price?','Ready by Tuesday?','Who collects?']},
 {id:4,title:'Pitch deck for the foundation',s:'the pitch deck',est:60,kind:'writing',due:3,last:['Take out two slides','Check the budget slide','Send it to Simit'],parts:['The first slide','Three headings','The budget slide']},
 {id:5,title:'Send the film invoice',s:'the invoice',est:10,kind:'admin',due:0,wait:'costs',last:['Check the amount','Attach it','Send it'],parts:['Open last month\'s one','Change the date','Fill in the amount']},
 {id:6,title:'Cut list for the reel',s:'the cut list',est:45,kind:'edit',due:2,last:['Watch it once','Number the shots','Send it to the editor'],parts:['The first ten seconds','Only the best three shots','The ending']},
 {id:7,title:'Renew the bike insurance',s:'the insurance',est:15,kind:'admin',due:1,wait:'costs',last:['Check the number plate','Pay','Save the PDF'],parts:['Find the old policy','Open the site','Copy the number']},
 {id:8,title:'Sort the photo drive',s:'the photo drive',est:60,kind:'home',carried:4,last:['Name the folders','Empty the bin','Close it'],parts:['One folder','Only October','Only the blurry ones']}];
if(typeof module!=='undefined')module.exports={DAY,PAST,TASKS};
