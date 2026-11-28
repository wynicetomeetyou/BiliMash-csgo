/** Visible, non-modal entry. Loading the extension never starts a game. */
export function createLauncher({assetURL,onToggle}){
  if(document.getElementById('bilimash-csgo-launcher'))return null;
  const host=document.createElement('div');host.id='bilimash-csgo-launcher';host.hidden=false;
  host.setAttribute('role','region');host.setAttribute('aria-label','BiliMash CS:GO 风射击演习 启动器');
  const shadow=host.attachShadow({mode:'open'});
  const style=document.createElement('style');style.textContent=`
    :host{all:initial;display:block;position:fixed;right:20px;top:128px;width:188px;z-index:2147482990;font:13px/1.5 Arial,"Microsoft YaHei",sans-serif;color:#eee;pointer-events:auto}
    :host([hidden]){display:none!important}*{box-sizing:border-box}[hidden],p:empty{display:none!important}
    section{background:#14162cec;border:1px solid #aa9df1;box-shadow:0 8px 30px #18132f55;border-radius:14px;padding:12px}
    header{display:flex;align-items:center;gap:9px;margin-bottom:8px;font-weight:700;font-size:16px}img{width:27px;height:27px;object-fit:contain}
    button{display:block;width:100%;padding:9px 10px;border:1px solid #c7b4ff;border-radius:8px;background:#c3f7ec;color:#191735;font:700 14px Arial,"Microsoft YaHei",sans-serif;cursor:pointer}button:hover{background:#e2d4ff}button:disabled{opacity:.5;cursor:default}
    button:focus-visible,a:focus-visible{outline:2px solid white;outline-offset:3px}p{margin:9px 0 0;color:#d6d9dc;font-size:12px}a{color:#c9ddff;display:inline-block;margin-top:8px;font-size:12px}`;
  const panel=document.createElement('section');
  panel.innerHTML='<header><img alt=""><span>CS:GO 风射击演习</span></header><button type="button">进入 CS:GO 风射击演习</button><p role="status" aria-live="polite"></p><a href="https://www.bilibili.com/" hidden>打开 B站首页</a>';
  panel.querySelector('img').src=assetURL('range-mark.svg');shadow.append(style,panel);document.documentElement.append(host);
  const button=panel.querySelector('button'),status=panel.querySelector('p'),link=panel.querySelector('a');let active=false,lastHome=null;
  function refresh(){
    const home=location.hostname==='www.bilibili.com'&&location.pathname==='/';
    if(home!==lastHome){lastHome=home;button.disabled=!home;link.hidden=home;status.textContent=home?'':'请先打开 B站首页。';}
    host.hidden=active;
  }
  button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const result=onToggle();if(result?.ok===false)status.textContent=result.message||'请刷新页面后重试。';});
  link.addEventListener('click',e=>e.stopPropagation());
  refresh();const timer=setInterval(refresh,1000);window.addEventListener('popstate',refresh);
  return {host,setActive(value){active=value;refresh();},showMessage(text){status.textContent=text;},dispose(){clearInterval(timer);window.removeEventListener('popstate',refresh);host.remove();}};
}
