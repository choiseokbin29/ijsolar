export function buildingsOnSelectedParcel(site,features){
  const roadAddress=String(site?.roadAddress||site?.query||'').trim().replace(/[’'−–]/g,'-').replace(/\s*[-]\s*/g,'-').replace(/\s+/g,' ');
  const roadMatch=roadAddress.match(/(?:^|\s)([\p{Script=Hangul}0-9·.]+(?:로|길))\s*(\d+(?:-\d+)?)$/u);
  if(roadMatch){
    const [,road,number]=roadMatch;
    return features.filter(f=>String(f.properties?.rd_nm||'').trim()===road&&String(f.properties?.buld_no||'').trim().replace(/\s*[-]\s*/g,'-')===number);
  }
  const pnus=new Set((site?.features||[]).map(f=>String(f.pnu||f.properties?.pnu||'')).filter(p=>/^\d{19}$/.test(p)));
  if(!pnus.size)return [];
  return features.filter(f=>pnus.has(String(f.properties?.bd_mgt_sn||'').slice(0,19)));
}
