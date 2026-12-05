/* ============================================================
 * 试卷解析模块（浏览器端）
 *  - 文字版 PDF：pdf.js 提取文字层，按坐标排序还原阅读顺序
 *  - 扫描版 PDF：tesseract.js 中文 OCR（chi_sim）
 *  - 切题逻辑移植自 Python parse.py：题号定位 / 切分 / 乱码过滤 /
 *    选项解析 / 题型分值 / 含图检测
 * 对外暴露 window.GK_PDF = { extract, parseText, parseFile }
 * ============================================================ */
(function(){
  "use strict";

  var PDFJS = window["pdfjs-dist/build/pdf"] || window.pdfjsLib;
  var Tess = window.Tesseract;

  function setPdfWorker(){
    if(PDFJS && PDFJS.GlobalWorkerOptions){
      // 相对当前页面路径；页面在仓库根目录，vendor 也在根目录
      PDFJS.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.js";
    }
  }

  // ---------- 1. 从 PDF 提取文本（文字层优先，缺失时可选 OCR） ----------
  // 返回 {text, pages, usedOCR, ocrPages}
  function extract(file, opts){
    opts = opts || {};
    setPdfWorker();
    if(!PDFJS) return Promise.reject(new Error("PDF 解析组件未加载（pdf.min.js）"));
    var data;
    return file.arrayBuffer().then(function(ab){
      data = new Uint8Array(ab);
      return PDFJS.getDocument({data:data}).promise;
    }).then(function(pdf){
      var total = pdf.numPages;
      var pageTexts = [];
      function readPage(n){
        return pdf.getPage(n).then(function(page){
          return page.getTextContent({normalizeWhitespace:false}).then(function(tc){
            // 按 transform 的 y/x 坐标排序，模拟 PyMuPDF get_text(sort=True)
            var items = (tc.items||[]).filter(function(it){return typeof it.str === "string";});
            items.sort(function(a,b){
              var ay = a.transform && a.transform[5] || 0, by = b.transform && b.transform[5] || 0;
              var ax = a.transform && a.transform[4] || 0, bx = b.transform && b.transform[4] || 0;
              if(Math.abs(ay-by) > 1.5) return by - ay; // y 从大到小（上到下）
              return ax - bx;                            // 同一行从左到右
            });
            var line = "", lines = [], lastY = null;
            items.forEach(function(it){
              var y = it.transform && it.transform[5] || 0;
              if(lastY!==null && Math.abs(y-lastY) > 1.5){ lines.push(line); line=""; }
              line += it.str; lastY = y;
            });
            if(line) lines.push(line);
            return lines.join("\n");
          });
        });
      }
      var chain = Promise.resolve();
      for(var i=1;i<=total;i++){
        (function(n){ chain = chain.then(function(){ return readPage(n).then(function(t){ pageTexts[n-1]=t; }); }); })(i);
      }
      return chain.then(function(){ return {pageTexts:pageTexts, pdf:pdf, total:total}; });
    }).then(function(res){
      var joined = res.pageTexts.join("\n");
      var chineseCount = (joined.match(/[\u4e00-\u9fa5]/g)||[]).length;
      // 文字层几乎没有中文 → 判定为扫描版
      if(opts.forceOCR || chineseCount < 20){
        if(!Tess) return {text:joined, pages:res.total, usedOCR:false, needOCR:true, chineseCount:chineseCount};
        return runOCR(res.pdf, res.total, opts).then(function(ocrText){
          return {text:ocrText, pages:res.total, usedOCR:true, needOCR:false, chineseCount:(ocrText.match(/[\u4e00-\u9fa5]/g)||[]).length};
        });
      }
      return {text:joined, pages:res.total, usedOCR:false, needOCR:false, chineseCount:chineseCount};
    });
  }

  // 扫描件 OCR：把每页渲染成 canvas 交给 tesseract
  function runOCR(pdf, total, opts){
    var worker=null;
    var onProgress = opts.onProgress || function(){};
    onProgress("正在加载中文 OCR 引擎（首次约需下载语言包）…", 0);
    if(!Tess.createWorker) return Promise.reject(new Error("OCR 组件未加载"));
    return Tess.createWorker("chi_sim", 1, {
      workerPath: "vendor/tesseract-worker.min.js",
      corePath: "https://cdn.jsdelivr.net/npm/tesseract.js-core@5",
      langPath: "https://tessdata.projectnaptha.com/4.0.0",
      logger: function(m){
        if(m.status==="recognizing text") onProgress("OCR 识别中 "+(m.progress*100|0)+"%", m.progress);
      }
    }).then(function(w){
      worker=w;
      var texts=[], chain=Promise.resolve();
      for(var i=1;i<=total;i++){
        (function(n){
          chain = chain.then(function(){
            onProgress("正在识别第 "+n+"/"+total+" 页…", n/total*0.5);
            return pdf.getPage(n).then(function(page){
              var vp = page.getViewport({scale:2});
              var canvas = document.createElement("canvas");
              canvas.width = vp.width; canvas.height = vp.height;
              var ctx = canvas.getContext("2d");
              return page.render({canvasContext:ctx, viewport:vp}).promise.then(function(){
                return worker.recognize(canvas);
              }).then(function(r){ texts[n-1] = r.data.text; });
            });
          });
        })(i);
      }
      return chain;
    }).then(function(){
      onProgress("OCR 完成", 1);
      if(worker) return worker.terminate().then(function(){ return texts.join("\n"); });
      return texts.join("\n");
    }).catch(function(e){
      if(worker){ try{ worker.terminate(); }catch(_){} }
      throw e;
    });
  }

  // ---------- 2. 把纯文本切成题目（移植 parse.py） ----------
  var QPAT = /^\s*(\d{1,2})\s*[.．、]\s*(.*)$/;

  function isGarble(s){
    var t=(s||"").trim();
    if(!t) return true;
    if(t.indexOf("广东·高三化学")>=0 || t.indexOf("高三化学")>=0 && t.length<20) return true;
    var symbols="!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~0123456789 \n\t　";
    var letters=0;
    for(var i=0;i<t.length;i++){
      var c=t.charAt(i);
      if(symbols.indexOf(c)<0 && /[\u4e00-\u9fa5]/.test(c)) letters++;
    }
    return letters===0 && t.length<40;
  }

  function locateMarks(lines){
    // 1) 找到「大题起始」标记，忽略卷首的注意事项编号（1.答卷前 / 2.回答… 等）
    var startLine=0;
    var markers=[/选择题\s*[：:]?\s*[、,]?\s*本大题/, /[一二三四]\s*[、.]\s*选择题/, /[一二三四]\s*[、.]\s*非选择题/, /第\s*1\s*[~\-]\s*\d+\s*小题/];
    for(var i=0;i<lines.length;i++){
      for(var k=0;k<markers.length;k++){
        if(markers[k].test(lines[i])){ startLine=i; break; }
      }
      if(startLine) break;
    }

    // 2) 在起始行之后收集题号
    var all=[], seen={};
    for(var j=startLine;j<lines.length;j++){
      var m=QPAT.exec(lines[j]);
      if(m){
        var num=parseInt(m[1],10);
        if(num>=1 && num<=60 && !seen[num]){ seen[num]=1; all.push({line:j, num:num, rest:m[2]}); }
      }
    }
    // 3) 选取「从 1 开始、基本连续递增」的最长序列，避免把零散编号当题目
    var seq=[], expect=1;
    for(var a=0;a<all.length;a++){
      if(all[a].num===expect){ seq.push(all[a]); expect++; }
    }
    if(seq.length<2) seq=all; // 万一没有明显连续序列，退回全部
    return seq;
  }

  function cleanBody(body){
    var out=[];
    body.forEach(function(l,idx){
      var s=(l||"").trim();
      if(idx===0){ var m=QPAT.exec(s); s = m ? m[2] : s; }
      if(isGarble(s)) return;
      out.push(s);
    });
    return out.join("\n").trim();
  }

  function parseOne(num, body, meta){
    var raw=cleanBody(body);
    var score=null;
    var sm=raw.match(/[（(]\s*(\d+)\s*分\s*[）)]/);
    if(sm) score=parseInt(sm[1],10);
    else if(num<=10) score=2;
    else if(num<=16) score=4;

    // 题型：优先看是否有真正的 A/B/C/D 选项行；
    // 若题号靠后且题干以「(X分)」开头（大题），判为非选择题，避免被正文里的字母干扰
    var hasOptionLines = /(?:^|[\n\s])[A-D]\s*[.．、]\s*\S/.test(raw);
    var isBigQuestion = /^[（(]\s*\d+\s*分\s*[）)]/.test(raw);
    var qtype = (hasOptionLines && !isBigQuestion) ? "选择题" : "非选择题";
    var options=[];
    if(qtype==="选择题"){
      // 选项可能同行排列（A. xx  B. xx），用前瞻切分，兼容换行与同行
      var re=/(?:^|[\s\n])([A-D])\s*[.．、]\s*(.*?)(?=(?:[\s\n][A-D]\s*[.．、])|$)/g, m2;
      while((m2=re.exec(raw))!==null){
        var val=m2[2].trim().replace(/\s+/g," ");
        if(val){ options.push(m2[1]+". "+val); }
      }
      // 若同一字母被重复抓到（同行多处），只保留首次
      var seenOpt={},uniq=[];
      options.forEach(function(o){ var L=o.charAt(0); if(!seenOpt[L]){seenOpt[L]=1;uniq.push(o);} });
      options=uniq;
    }
    var stem=raw;
    var firstOpt=raw.search(/[\s\n][A-D]\s*[.．、]/);
    if(firstOpt>=0) stem=raw.slice(0,firstOpt);
    if(qtype==="非选择题") stem=stem.replace(/^[（(]\s*\d+\s*分\s*[）)]\s*/,"");
    stem=stem.replace(/\s+/g," ").trim();
    if(stem.length>600) stem=stem.slice(0,600);

    var hasFig=/如图|图示|图中|下图|上图|所示装置|结构如图|关系如图/.test(raw)?"是":"否";
    return {
      "题号": String(num),
      "来源试卷": meta.paper || "未命名试卷",
      "科目": meta.subject || "化学",
      "题型": qtype,
      "分值": score,
      "题干": stem,
      "选项": options.join("\n"),
      "含图": hasFig,
      "备注": "",
      "上传日期": new Date().toISOString().slice(0,10)
    };
  }

  // 全角数字/字母/句点/波浪号 → 半角（pdf.js 常输出全角），中文标点原样保留
  function toHalfWidth(str){
    return (str||"").replace(/[\uFF10-\uFF19\uFF21-\uFF3A\uFF41-\uFF5A\uFF0E\uFF5E\u3000]/g,function(ch){
      return String.fromCharCode(ch.charCodeAt(0)-0xFEE0);
    });
  }

  function parseText(text, meta){
    var lines=toHalfWidth(text).split(/\r?\n/);
    var marks=locateMarks(lines);
    var questions=[];
    for(var i=0;i<marks.length;i++){
      var start=marks[i].line;
      var end = (i+1<marks.length) ? marks[i+1].line : lines.length;
      var body=lines.slice(start, end);
      questions.push(parseOne(marks[i].num, body, meta||{}));
    }
    return questions;
  }

  // 一键：选文件 → 提取 → 切题
  function parseFile(file, meta, opts){
    return extract(file, opts).then(function(r){
      var qs=parseText(r.text, meta);
      return {questions:qs, meta:r};
    });
  }

  window.GK_PDF = { extract:extract, parseText:parseText, parseFile:parseFile, isGarble:isGarble };
})();
