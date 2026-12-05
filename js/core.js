/* ============================================================
 * 公共核心层：所有页面共享的数据访问、工具函数、启动流程
 * 对外暴露 window.GK，页面脚本通过 GK.boot({...}) 启动
 * ============================================================ */
(function(){
  "use strict";
  var smart = window.__SMART_PAGE__;
  var db = smart && smart.database;

  var SUBJECTS = ["语文","数学","英语","物理","化学","生物","政治","历史","地理"];
  var COLORS = ["#7c8cff","#49d6c4","#ffc25c","#ff6b81","#5ad1ff","#b98cff","#4fd39a","#ff9f5a","#ff6bd6"];
  var ALL = {score:[], task:[], mistake:[]};
  var OPT = {score:{}, task:{}, mistake:{}};
  var BANK_ROWS = [];
  var BANK_ID = "RHuE0GpZ6lBHb5AnTtNYFo";

  // ---- DB 封装（硬编码 databaseId，兼容原 SDK 接口）----
  function dbGetSchema(k){
    if(k==="score") return db.getSchema({databaseId:"lC2Vprdy0T3ll1TqYu99Ci"});
    if(k==="task") return db.getSchema({databaseId:"VVod4mLw8rYVsQfistbXKW"});
    return db.getSchema({databaseId:"bd3RWzyLKZIceBLUp5bWMX"});
  }
  function dbQuery(k,cursor){
    if(k==="score") return db.query({databaseId:"lC2Vprdy0T3ll1TqYu99Ci",pageSize:200,startCursor:cursor});
    if(k==="task") return db.query({databaseId:"VVod4mLw8rYVsQfistbXKW",pageSize:200,startCursor:cursor});
    return db.query({databaseId:"bd3RWzyLKZIceBLUp5bWMX",pageSize:200,startCursor:cursor});
  }
  function dbAdd(k,props){
    if(k==="score") return db.addRecord({databaseId:"lC2Vprdy0T3ll1TqYu99Ci",properties:props});
    if(k==="task") return db.addRecord({databaseId:"VVod4mLw8rYVsQfistbXKW",properties:props});
    return db.addRecord({databaseId:"bd3RWzyLKZIceBLUp5bWMX",properties:props});
  }
  function dbUpdate(k,rowId,props){
    if(k==="score") return db.updateRecord({databaseId:"lC2Vprdy0T3ll1TqYu99Ci",recordId:rowId,properties:props});
    if(k==="task") return db.updateRecord({databaseId:"VVod4mLw8rYVsQfistbXKW",recordId:rowId,properties:props});
    return db.updateRecord({databaseId:"bd3RWzyLKZIceBLUp5bWMX",recordId:rowId,properties:props});
  }
  function dbDelete(k,rowId){
    if(k==="score") return db.deleteRecord({databaseId:"lC2Vprdy0T3ll1TqYu99Ci",recordId:rowId});
    if(k==="task") return db.deleteRecord({databaseId:"VVod4mLw8rYVsQfistbXKW",recordId:rowId});
    return db.deleteRecord({databaseId:"bd3RWzyLKZIceBLUp5bWMX",recordId:rowId});
  }
  function dbFetchBank(cursor){
    return db.query({databaseId:BANK_ID,pageSize:200,startCursor:cursor});
  }

  // ---- 工具 ----
  function $(s,root){return (root||document).querySelector(s);}
  function $all(s,root){return Array.prototype.slice.call((root||document).querySelectorAll(s));}
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c];});}
  function optText(k,f,v){
    var arr=(OPT[k]&&OPT[k][f])||[];
    if(v==null)return "";
    for(var i=0;i<arr.length;i++){ if(arr[i].id===v||arr[i].text===v) return arr[i].text; }
    return typeof v==="string"?v:"";
  }
  function optId(k,f,textOrId){
    var arr=(OPT[k]&&OPT[k][f])||[];
    for(var i=0;i<arr.length;i++){ if(arr[i].id===textOrId||arr[i].text===textOrId) return arr[i].id; }
    return null;
  }
  function gmsg(t){var e=$("#globalMsg");if(e){e.textContent=t||"";e.className=t&&t.indexOf("失败")>=0?"msg err":"msg";}}
  function setMsg(id,t,err){var e=$(id);if(e){e.textContent=t||"";e.className=err?"msg err":"msg";}}
  function tag(text,color){var s=document.createElement("span");s.className="tag "+(color||"");s.textContent=text;return s;}
  function setText(id,v,dbid){
    var e=document.getElementById(id);if(!e)return;
    e.textContent=v;
    e.setAttribute("data-sp-bindable","database");e.setAttribute("data-sp-database-id",dbid);
  }

  // ---- schema / 数据拉取 ----
  function loadSchema(k){
    return dbGetSchema(k).then(function(s){
      var props=s.properties||[];
      props.forEach(function(f){
        if(f.type==="select"&&f.config&&f.config.options){OPT[k][f.name]=f.config.options;}
      });
    }).catch(function(e){console.error("[db] schema",k,e);});
  }
  function fetchAll(k){
    return new Promise(function(resolve){
      var acc=[], guard=0;
      function step(cursor){
        if(guard>100){resolve(acc);return;}
        dbQuery(k,cursor)
          .then(function(r){
            acc=acc.concat(r.results||[]);
            var next=r.nextCursor;
            if(r.hasMore&&next&&next!==cursor&&(r.results||[]).length){step(next);}
            else{resolve(acc);}
          })
          .catch(function(e){console.error("[db] query",k,e);gmsg("数据读取失败，请稍后重试");resolve(acc);});
        guard++;
      }
      step();
    });
  }
  function fetchBankAll(){
    return new Promise(function(resolve){
      var acc=[],guard=0;
      function step(cursor){
        if(guard>100){resolve(acc);return;}
        dbFetchBank(cursor).then(function(r){
          acc=acc.concat(r.results||[]);
          var nx=r.nextCursor;
          if(r.hasMore&&nx&&nx!==cursor&&(r.results||[]).length){step(nx);}
          else{resolve(acc);}
        }).catch(function(e){console.error("[db] bank query",e);resolve(acc);});
        guard++;
      }
      step();
    });
  }
  function dedupeBank(rows){
    var seen={},out=[];
    rows.forEach(function(r){
      var key=(r["来源试卷"]||"未命名试卷")+"\u0001"+String(r["题号"]||"");
      if(seen[key]) return;
      seen[key]=1;out.push(r);
    });
    return out;
  }
  function bankPaperList(){
    var seen={},list=[];
    BANK_ROWS.forEach(function(r){var p=r["来源试卷"]||"未命名试卷";if(!seen[p]){seen[p]=1;list.push(p);}});
    return list;
  }

  // ---- 表单通用 ----
  function fillSelects(){
    $all("[data-select]").forEach(function(sel){
      var p=sel.getAttribute("data-select").split(":");
      var k=p[0], f=p[1];
      var arr=(OPT[k]&&OPT[k][f])||[];
      var keep=sel.value;
      sel.innerHTML="";
      var o0=document.createElement("option");o0.value="";o0.textContent="请选择";sel.appendChild(o0);
      arr.forEach(function(op){
        var o=document.createElement("option");o.value=op.id;o.textContent=op.text;sel.appendChild(o);
      });
      if(keep) sel.value=keep;
    });
    fillFilter($("#filterScoreSubject"), SUBJECTS);
    fillFilter($("#filterTaskStatus"), ["待办","进行中","已完成"]);
    fillFilter($("#filterMistakeSubject"), SUBJECTS);
    fillFilter($("#filterMistakeMaster"), ["未掌握","巩固中","已掌握"]);
  }
  function fillFilter(sel,texts){
    if(!sel)return; var keep=sel.value; sel.innerHTML="";
    var o0=document.createElement("option");o0.value="";o0.textContent=sel.id.indexOf("Subject")>=0?"全部科目":(sel.id.indexOf("Master")>=0?"全部掌握程度":"全部状态");sel.appendChild(o0);
    texts.forEach(function(t){var o=document.createElement("option");o.value=t;o.textContent=t;sel.appendChild(o);});
    if(keep)sel.value=keep;
  }
  function draftSave(form,k){
    var d={}; $all("[name]",form).forEach(function(el){d[el.name]=el.value;});
    try{localStorage.setItem("gk_draft_"+k,JSON.stringify(d));}catch(e){}
  }
  function draftRestore(form,k){
    var d=null; try{d=JSON.parse(localStorage.getItem("gk_draft_"+k)||"null");}catch(e){}
    if(!d)return;
    $all("[name]",form).forEach(function(el){if(d[el.name]!=null)el.value=d[el.name];});
  }
  function draftClear(k){ try{localStorage.removeItem("gk_draft_"+k);}catch(e){} }
  var debounce=null;
  function bindDraft(form,k){
    $all("input,select,textarea",form).forEach(function(el){
      el.addEventListener("input",function(){clearTimeout(debounce);debounce=setTimeout(function(){draftSave(form,k);},300);});
      el.addEventListener("change",function(){clearTimeout(debounce);debounce=setTimeout(function(){draftSave(form,k);},300);});
    });
  }
  function collect(form,k){
    var props={}, missing=false;
    $all("[name]",form).forEach(function(el){
      var name=el.name, v=el.value;
      if(el.hasAttribute("required")&&String(v).trim()==="") missing=true;
      if(v===""||v==null) return;
      var sel=$('[data-select="'+k+":"+name+'"]',form);
      if(sel){ props[name]={select:optId(k,name,v)||v}; return; }
      if(el.type==="number"){ props[name]={number:parseFloat(v)}; return; }
      if(el.type==="date"){ props[name]={date:v}; return; }
      if(name==="题目链接"){ props[name]={url:{text:v,link:v}}; return; }
      props[name]={text:v};
    });
    return missing?null:props;
  }
  function submitForm(form,k,msgId,label){
    form.addEventListener("submit",function(e){
      e.preventDefault();
      var btn=$('[type="submit"]',form);
      var props=collect(form,k);
      if(!props){setMsg(msgId,"请填写完整必填项",true);return;}
      if(btn)btn.disabled=true;
      setMsg(msgId,"保存中…");
      dbAdd(k,props)
        .then(function(){setMsg(msgId,"已保存 ✓");form.reset();draftClear(k);refresh();})
        .catch(function(err){console.error("[db] add",k,err);setMsg(msgId,"保存失败，请重试",true);})
        .then(function(){if(btn)btn.disabled=false;});
    });
  }
  function updateField(k,row,field,value){
    var props={}; props[field]=(findSelectField(k,field)?{select:optId(k,field,value)||value}:{text:value});
    dbUpdate(k,row._id,props).then(function(){refresh();})
      .catch(function(err){console.error("[db] update",err);gmsg("更新失败，请重试");});
  }
  function findSelectField(k,field){return !!(OPT[k]&&OPT[k][field]);}
  function del(k,id){
    if(!window.confirm("确定删除这条记录吗？"))return;
    dbDelete(k,id).then(function(){refresh();})
      .catch(function(err){console.error("[db] delete",err);gmsg("删除失败，请重试");});
  }

  // ---- KPI ----
  function renderKPI(){
    var exams=ALL.score.length, avg="—";
    if(exams){
      var sum=0,n=0;
      ALL.score.forEach(function(r){
        var sc=Number(r["分数"]), full=Number(r["满分"]);
        if(!isNaN(sc)&&full>0){sum+=sc/full*100;n++;}
      });
      if(n)avg=Math.round(sum/n*10)/10;
    }
    setText("kpiExam",exams,"lC2Vprdy0T3ll1TqYu99Ci");
    setText("kpiAvg",avg,"lC2Vprdy0T3ll1TqYu99Ci");
    var pending=ALL.task.filter(function(r){return optText("task","状态",r["状态"])!=="已完成";}).length;
    setText("kpiTask",pending,"VVod4mLw8rYVsQfistbXKW");
    var wrong=ALL.mistake.filter(function(r){return optText("mistake","掌握程度",r["掌握程度"])!=="已掌握";}).length;
    setText("kpiWrong",wrong,"bd3RWzyLKZIceBLUp5bWMX");
    var days={};
    ALL.score.concat(ALL.task).concat(ALL.mistake).forEach(function(r){
      var d=r["考试日期"]||r["截止日期"]||r["记录日期"];
      if(d)days[String(d).slice(0,10)]=1;
    });
    setText("streakDays",Object.keys(days).length,"lC2Vprdy0T3ll1TqYu99Ci");
  }

  function refresh(){
    gmsg("加载中…");
    Promise.all([fetchAll("score"),fetchAll("task"),fetchAll("mistake")])
      .then(function(res){
        ALL.score=res[0];ALL.task=res[1];ALL.mistake=res[2];
        renderKPI();
        if(typeof GK._onData==="function") GK._onData();
        gmsg("");
      })
      .catch(function(e){console.error(e);gmsg("加载失败，请刷新重试");});
  }

  // ---- 导航高亮 ----
  function highlightNav(page){
    $all(".tab").forEach(function(a){
      if(a.getAttribute("data-page")===page) a.classList.add("active");
      else a.classList.remove("active");
    });
  }

  // ---- 启动框架 ----
  function boot(config){
    config=config||{};
    if(config.page) highlightNav(config.page);
    GK._onData = config.onData || function(){};
    if(!db){
      gmsg("当前环境未加载数据服务，页面以只读预览模式展示");
      return;
    }
    var tasks=[loadSchema("score"),loadSchema("task"),loadSchema("mistake")];
    if(config.needBank){
      tasks.push(fetchBankAll().then(function(rows){BANK_ROWS=dedupeBank(rows);}));
    }
    Promise.all(tasks).then(function(){
      fillSelects();
      (config.forms||[]).forEach(function(f){
        var form=document.getElementById(f[0]);
        if(!form)return;
        draftRestore(form,f[1]);bindDraft(form,f[1]);submitForm(form,f[1],"#"+f[2],f[3]);
      });
      if(config.onReady) config.onReady();
      return refresh();
    }).catch(function(e){console.error(e);gmsg("初始化失败，请刷新重试");});
  }

  var GK = window.GK = {
    db:db, SUBJECTS:SUBJECTS, COLORS:COLORS,
    ALL:ALL, OPT:OPT, BANK_ID:BANK_ID,
    get BANK_ROWS(){return BANK_ROWS;}, set BANK_ROWS(v){BANK_ROWS=v;},
    $:$, $all:$all, esc:esc, optText:optText, optId:optId, gmsg:gmsg, setMsg:setMsg, tag:tag, setText:setText,
    dbGetSchema:dbGetSchema, dbQuery:dbQuery, dbAdd:dbAdd, dbUpdate:dbUpdate, dbDelete:dbDelete, dbFetchBank:dbFetchBank,
    loadSchema:loadSchema, fetchAll:fetchAll, fetchBankAll:fetchBankAll, dedupeBank:dedupeBank, bankPaperList:bankPaperList,
    fillSelects:fillSelects, fillFilter:fillFilter, draftRestore:draftRestore, bindDraft:bindDraft, draftClear:draftClear,
    collect:collect, submitForm:submitForm, updateField:updateField, del:del,
    renderKPI:renderKPI, refresh:refresh, boot:boot, highlightNav:highlightNav
  };
})();
