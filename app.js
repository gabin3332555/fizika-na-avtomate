"use strict";
const screen=document.querySelector("#screen");
const sections=BANK.map(([title,desc,raw],s)=>({title,desc,items:raw.trim().split("\n").map((row,i)=>{
  const [name,correct,...rest]=row.trim().split("|");
  const hint=rest.pop();return {id:s+"-"+i,title,name,correct,options:[correct,...rest],hint};
})}));
const all=sections.flatMap(s=>s.items), index=new Map(all.map(q=>[q.id,q]));
const KEY="fizika-ce-ct-v1";
let stats={answered:0,right:0,errors:[]};
try{const saved=JSON.parse(localStorage.getItem(KEY));if(saved&&Number.isInteger(saved.answered)&&Number.isInteger(saved.right)&&Array.isArray(saved.errors))stats={...saved,errors:saved.errors.filter(id=>index.has(id))};}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(stats));}catch{}};
const shuffle=items=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const el=(tag,cls="",content="")=>{const e=document.createElement(tag);e.className=cls;e.textContent=content;return e;};
const button=(text,action,cls="")=>{const b=el("button",cls,text);b.type="button";b.onclick=action;return b;};
const head=(parent,eyebrow,title)=>{parent.append(el("div","eyebrow",eyebrow),el("h1","",title));};
const view=(c)=>{const page=el("section",c);screen.replaceChildren(page);window.scrollTo(0,0);return page;};
let quiz;
function home(){
  quiz=null;const page=view("hero");
  head(page,"ПОДГОТОВКА К ЦЭ И ЦТ · БЕЛАРУСЬ","Вспомни формулу");
  page.append(el("p","muted","Выбирай правильную формулу из четырёх вариантов. После ответа увидишь, почему она подходит."));
  const actions=el("div","controls"), errors=button("Повторить ошибки ("+stats.errors.length+")",()=>start(stats.errors.map(id=>index.get(id)),"Работа над ошибками"));
  errors.disabled=!stats.errors.length;
  actions.append(button("Начать: 10 вопросов из всех тем",()=>start(shuffle(all).slice(0,10),"Все разделы"),"primary"),errors);
  page.append(actions,el("h2","","Разделы"),el("p","muted",all.length+" вопросов • "+stats.right+" верных из "+stats.answered+" ответов"));
  const grid=el("div","grid");
  for(const s of sections){const b=button("",()=>start(s.items,s.title),"section");b.append(el("strong","",s.title),el("small","",s.desc+" · "+s.items.length));grid.append(b);}
  page.append(grid);
}
function start(items,title){if(!items.length)return;quiz={items:shuffle(items),title,i:0,right:0,misses:[]};question();}
function question(){
  const q=quiz.items[quiz.i],page=view("question"),top=el("div","topline");
  top.append(button("Разделы",home),el("span","muted",(quiz.i+1)+" / "+quiz.items.length));page.append(top);
  const bar=el("progress","bar");bar.max=quiz.items.length;bar.value=quiz.i;bar.setAttribute("aria-label","Прогресс теста");page.append(bar);
  head(page,q.title,q.name);
  page.append(el("p","muted","Какая формула верная?"));
  const answers=el("div","answers"), opts=shuffle(q.options), buttons=[], feedback=el("div","feedback");
  feedback.hidden=true;feedback.setAttribute("aria-live","polite");
  const next=button(quiz.i+1===quiz.items.length?"Показать результат":"Дальше",()=>{quiz.i++;if(quiz.i===quiz.items.length)result();else question();},"primary");next.hidden=true;
  let locked=false;
  opts.forEach((value,i)=>{
    const b=button("",()=>{
      if(locked)return;locked=true;
      const right=value===q.correct;
      if(right)quiz.right++;else quiz.misses.push(q);
      stats.answered++;
      if(right){stats.right++;stats.errors=stats.errors.filter(id=>id!==q.id);}
      else if(!stats.errors.includes(q.id))stats.errors.push(q.id);
      save();
      buttons.forEach((item,j)=>{item.disabled=true;if(opts[j]===q.correct)item.classList.add("correct");else if(j===i)item.classList.add("wrong");});
      feedback.hidden=false;feedback.append(el("strong","",right?"Верно!":"Правильный ответ: "+q.correct),el("p","",q.hint));
      next.hidden=false;
      try{window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred(right?"success":"error");}catch{}
    },"answer");b.append(el("span","key","АБВГ"[i]),el("span","",value));buttons.push(b);answers.append(b);
  });
  const actions=el("div","controls");actions.append(next);page.append(answers,feedback,actions);
}
function result(){
  const {items,right,misses,title}=quiz,page=view("result");
  head(page,title,"Результат");
  page.append(el("div","score",right+" / "+items.length),el("p","muted",misses.length?"Неверные ответы можно повторить сразу или позже с главной.":"Все ответы верные."));
  const actions=el("div","controls");
  if(misses.length)actions.append(button("Повторить ошибки ("+misses.length+")",()=>start(misses,"Работа над ошибками"),"primary"));
  actions.append(button("Пройти ещё раз",()=>start(items,title)),button("К разделам",home));page.append(actions);
}
home();
