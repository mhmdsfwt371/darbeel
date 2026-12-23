function mapLocate(){
  if (!navigator.geolocation){ toast(t('تعذّر تحديد الموقع')); return; }
  toast(t('يُلتقَط موضعك…'));
  navigator.geolocation.getCurrentPosition(
    function(p){
      PV.MYPOS = { lat:p.coords.latitude, lng:p.coords.longitude, at:Date.now() };
      if (MAP) MAP.setView([PV.MYPOS.lat, PV.MYPOS.lng], 17);
      if (MAP_3D && M3){ try { M3.flyTo({ center:[PV.MYPOS.lng, PV.MYPOS.lat], zoom:16, duration:900 }); } catch (e){ LS_ERR = e; } }

      try{
        if (MAP_ME) MAP.removeLayer(MAP_ME);
        MAP_ME = L.circleMarker([PV.MYPOS.lat, PV.MYPOS.lng], {
          renderer:MAP_CV, interactive:false,
          radius:8, color:'#fff', weight:3, fillColor:'#4FA3FF', fillOpacity:1
        }).addTo(MAP_TMP ? MAP_TMP : MAP);

        MAP_ME_LL = [PV.MYPOS.lat, PV.MYPOS.lng];
      }catch(e){}
      toast(t('موضعُك'));
      render(1);
    },
    function(){ toast(t('تعذّر تحديد الموقع')); },
    { enableHighAccuracy:true, timeout:10000 });
}
