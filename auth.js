/* ============================================================
 * 认证模块：注册 / 登录 / 登出 / 会话管理
 * 依赖 Supabase 官方 JS SDK（supabase.min.js）与 config.js
 * 登录成功后把会话注入适配器，再启动看板主程序
 * ============================================================ */
(function(){
  "use strict";
  var CFG = window.GK_CONFIG || {};
  var URL = (CFG.SUPABASE_URL||"").replace(/\/$/, "");
  var KEY = CFG.SUPABASE_ANON_KEY||"";
  var notConfigured = !URL || URL.indexOf("YOUR_PROJECT")>=0 || !KEY || KEY.indexOf("YOUR_ANON")>=0;

  var supabase = null;
  if(!notConfigured && window.supabase && window.supabase.createClient){
    supabase = window.supabase.createClient(URL, KEY, {
      auth: { persistSession:true, autoRefreshToken:true, detectSessionInUrl:true }
    });
  }

  var $ = function(s){ return document.querySelector(s); };
  var screen, form, emailEl, passEl, msgEl, submitBtn, tipEl, mode="login", started=false;

  function showMsg(text, ok){
    if(!msgEl)return;
    msgEl.textContent = text||"";
    msgEl.className = "auth-msg" + (ok?" ok":"");
  }

  function setMode(m){
    mode = m;
    document.querySelectorAll(".auth-tab").forEach(function(t){
      t.classList.toggle("active", t.getAttribute("data-mode")===m);
    });
    submitBtn.textContent = m==="login"?"登录":"注册";
    passEl.setAttribute("autocomplete", m==="login"?"current-password":"new-password");
    tipEl.textContent = m==="login"?"还没有账号？点上方「注册」即可创建":"已有账号？点上方「登录」直接登录";
    showMsg("");
  }

  // 登录成功后：注入会话 → 切换界面 → 启动看板（只启动一次）
  function enterApp(session){
    window.GK_DB_AUTH.setSession(session);
    if(screen) screen.style.display="none";
    var bar=$("#userBar"); if(bar)bar.style.display="flex";
    var ue=$("#userEmail");
    if(ue) ue.textContent = (session.user && session.user.email)||"";
    if(!started){
      started=true;
      if(typeof window.GK_START_APP==="function") window.GK_START_APP();
    }
    // 已启动过则不再 reload：getSession 与 onAuthStateChange 可能同时触发，
    // 重复 reload 会导致无限刷新。数据会随会话注入自动使用新 token。
  }

  function onSubmit(e){
    e.preventDefault();
    var email=(emailEl.value||"").trim(), password=passEl.value||"";
    if(!email||!password){ showMsg("请填写邮箱和密码"); return; }
    if(password.length<6){ showMsg("密码至少 6 位"); return; }
    submitBtn.disabled=true;
    showMsg(mode==="login"?"登录中…":"注册中…");
    var task = mode==="login"
      ? supabase.auth.signInWithPassword({email:email,password:password})
      : supabase.auth.signUp({email:email,password:password});
    task.then(function(res){
      var data=res.data||{}, error=res.error;
      if(error){ showMsg(friendly(error.message)); submitBtn.disabled=false; return; }
      if(mode==="signup" && data.user && !data.session){
        // 开启了邮箱验证：需先去邮箱确认
        showMsg("注册成功！请先到邮箱完成验证，再回来登录。", true);
        submitBtn.disabled=false;
        setMode("login");
        return;
      }
      if(data.session){ enterApp(data.session); }
      else { showMsg("操作成功，但没有返回会话，请尝试登录"); submitBtn.disabled=false; }
    }).catch(function(err){
      showMsg(friendly(err.message||"网络错误，请重试")); submitBtn.disabled=false;
    });
  }

  function friendly(msg){
    if(!msg)return "操作失败，请重试";
    var m=msg.toLowerCase();
    if(m.indexOf("invalid login")>=0) return "邮箱或密码错误";
    if(m.indexOf("user already registered")>=0) return "该邮箱已注册，请直接登录";
    if(m.indexOf("password should be")>=0) return "密码至少 6 位";
    if(m.indexOf("email not confirmed")>=0) return "邮箱尚未验证，请先查收验证邮件";
    return msg;
  }

  function onLogout(){
    if(!supabase)return;
    supabase.auth.signOut().then(function(){
      window.location.reload();
    });
  }

  function initAuth(){
    screen=$("#authScreen"); form=$("#authForm");
    emailEl=$("#authEmail"); passEl=$("#authPassword");
    msgEl=$("#authMsg"); submitBtn=$("#authSubmit"); tipEl=$("#authTip");

    // 未配置：隐藏登录层，以空数据预览，并显示醒目配置提示横幅
    if(notConfigured){
      if(screen)screen.style.display="none";
      var banner=document.createElement("div");
      banner.style.cssText="position:fixed;left:0;right:0;top:0;z-index:10000;background:#ffc25c;color:#1a1020;text-align:center;padding:10px 12px;font-size:13px;font-weight:600;line-height:1.5";
      banner.innerHTML="⚠️ 还未配置云数据库：请打开 <b>config.js</b> 填入 Supabase URL 和 anon key，然后刷新页面。<br>详细步骤见 README.md";
      document.body && document.body.appendChild(banner);
      if(typeof window.GK_START_APP==="function") window.GK_START_APP();
      return;
    }
    if(!supabase){
      showMsg("认证组件加载失败，请检查网络后刷新");
      return;
    }

    document.querySelectorAll(".auth-tab").forEach(function(t){
      t.addEventListener("click",function(){ setMode(t.getAttribute("data-mode")); });
    });
    form.addEventListener("submit", onSubmit);
    var lo=$("#btnLogout"); if(lo)lo.addEventListener("click", onLogout);

    // 恢复已有会话
    supabase.auth.getSession().then(function(res){
      var s=res.data && res.data.session;
      if(s){ enterApp(s); }
      else { if(screen)screen.style.display="flex"; }
    });

    // 监听会话变化（token 刷新 / 登出）
    // 注意：onAuthStateChange 在初始化时会用当前会话立即回调一次 SIGNED_IN，
    // 这与上面的 getSession 重复；enterApp 内部已用 started 守卫，重复调用是安全的。
    supabase.auth.onAuthStateChange(function(event, session){
      if(event==="SIGNED_IN" && session){ enterApp(session); }
      // SIGNED_OUT 由退出按钮手动处理（onLogout 里 reload），
      // 这里不再 reload，避免 token 刷新等事件误触发导致循环刷新。
    });

    // token 过期兜底
    window.GK_AUTH_EXPIRED = function(){
      showMsg("登录已过期，请重新登录");
      if(screen)screen.style.display="flex";
    };
  }

  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", initAuth);
  else initAuth();
})();
