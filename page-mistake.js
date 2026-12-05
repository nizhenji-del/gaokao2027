/* 错题本页专属逻辑：渲染 / 选题弹窗 / 导出 Word */
(function(){
  "use strict";
  var GK=window.GK, $=GK.$, $all=GK.$all, ALL=GK.ALL, optText=GK.optText, optId=GK.optId,
      tag=GK.tag, del=GK.del, updateField=GK.updateField, setMsg=GK.setMsg;

  function filteredMistakes(){
    var sf=$("#filterMistakeSubject").value, mf=$("#filterMistakeMaster").value;
    var rows=ALL.mistake.slice().sort(function(a,b){return String(b["记录日期"]||"").localeCompare(String(a["记录日期"]||""));});
    if(sf)rows=rows.filter(function(r){return optText("mistake","科目",r["科目"])===sf;});
    if(mf)rows=rows.filter(function(r){return optText("mistake","掌握程度",r["掌握程度"])===mf;});
    return rows;
  }

  function renderMistake(){
    var box=$("#mistakeBody");
    var rows=filteredMistakes();
    box.innerHTML="";
    if(!rows.length){var e=document.createElement("div");e.className="empty";e.textContent="暂无错题记录";box.appendChild(e);}
    rows.forEach(function(r){
      var item=document.createElement("div");item.className="mistake-item";
      var hd=document.createElement("div");hd.className="hd";
      var left=document.createElement("div");
      var q=document.createElement("div");q.className="q";q.textContent=r["题目知识点"]||"（未命名）";
      q.setAttribute("data-sp-bindable","database");q.setAttribute("data-sp-database-id",window.DB&&window.DB.mistake||"bd3RWzyLKZIceBLUp5bWMX");left.appendChild(q);
      var meta=document.createElement("div");meta.className="meta";
      var sub=optText("mistake","科目",r["科目"]), cause=optText("mistake","错因",r["错因"]);
      meta.appendChild(tag(sub,"b"));meta.appendChild(document.createTextNode(" "));
      meta.appendChild(tag(cause,"w"));
      if(r["记录日期"])meta.appendChild(document.createTextNode(" · "+String(r["记录日期"]).slice(0,10)));
      left.appendChild(meta);hd.appendChild(left);
      var right=document.createElement("div");right.style.cssText="display:flex;gap:6px;align-items:flex-start;flex-wrap:wrap";
      var master=optText("mistake","掌握程度",r["掌握程度"]);
      var mb=document.createElement("button");mb.className="btn mini";mb.textContent=master==="已掌握"?"✓ 已掌握":master;
      mb.onclick=function(){var nx=master==="未掌握"?"巩固中":(master==="巩固中"?"已掌握":"未掌握");updateField("mistake",r,"掌握程度",nx);};
      right.appendChild(mb);
      var d=document.createElement("button");d.className="btn del";d.textContent="删除";d.onclick=function(){del("mistake",r._id);};
      right.appendChild(d);hd.appendChild(right);item.appendChild(hd);
      if(r["正解复盘"]){var ans=document.createElement("div");ans.className="ans";ans.textContent=r["正解复盘"];
        ans.setAttribute("data-sp-bindable","database");ans.setAttribute("data-sp-database-id",window.DB&&window.DB.mistake||"bd3RWzyLKZIceBLUp5bWMX");item.appendChild(ans);}
      var link=r["题目链接"]&&r["题目链接"].link;
      var safeLink=String(link||"").toLowerCase();
      if(link&&(safeLink.indexOf("http://")===0||safeLink.indexOf("https://")===0)){
        var a=document.createElement("a");a.href=link;a.target="_blank";a.rel="noopener";a.textContent="查看题目来源 ↗";
        a.style.cssText="display:inline-block;margin-top:10px";item.appendChild(a);
      }
      box.appendChild(item);
    });
    var sb=$("#mistakeStats");sb.innerHTML="";
    var by={}; ALL.mistake.forEach(function(r){var s=optText("mistake","科目",r["科目"])||"其它";by[s]=(by[s]||0)+1;});
    var keys=Object.keys(by).sort(function(a,b){return by[b]-by[a];});
    if(!keys.length){sb.className="empty";sb.textContent="暂无错题数据";}
    else{
      sb.className="";
      var max=by[keys[0]];
      keys.forEach(function(k,i){
        var row=document.createElement("div");row.style.cssText="margin-bottom:11px";
        var top=document.createElement("div");top.style.cssText="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px";
        var nm=document.createElement("span");nm.appendChild(tag(k,"b"));
        var vv=document.createElement("b");vv.textContent=by[k]+" 题";
        vv.setAttribute("data-sp-bindable","database");vv.setAttribute("data-sp-database-id",window.DB&&window.DB.mistake||"bd3RWzyLKZIceBLUp5bWMX");
        top.appendChild(nm);top.appendChild(vv);row.appendChild(top);
        var bar=document.createElement("div");bar.style.cssText="height:8px;background:var(--panel2);border-radius:6px;overflow:hidden";
        var fill=document.createElement("div");fill.style.cssText="height:100%;width:"+Math.max(6,by[k]/max*100)+"%;background:linear-gradient(90deg,#7c8cff,#49d6c4);border-radius:6px";
        bar.appendChild(fill);row.appendChild(bar);sb.appendChild(row);
      });
    }
  }

  // ---- 从题库选题弹窗 ----
  function renderPickList(){
    var box=$("#pickList");if(!box)return;
    var fp=$("#pickPaper").value, fs=$("#pickSubject").value, kw=$("#pickSearch").value.trim();
    var rows=GK.BANK_ROWS.slice();
    if(fp)rows=rows.filter(function(r){return (r["来源试卷"]||"未命名试卷")===fp;});
    if(fs)rows=rows.filter(function(r){return r["科目"]===fs;});
    if(kw)rows=rows.filter(function(r){return ((r["题干"]||"")+(r["选项"]||"")).indexOf(kw)>=0;});
    rows.sort(function(a,b){var na=parseInt(a["题号"],10)||0,nb=parseInt(b["题号"],10)||0;return na-nb;});
    var cnt=$("#pickCount");if(cnt)cnt.textContent="找到 "+rows.length+" 题";
    box.innerHTML="";
    if(!rows.length){var e=document.createElement("div");e.className="empty";e.textContent="没有匹配的题目";box.appendChild(e);return;}
    rows.forEach(function(r){
      var item=document.createElement("div");item.className="mistake-item";
      var hd=document.createElement("div");hd.className="hd";
      var left=document.createElement("div");
      var t=document.createElement("div");t.className="q";
      t.textContent="第"+r["题号"]+"题 · "+r["题型"]+" · "+(r["来源试卷"]||"—");
      left.appendChild(t);
      var st=document.createElement("div");st.className="meta";
      st.textContent=(r["题干"]||"").slice(0,100);left.appendChild(st);hd.appendChild(left);
      var btn=document.createElement("button");btn.className="btn mini";btn.textContent="选用此题";
      btn.onclick=function(){pickQuestion(r);};
      hd.appendChild(btn);item.appendChild(hd);box.appendChild(item);
    });
  }
  function pickQuestion(r){
    var form=$("#formMistake");if(!form)return;
    var titleInput=form.querySelector('[name="题目知识点"]');
    if(titleInput)titleInput.value="第"+r["题号"]+"题 "+(r["题干"]||"").slice(0,120);
    var idInput=$("#mistakeBankId");if(idInput)idInput.value=r._id||"";
    var subjSel=form.querySelector('[data-select="mistake:科目"]');
    if(subjSel&&r["科目"]){var oid=optId("mistake","科目",r["科目"]);if(oid)subjSel.value=oid;}
    var noteInput=form.querySelector('[name="正解复盘"]');
    if(noteInput&&r["选项"]){noteInput.value="【来源】"+(r["来源试卷"]||"")+" 第"+r["题号"]+"题\n【选项】"+r["选项"];}
    closePicker();
    setMsg("#msgMistake","已选题，请补充错因和复盘");
    titleInput&&titleInput.scrollIntoView&&titleInput.scrollIntoView({behavior:"smooth",block:"center"});
  }
  function openPicker(){var p=$("#bankPicker");if(p)p.style.display="block";renderPickList();}
  function closePicker(){var p=$("#bankPicker");if(p)p.style.display="none";}
  function fillPickerSelects(){
    var pp=$("#pickPaper");
    if(pp){pp.innerHTML='<option value="">全部试卷</option>';
      GK.bankPaperList().forEach(function(p){var o=document.createElement("option");o.value=p;o.textContent=p;pp.appendChild(o);});}
    var ps=$("#pickSubject");
    if(ps){ps.innerHTML='<option value="">全部科目</option>';var ss={};GK.BANK_ROWS.forEach(function(r){if(r["科目"])ss[r["科目"]]=1;});
      Object.keys(ss).forEach(function(x){var o=document.createElement("option");o.value=x;o.textContent=x;ps.appendChild(o);});}
  }

  function onData(){renderMistake();}
  function onReady(){
    var fs=$("#filterMistakeSubject");if(fs)fs.onchange=renderMistake;
    var fm=$("#filterMistakeMaster");if(fm)fm.onchange=renderMistake;
    var c=$("#clearMistakeFilter");if(c)c.onclick=function(){$("#filterMistakeSubject").value="";$("#filterMistakeMaster").value="";renderMistake();};
    fillPickerSelects();
    var open=$("#openBankPicker"),close=$("#closeBankPicker");
    if(open)open.onclick=openPicker;
    if(close)close.onclick=closePicker;
    var bp=$("#bankPicker");if(bp)bp.onclick=function(e){if(e.target===bp)closePicker();};
    ["pickPaper","pickSubject"].forEach(function(id){var el=$("#"+id);if(el)el.onchange=renderPickList;});
    var sb=$("#pickSearch");if(sb)sb.oninput=renderPickList;
    var ex=$("#exportMistakes");
    if(ex)ex.onclick=function(){
      var rows=filteredMistakes();
      if(window.GK_EXPORT)window.GK_EXPORT.exportMistakes(rows,optText);
    };
  }
  window.GK_START_APP=function(){GK.boot({page:"mistake",needBank:true,forms:[["formMistake","mistake","msgMistake","加入错题本"]],onReady:onReady,onData:onData});};
})();
