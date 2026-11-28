import {CSGOTheme} from '../themes/csgo/index.js';
import {createPageState} from './storage.js';
import {createLauncher} from './launcher.js';
let current=null,notice=null,noticeTimer=0;
let launcher=null;
const storage=createPageState();
function clearNotice(){clearTimeout(noticeTimer);notice?.remove();notice=null;}
function notify(reason){
  clearNotice();const messages={exit:'已退出，网页已恢复。',undo:'本局已撤销，卡片已恢复。',blur:'窗口失焦，回合已中断并恢复网页。',hidden:'切换了标签页，网页已恢复。',layout:'页面位置或窗口大小发生变化，已恢复。',route:'页面已切换，游戏已退出。','target-lost':'视频卡片发生更新，已恢复网页。',occluded:'目标被浮层遮挡，已中断并恢复。','asset-error':'演习界面无法加载。请重新加载扩展并刷新 B站。'};
  messages.focus='页面焦点发生变化，游戏已退出并恢复网页。';
  if(!messages[reason])return;
  launcher?.showMessage(messages[reason]);
  notice=document.createElement('div');notice.id='bilimash-csgo-notice';notice.style.cssText='position:fixed;top:90px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#18222bf2;color:#eee;padding:14px 20px;border:1px solid #cdb274;font:14px Microsoft YaHei,sans-serif;pointer-events:none';notice.textContent=messages[reason];document.documentElement.append(notice);noticeTimer=setTimeout(clearNotice,5500);
}
function toggle(){
  if(current){current.deactivate('exit');return {ok:true};}
  if(location.hostname!=='www.bilibili.com'||location.pathname!=='/')return {ok:false,message:'请先打开 B站首页。'};
  if(!launcher)return {ok:false,message:'已加载另一份 CS:GO 风射击演习，请停用旧版并刷新页面。'};
  if(document.querySelector('#bilimash-csgo-root,#bilicraft-root,#bilimash-root')){
    const duplicate=!!document.getElementById('bilimash-csgo-root');
    clearNotice();notice=document.createElement('div');notice.id='bilimash-csgo-notice';notice.style.cssText='position:fixed;top:90px;left:20px;z-index:2147483647;padding:16px;background:#18222b;color:#fff;font:14px Microsoft YaHei';notice.textContent='检测到其他 BiliMash / BiliCraft 主题。请先停用该扩展并刷新页面，再体验 CS:GO 风射击演习。';document.documentElement.append(notice);noticeTimer=setTimeout(clearNotice,8000);
    if(duplicate)notice.textContent='另一份 CS:GO 风射击演习 扩展正在运行或留下了界面。请关闭另一份扩展并刷新页面后重试。';
    const message=duplicate?'请关闭另一份 CS:GO 风射击演习 扩展并刷新页面':'请先停用其他 BiliMash / BiliCraft 主题并刷新页面';
    launcher.showMessage(message);return {ok:false,message};
  }
  clearNotice();
  const theme=new CSGOTheme({assetURL:p=>chrome.runtime.getURL('assets/range/'+p),storage,onExit:reason=>{if(current===theme)current=null;launcher.setActive(false);notify(reason);}});
  current=theme;launcher.setActive(true);void theme.prepare();return {ok:true};
}
launcher=createLauncher({assetURL:p=>chrome.runtime.getURL('assets/range/'+p),onToggle:toggle});
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
  if(message?.scope!=='bilimash:csgo'||message?.type!=='toggle')return;
  respond(toggle());
});
