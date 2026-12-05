/* 答案解析页专属逻辑 */
(function(){
  "use strict";
  var GK=window.GK, $=GK.$, BANK_ID=GK.BANK_ID;
  var ANSWER_VISIBLE=true;

  function renderAnswerStats(){
    var box=$("#answerStats");if(!box)return;
    var rows=GK.BANK_ROWS;
    var total=rows.length;
    var done=rows.filter(function(r){return r["答案"];}).length;
    var papers={};rows.forEach(function(r){papers[r["来源试卷"]||"未命名试卷"]=1;});
    var parts=[];
    Object.keys(papers).forEach(function(p){
      var all=rows.filter(function(r){return (r["来源试卷"]||"未命名试卷")===p;});
      var d=all.filter(function(r){return r["答案"];}).length;
      parts.push(p+" "+d+"/"+all.length);
    });
    box.textContent="答案录入进度："+done+"/"+total+" 题 ｜ "+parts.join("；");
    box.setAttribute("data-sp-bindable","database");box.setAttribute("data-sp-database-id",BANK_ID);
  }
  function fillAnsPaperSelect(){
    var sel=$("#ansPaper");if(!sel)return;
    sel.innerHTML='<option value="">全部试卷</option>';
    GK.bankPaperList().forEach(function(p){var o=document.createElement("option");o.value=p;o.textContent=p;sel.appendChild(o);});
  }
  function renderAnswer(){
    var box=$("#answerBody");if(!box)return;
    var fp=$("#ansPaper").value, fs=$("#ansStatus").value, kw=$("#ansSearch").value.trim();
    var rows=GK.BANK_ROWS.slice();
    if(fp)rows=rows.filter(function(r){return (r["来源试卷"]||"未命名试卷")===fp;});
    if(fs==="done")rows=rows.filter(function(r){return !!r["答案"];});
    if(fs==="todo")rows=rows.filter(function(r){return !r["答案"];});
    if(kw)rows=rows.filter(function(r){return ((r["题干"]||"")+(r["答案"]||"")).indexOf(kw)>=0;});
    rows.sort(function(a,b){
      var pa=(a["来源试卷"]||""),pb=(b["来源试卷"]||"");
      if(pa!==pb)return pa<pb?-1:1;
      var na=parseInt(a["题号"],10)||0,nb=parseInt(b["题号"],10)||0;return na-nb;
    });
    var cnt=$("#ansCount");if(cnt)cnt.textContent="共 "+rows.length+" 题";
    box.innerHTML="";
    if(!rows.length){var e=document.createElement("div");e.className="empty";e.textContent="没有匹配的题目";box.appendChild(e);return;}
    var lastPaper=null;
    rows.forEach(function(r){
      var paper=r["来源试卷"]||"未命名试卷";
      if(paper!==lastPaper){
        var ph=document.createElement("div");ph.className="q";
        ph.textContent="📄 "+paper;
        ph.style.cssText="margin:18px 0 8px;padding:8px 12px;background:#232a44;border-radius:8px;font-size:15px;color:#aab4ff";
        box.appendChild(ph);lastPaper=paper;
      }
      var item=document.createElement("div");item.className="mistake-item";
      var hd=document.createElement("div");hd.className="hd";
      var left=document.createElement("div");
      var t=document.createElement("div");t.className="q";
      t.textContent="第"+r["题号"]+"题 · "+r["题型"];
      t.setAttribute("data-sp-bindable","database");t.setAttribute("data-sp-database-id",BANK_ID);
      left.appendChild(t);
      if(!r["答案"]){var todo=document.createElement("span");todo.className="tag w";todo.textContent="待录入";todo.style.marginLeft="8px";left.appendChild(todo);}
      var st=document.createElement("div");st.className="meta";st.textContent=(r["题干"]||"").slice(0,110);
      st.setAttribute("data-sp-bindable","database");st.setAttribute("data-sp-database-id",BANK_ID);left.appendChild(st);
      hd.appendChild(left);item.appendChild(hd);
      if(r["答案"]){var a=document.createElement("div");a.className="ans";
        a.textContent=ANSWER_VISIBLE?("✓ 答案："+r["答案"]):"✓ 答案：（已隐藏，点上方按钮显示）";
        a.style.color="#4ade80";a.setAttribute("data-sp-bindable","database");a.setAttribute("data-sp-database-id",BANK_ID);item.appendChild(a);}
      if(r["解析"]&&ANSWER_VISIBLE){var ex=document.createElement("div");ex.className="ans";ex.textContent="解析："+r["解析"];
        ex.style.color="#9aa3c0";ex.setAttribute("data-sp-bindable","database");ex.setAttribute("data-sp-database-id",BANK_ID);item.appendChild(ex);}
      box.appendChild(item);
    });
  }

  function onData(){fillAnsPaperSelect();renderAnswerStats();renderAnswer();}
  function onReady(){
    ["ansPaper","ansStatus"].forEach(function(id){var el=$("#"+id);if(el)el.onchange=renderAnswer;});
    var sb=$("#ansSearch");if(sb)sb.oninput=renderAnswer;
    var tg=$("#ansToggle");
    if(tg)tg.onclick=function(){ANSWER_VISIBLE=!ANSWER_VISIBLE;tg.textContent=ANSWER_VISIBLE?"👁 隐藏答案":"👁 显示答案";renderAnswer();};
  }
  window.GK_START_APP=function(){GK.boot({page:"answer",needBank:true,onReady:onReady,onData:onData});};
})();
