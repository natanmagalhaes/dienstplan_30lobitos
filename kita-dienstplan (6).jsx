import React from "react";
const { useState, useEffect, useMemo, useCallback } = React;

/* ================================================================== *
 * Kita 30 Lobitos — Shift Plan v5
 * ================================================================== */

const STORAGE_KEY = "kita30-dienstplan-v6";
const DAYS = ["Mon","Tue","Wed","Thu","Fri"];
const DAY_NAMES = {Mon:"Monday",Tue:"Tuesday",Wed:"Wednesday",Thu:"Thursday",Fri:"Friday"};

const C = {
  bg:"#F6F4EF", surface:"#FFFFFF", ink:"#23282E", muted:"#737A82",
  faint:"#9AA0A6", line:"#E5E0D6", lineSoft:"#EFEBE2",
  primary:"#2E6E66", primaryDark:"#234F49", primarySoft:"#E4EEEC",
  ok:"#3F8F5B", okBg:"#E9F3EC", tight:"#A9791A", tightBg:"#F8F0D9",
  gap:"#B0443B", gapBg:"#F6E1DE", springer:"#5A4E8C", springerBg:"#ECE9F4",
  warn:"#7B5EA7", warnBg:"#F0EBF8",
  kitchen:"#2E6E66", cleaning:"#5A4E8C", eltern:"#A9791A",
};
const FONT = "'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";

const DEFAULT_SHIFTS = [
  {code:"A",  label:"08:00–13:00", time:"08:00–13:00", start:8,   end:13,  hours:5, work:true},
  {code:"A+", label:"08:00–14:00", time:"08:00–14:00", start:8,   end:14,  hours:6, work:true},
  {code:"B",  label:"09:00–15:00", time:"09:00–15:00", start:9,   end:15,  hours:6, work:true},
  {code:"B+", label:"09:30–15:30", time:"09:30–15:30", start:9.5, end:15.5,hours:6, work:true},
  {code:"C",  label:"10:30–16:30", time:"10:30–16:30", start:10.5,end:16.5,hours:6, work:true},
  {code:"D",  label:"11:00–17:00", time:"11:00–17:00", start:11,  end:17,  hours:6, work:true},
  {code:"E+", label:"09:30–17:00 (incl. break)",time:"09:30–17:00",start:9.5,end:17,hours:7,work:true},
  {code:"E-4",    label:"4 hours",          time:"",start:null,end:null,hours:4,work:true},
  {code:"L-8",    label:"Lina 8h",           time:"",start:null,end:null,hours:8,work:true},
  {code:"Training",label:"Further training", time:"",start:null,end:null,hours:6,work:true},
  {code:"Off",     label:"free day",         time:"",start:null,end:null,hours:0,work:false,absence:true},
  {code:"Vacation",label:"annual leave",     time:"",start:null,end:null,hours:0,work:false,vacation:true,absence:true},
  {code:"Sick",    label:"sick",             time:"",start:null,end:null,hours:0,work:false,sick:true,absence:true},
  {code:"Sick-K",  label:"child sick",       time:"",start:null,end:null,hours:0,work:false,sick:true,absence:true},
  {code:"Holiday", label:"public holiday",   time:"",start:null,end:null,hours:0,work:false,holiday:true,absence:true},
];

const A_FULL = {Mon:"full",Tue:"full",Wed:"full",Thu:"full",Fri:"full"};
function mkPerson(name,weeklyHours,daysPerWeek,opts) {
  opts = opts || {};
  return {
    id:"p-"+name.toLowerCase().replace(/[^a-z0-9]+/g,"-"),
    name, weeklyHours, daysPerWeek,
    tsHours: opts.ts !== undefined ? opts.ts : 2.5,
    coverage: opts.coverage !== undefined ? opts.coverage : true,
    springer: opts.springer || false,
    kitchen:  opts.kitchen  || false,
    cleaning: opts.cleaning || false,
    eltern:   opts.eltern   || false,
    vacationAllowance: opts.vac !== undefined ? opts.vac : 30,
    startOvertime: opts.ot || 0,
    springerHoursLimit: opts.springerHoursLimit !== undefined ? opts.springerHoursLimit : 0,
    springerHoursUsed:  opts.springerHoursUsed  !== undefined ? opts.springerHoursUsed  : 0,
    qualifications: opts.qual || [],
    availability: Object.assign({},A_FULL),
    note:"", active:true,
  };
}

const DEFAULT_TEAM = [
  mkPerson("Michaella",16,3,{qual:["Fachkraft"]}),
  mkPerson("Ileana",30,5,{qual:["Fachkraft","Leitung"]}),
  mkPerson("Maria",30,5,{qual:["Fachkraft"]}),
  mkPerson("Emma",24,4,{qual:["Fachkraft"]}),
  mkPerson("Marcela",24,4,{qual:["Fachkraft"]}),
  mkPerson("Fernando",24,4,{qual:["Fachkraft"]}),
  mkPerson("Ina",24,4,{qual:["Fachkraft"]}),
  mkPerson("Praktikant*in",30,5,{ts:0,vac:0,qual:["Trainee"]}),
  mkPerson("FSJ",30,5,{ts:0,vac:26,qual:["FSJ"]}),
  mkPerson("Springer 1",0,0,{ts:0,vac:0,springer:true,springerHoursLimit:200,springerHoursUsed:0}),
  mkPerson("Springer 2",0,0,{ts:0,vac:0,springer:true,springerHoursLimit:200,springerHoursUsed:0}),
  mkPerson("Springer 3",0,0,{ts:0,vac:0,springer:true,springerHoursLimit:200,springerHoursUsed:0}),
  mkPerson("Elterndienst 1",0,0,{ts:0,vac:0,eltern:true,qual:["Parent"]}),
  mkPerson("Elterndienst 2",0,0,{ts:0,vac:0,eltern:true,qual:["Parent"]}),
  mkPerson("Elterndienst 3",0,0,{ts:0,vac:0,eltern:true,qual:["Parent"]}),
  mkPerson("Monica Küche",15,5,{ts:0,coverage:false,kitchen:true,vac:25,qual:["Kitchen"]}),
  mkPerson("Monica Putzen",21,5,{ts:0,coverage:false,cleaning:true,vac:25,qual:["Cleaning"]}),
  mkPerson("Jimena",12,3,{ts:0,coverage:false,cleaning:true,vac:20,qual:["Cleaning"]}),
];
const DEFAULT_SETTINGS = {defaultMin:5, backupByDay:{Mon:"",Tue:"",Wed:"",Thu:"",Fri:""}};

function genWeeks() {
  var out=[], start=new Date(2025,11,29);
  var fmt=function(d){return String(d.getDate()).padStart(2,"0")+"."+String(d.getMonth()+1).padStart(2,"0");};
  for(var i=0;i<53;i++){
    var mo=new Date(start); mo.setDate(start.getDate()+i*7);
    var fr=new Date(mo); fr.setDate(mo.getDate()+4);
    out.push({key:"2026-KW"+String(i+1).padStart(2,"0"),kw:"Week "+String(i+1).padStart(2,"0"),range:fmt(mo)+" – "+fmt(fr),mo:mo});
  }
  return out;
}
const WEEKS = genWeeks();
function currentWeekIndex(){
  var now=new Date();
  for(var i=0;i<WEEKS.length;i++){var a=WEEKS[i].mo,b=new Date(a);b.setDate(a.getDate()+7);if(now>=a&&now<b)return i;}
  return 24;
}
const DEFAULT_WEEK = WEEKS[currentWeekIndex()].key;

function isoToDisplay(iso){if(!iso)return"";var p=iso.split("-");return p[2]+"."+p[1]+"."+p[0];}
function isoWeekKey(iso){
  if(!iso)return null;
  var d=new Date(iso+"T12:00:00"),day=d.getDay();
  var mo=new Date(d);mo.setDate(d.getDate()-(day===0?6:day-1));
  var found=WEEKS.find(function(w){return w.mo.getFullYear()===mo.getFullYear()&&w.mo.getMonth()===mo.getMonth()&&w.mo.getDate()===mo.getDate();});
  return found?found.key:null;
}
function isoDayCode(iso){if(!iso)return null;var d=new Date(iso+"T12:00:00");return["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()];}
function hoursFromTimes(s,e){if(!s||!e)return 0;var sh=s.split(":").map(Number),eh=e.split(":").map(Number);return Math.max(0,(eh[0]*60+eh[1]-sh[0]*60-sh[1])/60);}
function todayISO(){var d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6);}
function round(n){return Math.round(n*100)/100;}

function shiftMap(shifts){var m={};shifts.forEach(function(s){m[s.code]=s;});return m;}
function weekData(s,k){return s.weeks[k]||{assign:{},notes:{},adj:{},minOverride:{},confirmed:false,published:false};}
function cellCode(s,k,pid,d){var w=s.weeks[k];return(w&&w.assign[pid]&&w.assign[pid][d])||"";}
function hasAssignInWeek(s,k,pid){var w=s.weeks[k];return!!(w&&w.assign[pid]&&DAYS.some(function(d){return w.assign[pid][d];}));}
function hasAnyData(s,pid){return WEEKS.some(function(w){return hasAssignInWeek(s,w.key,pid);});}
function dayMin(s,k,d){var w=s.weeks[k];var o=w&&w.minOverride&&w.minOverride[d];return(o===0||o)?o:s.settings.defaultMin;}
function availVal(p,d){var v=p.availability&&p.availability[d];if(v===true||v===undefined)return"full";if(v===false)return"off";return v;}
function parseRange(t){var m=t&&t.match(/(\d{2}):(\d{2})\D+(\d{2}):(\d{2})/);return m?{s:+m[1]*60+ +m[2],e:+m[3]*60+ +m[4]}:null;}
function availConflict(shift,av){if(av==="full")return false;if(av==="off")return true;var r=parseRange(shift.time);if(!r)return false;if(av==="am")return r.e>13*60;if(av==="pm")return r.s<13*60;return false;}
function absCodeForCell(absences,pid,wk,dayCode){var a=(absences||[]).filter(function(x){return x.pid===pid&&isoDayCode(x.date)===dayCode&&isoWeekKey(x.date)===wk;});return a.length?a[0].code:null;}

function personWeek(s,sm,k,p,tsLog){
  var days=DAYS.map(function(d){var ab=absCodeForCell(s.absences||[],p.id,k,d);return ab||cellCode(s,k,p.id,d);});
  var codes=days.map(function(c){return sm[c];}).filter(Boolean);
  var worked=codes.filter(function(x){return x.work;}).reduce(function(a,x){return a+x.hours;},0);
  var hasWork=codes.some(function(x){return x.work;});
  var hpd=p.daysPerWeek>0?p.weeklyHours/p.daysPerWeek:0;
  var absenceDays=codes.filter(function(x){return x.vacation||x.sick||x.holiday;}).length;
  var adj=(weekData(s,k).adj||{})[p.id]||0;
  var planned=worked+(hasWork?p.tsHours:0)+adj+absenceDays*hpd;
  var tsEntries=(tsLog||[]).filter(function(e){return e.pid===p.id&&isoWeekKey(e.date)===k;});
  var tsActual=tsEntries.reduce(function(a,e){return a+(e.hours||0);},0);
  var hasTs=tsEntries.length>0;
  var ist=hasTs?tsActual:planned;
  var delta=ist-p.weeklyHours;
  var divergence=hasTs&&Math.abs(tsActual-planned)>0.1;
  return{ist:ist,soll:p.weeklyHours,delta:delta,planned:planned,
    vacDays:days.filter(function(c){return sm[c]&&sm[c].vacation;}).length,
    sickDays:days.filter(function(c){return sm[c]&&sm[c].sick;}).length,
    hasAny:codes.length>0||adj!==0||hasTs,hasTs:hasTs,divergence:divergence};
}
function balances(s,sm){
  var tsLog=s.timesheetLog||[];
  return s.team.map(function(p){
    var vacTaken=0,sick=0,ot=p.startOvertime;
    WEEKS.forEach(function(w){var pw=personWeek(s,sm,w.key,p,tsLog);vacTaken+=pw.vacDays;sick+=pw.sickDays;if(weekData(s,w.key).confirmed&&pw.hasAny)ot+=pw.delta;});
    return Object.assign({},p,{vacTaken:vacTaken,sick:sick,overtime:ot,vacLeft:p.vacationAllowance-vacTaken});
  });
}
function dayCoverages(s,sm,k,d,min){
  function working(pid){var ab=absCodeForCell(s.absences||[],pid,k,d);var code=ab||cellCode(s,k,pid,d);var sh=sm[code];return sh&&sh.work;}
  // Pedagogical coverage = educators only (not eltern, not kitchen, not cleaning)
  var educators=s.team.filter(function(p){return p.coverage&&!p.kitchen&&!p.cleaning&&!p.eltern&&(p.active||hasAssignInWeek(s,k,p.id))&&working(p.id);});
  var elternPresent=s.team.filter(function(p){return p.eltern&&(p.active||hasAssignInWeek(s,k,p.id))&&working(p.id);});
  // Springers: available = active, not working, has hours remaining
  var freeSpringer=s.team.filter(function(p){
    if(!p.springer||!p.active||working(p.id))return false;
    var remaining=(p.springerHoursLimit||0)-(p.springerHoursUsed||0);
    return remaining>0||p.springerHoursLimit===0; // 0 limit = unlimited
  });
  var count=educators.length,gap=Math.max(0,min-count);
  var status="ok";if(gap>0)status="gap";else if(count===min)status="tight";
  var kitchenOk=s.team.some(function(p){return p.kitchen&&(p.active||hasAssignInWeek(s,k,p.id))&&working(p.id);});
  var cleaningOk=s.team.some(function(p){return p.cleaning&&(p.active||hasAssignInWeek(s,k,p.id))&&working(p.id);});
  // Parent-only: Elterndienst is working but zero educators present
  var parentOnly=elternPresent.length>0&&educators.length===0;
  return{count:count,gap:gap,status:status,freeSpringer:freeSpringer,min:min,
         kitchenOk:kitchenOk,cleaningOk:cleaningOk,
         elternCount:elternPresent.length,parentOnly:parentOnly};
}
function buildRecommendation(c,backupForDay,absentPids,teamById){
  var parts=[];
  // Backup layer (shown first if there is an absent educator and a backup is set)
  if(backupForDay&&absentPids&&absentPids.length>0){
    var bu=teamById[backupForDay];
    var buName=bu?bu.name:backupForDay;
    parts.push("1st: Backup → "+buName);
  }
  // Springer layer
  if(c.gap>0){
    var useS=Math.min(c.gap,c.freeSpringer.length),fromP=c.gap-useS;
    if(useS>0){
      var springerNames=c.freeSpringer.slice(0,useS).map(function(x){
        var rem=(x.springerHoursLimit||0)-(x.springerHoursUsed||0);
        var note=x.springerHoursLimit>0?" ("+rem+"h left)":"";
        return x.name+note;
      }).join(", ");
      parts.push("2nd: Springer → "+springerNames);
    }
    if(fromP>0)parts.push("3rd: Elterndienst (with educator present)");
  }
  if(!c.kitchenOk)parts.push("⚠ No kitchen coverage");
  if(!c.cleaningOk)parts.push("⚠ No cleaning coverage");
  if(c.parentOnly)parts.push("🚨 Critical: Elterndienst without educator — avoid parent-only coverage");
  return parts;
}

const GANTT_START=8,GANTT_END=17.5;
function buildDayGantt(s,sm,k,d){
  var slots=[];
  s.team.forEach(function(p){
    if(!(p.active||hasAssignInWeek(s,k,p.id)))return;
    var ab=absCodeForCell(s.absences||[],p.id,k,d);
    var code=ab||cellCode(s,k,p.id,d);
    var sh=sm[code];
    if(!sh||!sh.work||sh.start==null)return;
    slots.push({pid:p.id,name:p.name,start:sh.start,end:sh.end,code:code,kitchen:p.kitchen,cleaning:p.cleaning,eltern:p.eltern,springer:p.springer});
  });
  return slots;
}
function hourlyCoverage(slots){
  var buckets=[];
  for(var h=GANTT_START;h<GANTT_END;h+=0.5){
    var hh=h;
    var count=slots.filter(function(sl){return sl.start<=hh&&sl.end>hh&&!sl.kitchen&&!sl.cleaning;}).length;
    buckets.push({h:h,count:count});
  }
  return buckets;
}

const hasStore=typeof window!=="undefined"&&window.storage&&typeof window.storage.get==="function";
function loadState(){if(!hasStore)return Promise.resolve(null);try{return window.storage.get(STORAGE_KEY).then(function(r){return r?JSON.parse(r.value):null;}).catch(function(){return null;});}catch(e){return Promise.resolve(null);}}
function saveState(s){if(!hasStore)return;try{window.storage.set(STORAGE_KEY,JSON.stringify(s)).catch(function(e){console.warn(e);});}catch(e){console.warn(e);}}

/* ---- UI primitives ---- */
function Eyebrow(props){return React.createElement("div",{style:{fontSize:11,letterSpacing:".14em",textTransform:"uppercase",color:C.faint,fontWeight:600}},props.children);}
function StatusDot(props){var status=props.status,size=props.size||11;var colorMap={ok:C.ok,tight:C.tight,gap:C.gap};return React.createElement("span",{style:{display:"inline-block",width:size,height:size,borderRadius:size,background:colorMap[status]||C.faint}});}
function Pill(props){var m={ok:[C.okBg,C.ok],tight:[C.tightBg,C.tight],gap:[C.gapBg,C.gap],springer:[C.springerBg,C.springer],warn:[C.warnBg,C.warn],neutral:[C.lineSoft,C.muted]};var arr=m[props.tone]||m.neutral;return React.createElement("span",{style:{background:arr[0],color:arr[1],fontSize:12,fontWeight:600,padding:"2px 8px",borderRadius:999,whiteSpace:"nowrap"}},props.children);}
function Field(props){return React.createElement("label",{style:{display:"flex",flexDirection:"column",gap:5,fontSize:12,color:C.muted,fontWeight:600}},props.label,props.children);}

const th={padding:"10px 8px",fontSize:12,fontWeight:700,color:C.muted,textAlign:"center",whiteSpace:"nowrap"};
const td={padding:"8px",textAlign:"center",verticalAlign:"middle"};
const selStyle={fontFamily:FONT,fontSize:14,padding:"8px 12px",borderRadius:9,border:"1px solid "+C.line,background:C.surface,color:C.ink,cursor:"pointer"};
const cellSel={fontFamily:FONT,fontSize:13,fontWeight:600,padding:"6px 4px",borderRadius:6,border:"1px solid "+C.line,background:"transparent",color:C.ink,width:"100%",cursor:"pointer",textAlign:"center"};
const btnStyle={fontFamily:FONT,fontSize:13.5,fontWeight:600,padding:"9px 16px",borderRadius:9,border:"1px solid "+C.line,background:C.surface,cursor:"pointer"};
const miniBtn={fontFamily:FONT,fontSize:12,fontWeight:600,padding:"4px 6px",border:"none",background:"none",cursor:"pointer"};
const linkBtn={background:"none",border:"none",cursor:"pointer",fontFamily:FONT,color:C.ink,padding:0,textAlign:"left"};
const numInput={fontFamily:FONT,width:56,fontSize:13,padding:"5px 6px",borderRadius:6,border:"1px solid "+C.line,textAlign:"center",boxSizing:"border-box"};
const txtInput={fontFamily:FONT,fontSize:13,padding:"5px 8px",borderRadius:6,border:"1px solid "+C.line,boxSizing:"border-box"};
const emptyBox={background:C.surface,border:"1px dashed "+C.line,borderRadius:12,padding:"28px 20px",color:C.muted,textAlign:"center",fontSize:14};

const TABS_EDITOR=[["plan","Weekly plan"],["forecast","Coverage forecast"],["absences","Absences"],["balances","Hours account"],["timesheet","Timesheet"],["next8","Next 8 weeks"],["setup","Team & Shifts"]];
const TABS_VIEWER=[["timesheet","My timesheet"],["next8","Next 8 weeks"]];

export default function App(){
  var s0={team:DEFAULT_TEAM,shifts:DEFAULT_SHIFTS,weeks:{},settings:DEFAULT_SETTINGS,absences:[],timesheetLog:[]};
  var stateArr=useState(s0); var state=stateArr[0],setState=stateArr[1];
  var loadedArr=useState(false); var loaded=loadedArr[0],setLoaded=loadedArr[1];
  var tabArr=useState("plan"); var tab=tabArr[0],setTab=tabArr[1];
  var weekArr=useState(DEFAULT_WEEK); var week=weekArr[0],setWeek=weekArr[1];
  var roleArr=useState("editor"); var role=roleArr[0],setRole=roleArr[1];
  var vpArr=useState(""); var viewerPid=vpArr[0],setViewerPid=vpArr[1];

  useEffect(function(){loadState().then(function(s){if(s)setState(function(p){return Object.assign({},p,s,{settings:Object.assign({},DEFAULT_SETTINGS,s.settings||{}),absences:s.absences||[],timesheetLog:s.timesheetLog||[]});});setLoaded(true);});},[]);
  useEffect(function(){if(loaded)saveState(state);},[state,loaded]);
  useEffect(function(){if(!viewerPid&&state.team.length){var p=state.team.find(function(x){return x.active;});if(p)setViewerPid(p.id);}},[state.team]);

  var editable=role==="editor";
  var tabs=editable?TABS_EDITOR:TABS_VIEWER;
  useEffect(function(){if(!tabs.some(function(t){return t[0]===tab;}))setTab(tabs[0][0]);},[role]);

  var sm=useMemo(function(){return shiftMap(state.shifts);},[state.shifts]);
  var update=useCallback(function(fn){setState(function(prev){return fn(JSON.parse(JSON.stringify(prev)));});},[]);

  function ensureWeek(s){
    if(!s.weeks[week])s.weeks[week]={assign:{},notes:{},adj:{},minOverride:{},confirmed:false,published:false};
    return s.weeks[week];
  }
  function setCell(pid,day,code){update(function(s){var w=ensureWeek(s);if(!w.assign[pid])w.assign[pid]={};if(code)w.assign[pid][day]=code;else delete w.assign[pid][day];return s;});}
  function setNote(pid,val){update(function(s){var w=ensureWeek(s);if(!w.notes)w.notes={};w.notes[pid]=val;return s;});}
  function setAdj(pid,val){update(function(s){var w=ensureWeek(s);if(!w.adj)w.adj={};w.adj[pid]=Number(val)||0;return s;});}
  function setMinOverride(day,val){update(function(s){var w=ensureWeek(s);if(!w.minOverride)w.minOverride={};w.minOverride[day]=Number(val);return s;});}
  function toggleWeek(field){update(function(s){var w=ensureWeek(s);w[field]=!w[field];return s;});}

  if(!loaded)return React.createElement("div",{style:{fontFamily:FONT,background:C.bg,minHeight:"100vh",display:"grid",placeItems:"center",color:C.muted}},"Loading…");

  var wdata=weekData(state,week);
  return React.createElement("div",{style:{fontFamily:FONT,background:C.bg,minHeight:"100vh",color:C.ink}},
    React.createElement("header",{style:{borderBottom:"1px solid "+C.line,background:C.surface}},
      React.createElement("div",{style:{maxWidth:1200,margin:"0 auto",padding:"16px 24px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12}},
        React.createElement("div",null,
          React.createElement(Eyebrow,null,"Kita 30 Lobitos · parent initiative"),
          React.createElement("h1",{style:{margin:"2px 0 0",fontSize:25,fontWeight:800,letterSpacing:"-.02em"}},"Shift Plan")
        ),
        React.createElement("div",{style:{display:"flex",alignItems:"center",gap:14,flexWrap:"wrap"}},
          !editable && React.createElement(Field,{label:"You are"},
            React.createElement("select",{value:viewerPid,onChange:function(e){setViewerPid(e.target.value);},style:Object.assign({},selStyle,{padding:"5px 8px",fontSize:12.5})},
              state.team.filter(function(p){return p.active;}).map(function(p){return React.createElement("option",{key:p.id,value:p.id},p.name);})
            )
          ),
          React.createElement("div",{style:{display:"flex",alignItems:"center",gap:6,fontSize:12.5,color:C.muted}},
            React.createElement("span",null,"View as"),
            React.createElement("div",{style:{display:"flex",background:C.bg,borderRadius:8,padding:3}},
              [["editor","Editor"],["viewer","Team member"]].map(function(kl){return React.createElement("button",{key:kl[0],onClick:function(){setRole(kl[0]);},style:{border:"none",cursor:"pointer",borderRadius:6,padding:"5px 10px",fontFamily:FONT,fontSize:12.5,fontWeight:600,background:role===kl[0]?C.surface:"transparent",color:role===kl[0]?C.primaryDark:C.muted}},kl[1]);})
            )
          ),
          React.createElement("select",{disabled:true,style:Object.assign({},selStyle,{padding:"5px 8px",fontSize:12.5})},
            React.createElement("option",null,"EN"),React.createElement("option",null,"DE — soon")
          )
        )
      ),
      React.createElement("div",{style:{maxWidth:1200,margin:"0 auto",padding:"0 24px 12px"}},
        React.createElement("nav",{style:{display:"flex",gap:4,background:C.bg,padding:4,borderRadius:10,width:"fit-content",flexWrap:"wrap"}},
          tabs.map(function(kl){return React.createElement("button",{key:kl[0],onClick:function(){setTab(kl[0]);},style:{border:"none",cursor:"pointer",borderRadius:7,padding:"8px 14px",fontSize:13.5,fontWeight:600,fontFamily:FONT,background:tab===kl[0]?C.surface:"transparent",color:tab===kl[0]?C.primaryDark:C.muted,boxShadow:tab===kl[0]?"0 1px 2px rgba(0,0,0,.08)":"none"}},kl[1]);})
        )
      )
    ),
    React.createElement("main",{style:{maxWidth:1200,margin:"0 auto",padding:"22px 24px"}},
      tab==="plan"      && React.createElement(PlanView,{state:state,sm:sm,week:week,setWeek:setWeek,editable:editable,setCell:setCell,setNote:setNote,setAdj:setAdj,setMinOverride:setMinOverride,toggleWeek:toggleWeek}),
      tab==="forecast"  && React.createElement(ForecastView,{state:state,sm:sm,setWeek:setWeek,setTab:setTab}),
      tab==="absences"  && React.createElement(AbsencesView,{state:state,sm:sm,update:update}),
      tab==="balances"  && React.createElement(BalancesView,{state:state,sm:sm,update:update,editable:editable}),
      tab==="timesheet" && React.createElement(TimesheetView,{state:state,sm:sm,update:update,editable:editable,viewerPid:viewerPid}),
      tab==="next8"     && React.createElement(Next8View,{state:state,sm:sm,viewerPid:viewerPid,editable:editable}),
      tab==="setup"     && React.createElement(SetupView,{state:state,update:update,editable:editable,setState:setState})
    ),
    React.createElement("footer",{style:{maxWidth:1200,margin:"0 auto",padding:"8px 24px 40px",color:C.faint,fontSize:12}},
      "Prototype · "+(hasStore?"data saved in this browser — export via Team & Shifts → Backup":"storage unavailable in this context")
    )
  );
}

/* ================================================================== */
function HourlyCoverageBar(props){
  var slots=props.slots,min=props.min;
  var buckets=hourlyCoverage(slots);
  var TOTAL=GANTT_END-GANTT_START;
  function hFmt(h){var hh=Math.floor(h);var mm=h%1===0.5?"30":"00";return String(hh).padStart(2,"0")+":"+mm;}
  return React.createElement("div",{style:{marginTop:8}},
    React.createElement("div",{style:{display:"flex",justifyContent:"space-between",fontSize:9.5,color:C.faint,marginBottom:2,userSelect:"none"}},
      [8,9,10,11,12,13,14,15,16,17].map(function(h){return React.createElement("span",{key:h},String(h).padStart(2,"0")+"h");})
    ),
    React.createElement("div",{style:{position:"relative",height:slots.length*6+4,marginBottom:4}},
      React.createElement("div",{style:{position:"absolute",top:0,left:0,right:0,bottom:0,background:C.lineSoft,borderRadius:4}}),
      slots.map(function(sl,i){
        var left=((sl.start-GANTT_START)/TOTAL)*100;
        var width=((sl.end-sl.start)/TOTAL)*100;
        var color=sl.kitchen?C.kitchen:sl.cleaning?C.cleaning:sl.eltern?C.eltern:sl.springer?C.springer:C.primary;
        return React.createElement("div",{key:sl.pid+i,style:{position:"absolute",top:i*6+2,height:5,left:left+"%",width:width+"%",background:color,borderRadius:2,opacity:0.85},title:sl.name+": "+hFmt(sl.start)+"–"+hFmt(sl.end)});
      })
    ),
    React.createElement("div",{style:{display:"flex",gap:1,height:16,alignItems:"flex-end",borderRadius:4,overflow:"hidden"}},
      buckets.map(function(b,i){
        var bg=b.count===0?"#F6E1DE":b.count<min?"#F8F0D9":C.okBg;
        var border=b.count===0?C.gap:b.count<min?C.tight:C.ok;
        return React.createElement("div",{key:i,title:hFmt(b.h)+": "+b.count+" staff",style:{flex:1,background:bg,border:"1px solid "+border+"20",borderRadius:2,display:"flex",alignItems:"flex-end",justifyContent:"center",fontSize:8,color:b.count===0?C.gap:b.count<min?C.tight:C.ok,fontWeight:700,paddingBottom:1,minHeight:10,maxHeight:16,height:Math.max(35,(min>0?Math.min(b.count/min,1):1)*100)+"%"}},b.count||"");
      })
    ),
    React.createElement("div",{style:{display:"flex",gap:10,marginTop:4,fontSize:10.5,color:C.faint,flexWrap:"wrap"}},
      React.createElement("span",{style:{display:"flex",alignItems:"center",gap:3}},React.createElement("span",{style:{width:10,height:4,background:C.primary,borderRadius:2,display:"inline-block"}}),"Educators"),
      React.createElement("span",{style:{display:"flex",alignItems:"center",gap:3}},React.createElement("span",{style:{width:10,height:4,background:C.eltern,borderRadius:2,display:"inline-block"}}),"Elterndienst"),
      React.createElement("span",{style:{display:"flex",alignItems:"center",gap:3}},React.createElement("span",{style:{width:10,height:4,background:C.kitchen,borderRadius:2,display:"inline-block"}}),"Kitchen"),
      React.createElement("span",{style:{display:"flex",alignItems:"center",gap:3}},React.createElement("span",{style:{width:10,height:4,background:C.cleaning,borderRadius:2,display:"inline-block"}}),"Cleaning")
    )
  );
}

/* ================================================================== */
function PlanView(props){
  var state=props.state,sm=props.sm,week=props.week,setWeek=props.setWeek,editable=props.editable;
  var setCell=props.setCell,setNote=props.setNote,setAdj=props.setAdj,setMinOverride=props.setMinOverride,toggleWeek=props.toggleWeek;
  var w=weekData(state,week);
  var shown=state.team.filter(function(p){return p.active||hasAssignInWeek(state,week,p.id);});
  var covs=DAYS.map(function(d){return dayCoverages(state,sm,week,d,dayMin(state,week,d));});
  var tsLog=state.timesheetLog||[];

  return React.createElement("section",null,
    /* top bar */
    React.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14,flexWrap:"wrap",gap:12}},
      React.createElement("div",{style:{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}},
        React.createElement("select",{value:week,onChange:function(e){setWeek(e.target.value);},style:selStyle},
          WEEKS.map(function(x){return React.createElement("option",{key:x.key,value:x.key},x.kw+" · "+x.range);})
        ),
        w.published?React.createElement(Pill,{tone:"ok"},"Published"):React.createElement(Pill,{tone:"neutral"},"Draft")
      ),
      editable && React.createElement("div",{style:{display:"flex",gap:8}},
        React.createElement("button",{onClick:function(){toggleWeek("confirmed");},style:Object.assign({},btnStyle,{background:w.confirmed?C.okBg:C.surface,color:w.confirmed?C.ok:C.primaryDark,borderColor:w.confirmed?C.ok:C.line})},w.confirmed?"✓ Confirmed":"Confirm week"),
        React.createElement("button",{onClick:function(){toggleWeek("published");},style:Object.assign({},btnStyle,{background:w.published?C.primary:C.surface,color:w.published?"#fff":C.primaryDark,borderColor:w.published?C.primary:C.line})},w.published?"Unpublish":"Publish to team")
      )
    ),
    /* table */
    React.createElement("div",{style:{background:C.surface,border:"1px solid "+C.line,borderRadius:12,overflow:"hidden"}},
      React.createElement("div",{style:{overflowX:"auto"}},
        React.createElement("table",{style:{borderCollapse:"collapse",width:"100%",minWidth:960,fontSize:13.5}},
          React.createElement("thead",null,
            React.createElement("tr",{style:{background:C.lineSoft}},
              React.createElement("th",{style:Object.assign({},th,{textAlign:"left",minWidth:140})},"Team"),
              DAYS.map(function(d){
                return React.createElement("th",{key:d,style:th},d,
                  React.createElement("div",{style:{fontSize:10,fontWeight:500,color:C.faint,marginTop:2}},
                    "min ",
                    editable?React.createElement("input",{type:"number",min:"0",value:dayMin(state,week,d),onChange:function(e){setMinOverride(d,e.target.value);},style:Object.assign({},numInput,{width:36,padding:"2px",fontSize:11})}):dayMin(state,week,d)
                  )
                );
              }),
              React.createElement("th",{style:Object.assign({},th,{borderLeft:"2px solid "+C.line})},"Target"),
              React.createElement("th",{style:th},"Actual"),
              React.createElement("th",{style:th},"Adj."),
              React.createElement("th",{style:th},"+/−"),
              React.createElement("th",{style:Object.assign({},th,{minWidth:150,textAlign:"left"})},"Notes")
            )
          ),
          React.createElement("tbody",null,
            shown.map(function(p){
              var pw=personWeek(state,sm,week,p,tsLog);
              var roleTag=p.eltern?"Elterndienst":p.springer?"Springer":p.kitchen?"Kitchen":p.cleaning?"Cleaning":null;
              var roleColor=p.eltern?C.eltern:p.springer?C.springer:p.kitchen?C.kitchen:p.cleaning?C.cleaning:null;
              return React.createElement("tr",{key:p.id,style:{borderTop:"1px solid "+C.lineSoft}},
                React.createElement("td",{style:Object.assign({},td,{textAlign:"left",fontWeight:600})},
                  p.name,
                  !p.active&&React.createElement("span",{style:{color:C.faint,fontSize:11,marginLeft:6}},"inactive"),
                  roleTag&&React.createElement("span",{style:{color:roleColor,fontSize:11,marginLeft:6}},roleTag),
                  pw.divergence&&React.createElement("span",{style:{color:C.warn,fontSize:11,marginLeft:6}},"⚠TS")
                ),
                DAYS.map(function(d){
                  var ab=absCodeForCell(state.absences||[],p.id,week,d);
                  var code=ab||cellCode(state,week,p.id,d);
                  var sh=sm[code];
                  var conflict=sh&&sh.work&&availConflict(sh,availVal(p,d));
                  var bg=ab?"#F0EBF8":!sh?C.surface:sh.work?C.primarySoft:sh.vacation?C.okBg:sh.sick?C.gapBg:C.lineSoft;
                  return React.createElement("td",{key:d,style:Object.assign({},td,{padding:3,background:bg,outline:conflict?"2px solid "+C.tight:"none",outlineOffset:-2}),title:ab?"Absence":(conflict?"Availability conflict":(sh?sh.label:""))},
                    ab?React.createElement("span",{style:{fontWeight:700,fontSize:13,color:C.warn}},ab)
                      :editable?React.createElement("select",{value:code,onChange:function(e){setCell(p.id,d,e.target.value);},style:cellSel},
                          React.createElement("option",{value:""},"—"),
                          React.createElement("optgroup",{label:"Shifts"},state.shifts.filter(function(x){return x.work;}).map(function(x){return React.createElement("option",{key:x.code,value:x.code},x.code);})),
                          React.createElement("optgroup",{label:"Absence / off"},state.shifts.filter(function(x){return !x.work;}).map(function(x){return React.createElement("option",{key:x.code,value:x.code},x.code);}))
                        )
                      :React.createElement("span",{style:{fontWeight:600}},code||"—")
                  );
                }),
                React.createElement("td",{style:Object.assign({},td,{borderLeft:"2px solid "+C.line,color:C.muted})},pw.soll||"–"),
                React.createElement("td",{style:td},pw.hasAny?round(pw.ist):"–",pw.hasTs&&React.createElement("span",{style:{fontSize:10,color:C.warn,marginLeft:3}},"TS")),
                React.createElement("td",{style:Object.assign({},td,{padding:3})},
                  editable?React.createElement("input",{type:"number",step:"0.25",value:(w.adj||{})[p.id]||"",onChange:function(e){setAdj(p.id,e.target.value);},placeholder:"0",style:Object.assign({},numInput,{width:50})})
                    :React.createElement("span",null,(w.adj||{})[p.id]||0)
                ),
                React.createElement("td",{style:Object.assign({},td,{fontWeight:700,color:pw.delta>0.05?C.ok:pw.delta<-0.05?C.gap:C.muted})},pw.hasAny?(pw.delta>0?"+":"")+round(pw.delta):"–"),
                React.createElement("td",{style:Object.assign({},td,{padding:3,textAlign:"left"})},
                  editable?React.createElement("input",{value:(w.notes||{})[p.id]||"",onChange:function(e){setNote(p.id,e.target.value);},placeholder:"—",style:Object.assign({},txtInput,{width:"100%",minWidth:130})})
                    :React.createElement("span",{style:{color:C.muted}},(w.notes||{})[p.id]||"")
                )
              );
            }),
            /* coverage row */
            React.createElement("tr",{style:{borderTop:"2px solid "+C.line,background:C.lineSoft}},
              React.createElement("td",{style:Object.assign({},td,{textAlign:"left",fontWeight:700})},"Coverage"),
              covs.map(function(c,i){
                return React.createElement("td",{key:i,style:td},
                  React.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"center",gap:5,flexWrap:"wrap"}},
                    React.createElement(StatusDot,{status:c.status}),
                    React.createElement("b",{style:{color:c.status==="gap"?C.gap:C.ink}},c.count),
                    React.createElement("span",{style:{color:C.faint}},"/"+c.min)
                  ),
                  React.createElement("div",{style:{display:"flex",justifyContent:"center",gap:4,marginTop:3}},
                    React.createElement("span",{title:"Kitchen",style:{fontSize:10,color:c.kitchenOk?C.ok:C.gap}},c.kitchenOk?"🍳✓":"🍳✗"),
                    React.createElement("span",{title:"Cleaning",style:{fontSize:10,color:c.cleaningOk?C.ok:C.gap}},c.cleaningOk?"🧹✓":"🧹✗")
                  )
                );
              }),
              React.createElement("td",{colSpan:4})
            )
          )
        )
      )
    ),
    /* hourly bars */
    React.createElement("div",{style:{marginTop:14,display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(190px,1fr))",gap:12}},
      DAYS.map(function(d,i){
        var slots=buildDayGantt(state,sm,week,d);
        var c=covs[i];
        return React.createElement("div",{key:d,style:{background:C.surface,border:"1px solid "+(c.status==="gap"?C.gap:c.status==="tight"?C.tight:C.line),borderRadius:10,padding:"10px 12px"}},
          React.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:2}},
            React.createElement("span",{style:{fontWeight:700,fontSize:13}},d),
            React.createElement(StatusDot,{status:c.status})
          ),
          React.createElement(HourlyCoverageBar,{slots:slots,min:c.min})
        );
      })
    ),
    /* alerts */
    React.createElement("div",{style:{marginTop:14,display:"grid",gap:8}},
      (function(){
        var backupByDay=(state.settings&&state.settings.backupByDay)||{};
        var teamById={};state.team.forEach(function(p){teamById[p.id]=p;});
        var hasIssue=covs.some(function(c){return c.gap>0||!c.kitchenOk||!c.cleaningOk||c.parentOnly;});
        if(!hasIssue)return React.createElement("div",{style:{display:"flex",alignItems:"center",gap:10,background:C.okBg,borderRadius:10,padding:"10px 14px",color:C.ok,fontWeight:600}},React.createElement(StatusDot,{status:"ok"}),"Full coverage every day — children, kitchen and cleaning.");
        return covs.map(function(c,i){
          var d=DAYS[i];
          var absentPids=state.team.filter(function(p){var ab=absCodeForCell(state.absences||[],p.id,week,d);var code=ab||cellCode(state,week,p.id,d);var sh=sm[code];return p.coverage&&!p.kitchen&&!p.cleaning&&!p.eltern&&(sh&&!sh.work||!code);}).map(function(p){return p.id;});
          var recs=buildRecommendation(c,backupByDay[d],absentPids,teamById);
          if(!recs.length)return null;
          var isCritical=c.parentOnly;
          return React.createElement("div",{key:i,style:{display:"flex",alignItems:"flex-start",gap:10,background:isCritical?"#FEF0ED":C.gapBg,border:"1px solid "+(isCritical?C.gap:C.gap)+"33",borderRadius:10,padding:"10px 14px",flexWrap:"wrap"}},
            React.createElement(StatusDot,{status:c.gap>0?"gap":"tight"}),
            React.createElement("b",{style:{minWidth:32}},DAYS[i]),
            React.createElement("div",{style:{display:"flex",flexDirection:"column",gap:3}},recs.map(function(r,j){
              var isCrit=r.startsWith("🚨");
              return React.createElement("span",{key:j,style:{color:isCrit?C.gap:"inherit",fontWeight:isCrit?700:400}},r);
            }))
          );
        });
      })()
    ),
    /* shift legend */
    React.createElement("div",{style:{marginTop:18}},
      React.createElement(Eyebrow,null,"Shift catalogue"),
      React.createElement("div",{style:{display:"flex",flexWrap:"wrap",gap:8,marginTop:10}},
        state.shifts.map(function(s){
          return React.createElement("div",{key:s.code,style:{background:C.surface,border:"1px solid "+C.line,borderRadius:8,padding:"6px 10px",fontSize:12.5}},
            React.createElement("b",null,s.code)," ",React.createElement("span",{style:{color:C.muted}},"· "+s.label)," ",
            s.work?React.createElement("span",{style:{color:C.primary,fontWeight:600}},s.hours+"h"):React.createElement("span",{style:{color:C.faint}},"0h")
          );
        })
      )
    )
  );
}

/* ================================================================== */
function ForecastView(props){
  var state=props.state,sm=props.sm,setWeek=props.setWeek,setTab=props.setTab;
  var planned=WEEKS.filter(function(w){return state.weeks[w.key]&&Object.values(state.weeks[w.key].assign||{}).some(function(a){return Object.keys(a).length;});});
  return React.createElement("section",null,
    React.createElement(Eyebrow,null,"Anticipate staffing needs"),
    React.createElement("h2",{style:{margin:"4px 0 4px",fontSize:19,fontWeight:700}},"Where the schedule gets tight"),
    React.createElement("p",{style:{color:C.muted,fontSize:14,margin:"0 0 18px",maxWidth:640}},"Red = too few staff with children. 🍳✗ = no kitchen. 🧹✗ = no cleaning. Only weeks with a schedule are shown."),
    planned.length===0?React.createElement("div",{style:emptyBox},"No scheduled weeks yet."):
    React.createElement("div",{style:{display:"grid",gap:10}},
      planned.map(function(w){
        var covs=DAYS.map(function(d){return dayCoverages(state,sm,w.key,d,dayMin(state,w.key,d));});
        var anyIssue=covs.some(function(c){return c.gap>0||!c.kitchenOk||!c.cleaningOk||c.parentOnly;});
        return React.createElement("div",{key:w.key,style:{background:C.surface,border:"1px solid "+C.line,borderRadius:12,padding:"14px 16px"}},
          React.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap"}},
            React.createElement("button",{onClick:function(){setWeek(w.key);setTab("plan");},style:linkBtn},React.createElement("b",{style:{fontSize:15}},w.kw)," ",React.createElement("span",{style:{color:C.muted,fontWeight:400}},"· "+w.range)),
            anyIssue?React.createElement(Pill,{tone:"gap"},"needs attention"):React.createElement(Pill,{tone:"ok"},"all covered")
          ),
          React.createElement("div",{style:{display:"flex",gap:8,marginTop:12,flexWrap:"wrap"}},
            covs.map(function(c,i){
              var recs=buildRecommendation(c,null,[],{});
              return React.createElement("div",{key:i,style:{flex:"1 1 110px",minWidth:110,borderRadius:9,padding:"8px 10px",background:(recs.length||c.parentOnly)?C.gapBg:C.okBg}},
                React.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between"}},React.createElement("span",{style:{fontWeight:700,fontSize:13}},DAYS[i]),React.createElement(StatusDot,{status:c.status})),
                React.createElement("div",{style:{fontSize:12,marginTop:4,color:C.muted}},React.createElement("b",{style:{color:c.status==="gap"?C.gap:C.ink}},c.count),"/"+c.min+" with children"),
                React.createElement("div",{style:{fontSize:11,marginTop:2}},React.createElement("span",{style:{color:c.kitchenOk?C.ok:C.gap}},"🍳"+(c.kitchenOk?"✓":"✗"))," ",React.createElement("span",{style:{color:c.cleaningOk?C.ok:C.gap}},"🧹"+(c.cleaningOk?"✓":"✗")),c.parentOnly?" ":""," ",c.parentOnly?React.createElement("span",{style:{color:C.gap,fontWeight:700}},"👨‍👩‍👧 no educator!"):""),
                recs.length>0&&React.createElement("div",{style:{fontSize:11.5,marginTop:4,color:C.gap,fontWeight:600}},recs.join(" · "))
              );
            })
          )
        );
      })
    )
  );
}

/* ================================================================== */
function AbsencesView(props){
  var state=props.state,sm=props.sm,update=props.update;
  var absCodes=state.shifts.filter(function(s){return s.absence;});
  var team=state.team.filter(function(p){return p.active||hasAnyData(state,p.id);});
  var pidArr=useState(team[0]?team[0].id:""); var pid=pidArr[0],setPid=pidArr[1];
  var typeArr=useState("Vacation"); var type=typeArr[0],setType=typeArr[1];
  var dfArr=useState(todayISO()); var dateFrom=dfArr[0],setDateFrom=dfArr[1];
  var dtArr=useState(todayISO()); var dateTo=dtArr[0],setDateTo=dtArr[1];
  var sdArr=useState({Mon:true,Tue:true,Wed:true,Thu:true,Fri:true}); var selDays=sdArr[0],setSelDays=sdArr[1];
  var eiArr=useState(null); var editId=eiArr[0],setEditId=eiArr[1];
  var etArr=useState(""); var editType=etArr[0],setEditType=etArr[1];

  function addAbsences(){
    var start=new Date(dateFrom+"T12:00:00"),end=new Date(dateTo+"T12:00:00");
    var entries=[];
    var now=new Date(); now.setHours(0,0,0,0);
    var thirtyDaysMs=30*24*60*60*1000;
    for(var d=new Date(start);d<=end;d.setDate(d.getDate()+1)){
      var dc=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()];
      if(!DAYS.includes(dc)||!selDays[dc])continue;
      var daysAhead=Math.round((d-now)/86400000);
      var lateNotice=(type==="Vacation"&&daysAhead<30);
      entries.push({id:uid(),pid:pid,date:d.toISOString().slice(0,10),code:type,lateNotice:lateNotice});
    }
    update(function(s){s.absences=(s.absences||[]).concat(entries);return s;});
  }
  function removeAbsence(id){update(function(s){s.absences=(s.absences||[]).filter(function(a){return a.id!==id;});return s;});}
  function saveEdit(id){update(function(s){var a=(s.absences||[]).find(function(x){return x.id===id;});if(a)a.code=editType;return s;});setEditId(null);}
  function personName(id){var p=state.team.find(function(x){return x.id===id;});return p?p.name:id;}

  var list=[].concat(state.absences||[]).sort(function(a,b){return a.date.localeCompare(b.date);});

  return React.createElement("section",null,
    React.createElement(Eyebrow,null,"Plan absences — synced with the weekly plan"),
    React.createElement("h2",{style:{margin:"4px 0 12px",fontSize:19,fontWeight:700}},"Absences"),
    React.createElement("div",{style:{background:C.surface,border:"1px solid "+C.line,borderRadius:12,padding:16,display:"flex",gap:14,flexWrap:"wrap",alignItems:"flex-end"}},
      React.createElement(Field,{label:"Team member"},React.createElement("select",{value:pid,onChange:function(e){setPid(e.target.value);},style:selStyle},team.map(function(p){return React.createElement("option",{key:p.id,value:p.id},p.name);}))),
      React.createElement(Field,{label:"Type"},React.createElement("select",{value:type,onChange:function(e){setType(e.target.value);},style:selStyle},absCodes.map(function(s){return React.createElement("option",{key:s.code,value:s.code},s.code+" — "+s.label);}))),
      React.createElement(Field,{label:"From"},React.createElement("input",{type:"date",value:dateFrom,onChange:function(e){setDateFrom(e.target.value);},style:selStyle})),
      React.createElement(Field,{label:"To"},React.createElement("input",{type:"date",value:dateTo,onChange:function(e){setDateTo(e.target.value);},style:selStyle})),
      React.createElement(Field,{label:"Days"},React.createElement("div",{style:{display:"flex",gap:6,paddingTop:4}},DAYS.map(function(d){return React.createElement("label",{key:d,style:{fontSize:12,display:"flex",flexDirection:"column",alignItems:"center",gap:2,color:C.muted}},d[0],React.createElement("input",{type:"checkbox",checked:selDays[d],onChange:function(e){var nd=Object.assign({},selDays);nd[d]=e.target.checked;setSelDays(nd);}}));}))),
      React.createElement("button",{onClick:addAbsences,style:Object.assign({},btnStyle,{background:C.primary,color:"#fff",borderColor:C.primary})},"Save absence")
    ),
    React.createElement("div",{style:{marginTop:16,background:C.surface,border:"1px solid "+C.line,borderRadius:12,overflow:"hidden"}},
      list.length===0?React.createElement("div",{style:{padding:20,color:C.muted,fontSize:14}},"No absences yet. Add above or mark directly on the weekly plan — both stay in sync."):
      React.createElement("table",{style:{borderCollapse:"collapse",width:"100%",fontSize:13.5}},
        React.createElement("thead",null,React.createElement("tr",{style:{background:C.lineSoft}},
          React.createElement("th",{style:Object.assign({},th,{textAlign:"left"})},"Team member"),
          React.createElement("th",{style:Object.assign({},th,{textAlign:"left"})},"Date"),
          React.createElement("th",{style:Object.assign({},th,{textAlign:"left"})},"Day"),
          React.createElement("th",{style:Object.assign({},th,{textAlign:"left"})},"Type"),
          React.createElement("th",{style:th,colSpan:2},"Actions")
        )),
        React.createElement("tbody",null,list.map(function(a){
          var sh=sm[a.code];
          return React.createElement("tr",{key:a.id,style:{borderTop:"1px solid "+C.lineSoft}},
            React.createElement("td",{style:Object.assign({},td,{textAlign:"left",fontWeight:600})},personName(a.pid)),
            React.createElement("td",{style:Object.assign({},td,{textAlign:"left"})},isoToDisplay(a.date)),
            React.createElement("td",{style:Object.assign({},td,{textAlign:"left",color:C.muted})},DAY_NAMES[isoDayCode(a.date)]||""),
            React.createElement("td",{style:Object.assign({},td,{textAlign:"left"})},
              editId===a.id?React.createElement("select",{value:editType,onChange:function(e){setEditType(e.target.value);},style:Object.assign({},cellSel,{width:120})},absCodes.map(function(s){return React.createElement("option",{key:s.code,value:s.code},s.code);}))
                :React.createElement(React.Fragment,null,
                    React.createElement(Pill,{tone:sh&&sh.vacation?"ok":sh&&sh.sick?"gap":"neutral"},a.code),
                    a.lateNotice&&React.createElement("span",{style:{marginLeft:6,fontSize:11,color:C.tight,fontWeight:600}},"⚠ Less than 30 days notice — needs review")
                  )
            ),
            React.createElement("td",{style:td},
              editId===a.id?React.createElement(React.Fragment,null,React.createElement("button",{onClick:function(){saveEdit(a.id);},style:Object.assign({},miniBtn,{color:C.ok})},"save"),React.createElement("button",{onClick:function(){setEditId(null);},style:Object.assign({},miniBtn,{color:C.muted})},"cancel"))
                :React.createElement("button",{onClick:function(){setEditId(a.id);setEditType(a.code);},style:Object.assign({},miniBtn,{color:C.muted})},"edit")
            ),
            React.createElement("td",{style:td},React.createElement("button",{onClick:function(){removeAbsence(a.id);},style:Object.assign({},miniBtn,{color:C.gap})},"delete"))
          );
        }))
      )
    )
  );
}

/* ================================================================== */
function TimesheetView(props){
  var state=props.state,sm=props.sm,update=props.update,editable=props.editable,viewerPid=props.viewerPid;
  var spArr=useState(state.team.find(function(p){return p.active;})?state.team.find(function(p){return p.active;}).id:""); var selPid=spArr[0],setSelPid=spArr[1];
  var rowsArr=useState([{id:uid(),date:todayISO(),timeIn:"09:00",timeOut:"15:00",note:""}]); var rows=rowsArr[0],setRows=rowsArr[1];
  var lfArr=useState("all"); var logFilter=lfArr[0],setLogFilter=lfArr[1];

  function addRow(){setRows(function(r){return r.concat([{id:uid(),date:todayISO(),timeIn:"09:00",timeOut:"15:00",note:""}]);});}
  function setRow(id,f,v){setRows(function(r){return r.map(function(x){return x.id===id?Object.assign({},x,{[f]:v}):x;});});}
  function removeRow(id){setRows(function(r){return r.filter(function(x){return x.id!==id;});});}
  function submit(){
    var pid=editable?selPid:viewerPid;
    var entries=rows.map(function(r){return{id:uid(),pid:pid,date:r.date,timeIn:r.timeIn,timeOut:r.timeOut,hours:round(hoursFromTimes(r.timeIn,r.timeOut)),note:r.note,submittedAt:new Date().toISOString()};});
    update(function(s){s.timesheetLog=(s.timesheetLog||[]).concat(entries);return s;});
    setRows([{id:uid(),date:todayISO(),timeIn:"09:00",timeOut:"15:00",note:""}]);
  }
  function getDivergence(e){
    var wk=isoWeekKey(e.date),dc=isoDayCode(e.date);
    if(!wk||!dc)return null;
    var ab=absCodeForCell(state.absences||[],e.pid,wk,dc);
    var planCode=ab||cellCode(state,wk,e.pid,dc);
    var ps=sm[planCode];if(!ps||!ps.work)return null;
    var diff=Math.abs(e.hours-ps.hours);
    return diff>0.1?{planned:ps.hours,actual:e.hours,diff:round(diff)}:null;
  }
  function personName(id){var p=state.team.find(function(x){return x.id===id;});return p?p.name:id;}

  var log=state.timesheetLog||[];
  var filteredLog=editable&&logFilter!=="all"?log.filter(function(e){return e.pid===logFilter;}):editable?log:log.filter(function(e){return e.pid===viewerPid;});

  return React.createElement("section",null,
    React.createElement(Eyebrow,null,editable?"Timesheet log — all team":"My timesheet"),
    React.createElement("h2",{style:{margin:"4px 0 12px",fontSize:19,fontWeight:700}},editable?"Timesheet":"Log your hours"),
    React.createElement("div",{style:{background:C.surface,border:"1px solid "+C.line,borderRadius:12,padding:16,marginBottom:16}},
      React.createElement("div",{style:{fontWeight:700,fontSize:14,marginBottom:10}},"Submit hours worked"),
      editable&&React.createElement("div",{style:{marginBottom:12}},React.createElement(Field,{label:"Team member"},React.createElement("select",{value:selPid,onChange:function(e){setSelPid(e.target.value);},style:selStyle},state.team.filter(function(p){return p.active;}).map(function(p){return React.createElement("option",{key:p.id,value:p.id},p.name);})))),
      React.createElement("div",{style:{overflowX:"auto"}},
        React.createElement("table",{style:{borderCollapse:"collapse",width:"100%",fontSize:13}},
          React.createElement("thead",null,React.createElement("tr",{style:{background:C.lineSoft}},React.createElement("th",{style:Object.assign({},th,{textAlign:"left"})},"Date"),React.createElement("th",{style:th},"Start"),React.createElement("th",{style:th},"End"),React.createElement("th",{style:th},"Hours"),React.createElement("th",{style:Object.assign({},th,{textAlign:"left"})},"Note"),React.createElement("th",{style:th}))),
          React.createElement("tbody",null,rows.map(function(r){
            return React.createElement("tr",{key:r.id,style:{borderTop:"1px solid "+C.lineSoft}},
              React.createElement("td",{style:Object.assign({},td,{padding:4})},React.createElement("input",{type:"date",value:r.date,onChange:function(e){setRow(r.id,"date",e.target.value);},style:selStyle})),
              React.createElement("td",{style:Object.assign({},td,{padding:4})},React.createElement("input",{type:"time",value:r.timeIn,onChange:function(e){setRow(r.id,"timeIn",e.target.value);},style:Object.assign({},selStyle,{width:110})})),
              React.createElement("td",{style:Object.assign({},td,{padding:4})},React.createElement("input",{type:"time",value:r.timeOut,onChange:function(e){setRow(r.id,"timeOut",e.target.value);},style:Object.assign({},selStyle,{width:110})})),
              React.createElement("td",{style:Object.assign({},td,{color:C.primary,fontWeight:700})},round(hoursFromTimes(r.timeIn,r.timeOut))+"h"),
              React.createElement("td",{style:Object.assign({},td,{padding:4})},React.createElement("input",{value:r.note,onChange:function(e){setRow(r.id,"note",e.target.value);},placeholder:"optional",style:Object.assign({},txtInput,{width:"100%",minWidth:120})})),
              React.createElement("td",{style:td},rows.length>1&&React.createElement("button",{onClick:function(){removeRow(r.id);},style:Object.assign({},miniBtn,{color:C.faint})},"✕"))
            );
          }))
        )
      ),
      React.createElement("div",{style:{display:"flex",gap:8,marginTop:10}},
        React.createElement("button",{onClick:addRow,style:Object.assign({},btnStyle,{padding:"7px 12px",fontSize:13})},"+ Add day"),
        React.createElement("button",{onClick:submit,style:Object.assign({},btnStyle,{background:C.primary,color:"#fff",borderColor:C.primary})},"Submit")
      )
    ),
    React.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10,flexWrap:"wrap",gap:8}},
      React.createElement("div",{style:{fontWeight:700,fontSize:14}},"Submitted entries"),
      editable&&React.createElement(Field,{label:"Filter"},React.createElement("select",{value:logFilter,onChange:function(e){setLogFilter(e.target.value);},style:Object.assign({},selStyle,{padding:"6px 10px"})},React.createElement("option",{value:"all"},"All"),state.team.filter(function(p){return p.active;}).map(function(p){return React.createElement("option",{key:p.id,value:p.id},p.name);})))
    ),
    React.createElement("div",{style:{background:C.surface,border:"1px solid "+C.line,borderRadius:12,overflow:"hidden",overflowX:"auto"}},
      filteredLog.length===0?React.createElement("div",{style:{padding:20,color:C.muted,fontSize:14}},"No entries yet."):
      React.createElement("table",{style:{borderCollapse:"collapse",width:"100%",fontSize:13}},
        React.createElement("thead",null,React.createElement("tr",{style:{background:C.lineSoft}},
          editable&&React.createElement("th",{style:Object.assign({},th,{textAlign:"left"})},"Team member"),
          React.createElement("th",{style:Object.assign({},th,{textAlign:"left"})},"Date"),React.createElement("th",{style:th},"Start"),React.createElement("th",{style:th},"End"),React.createElement("th",{style:th},"Hours"),React.createElement("th",{style:Object.assign({},th,{textAlign:"left"})},"Divergence"),React.createElement("th",{style:Object.assign({},th,{textAlign:"left"})},"Note"),editable&&React.createElement("th",{style:th})
        )),
        React.createElement("tbody",null,[].concat(filteredLog).sort(function(a,b){return b.date.localeCompare(a.date);}).map(function(e){
          var div=getDivergence(e);
          return React.createElement("tr",{key:e.id,style:{borderTop:"1px solid "+C.lineSoft}},
            editable&&React.createElement("td",{style:Object.assign({},td,{textAlign:"left",fontWeight:600})},personName(e.pid)),
            React.createElement("td",{style:Object.assign({},td,{textAlign:"left"})},isoToDisplay(e.date)," ",React.createElement("span",{style:{color:C.faint,fontSize:11}},DAY_NAMES[isoDayCode(e.date)]||"")),
            React.createElement("td",{style:td},e.timeIn),React.createElement("td",{style:td},e.timeOut),
            React.createElement("td",{style:Object.assign({},td,{fontWeight:700,color:C.primary})},e.hours+"h"),
            React.createElement("td",{style:Object.assign({},td,{textAlign:"left"})},div?React.createElement(Pill,{tone:"warn"},"Plan "+div.planned+"h · diff "+(div.diff>0?"+":"")+div.diff+"h"):React.createElement("span",{style:{color:C.faint}},"—")),
            React.createElement("td",{style:Object.assign({},td,{textAlign:"left",color:C.muted,fontSize:12})},e.note),
            editable&&React.createElement("td",{style:td},React.createElement("button",{onClick:function(){update(function(s){s.timesheetLog=(s.timesheetLog||[]).filter(function(x){return x.id!==e.id;});return s;});},style:Object.assign({},miniBtn,{color:C.gap})},"delete"))
          );
        }))
      )
    )
  );
}

/* ================================================================== */
function BalancesView(props){
  var state=props.state,sm=props.sm,update=props.update,editable=props.editable;
  var tsLog=state.timesheetLog||[];
  var rows=balances(state,sm).filter(function(p){return p.active||hasAnyData(state,p.id);});
  function setNote(id,val){update(function(s){var p=s.team.find(function(x){return x.id===id;});if(p)p.note=val;return s;});}
  return React.createElement("section",null,
    React.createElement(Eyebrow,null,"Administrative control"),
    React.createElement("h2",{style:{margin:"4px 0 4px",fontSize:19,fontWeight:700}},"Hours account per team member"),
    React.createElement("p",{style:{color:C.muted,fontSize:14,margin:"0 0 18px",maxWidth:660}},"Overtime counts only ",React.createElement("b",null,"confirmed")," weeks. ",React.createElement(Pill,{tone:"warn"},"TS")," means that week's total was overridden by a submitted timesheet."),
    React.createElement("div",{style:{background:C.surface,border:"1px solid "+C.line,borderRadius:12,overflow:"hidden",overflowX:"auto"}},
      React.createElement("table",{style:{borderCollapse:"collapse",width:"100%",minWidth:720,fontSize:13.5}},
        React.createElement("thead",null,React.createElement("tr",{style:{background:C.lineSoft}},
          React.createElement("th",{style:Object.assign({},th,{textAlign:"left"})},"Team member"),React.createElement("th",{style:th},"Vacation used"),React.createElement("th",{style:th},"Vacation left"),React.createElement("th",{style:th},"Sick (days)"),React.createElement("th",{style:th},"Overtime"),React.createElement("th",{style:Object.assign({},th,{textAlign:"left",minWidth:180})},"Notes")
        )),
        React.createElement("tbody",null,rows.map(function(p){
          var hasTsOt=WEEKS.some(function(w){var pw=personWeek(state,sm,w.key,p,tsLog);return weekData(state,w.key).confirmed&&pw.hasTs;});
          return React.createElement("tr",{key:p.id,style:{borderTop:"1px solid "+C.lineSoft}},
            React.createElement("td",{style:Object.assign({},td,{textAlign:"left",fontWeight:600})},p.name,!p.active&&React.createElement("span",{style:{color:C.faint,fontSize:11,marginLeft:6}},"inactive"),hasTsOt&&React.createElement("span",{style:{marginLeft:6}},React.createElement(Pill,{tone:"warn"},"TS"))),
            React.createElement("td",{style:td},p.vacTaken),
            React.createElement("td",{style:td},React.createElement(Pill,{tone:p.vacLeft<0?"gap":p.vacLeft<=5?"tight":"neutral"},p.vacLeft+" / "+p.vacationAllowance)),
            React.createElement("td",{style:td},p.sick),
            React.createElement("td",{style:Object.assign({},td,{fontWeight:700,color:p.overtime>0.05?C.ok:p.overtime<-0.05?C.gap:C.muted})},(p.overtime>0?"+":"")+round(p.overtime)+" h"),
            React.createElement("td",{style:Object.assign({},td,{padding:3,textAlign:"left"})},editable?React.createElement("input",{value:p.note||"",onChange:function(e){setNote(p.id,e.target.value);},placeholder:"—",style:Object.assign({},txtInput,{width:"100%",minWidth:160})})
              :React.createElement("span",{style:{color:C.muted}},p.note))
          );
        }))
      )
    )
  );
}

/* ================================================================== */
function Next8View(props){
  var state=props.state,sm=props.sm,viewerPid=props.viewerPid,editable=props.editable;
  var ci=currentWeekIndex();
  var win=WEEKS.slice(ci,ci+8);
  var team=state.team.filter(function(p){return p.active;});
  var fArr=useState(editable?"all":viewerPid||"all"); var filter=fArr[0],setFilter=fArr[1];
  var list=filter==="all"?team:team.filter(function(p){return p.id===filter;});
  function cellText(k,pid,d){var ab=absCodeForCell(state.absences||[],pid,k,d);var c=ab||cellCode(state,k,pid,d);var s=sm[c];if(!s)return"—";if(s.work)return s.time||s.hours+"h";return s.code;}
  return React.createElement("section",null,
    React.createElement(Eyebrow,null,"Next 8 weeks from today"),
    React.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10,margin:"4px 0 16px"}},
      React.createElement("h2",{style:{margin:0,fontSize:19,fontWeight:700}},"Who works when"),
      editable&&React.createElement("select",{value:filter,onChange:function(e){setFilter(e.target.value);},style:selStyle},React.createElement("option",{value:"all"},"Everyone"),team.map(function(p){return React.createElement("option",{key:p.id,value:p.id},p.name);}))
    ),
    React.createElement("div",{style:{display:"grid",gap:14}},
      list.map(function(p){
        return React.createElement("div",{key:p.id,style:{background:C.surface,border:"1px solid "+C.line,borderRadius:12,overflow:"hidden"}},
          React.createElement("div",{style:{padding:"10px 14px",borderBottom:"1px solid "+C.lineSoft,display:"flex",alignItems:"center",gap:8}},React.createElement("b",null,p.name),(p.qualifications||[]).map(function(q){return React.createElement(Pill,{key:q,tone:"neutral"},q);})),
          React.createElement("div",{style:{overflowX:"auto"}},
            React.createElement("table",{style:{borderCollapse:"collapse",width:"100%",minWidth:560,fontSize:13}},
              React.createElement("thead",null,React.createElement("tr",{style:{background:C.lineSoft}},React.createElement("th",{style:Object.assign({},th,{textAlign:"left"})},"Week"),DAYS.map(function(d){return React.createElement("th",{key:d,style:th},d);}))),
              React.createElement("tbody",null,win.map(function(w){
                var pub=weekData(state,w.key).published;
                return React.createElement("tr",{key:w.key,style:{borderTop:"1px solid "+C.lineSoft}},
                  React.createElement("td",{style:Object.assign({},td,{textAlign:"left",whiteSpace:"nowrap"})},w.kw," ",React.createElement("span",{style:{color:C.faint,fontSize:11}},w.range),!pub&&React.createElement("span",{style:{color:C.tight,fontSize:10,marginLeft:6}},"draft")),
                  DAYS.map(function(d){var ab=absCodeForCell(state.absences||[],p.id,w.key,d);var c=ab||cellCode(state,w.key,p.id,d);var s=sm[c];return React.createElement("td",{key:d,style:Object.assign({},td,{color:!s?C.faint:s.work?C.ink:s.vacation?C.ok:s.sick?C.gap:C.muted,fontWeight:s&&s.work?600:400,fontSize:12.5,whiteSpace:"nowrap"})},cellText(w.key,p.id,d));})
                );
              }))
            )
          )
        );
      })
    )
  );
}

/* ================================================================== */
const AV_OPTS=[["full","Full"],["am","AM"],["pm","PM"],["off","Off"]];
function SetupView(props){
  var state=props.state,update=props.update,editable=props.editable,setState=props.setState;
  var ioArr=useState(false); var importOpen=ioArr[0],setImportOpen=ioArr[1];
  var itArr=useState(""); var importText=itArr[0],setImportText=itArr[1];
  var ciArr=useState(null); var confirmId=ciArr[0],setConfirmId=ciArr[1];
  var boArr=useState(false); var backupOpen=boArr[0],setBackupOpen=boArr[1];
  var pdArr=useState(""); var pasteData=pdArr[0],setPasteData=pdArr[1];
  var msgArr=useState(""); var msg=msgArr[0],setMsg=msgArr[1];

  function setP(id,f,v){update(function(s){var p=s.team.find(function(x){return x.id===id;});if(!p)return s;p[f]=f==="name"?v:(typeof v==="boolean"?v:Number(v));return s;});}
  function setAvail(id,d,v){update(function(s){var p=s.team.find(function(x){return x.id===id;});if(p)p.availability=Object.assign({},p.availability||{},{[d]:v});return s;});}
  function setQual(id,v){update(function(s){var p=s.team.find(function(x){return x.id===id;});if(p)p.qualifications=v.split(",").map(function(q){return q.trim();}).filter(Boolean);return s;});}
  function setMin(v){update(function(s){s.settings.defaultMin=Number(v);return s;});}
  function setBackup(d,v){update(function(s){s.settings.backupByDay=Object.assign({},s.settings.backupByDay||{},{[d]:v});return s;});}
  function addPerson(){update(function(s){var np=mkPerson("New team member",0,0);np.id="p-"+Date.now();s.team.push(np);return s;});}
  function removePerson(id){update(function(s){s.team=s.team.filter(function(x){return x.id!==id;});return s;});setConfirmId(null);}
  function setSpringerHours(id,f,v){update(function(s){var p=s.team.find(function(x){return x.id===id;});if(p)p[f]=Number(v)||0;return s;});}
  function runImport(){
    var lines=importText.split("\n").map(function(l){return l.trim();}).filter(Boolean);
    update(function(s){lines.forEach(function(l){var parts=l.split(/[;,\t]/).map(function(x){return x&&x.trim();});var name=parts[0],h=parts[1],d=parts[2];if(name){var np=mkPerson(name,Number(h)||0,Number(d)||0);np.id="p-"+Date.now()+"-"+Math.random().toString(36).slice(2,6);s.team.push(np);}});return s;});
    setImportText("");setImportOpen(false);
  }
  var exportJSON=JSON.stringify({team:state.team,shifts:state.shifts,weeks:state.weeks,settings:state.settings,absences:state.absences||[],timesheetLog:state.timesheetLog||[]},null,2);
  function download(){try{var blob=new Blob([exportJSON],{type:"application/json"});var url=URL.createObjectURL(blob);var a=document.createElement("a");a.href=url;a.download="kita-dienstplan-data.json";document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);}catch(e){setMsg("Download blocked — copy instead.");}}
  function copy(){try{navigator.clipboard.writeText(exportJSON);setMsg("Copied.");}catch(e){setMsg("Copy blocked — select manually.");}}
  function applyImport(text){try{var o=JSON.parse(text);setState(function(s){return Object.assign({},s,{team:o.team||s.team,shifts:o.shifts||s.shifts,weeks:o.weeks||s.weeks,settings:Object.assign({},DEFAULT_SETTINGS,o.settings||{}),absences:o.absences||[],timesheetLog:o.timesheetLog||[]});});setMsg("Data loaded.");setPasteData("");}catch(e){setMsg("Could not parse JSON.");}}
  function onFile(e){var f=e.target.files&&e.target.files[0];if(!f)return;f.text().then(applyImport);}

  return React.createElement("section",{style:{display:"grid",gap:22}},
    React.createElement("div",null,
      React.createElement(Eyebrow,null,"Coverage rule"),
      React.createElement("div",{style:{background:C.surface,border:"1px solid "+C.line,borderRadius:12,padding:"14px 16px",marginTop:10,display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}},
        React.createElement("label",{style:{fontSize:14}},"Default minimum staff ",React.createElement("b",null,"with children per day")),
        React.createElement("input",{type:"number",min:"0",disabled:!editable,value:state.settings.defaultMin,onChange:function(e){setMin(e.target.value);},style:Object.assign({},numInput,{width:64})}),
        React.createElement("span",{style:{fontSize:12.5,color:C.faint}},"Override per day on the weekly plan. Kitchen and cleaning are tracked separately.")
      )
    ),
    /* Backup per day */
    React.createElement("div",null,
      React.createElement(Eyebrow,null,"Backup — designated backup per weekday"),
      React.createElement("p",{style:{fontSize:12.5,color:C.muted,margin:"4px 0 10px",maxWidth:600}},"When an educator is absent, the system shows this person as the first layer of coverage. Layer 2 is Springer, layer 3 is Elterndienst."),
      React.createElement("div",{style:{background:C.surface,border:"1px solid "+C.line,borderRadius:12,padding:"14px 16px",marginTop:0,display:"flex",gap:16,flexWrap:"wrap"}},
        DAYS.map(function(d){
          var backupByDay=(state.settings&&state.settings.backupByDay)||{};
          var educators=state.team.filter(function(p){return p.active&&p.coverage&&!p.kitchen&&!p.cleaning&&!p.eltern&&!p.springer;});
          return React.createElement("label",{key:d,style:{display:"flex",flexDirection:"column",gap:5,fontSize:12,color:C.muted,fontWeight:600}},d,
            editable?React.createElement("select",{value:backupByDay[d]||"",onChange:function(e){setBackup(d,e.target.value);},style:Object.assign({},selStyle,{padding:"5px 8px",fontSize:12.5})},
              React.createElement("option",{value:""},"— none —"),
              educators.map(function(p){return React.createElement("option",{key:p.id,value:p.id},p.name);})
            ):React.createElement("span",null,(function(){var bu=state.team.find(function(p){return p.id===(backupByDay[d]||"");});return bu?bu.name:"—";})())
          );
        })
      )
    ),
    /* Springer hours */
    React.createElement("div",null,
      React.createElement(Eyebrow,null,"Springer — annual hour limits"),
      React.createElement("p",{style:{fontSize:12.5,color:C.muted,margin:"4px 0 10px",maxWidth:600}},"Track how many hours each Springer can work per year. Springers with no remaining hours won't appear in coverage recommendations."),
      React.createElement("div",{style:{background:C.surface,border:"1px solid "+C.line,borderRadius:12,overflow:"hidden",overflowX:"auto",marginTop:0}},
        React.createElement("table",{style:{borderCollapse:"collapse",width:"100%",fontSize:13.5}},
          React.createElement("thead",null,React.createElement("tr",{style:{background:C.lineSoft}},
            React.createElement("th",{style:Object.assign({},th,{textAlign:"left"})},"Springer"),
            React.createElement("th",{style:th},"Annual limit (h)"),
            React.createElement("th",{style:th},"Hours used"),
            React.createElement("th",{style:th},"Hours remaining")
          )),
          React.createElement("tbody",null,
            state.team.filter(function(p){return p.springer;}).map(function(p){
              var limit=p.springerHoursLimit||0;
              var used=p.springerHoursUsed||0;
              var remaining=limit>0?limit-used:null;
              return React.createElement("tr",{key:p.id,style:{borderTop:"1px solid "+C.lineSoft}},
                React.createElement("td",{style:Object.assign({},td,{textAlign:"left",fontWeight:600})},p.name),
                React.createElement("td",{style:td},editable?React.createElement("input",{type:"number",min:"0",value:limit,onChange:function(e){setSpringerHours(p.id,"springerHoursLimit",e.target.value);},style:numInput}):limit===0?"unlimited":limit),
                React.createElement("td",{style:td},editable?React.createElement("input",{type:"number",min:"0",value:used,onChange:function(e){setSpringerHours(p.id,"springerHoursUsed",e.target.value);},style:numInput}):used),
                React.createElement("td",{style:td},remaining===null?React.createElement(Pill,{tone:"neutral"},"unlimited"):React.createElement(Pill,{tone:remaining<=0?"gap":remaining<=20?"tight":"ok"},remaining+"h left"))
              );
            })
          )
        )
      )
    ),
    React.createElement("div",null,
      React.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10}},
        React.createElement(Eyebrow,null,"Team — contract, roles, availability & qualifications"),
        editable&&React.createElement("div",{style:{display:"flex",gap:8}},
          React.createElement("button",{onClick:function(){setImportOpen(function(o){return !o;});},style:Object.assign({},btnStyle,{padding:"7px 12px",fontSize:13})},"Import"),
          React.createElement("button",{onClick:addPerson,style:Object.assign({},btnStyle,{padding:"7px 12px",fontSize:13,background:C.primary,color:"#fff",borderColor:C.primary})},"+ Add person")
        )
      ),
      importOpen&&editable&&React.createElement("div",{style:{background:C.surface,border:"1px solid "+C.line,borderRadius:12,padding:14,marginTop:10}},
        React.createElement("div",{style:{fontSize:13,color:C.muted,marginBottom:8}},"One per line: ",React.createElement("code",null,"Name; weekly hours; days")),
        React.createElement("textarea",{value:importText,onChange:function(e){setImportText(e.target.value);},rows:3,style:{width:"100%",fontFamily:FONT,fontSize:13,padding:10,borderRadius:8,border:"1px solid "+C.line,boxSizing:"border-box"},placeholder:"Lina; 20; 4"}),
        React.createElement("div",{style:{marginTop:8}},React.createElement("button",{onClick:runImport,style:Object.assign({},btnStyle,{background:C.primary,color:"#fff",borderColor:C.primary})},"Add to team"))
      ),
      React.createElement("div",{style:{background:C.surface,border:"1px solid "+C.line,borderRadius:12,overflow:"hidden",overflowX:"auto",marginTop:10}},
        React.createElement("table",{style:{borderCollapse:"collapse",width:"100%",minWidth:1100,fontSize:12.5}},
          React.createElement("thead",null,React.createElement("tr",{style:{background:C.lineSoft}},
            React.createElement("th",{style:Object.assign({},th,{textAlign:"left"})},"Name"),React.createElement("th",{style:th},"h/wk"),React.createElement("th",{style:th},"Days"),React.createElement("th",{style:th},"TS"),React.createElement("th",{style:th},"Vac/yr"),React.createElement("th",{style:th},"Kids"),React.createElement("th",{style:th},"Kitchen"),React.createElement("th",{style:th},"Cleaning"),React.createElement("th",{style:th},"Springer"),React.createElement("th",{style:th},"Eltern"),React.createElement("th",{style:th},"Active"),
            DAYS.map(function(d){return React.createElement("th",{key:d,style:Object.assign({},th,{borderLeft:d==="Mon"?"2px solid "+C.line:"none"})},d);}),
            React.createElement("th",{style:Object.assign({},th,{textAlign:"left",borderLeft:"2px solid "+C.line})},"Qualifications"),
            editable&&React.createElement("th",{style:th})
          )),
          React.createElement("tbody",null,state.team.map(function(p){
            return React.createElement("tr",{key:p.id,style:{borderTop:"1px solid "+C.lineSoft}},
              React.createElement("td",{style:Object.assign({},td,{textAlign:"left"})},editable?React.createElement("input",{value:p.name,onChange:function(e){setP(p.id,"name",e.target.value);},style:Object.assign({},txtInput,{width:120})}):p.name),
              React.createElement("td",{style:td},editable?React.createElement("input",{type:"number",value:p.weeklyHours,onChange:function(e){setP(p.id,"weeklyHours",e.target.value);},style:numInput}):p.weeklyHours),
              React.createElement("td",{style:td},editable?React.createElement("input",{type:"number",value:p.daysPerWeek,onChange:function(e){setP(p.id,"daysPerWeek",e.target.value);},style:numInput}):p.daysPerWeek),
              React.createElement("td",{style:td},editable?React.createElement("input",{type:"number",step:"0.5",value:p.tsHours,onChange:function(e){setP(p.id,"tsHours",e.target.value);},style:numInput}):p.tsHours),
              React.createElement("td",{style:td},editable?React.createElement("input",{type:"number",value:p.vacationAllowance,onChange:function(e){setP(p.id,"vacationAllowance",e.target.value);},style:numInput}):p.vacationAllowance),
              React.createElement("td",{style:td},React.createElement("input",{type:"checkbox",disabled:!editable,checked:!!p.coverage,onChange:function(e){setP(p.id,"coverage",e.target.checked);}})),
              React.createElement("td",{style:td},React.createElement("input",{type:"checkbox",disabled:!editable,checked:!!p.kitchen,onChange:function(e){setP(p.id,"kitchen",e.target.checked);}})),
              React.createElement("td",{style:td},React.createElement("input",{type:"checkbox",disabled:!editable,checked:!!p.cleaning,onChange:function(e){setP(p.id,"cleaning",e.target.checked);}})),
              React.createElement("td",{style:td},React.createElement("input",{type:"checkbox",disabled:!editable,checked:!!p.springer,onChange:function(e){setP(p.id,"springer",e.target.checked);}})),
              React.createElement("td",{style:td},React.createElement("input",{type:"checkbox",disabled:!editable,checked:!!p.eltern,onChange:function(e){setP(p.id,"eltern",e.target.checked);}})),
              React.createElement("td",{style:td},React.createElement("input",{type:"checkbox",disabled:!editable,checked:!!p.active,onChange:function(e){setP(p.id,"active",e.target.checked);}})),
              DAYS.map(function(d){return React.createElement("td",{key:d,style:Object.assign({},td,{padding:3,borderLeft:d==="Mon"?"2px solid "+C.line:"none"})},editable?React.createElement("select",{value:availVal(p,d),onChange:function(e){setAvail(p.id,d,e.target.value);},style:Object.assign({},cellSel,{width:60,fontWeight:500})},AV_OPTS.map(function(vl){return React.createElement("option",{key:vl[0],value:vl[0]},vl[1]);})):React.createElement("span",null,(AV_OPTS.find(function(vl){return vl[0]===availVal(p,d);})||AV_OPTS[0])[1]));}),
              React.createElement("td",{style:Object.assign({},td,{textAlign:"left",padding:3,borderLeft:"2px solid "+C.line})},editable?React.createElement("input",{value:(p.qualifications||[]).join(", "),onChange:function(e){setQual(p.id,e.target.value);},placeholder:"Fachkraft, …",style:Object.assign({},txtInput,{width:"100%",minWidth:120})})
                :React.createElement("span",{style:{display:"flex",gap:4,flexWrap:"wrap"}},(p.qualifications||[]).map(function(q){return React.createElement(Pill,{key:q,tone:"neutral"},q);}))),
              editable&&React.createElement("td",{style:td},confirmId===p.id?React.createElement("span",null,React.createElement("button",{onClick:function(){removePerson(p.id);},style:Object.assign({},miniBtn,{color:C.gap})},"yes"),React.createElement("button",{onClick:function(){setConfirmId(null);},style:Object.assign({},miniBtn,{color:C.muted})},"no"))
                :React.createElement("button",{onClick:function(){setConfirmId(p.id);},style:Object.assign({},miniBtn,{color:C.faint})},"✕"))
            );
          }))
        )
      )
    ),
    editable&&React.createElement("div",null,
      React.createElement("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between"}},
        React.createElement(Eyebrow,null,"Backup & transfer"),
        React.createElement("button",{onClick:function(){setBackupOpen(function(o){return !o;});},style:Object.assign({},btnStyle,{padding:"7px 12px",fontSize:13})},backupOpen?"Hide":"Open")
      ),
      backupOpen&&React.createElement("div",{style:{background:C.surface,border:"1px solid "+C.line,borderRadius:12,padding:16,marginTop:10,display:"grid",gap:16}},
        React.createElement("div",null,
          React.createElement("div",{style:{fontWeight:700,fontSize:14,marginBottom:4}},"Export"),
          React.createElement("p",{style:{fontSize:12.5,color:C.muted,margin:"0 0 10px"}},"Full state: team, schedule, absences, timesheets. Compatible with a future Google Sheets backend."),
          React.createElement("div",{style:{display:"flex",gap:8,marginBottom:8}},
            React.createElement("button",{onClick:download,style:Object.assign({},btnStyle,{background:C.primary,color:"#fff",borderColor:C.primary})},"Download JSON"),
            React.createElement("button",{onClick:copy,style:btnStyle},"Copy")
          ),
          React.createElement("textarea",{readOnly:true,value:exportJSON,rows:5,onFocus:function(e){e.target.select();},style:{width:"100%",fontFamily:"monospace",fontSize:11.5,padding:10,borderRadius:8,border:"1px solid "+C.line,boxSizing:"border-box",color:C.muted}})
        ),
        React.createElement("div",null,
          React.createElement("div",{style:{fontWeight:700,fontSize:14,marginBottom:6}},"Import"),
          React.createElement("input",{type:"file",accept:"application/json",onChange:onFile,style:{fontSize:13,marginBottom:8}}),
          React.createElement("textarea",{value:pasteData,onChange:function(e){setPasteData(e.target.value);},rows:4,placeholder:"…or paste JSON here",style:{width:"100%",fontFamily:"monospace",fontSize:11.5,padding:10,borderRadius:8,border:"1px solid "+C.line,boxSizing:"border-box"}}),
          React.createElement("div",{style:{marginTop:8}},React.createElement("button",{onClick:function(){applyImport(pasteData);},style:Object.assign({},btnStyle,{background:C.primary,color:"#fff",borderColor:C.primary})},"Load data"))
        ),
        msg&&React.createElement("div",{style:{fontSize:13,color:C.primary,fontWeight:600}},msg)
      )
    )
  );
}
