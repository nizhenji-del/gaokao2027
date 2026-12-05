/* 任务管理页专属逻辑 */
(function(){
  "use strict";
  var GK=window.GK, $=GK.$, ALL=GK.ALL, COLORS=GK.COLORS, optText=GK.optText, tag=GK.tag, del=GK.del, updateField=GK.updateField;

  function renderTask(){
    var body=$("#taskBody"); var st=$("#filterTaskStatus").value;
    var order={"待办":0,"进行中":1,"已完成":2};
    var rows=ALL.task.slice();
    if(st)rows=rows.filter(function(r){return optText("task","状态",r["状态"])===st;});
    rows.sort(function(a,b){return (order[optText("task","状态",a["状态"])]||0)-(order[optText("task","状态",b["状态"])]||0);});
    body.innerHTML="";
    if(!rows.length){var tr=document.createElement("tr");var td=document.createElement("td");td.colSpan=6;td.className="empty";td.textContent="暂无任务，添加一条开始复习吧";tr.appendChild(td);body.appendChild(tr);}
    rows.forEach(function(r){
      var tr=document.createElement("tr");
      function cell(){var td=document.createElement("td");td.setAttribute("data-sp-bindable","database");td.setAttribute("data-sp-database-id",window.DB&&window.DB.task||"VVod4mLw8rYVsQfistbXKW");return td;}
      var status=optText("task","状态",r["状态"]);
      var c0=cell();c0.textContent=r["任务名称"]||"";if(status==="已完成")c0.style.textDecoration="line-through";c0.style.color=status==="已完成"?"#727ba6":"";tr.appendChild(c0);
      var c1=cell();c1.appendChild(tag(optText("task","科目",r["科目"]),"b"));tr.appendChild(c1);
      var pri=optText("task","优先级",r["优先级"]);
      var c2=cell();c2.appendChild(tag(pri,pri==="高"?"r":(pri==="中"?"w":"g")));tr.appendChild(c2);
      var c3=cell();var b=document.createElement("button");b.className="btn mini "+(status==="已完成"?"ghost":"");
      b.textContent=status==="已完成"?"✓ 已完成":status; b.onclick=function(){
        var next=status==="待办"?"进行中":(status==="进行中"?"已完成":"待办");
        updateField("task",r,"状态",next);
      };c3.appendChild(b);tr.appendChild(c3);
      var c4=cell();c4.textContent=r["截止日期"]?String(r["截止日期"]).slice(0,10):"—";tr.appendChild(c4);
      var op=document.createElement("td");var d=document.createElement("button");d.className="btn del";d.textContent="删除";
      d.onclick=function(){del("task",r._id);};op.appendChild(d);tr.appendChild(op);
      body.appendChild(tr);
    });
    var box=$("#taskStats");box.innerHTML="";
    var cnt={"待办":0,"进行中":0,"已完成":0};
    ALL.task.forEach(function(r){var s=optText("task","状态",r["状态"]);if(cnt[s]!=null)cnt[s]++;});
    var total=ALL.task.length, done=cnt["已完成"];
    var pct=total?Math.round(done/total*100):0;
    [["待办",cnt["待办"],"w"],["进行中",cnt["进行中"],"b"],["已完成",cnt["已完成"],"g"]].forEach(function(x){
      var line=document.createElement("div");line.style.cssText="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line)";
      var l=document.createElement("span");l.appendChild(tag(x[0],x[2]));var v=document.createElement("b");v.textContent=x[1]+" 项";
      v.setAttribute("data-sp-bindable","database");v.setAttribute("data-sp-database-id",window.DB&&window.DB.task||"VVod4mLw8rYVsQfistbXKW");
      line.appendChild(l);line.appendChild(v);box.appendChild(line);
    });
    var p=document.createElement("div");p.style.cssText="margin-top:14px;color:var(--sub);font-size:13px";
    p.textContent="完成进度："+pct+"%（"+done+"/"+total+"）";
    p.setAttribute("data-sp-bindable","database");p.setAttribute("data-sp-database-id",window.DB&&window.DB.task||"VVod4mLw8rYVsQfistbXKW");box.appendChild(p);
  }

  function onData(){renderTask();}
  function onReady(){
    var f=$("#filterTaskStatus");if(f)f.onchange=renderTask;
    var c=$("#clearTaskFilter");if(c)c.onclick=function(){$("#filterTaskStatus").value="";renderTask();};
  }
  window.GK_START_APP=function(){GK.boot({page:"task",forms:[["formTask","task","msgTask","添加任务"]],onReady:onReady,onData:onData});};
})();
