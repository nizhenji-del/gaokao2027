/* 试卷题库页专属逻辑：按试卷分组 + 上传 PDF 解析入库 */
(function(){
  "use strict";
  var GK=window.GK, $=GK.$, $all=GK.$all, esc=GK.esc, tag=GK.tag, BANK_ID=GK.BANK_ID;

  function bankRows(){return GK.BANK_ROWS;}

  function fillBankPaperSelect(){
    ["filterBankPaper"].forEach(function(id){
      var sel=document.getElementById(id);if(!sel)return;
      sel.innerHTML='<option value="">全部试卷</option>';
      GK.bankPaperList().forEach(function(p){var o=document.createElement("option");o.value=p;o.textContent=p;sel.appendChild(o);});
    });
  }
  function renderPaperStats(){
    var box=$("#paperStats");if(!box)return;
    var papers=GK.bankPaperList();
    if(!papers.length){box.textContent="题库为空，上传试卷后可在此浏览";return;}
    var parts=[];
    papers.forEach(function(p){
      var n=bankRows().filter(function(r){return (r["来源试卷"]||"未命名试卷")===p;}).length;
      parts.push(p+"："+n+"题");
    });
    box.textContent="📚 共 "+papers.length+" 套试卷 · "+bankRows().length+" 道题（已自动去重）｜ "+parts.join("；");
    box.setAttribute("data-sp-bindable","database");box.setAttribute("data-sp-database-id",BANK_ID);
  }
  function filteredBank(){
    var fp=$("#filterBankPaper").value, ft=$("#filterBankType").value, ff=$("#filterBankFig").value, kw=$("#searchBank").value.trim();
    var rows=bankRows().slice();
    if(fp)rows=rows.filter(function(r){return (r["来源试卷"]||"未命名试卷")===fp;});
    if(ft)rows=rows.filter(function(r){return r["题型"]===ft;});
    if(ff)rows=rows.filter(function(r){return r["含图"]===ff;});
    if(kw)rows=rows.filter(function(r){return (r["题干"]||"").indexOf(kw)>=0;});
    rows.sort(function(a,b){var na=parseInt(a["题号"],10)||0,nb=parseInt(b["题号"],10)||0;return na-nb;});
    return rows;
  }
  function bankQuestionItem(r){
    var item=document.createElement("div");item.className="mistake-item";
    var hd=document.createElement("div");hd.className="hd";
    var left=document.createElement("div");
    var title=document.createElement("div");title.className="q";
    title.textContent="第"+r["题号"]+"题 · "+r["题型"]+"（"+r["分值"]+"分）";
    title.setAttribute("data-sp-bindable","database");title.setAttribute("data-sp-database-id",BANK_ID);
    left.appendChild(title);
    if(r["含图"]==="是"){var figTag=document.createElement("span");figTag.className="tag w";figTag.textContent="含图";figTag.style.marginLeft="8px";left.appendChild(figTag);}
    var stem=document.createElement("div");stem.className="meta";stem.textContent=r["题干"]||"";
    stem.setAttribute("data-sp-bindable","database");stem.setAttribute("data-sp-database-id",BANK_ID);
    left.appendChild(stem);hd.appendChild(left);item.appendChild(hd);
    if(r["选项"]){var opts=document.createElement("div");opts.className="ans";opts.textContent=r["选项"];
      opts.setAttribute("data-sp-bindable","database");opts.setAttribute("data-sp-database-id",BANK_ID);item.appendChild(opts);}
    if(r["答案"]){var ansrow=document.createElement("div");ansrow.className="ans";
      ansrow.textContent="✓ 答案："+r["答案"];ansrow.style.color="#4ade80";
      ansrow.setAttribute("data-sp-bindable","database");ansrow.setAttribute("data-sp-database-id",BANK_ID);item.appendChild(ansrow);}
    return item;
  }
  function renderBank(){
    var box=$("#bankBody"); if(!box)return;
    var rows=filteredBank();
    var cnt=$("#bankCount");
    var paperCount={};rows.forEach(function(r){paperCount[r["来源试卷"]||"未命名试卷"]=1;});
    if(cnt){cnt.textContent="共 "+Object.keys(paperCount).length+" 套试卷 · "+rows.length+" 题";cnt.setAttribute("data-sp-bindable","database");cnt.setAttribute("data-sp-database-id",BANK_ID);}
    box.innerHTML="";
    if(!rows.length){var e=document.createElement("div");e.className="empty";e.textContent="没有匹配的试卷或题目";box.appendChild(e);return;}
    var groups={},order=[];
    rows.forEach(function(r){var p=r["来源试卷"]||"未命名试卷";if(!groups[p]){groups[p]=[];order.push(p);}groups[p].push(r);});
    order.forEach(function(p){
      var grp=groups[p];
      var answered=grp.filter(function(r){return !!r["答案"];}).length;
      var figs=grp.filter(function(r){return r["含图"]==="是";}).length;
      var subjects={};grp.forEach(function(r){if(r["科目"])subjects[r["科目"]]=1;});
      var subjectText=Object.keys(subjects).join("/")||"—";
      var date=grp.map(function(r){return r["上传日期"];}).filter(Boolean).sort()[0]||"";
      var card=document.createElement("div");card.className="paper-card";
      var head=document.createElement("div");head.className="paper-card-hd";
      var left=document.createElement("div");
      var title=document.createElement("div");title.className="paper-card-title";
      title.innerHTML='<span>📄</span><span class="pname"></span>';
      title.querySelector(".pname").textContent=p;
      title.setAttribute("data-sp-bindable","database");title.setAttribute("data-sp-database-id",BANK_ID);
      left.appendChild(title);
      var meta=document.createElement("div");meta.className="paper-card-meta";
      function tagEl(txt,cls){var s=document.createElement("span");s.className="tag "+(cls||"");s.textContent=txt;return s;}
      meta.appendChild(tagEl(subjectText,"b"));
      meta.appendChild(tagEl(grp.length+" 题"));
      meta.appendChild(tagEl("已收录答案 "+answered+"/"+grp.length, answered===grp.length?"g":""));
      if(figs)meta.appendChild(tagEl("含图 "+figs+" 题","w"));
      if(date)meta.appendChild(tagEl("上传 "+String(date).slice(0,10)));
      left.appendChild(meta);head.appendChild(left);
      var arrow=document.createElement("span");arrow.className="paper-card-arrow";arrow.textContent="展开 ▾";
      head.appendChild(arrow);card.appendChild(head);
      var body=document.createElement("div");body.className="paper-card-body";
      grp.forEach(function(r){body.appendChild(bankQuestionItem(r));});
      card.appendChild(body);
      head.addEventListener("click",function(){var open=card.classList.toggle("open");arrow.textContent=open?"收起 ▴":"展开 ▾";});
      box.appendChild(card);
    });
  }
  function setAllPapers(open){
    $all("#bankBody .paper-card").forEach(function(card){
      card.classList.toggle("open",open);
      var a=card.querySelector(".paper-card-arrow");if(a)a.textContent=open?"收起 ▴":"展开 ▾";
    });
  }

  // ---- 上传试卷 PDF → 前端解析 → 预览编辑 → 一键入库 ----
  function upMsg(t,ok){var m=$("#upMsg");if(m){m.textContent=t||"";m.className="msg"+(ok?" ok":"");}}
  function upProgress(pct,show){
    var w=$("#upProgressWrap"),p=$("#upProgress");if(!w||!p)return;
    w.style.display=show?"block":"none";p.style.width=Math.max(0,Math.min(100,pct||0))+"%";
  }
  function upFillSubjects(){
    var sel=$("#upSubject");if(!sel)return;
    sel.innerHTML="";GK.SUBJECTS.forEach(function(s){var o=document.createElement("option");o.value=s;o.textContent=s;sel.appendChild(o);});
  }
  var PARSED_Q=[];
  function renderUploadPreview(){
    var box=$("#upPreview");if(!box)return;
    box.innerHTML="";
    if(!PARSED_Q.length)return;
    var tip=document.createElement("div");tip.className="note";tip.style.margin="0 0 10px";
    tip.textContent="已解析 "+PARSED_Q.length+" 道题。请在下方核对/修改（图形题文字层可能不完整，建议对照原卷），勾选要入库的题目后点「确认入库」。";
    box.appendChild(tip);
    var table=document.createElement("table");table.className="pv-table";
    var thead=document.createElement("thead");
    thead.innerHTML='<tr><th style="width:34px"><input type="checkbox" id="pvAll" checked></th><th style="width:52px">题号</th><th style="width:96px">题型</th><th style="width:62px">分值</th><th>题干</th><th style="width:120px">选项</th><th style="width:52px">含图</th></tr>';
    table.appendChild(thead);
    var tbody=document.createElement("tbody");
    PARSED_Q.forEach(function(q){
      var tr=document.createElement("tr");
      function cell(html){var td=document.createElement("td");td.innerHTML=html;return td;}
      var cb=cell('<input type="checkbox" class="pvSel" checked>');tr.appendChild(cb);
      tr.appendChild(cell('<input class="pvNum" value="'+esc(q["题号"])+'">'));
      var ty=cell('<select class="pvType"><option value="选择题">选择题</option><option value="非选择题">非选择题</option></select>');
      ty.querySelector("select").value=q["题型"];tr.appendChild(ty);
      tr.appendChild(cell('<input class="pvScore" type="number" value="'+(q["分值"]==null?"":q["分值"])+'">'));
      tr.appendChild(cell('<textarea class="pvStem">'+esc(q["题干"])+'</textarea>'));
      tr.appendChild(cell('<textarea class="pvOpt">'+esc(q["选项"])+'</textarea>'));
      var fg=cell('<select class="pvFig"><option value="否">否</option><option value="是">是</option></select>');
      fg.querySelector("select").value=q["含图"];tr.appendChild(fg);
      cb.querySelector("input").addEventListener("change",function(){q._sel=this.checked;});
      tr.querySelector(".pvNum").addEventListener("input",function(){q["题号"]=this.value;});
      ty.querySelector("select").addEventListener("change",function(){q["题型"]=this.value;});
      tr.querySelector(".pvScore").addEventListener("input",function(){q["分值"]=parseFloat(this.value)||null;});
      tr.querySelector(".pvStem").addEventListener("input",function(){q["题干"]=this.value;});
      tr.querySelector(".pvOpt").addEventListener("input",function(){q["选项"]=this.value;});
      fg.querySelector("select").addEventListener("change",function(){q["含图"]=this.value;});
      q._sel=true;tbody.appendChild(tr);
    });
    table.appendChild(tbody);box.appendChild(table);
    var act=document.createElement("div");act.className="pv-actions";
    act.innerHTML='<button class="btn" id="pvSave" type="button">✅ 确认入库</button><button class="btn ghost mini" id="pvCancel" type="button">取消</button><span class="msg" id="pvMsg"></span>';
    box.appendChild(act);
    $("#pvAll").onchange=function(){var ck=this.checked;$all(".pvSel").forEach(function(x){x.checked=ck;});PARSED_Q.forEach(function(q){q._sel=ck;});};
    $("#pvCancel").onclick=function(){PARSED_Q=[];box.innerHTML="";};
    $("#pvSave").onclick=saveParsed;
  }
  function saveParsed(){
    var paper=($("#upPaper").value||"").trim();
    var subject=$("#upSubject").value||"化学";
    if(!paper){upMsg("请先填写试卷名称");return;}
    var picks=PARSED_Q.filter(function(q){return q._sel!==false;});
    if(!picks.length){var m=$("#pvMsg");if(m)m.textContent="请至少勾选一道题";return;}
    var btn=$("#pvSave");if(btn)btn.disabled=true;
    var pm=$("#pvMsg");if(pm)pm.textContent="正在写入 "+picks.length+" 道题…";
    var exist={};bankRows().forEach(function(r){exist[(r["来源试卷"]||"")+"\u0001"+String(r["题号"]||"")]=1;});
    var todo=picks.filter(function(q){return !exist[paper+"\u0001"+String(q["题号"]||"")];});
    var skipped=picks.length-todo.length;
    var date=new Date().toISOString().slice(0,10);
    var chain=Promise.resolve(),done=0;
    todo.forEach(function(q){
      chain=chain.then(function(){
        var props={
          "题号":String(q["题号"]||""),"来源试卷":paper,"科目":subject,
          "题型":q["题型"]||"选择题","分值":q["分值"]==null?null:Number(q["分值"]),
          "题干":q["题干"]||"","选项":q["选项"]||"","含图":q["含图"]||"否",
          "备注":q["备注"]||"","上传日期":date,"答案":"","解析":""
        };
        return GK.db.addRecord({databaseId:BANK_ID,properties:props});
      }).then(function(){done++;if(pm)pm.textContent="已写入 "+done+"/"+todo.length+" 道…";})
        .catch(function(e){console.error("[upload] add",e);});
    });
    chain.then(function(){
      if(pm){pm.className="msg ok";pm.textContent="完成：新增 "+done+" 道题"+(skipped?"，跳过 "+skipped+" 道重复":"")+"。刷新题库即可看到。";}
      if(btn)btn.disabled=false;
      return refreshBank();
    });
  }
  function refreshBank(){
    return GK.fetchBankAll().then(function(rows){GK.BANK_ROWS=GK.dedupeBank(rows);fillBankPaperSelect();renderPaperStats();renderBank();});
  }
  function initUpload(){
    upFillSubjects();
    var fileEl=$("#upFile");if(!fileEl)return;
    var parseBtn=$("#upParse");
    parseBtn.onclick=function(){
      var paper=($("#upPaper").value||"").trim();
      if(!paper){upMsg("请先填写试卷名称");return;}
      var f=fileEl.files&&fileEl.files[0];
      if(!f){upMsg("请先选择 PDF 文件");return;}
      if(!window.GK_PDF){upMsg("解析组件未加载，请刷新页面");return;}
      if(!GK.db || !(window.GK_DB_AUTH&&window.GK_DB_AUTH.isLogged&&window.GK_DB_AUTH.isLogged())){
        upMsg("请先登录后再上传（题库写入需要登录）");return;
      }
      parseBtn.disabled=true;upMsg("正在解析 "+f.name+" …");upProgress(10,true);
      var subject=$("#upSubject").value||"化学";
      var force=!!$("#upForceOCR").checked;
      window.GK_PDF.parseFile(f,{paper:paper,subject:subject},{forceOCR:force,
        onProgress:function(t,p){upMsg(t);upProgress(p?10+p*80:30,true);}
      }).then(function(r){
        upProgress(100,true);
        PARSED_Q=r.questions||[];
        if(!PARSED_Q.length){upMsg("未能识别出题目，请尝试勾选「强制用 OCR 识别」后重试");parseBtn.disabled=false;return;}
        upMsg("解析完成：共 "+PARSED_Q.length+" 道题（"+(r.meta&&r.meta.usedOCR?"OCR 识别":"文字层提取")+"）",true);
        renderUploadPreview();parseBtn.disabled=false;
        setTimeout(function(){upProgress(0,false);},600);
      }).catch(function(e){
        console.error("[upload] parse",e);
        upMsg("解析失败："+(e&&e.message||e));parseBtn.disabled=false;upProgress(0,false);
      });
    };
  }

  function onData(){/* 题库数据由 needBank 预加载，这里只渲染 */}
  function onReady(){
    fillBankPaperSelect();renderPaperStats();renderBank();initUpload();
    var fp=$("#filterBankPaper");if(fp)fp.onchange=renderBank;
    var ft=$("#filterBankType");if(ft)ft.onchange=renderBank;
    var ff=$("#filterBankFig");if(ff)ff.onchange=renderBank;
    var sb=$("#searchBank");if(sb)sb.oninput=renderBank;
    var rs=$("#resetBank");if(rs)rs.onclick=function(){$("#filterBankPaper").value="";$("#filterBankType").value="";$("#filterBankFig").value="";$("#searchBank").value="";renderBank();};
    var ex=$("#paperExpandAll");if(ex)ex.onclick=function(){setAllPapers(true);};
    var co=$("#paperCollapseAll");if(co)co.onclick=function(){setAllPapers(false);};
  }
  window.GK_START_APP=function(){GK.boot({page:"bank",needBank:true,onReady:onReady,onData:onData});};
})();
