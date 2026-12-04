/* ============================================================
 * Supabase 数据适配器（支持登录认证 + 数据隔离）
 * 通过 Supabase 官方 JS SDK 管理会话（token 自动刷新），
 * 数据读写用原生 fetch 直连 REST API。
 * 对外暴露 window.__SMART_PAGE__.database，接口与原 SDK 一致。
 * ============================================================ */
(function(){
  "use strict";
  var CFG = window.GK_CONFIG || {};
  var URL = (CFG.SUPABASE_URL || "").replace(/\/$/, "");
  var KEY = CFG.SUPABASE_ANON_KEY || "";
  var TABLES = CFG.TABLES || {score:"scores",task:"tasks",mistake:"mistakes",bank:"questions"};
  var DEBUG = !!CFG.DEBUG;

  var SUBJECTS = ["语文","数学","英语","物理","化学","生物","政治","历史","地理"];
  var SCHEMAS = {
    score: { properties: [
      {name:"考试名称",type:"text"},
      {name:"科目",type:"select",config:{options: SUBJECTS.map(function(t){return {id:t,text:t};})}},
      {name:"分数",type:"number"}, {name:"满分",type:"number"},
      {name:"班级排名",type:"number"}, {name:"考试日期",type:"date"}, {name:"备注",type:"text"}
    ]},
    task: { properties: [
      {name:"任务名称",type:"text"},
      {name:"科目",type:"select",config:{options: SUBJECTS.concat(["综合"]).map(function(t){return {id:t,text:t};})}},
      {name:"优先级",type:"select",config:{options:["高","中","低"].map(function(t){return {id:t,text:t};})}},
      {name:"状态",type:"select",config:{options:["待办","进行中","已完成"].map(function(t){return {id:t,text:t};})}},
      {name:"截止日期",type:"date"}, {name:"备注",type:"text"}
    ]},
    mistake: { properties: [
      {name:"题目知识点",type:"text"},
      {name:"科目",type:"select",config:{options: SUBJECTS.map(function(t){return {id:t,text:t};})}},
      {name:"错因",type:"select",config:{options:["概念不清","计算失误","审题偏差","知识遗忘","方法不会","粗心大意"].map(function(t){return {id:t,text:t};})}},
      {name:"掌握程度",type:"select",config:{options:["未掌握","巩固中","已掌握"].map(function(t){return {id:t,text:t};})}},
      {name:"记录日期",type:"date"}, {name:"题目链接",type:"url"},
      {name:"正解复盘",type:"text"}, {name:"来源题目ID",type:"text"}
    ]}
  };

  // 私密表（写入需注入 user_id）
  var PRIVATE_KEYS = {score:true, task:true, mistake:true};

  // 当前会话：由 app.js 登录后注入
  var session = { accessToken:null, userId:null };
  function setSession(s){ session.accessToken = s && s.access_token || null; session.userId = s && s.user && s.user.id || null; }
  function isLogged(){ return !!session.accessToken; }

  function log(){ if(DEBUG && window.console) console.log.apply(console, ["[GK-DB]"].concat([].slice.call(arguments))); }
  function notConfigured(){ return !URL || URL.indexOf("YOUR_PROJECT")>=0 || !KEY || KEY.indexOf("YOUR_ANON")>=0; }

  function keyToK(databaseId){
    var idMap = {"lC2Vprdy0T3ll1TqYu99Ci":"score","VVod4mLw8rYVsQfistbXKW":"task","bd3RWzyLKZIceBLUp5bWMX":"mistake","RHuE0GpZ6lBHb5AnTtNYFo":"bank"};
    return idMap[databaseId] || databaseId;
  }
  function tableOf(databaseId){ var k=keyToK(databaseId); return TABLES[k] || k; }

  function authHeaders(){
    var h = {"apikey":KEY, "Authorization":"Bearer " + (session.accessToken || KEY), "Content-Type":"application/json"};
    return h;
  }
  function request(path, opts){
    opts = opts || {};
    var headers = authHeaders();
    if(opts.prefer) headers["Prefer"] = opts.prefer;
    var init = { method: opts.method||"GET", headers: headers };
    if(opts.body!=null) init.body = JSON.stringify(opts.body);
    return fetch(URL + "/rest/v1/" + path, init).then(function(resp){
      if(!resp.ok){
        return resp.text().then(function(txt){
          if(resp.status===401 && typeof window.GK_AUTH_EXPIRED==="function") window.GK_AUTH_EXPIRED();
          throw new Error("Supabase " + resp.status + ": " + txt);
        });
      }
      if(resp.status===204 || opts.method==="DELETE") return null;
      return resp.text().then(function(s){ return s ? JSON.parse(s) : null; });
    });
  }

  function flatten(props, addUserId){
    var out = {};
    Object.keys(props||{}).forEach(function(name){
      var cell = props[name];
      if(cell==null){ out[name]=null; return; }
      if(Object.prototype.hasOwnProperty.call(cell,"text") && typeof cell.text==="string" && !cell.link){ out[name]=cell.text; }
      else if(Object.prototype.hasOwnProperty.call(cell,"select")){ out[name]=cell.select; }
      else if(Object.prototype.hasOwnProperty.call(cell,"number")){ out[name]=cell.number; }
      else if(Object.prototype.hasOwnProperty.call(cell,"date")){ out[name]=cell.date; }
      else if(Object.prototype.hasOwnProperty.call(cell,"url")){ out[name]= (cell.url && cell.url.link) || ""; }
      else { out[name]=cell; }
    });
    if(addUserId && session.userId) out.user_id = session.userId;
    return out;
  }

  function rowToRecord(row){
    var r = {_id: row.id};
    Object.keys(row).forEach(function(k){ if(k!=="id" && k!=="user_id") r[k]=row[k]; });
    return r;
  }

  var db = {
    getSchema: function(args){
      var k = keyToK(args.databaseId);
      return Promise.resolve(SCHEMAS[k]||{properties:[]});
    },
    query: function(args){
      var k = keyToK(args.databaseId), table = tableOf(args.databaseId);
      if(notConfigured() || !isLogged()){
        return Promise.resolve({results:[],hasMore:false,nextCursor:null});
      }
      log("query", table);
      return request(table + "?select=*&order=created_at.asc").then(function(rows){
        return {results:(rows||[]).map(rowToRecord), hasMore:false, nextCursor:null};
      });
    },
    addRecord: function(args){
      var k = keyToK(args.databaseId), table = tableOf(args.databaseId);
      if(notConfigured() || !isLogged()) return Promise.reject(new Error("未登录或未配置数据库"));
      var payload = flatten(args.properties, !!PRIVATE_KEYS[k]);
      log("add", table, payload);
      return request(table, {method:"POST", body:payload, prefer:"return=minimal"});
    },
    updateRecord: function(args){
      var k = keyToK(args.databaseId), table = tableOf(args.databaseId);
      if(notConfigured() || !isLogged()) return Promise.reject(new Error("未登录或未配置数据库"));
      var payload = flatten(args.properties, false);
      delete payload.user_id;
      log("update", table, args.recordId, payload);
      return request(table + "?id=eq." + encodeURIComponent(args.recordId),
                     {method:"PATCH", body:payload, prefer:"return=minimal"});
    },
    deleteRecord: function(args){
      var table = tableOf(args.databaseId);
      if(notConfigured() || !isLogged()) return Promise.reject(new Error("未登录或未配置数据库"));
      log("delete", table, args.recordId);
      return request(table + "?id=eq." + encodeURIComponent(args.recordId), {method:"DELETE"});
    }
  };

  window.__SMART_PAGE__ = { database: db };
  window.DB = {score:TABLES.score, task:TABLES.task, mistake:TABLES.mistake};
  // 暴露会话管理给 app.js
  window.GK_DB_AUTH = { setSession:setSession, isLogged:isLogged };
})();
