/* 成绩趋势页专属逻辑 */
(function(){
  "use strict";
  var GK=window.GK, $=GK.$, ALL=GK.ALL, COLORS=GK.COLORS, optText=GK.optText, tag=GK.tag, del=GK.del;

  function renderScoreChart(){
    var box=$("#scoreChart"); if(!box)return;
    var rows=ALL.score.filter(function(r){var sc=Number(r["分数"]),f=Number(r["满分"]);return !isNaN(sc)&&f>0;});
    if(!rows.length){box.className="empty";box.textContent="暂无成绩数据，添加成绩后自动生成趋势曲线";$("#scoreLegend").textContent="";return;}
    rows.sort(function(a,b){return String(a["考试日期"]||"").localeCompare(String(b["考试日期"]||""));});
    var subjects=[]; rows.forEach(function(r){var s=optText("score","科目",r["科目"])||"其它";if(subjects.indexOf(s)<0)subjects.push(s);});
    var W=680,H=280,L=42,R=16,T=16,B=52, iw=W-L-R, ih=H-T-B;
    var ns="http://www.w3.org/2000/svg";
    var svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 "+W+" "+H);
    function ln(x1,y1,x2,y2,c,dash){
      var l=document.createElementNS(ns,"line");l.setAttribute("x1",x1);l.setAttribute("y1",y1);l.setAttribute("x2",x2);l.setAttribute("y2",y2);
      l.setAttribute("stroke",c);l.setAttribute("stroke-width","1");if(dash)l.setAttribute("stroke-dasharray",dash);svg.appendChild(l);return l;
    }
    function tx(x,y,s,c,anchor,size){
      var t=document.createElementNS(ns,"text");t.setAttribute("x",x);t.setAttribute("y",y);t.setAttribute("fill",c||"#a9b1d6");
      t.setAttribute("font-size",size||11);if(anchor)t.setAttribute("text-anchor",anchor);t.textContent=s;svg.appendChild(t);return t;
    }
    [0,25,50,75,100].forEach(function(v){
      var y=T+ih-v/100*ih; ln(L,y,W-R,y,"#2c3352",v===0?"":"3 4"); tx(L-8,y+4,v+"%","#727ba6","end");
    });
    var n=rows.length;
    rows.forEach(function(r,i){
      var x=n===1?L+iw/2:L+i/(n-1)*iw;
      var label=String(r["考试名称"]||"").slice(0,6);
      tx(x,H-B+18,label,"#727ba6","middle",10);
      var d=String(r["考试日期"]||"").slice(5);
      if(d)tx(x,H-B+32,d,"#545d88","middle",9);
    });
    var legend=$("#scoreLegend");legend.innerHTML="";
    subjects.forEach(function(sub,si){
      var color=COLORS[si%COLORS.length];
      var pts=[];
      rows.forEach(function(r,i){
        var s=optText("score","科目",r["科目"])||"其它"; if(s!==sub)return;
        var sc=Number(r["分数"]),f=Number(r["满分"]);var rate=sc/f*100;
        var x=n===1?L+iw/2:L+i/(n-1)*iw, y=T+ih-rate/100*ih;
        pts.push([x,y,r]);
      });
      if(!pts.length)return;
      if(pts.length>1){
        var poly=document.createElementNS(ns,"polyline");
        poly.setAttribute("points",pts.map(function(p){return p[0]+","+p[1];}).join(" "));
        poly.setAttribute("fill","none");poly.setAttribute("stroke",color);poly.setAttribute("stroke-width","2.5");
        poly.setAttribute("stroke-linejoin","round");svg.appendChild(poly);
      }
      pts.forEach(function(p){
        var c=document.createElementNS(ns,"circle");c.setAttribute("cx",p[0]);c.setAttribute("cy",p[1]);c.setAttribute("r","4.5");
        c.setAttribute("fill",color);c.setAttribute("stroke","#191d31");c.setAttribute("stroke-width","2");
        var sc=Number(p[2]["分数"]),f=Number(p[2]["满分"]);
        var title=document.createElementNS(ns,"title");title.textContent=p[2]["考试名称"]+" "+sub+"："+sc+"/"+f+"（"+Math.round(sc/f*100)+"%）";
        c.appendChild(title);svg.appendChild(c);
      });
      var lg=document.createElement("span");var dot=document.createElement("i");dot.style.background=color;lg.appendChild(dot);lg.appendChild(document.createTextNode(sub));legend.appendChild(lg);
    });
    box.className="chart-wrap";box.innerHTML="";box.appendChild(svg);
  }

  function renderScoreTable(){
    var body=$("#scoreBody"); var sf=$("#filterScoreSubject").value;
    var rows=ALL.score.slice().sort(function(a,b){return String(b["考试日期"]||"").localeCompare(String(a["考试日期"]||""));});
    if(sf)rows=rows.filter(function(r){return optText("score","科目",r["科目"])===sf;});
    body.innerHTML="";
    if(!rows.length){var tr=document.createElement("tr");var td=document.createElement("td");td.colSpan=7;td.className="empty";td.textContent="暂无成绩记录";tr.appendChild(td);body.appendChild(tr);return;}
    rows.forEach(function(r){
      var tr=document.createElement("tr");
      function cell(t){var td=document.createElement("td");td.textContent=t==null?"":t;td.setAttribute("data-sp-bindable","database");td.setAttribute("data-sp-database-id",GK.db.score||"lC2Vprdy0T3ll1TqYu99Ci");return td;}
      tr.appendChild(cell(r["考试名称"]));
      var c2=cell(optText("score","科目",r["科目"]));c2.appendChild(tag(optText("score","科目",r["科目"]),"b"));c2.firstChild.textContent="";tr.appendChild(c2);
      var sc=Number(r["分数"]),f=Number(r["满分"]);
      tr.appendChild(cell(sc+(f?"/"+f:"")));
      var rate=(!isNaN(sc)&&f)?(Math.round(sc/f*1000)/10+"%"):"—";
      tr.appendChild(cell(rate));
      tr.appendChild(cell(r["班级排名"]!=null?r["班级排名"]:"—"));
      tr.appendChild(cell(r["考试日期"]?String(r["考试日期"]).slice(0,10):"—"));
      var op=document.createElement("td");var d=document.createElement("button");d.className="btn del";d.textContent="删除";
      d.onclick=function(){del("score",r._id);};op.appendChild(d);tr.appendChild(op);
      body.appendChild(tr);
    });
  }

  function onData(){renderScoreChart();renderScoreTable();}
  function onReady(){
    var f=$("#filterScoreSubject");if(f)f.onchange=renderScoreTable;
    var c=$("#clearScoreFilter");if(c)c.onclick=function(){$("#filterScoreSubject").value="";renderScoreTable();};
  }
  window.GK_START_APP=function(){GK.boot({page:"score",forms:[["formScore","score","msgScore","保存成绩"]],onReady:onReady,onData:onData});};
})();
