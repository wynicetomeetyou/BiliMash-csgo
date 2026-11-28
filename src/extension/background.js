chrome.action.onClicked.addListener(async tab=>{
  if(!tab.id)return;
  try {
    const result=await chrome.tabs.sendMessage(tab.id,{scope:'bilimash:csgo',type:'toggle'});
    await chrome.action.setBadgeText({tabId:tab.id,text:result?.ok?'':'!'});
    await chrome.action.setTitle({tabId:tab.id,title:result?.ok?'BiliMash CS:GO 风射击演习：进入 / 退出':result?.message||'请在 B站首页使用，或刷新页面后重试'});
  } catch {
    await chrome.action.setBadgeText({tabId:tab.id,text:'!'});
    await chrome.action.setTitle({tabId:tab.id,title:'请打开 https://www.bilibili.com/ 并刷新，再点击进入'});
  }
});
