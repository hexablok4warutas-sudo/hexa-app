/* HEXA KPI FAST ADAPTER — refresh after confirmed synchronization */
(function(){
  'use strict';
  const DEFAULT_API_URL='https://script.google.com/macros/s/AKfycbxB6yiEnjsE95F_5FlNhjY731u7CG0KQrPmPu5t2bKFHCaWAx0y2ioicLALH7LX6NeKFg/exec';
  const inflight=new Map(); let generation=0;
  window.HEXA_DM_KPI_ADAPTER=async function(query){
    if(query.section!=='TRACK') throw Error('KPI hanya untuk Section TRACK.');
    const key=[generation,query.period,query.startDate,query.endDate].join('|');
    if(inflight.has(key)) return inflight.get(key);
    const task=(async()=>{
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),25000);
      try {
        const url=new URL(String(window.HEXA_KPI_API_URL||DEFAULT_API_URL).trim());
        Object.entries({action:'kpiGetDashboard',section:'TRACK',period:query.period,startDate:query.startDate,endDate:query.endDate,_ts:Date.now()}).forEach(([k,v])=>url.searchParams.set(k,v));
        const response=await fetch(url.toString(),{method:'GET',signal:controller.signal,redirect:'follow',cache:'no-store'});
        if(!response.ok) throw Error('HTTP '+response.status);
        const data=await response.json();
        if(!data||data.success!==true||data.section!=='TRACK') throw Error(data?.message||data?.error||'Respons KPI TRACK tidak valid.');
        return data;
      } finally {clearTimeout(timer);}
    })();
    inflight.set(key,task);
    try{return await task;}finally{inflight.delete(key);}
  };
  window.HEXA_KPI_CLEAR_CACHE=function(){generation++;window.dispatchEvent(new Event('hexa:kpi-updated'));};
  window.addEventListener('storage',e=>{if(e.key==='hexa:kpi:last-sync'&&e.newValue)window.HEXA_KPI_CLEAR_CACHE();});
  window.addEventListener('hexa:kpi-saved',window.HEXA_KPI_CLEAR_CACHE);
})();
