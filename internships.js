// One action at a time. Updates are independent events so replies from different devices survive a merge.
const InternshipDesk = (() => {
  const key = 'nt_intern_events';
  const actions = ['Contacted', 'Applied', 'Followed up', 'Reply received', 'Interview', 'Offer received', 'Accepted', 'Closed', 'Deferred'];
  const closed = new Set(['Accepted', 'Closed']);
  const el = id => document.getElementById(id);
  const node = (tag, text) => Object.assign(document.createElement(tag), {textContent:text});
  const history = () => lsRead(key, []);
  let day, selected, busy = false, again = false, signature;
  function latest(events) {
    const result = new Map();
    for (const event of events.slice().sort((a,b) => a.time-b.time || a.id.localeCompare(b.id))) result.set(event.company,event);
    return result;
  }
  function link(container, label, url) {
    if (!/^https?:\/\//i.test(url || '')) return;
    const a = node('a',label);
    Object.assign(a,{href:url,target:'_blank',rel:'noopener noreferrer'});
    container.append(a);
  }
  function draw(force=false) {
    const events = history(), last = latest(events);
    const available = internshipCompanies.filter(c => !closed.has(last.get(c.name)?.action));
    const due = available.filter(c => last.get(c.name)?.due && last.get(c.name).due <= day)
      .sort((a,b) => last.get(a.name).due.localeCompare(last.get(b.name).due));
    const worked = new Set(events.filter(e => e.day === day).map(e=>e.company));
    const accepted = [...last.values()].some(e => e.action === 'Accepted');
    const existingDue = available.find(c => !last.has(c.name) && Career.applications.some(a =>
      a.company.toLowerCase()===c.name.toLowerCase() && a.followup && a.followup<=day && !['Rejected','Offer'].includes(a.stage)));
    const fresh = available.find(c => !last.has(c.name) && c.fit !== 'Low' && !/Wrong cohort|Term too long/.test(c.status) && !(c.status.includes('22 Dec') && day>'2026-12-22') &&
      !Career.applications.some(a=>a.company.toLowerCase()===c.name.toLowerCase()) &&
      !Career.outreach.some(a=>a.company?.toLowerCase()===c.name.toLowerCase()));
    const next = due[0] || existingDue || (!accepted && worked.size<2 && day<='2027-07-31' ? fresh : null);
    const company = internshipCompanies.find(c=>c.name===selected) || next;
    const newSignature = JSON.stringify([day,company?.name,events.length,next?.name]);
    if (!force && signature===newSignature) return;
    signature=newSignature;
    const list=el('internCompany');
    if (!list.options.length) {
      list.add(new Option('Daily suggestion',''));el('internSync').textContent=configured()?'Connecting…':'Saved on this device';
      for (const c of [...internshipCompanies].sort((a,b)=>a.name.localeCompare(b.name))) list.add(new Option(c.name,c.name));
      for (const action of actions) el('internAction').add(new Option(action,action));
      list.onchange=()=>{selected=list.value;draw(true)};
      el('internAction').onchange=defaultDate;
      el('internUpdate').onsubmit=save;
    }
    list.value=selected || '';
    const box=el('internDetails');box.dataset.company=company?.name || '';box.replaceChildren();
    el('internUpdate').hidden=!company;
    if (!company) {box.append(node('p','You’re caught up. Choose a company above to record an incoming reply.'));return}
    const previous=last.get(company.name);
    box.append(node('h3',company.name),node('p',previous ? previous.action+' · '+(previous.due?'Check in '+previous.due:'Completed') : existingDue?.name===company.name ? 'Follow up on your existing application' : 'Check eligibility and contact the team'),node('p',company.roles+' · '+company.city),node('p',company.remarks));
    link(box,'Application page',company.urls.Q);
    const detail=node('details','');detail.append(node('summary','Research, contacts and updates'),node('p',company.brief),node('p',[company.type,company.mode,company.pay,company.evidence,'CGPA '+company.cgpa].join(' · ')));
    link(detail,'Pay evidence',company.urls.J);
    for(const person of company.contacts){const p=node('p',person.name+' · '+person.role+' ');link(p,'Profile',person.profile);if(person.email)p.append(node('span',' '+person.email+' '));link(p,'Source',person.source);detail.append(p)}
    for(const e of events.filter(e=>e.company===company.name).sort((a,b)=>b.time-a.time)) detail.append(node('p',e.day+' · '+e.action+(e.note?' · '+e.note:'')));
    box.append(detail);
    el('internAction').value=(previous || existingDue?.name===company.name)?'Followed up':'Contacted';el('internNote').value='';defaultDate();
    function save(event){
      event.preventDefault();
      const name=el('internDetails').dataset.company;
      if(!name)return;
      const action=el('internAction').value,due=closed.has(action)?'':el('internDate').value;
      const record={id:crypto.randomUUID(),time:Date.now(),day,company:name,action,due,note:el('internNote').value.trim()};
      if(!lsWrite(key,[...history(),record])){el('internMessage').textContent='Storage unavailable. Your update is still in the form.';return}
      selected='';el('internMessage').textContent='Saved '+action.toLowerCase()+' for '+name+'.';draw(true);
      if(configured())sync(cfg);
    }
  }
  function defaultDate(){
    const action=el('internAction').value,input=el('internDate');
    const d=parse(day);d.setDate(d.getDate()+(['Interview','Reply received','Offer received'].includes(action)?1:7));
    input.disabled=closed.has(action);input.required=!input.disabled;input.min=day;input.value=input.disabled?'':fmt(d);
  }
  async function sync(config){
    if(busy){again=true;return}busy=true;
    try {
      const response=await fetch(config.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'internships',token:config.token,events:history()}),signal:AbortSignal.timeout(30000)});
      const result=await response.json();
      if(cfg!==config)return;
      if(!result.ok || !Array.isArray(result.events))throw Error();
      const merged=new Map([...result.events,...history()].map(e=>[e.id,e]));
      if(!lsWrite(key,[...merged.values()]))throw Error();
      el('internSync').textContent='Synced';if(day && !el('internships').hidden && !el('internUpdate').contains(document.activeElement) && !el('internNote').value)draw();
    }catch{el('internSync').textContent='Local · sync pending'}finally{busy=false;if(again){again=false;if(configured())sync(cfg)}}
  }
  return {sync,show(active,date){el('internships').hidden=!active;if(active){day=date;draw()}}};
})();
