/* ============================================================
 * 错题本导出 Word（.docx）
 * 依赖本地 vendor/docx.umd.js（暴露 window.docx）
 * 对外暴露 window.GK_EXPORT.exportMistakes(rows, optText)
 * ============================================================ */
(function(){
  "use strict";

  function txt(s){return String(s==null?"":s);}

  function exportMistakes(rows, optText){
    var docx=window.docx;
    if(!docx){ window.alert("Word 导出组件未加载，请刷新页面重试"); return; }
    if(!rows.length){ window.alert("当前没有可导出的错题"); return; }

    var D=docx, children=[];
    // 标题
    children.push(new D.Paragraph({
      children:[new D.TextRun({text:"高三错题本",bold:true,size:36,font:"Microsoft YaHei"})],
      alignment:D.AlignmentType.CENTER, spacing:{after:120}
    }));
    // 生成信息
    var now=new Date();
    var stamp=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");
    children.push(new D.Paragraph({
      children:[new D.TextRun({text:"导出日期："+stamp+"　共 "+rows.length+" 道错题",size:20,color:"666666",font:"Microsoft YaHei"})],
      alignment:D.AlignmentType.CENTER, spacing:{after:240}
    }));

    // 表格：每题一行
    var headerRow=new D.TableRow({
      tableHeader:true,
      children:[
        th("序号"), th("题目 / 知识点"), th("科目"), th("错因"), th("掌握程度"), th("记录日期"), th("正解 / 复盘")
      ]
    });
    var dataRows=[headerRow];
    rows.forEach(function(r,i){
      var link=r["题目链接"]&&r["题目链接"].link;
      var q=txt(r["题目知识点"]);
      var cellQ=q+(link?("\n来源："+link):"");
      dataRows.push(new D.TableRow({children:[
        td(String(i+1)), td(cellQ), td(txt(optText("mistake","科目",r["科目"])||r["科目"])),
        td(txt(optText("mistake","错因",r["错因"])||r["错因"])),
        td(txt(optText("mistake","掌握程度",r["掌握程度"])||r["掌握程度"])),
        td(txt(r["记录日期"]).slice(0,10)), td(txt(r["正解复盘"]))
      ]}));
    });

    children.push(new D.Table({
      style:"TableGrid", width:{size:100,unit:"pct"}, rows:dataRows
    }));

    var doc=new D.Document({
      sections:[{properties:{page:{margin:{top:720,bottom:720,left:720,right:720}}}, children:children}],
      creator:"高三冲刺学习看板"
    });

    D.Packer.toBlob(doc).then(function(blob){
      var url=URL.createObjectURL(blob);
      var a=document.createElement("a");
      a.href=url;
      a.download="错题本_"+stamp+".docx";
      document.body.appendChild(a);a.click();document.body.removeChild(a);
      setTimeout(function(){URL.revokeObjectURL(url);},1000);
    }).catch(function(e){
      console.error("[export] docx",e);
      window.alert("导出失败："+(e&&e.message||e));
    });
  }

  function td(s){
    return new docx.TableCell({children:[new docx.Paragraph({
      children:[new docx.TextRun({text:txt(s),size:18,font:"Microsoft YaHei"})]
    })]});
  }
  function th(s){
    return new docx.TableCell({
      shading:{fill:"EEF0FF"},
      children:[new docx.Paragraph({children:[new docx.TextRun({text:s,bold:true,size:18,font:"Microsoft YaHei"})]})]
    });
  }

  window.GK_EXPORT={exportMistakes:exportMistakes};
})();
