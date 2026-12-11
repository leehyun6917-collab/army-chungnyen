/* 상담 부대 데이터 생성: node tools/build-unit-data.js  (먼저 tools/extract_units.py 실행) */
const fs=require('fs'),crypto=require('crypto');
const path=require('path');const U=require(path.join(__dirname,'../assets/unit-normalize.js'));const raw=JSON.parse(fs.readFileSync(path.join(__dirname,'units.json'))).form;
const SENS=/방첩|정보사령부|정보사(?!단)|사업단|777|국정원/;
const recs=[];let excluded=0;
for(const r of raw){ if(SENS.test(r)){excluded++;continue;}
  const p=U.parse(r); const br=p.br||(/국방|국군|국직/.test(r)?'국직':'육군'); recs.push({p,br}); }
// 군단 추정: 응답자가 군단과 사단을 함께 쓴 경우만 근거로 사용
const co={};for(const {p,br} of recs){const d=p.lv[2],c=p.lv[1];if(d&&c){const k=br+'|'+U.canon(d,2);(co[k]=co[k]||{})[U.canon(c,1)]=(co[k][U.canon(c,1)]||0)+1;}}
const corpsOf={};for(const [k,c] of Object.entries(co)){const e=Object.entries(c).sort((a,b)=>b[1]-a[1]);const t=e.reduce((s,x)=>s+x[1],0);if(e[0][1]>t/2)corpsOf[k]=e[0][0];}
const tree={},disp={};const bump=(o,k)=>o[k]=(o[k]||0)+1;
for(const {p,br} of recs){const lv=p.lv;
  const divT=lv[2]||lv[0]||null, divL=lv[2]?2:0;
  const div=divT?U.canon(divT,divL):null;
  const corps=lv[1]?U.canon(lv[1],1):(div?corpsOf[br+'|'+div]:null)||'';
  const dk=div||(corps?'(군단 직할)':'(직할 부대)');
  if(divT)bump(disp[dk]=disp[dk]||{},divT);
  const B=tree[br]=tree[br]||{};const C=B[corps]=B[corps]||{};const D=C[dk]=C[dk]||{n:0,b:{}};D.n++;
  if(lv[3]){const bk=U.canon(lv[3],3);const x=D.b[bk]=D.b[bk]||{n:0,d:{}};x.n++;bump(x.d,lv[3]);}
}
const best=o=>Object.entries(o).sort((a,b)=>b[1]-a[1])[0][0];
const MIN=2,out=[];const BO=['육군','해병대','해군','공군','국직'];
const nk=s=>s.replace(/\d+/g,d=>d.padStart(4,'0'));
for(const br of BO){const B=tree[br];if(!B)continue;const corpsArr=[];
  for(const [c,C] of Object.entries(B).sort((a,b)=>(a[0]===''?1:0)-(b[0]===''?1:0)||nk(a[0]).localeCompare(nk(b[0])))){
    const divs=[];for(const [dk,D] of Object.entries(C)){ if(D.n<MIN)continue;
      const brig=Object.entries(D.b).filter(([k,x])=>x.n>=MIN&&!/본부$/.test(k)).map(([k,x])=>[best(x.d),x.n]).sort((a,b)=>b[1]-a[1]);
      divs.push([disp[dk]?best(disp[dk]):dk,D.n,brig]);}
    divs.sort((a,b)=>b[1]-a[1]); if(divs.length)corpsArr.push([c,divs]);}
  out.push([br,Object.values(B).reduce((s,C)=>s+Object.values(C).reduce((t,D)=>t+D.n,0),0),corpsArr]);}
const data={total:recs.length,tree:out};
fs.writeFileSync(path.join(__dirname,'../assets/unit-data.js'),'/* 상담 부대 데이터 (자동 생성 - 직접 수정하지 마세요). 개인정보 없음. 보안상 사단·여단 단위까지만 포함. */\nwindow.UNIT_DATA='+JSON.stringify(data)+';\n');
console.log('records',recs.length,'excluded(sensitive)',excluded,'bytes',fs.statSync(path.join(__dirname,'../assets/unit-data.js')).size);
for(const [br,n,cs] of out)console.log(br,n,'corps',cs.map(c=>c[0]||'(군단 미표기)').join(','),'divs',cs.reduce((s,c)=>s+c[1].length,0));
console.log(JSON.stringify(out[0][2][0]).slice(0,600));
