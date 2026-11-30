export function buildingsOnSelectedParcel(site,features){
  const pnus=new Set((site?.features||[]).map(f=>String(f.pnu||f.properties?.pnu||'')).filter(p=>/^\d{19}$/.test(p)));
  if(!pnus.size)return [];
  return features.filter(f=>pnus.has(String(f.properties?.bd_mgt_sn||'').slice(0,19)));
}
