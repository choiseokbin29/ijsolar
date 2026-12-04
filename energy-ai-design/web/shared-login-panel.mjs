// Move the existing form, preserving its authentication handlers and session.
export function openSharedLogin(panel,status,doc=document){
 const login=doc.getElementById('shared-login'),details=login?.closest('details');
 if(!details){status.textContent='로그인 화면을 불러오지 못했습니다. 작업을 백업한 뒤 새로고침하세요.';return false;}
 panel.insertBefore(details,status);
 const result=doc.getElementById('shared-status');if(result)details.append(result);
 details.hidden=false;details.open=true;
 details.scrollIntoView({block:'nearest'});
 login.elements.email.focus({preventScroll:true});
 return true;
}
