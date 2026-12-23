PV.RENDER_CUR = '';

PV.RENDER_KEY = ''; PV.RENDER_N = 0;

function renderKey(){
  return CUR + '|' + ROLE + '|' + LANG + '|' + STAT_VER + '|' + SITE_Q + '|' + PV.LIST_SHOWN
       + '|' + FILT.zone + '|' + FILT.type + '|' + FILT.work + '|' + DETAIL_ID
       + '|' + (MAP_SAT?1:0) + '|' + (MAP_FILT_OPEN?1:0) + '|' + (PV.MYPOS?1:0) + '|' + MOVE_ID
       + '|' + Object.keys(STATE.recs).length + '|' + Object.keys(STATE.inss).length
       + '|' + (ASN_OPEN?1:0) + '|' + SEL_N + '|' + PV.STAGE_TAB + '|' + CTEAM_CUR + '|' + ASN_TO
       + '|' + (BASE?BASE.ver:0) + '|' + CHANGES.length + '|' + NCRS.length
       + '|' + IPCS.length + '|' + HSE.incidents.length + '|' + EXP.repSide + '|' + PV.SOP_CUR + '|' + ASN_MODE + '|' + PV.ASN_TEAM + '|' + (ASN_PICK?1:0) + '|' + (HELP_OPEN?1:0) + '|' + (ASSIST_OPEN?1:0) + '|' + (QUEUE_OPEN?1:0) + '|' + PHOTO_Q.length + '|' + (PV.DRV.ready?1:0) + '|' + (SEL_MODE?1:0) + '|' + (MAP_SELECT?1:0)
       + '|' + (PV.MY_ONLY?1:0) + '|' + Object.keys(STATE.tasks).length
       + '|' + (POP_OPEN?1:0) + '|' + (EXP_OPEN?1:0) + '|' + (CO_OPEN?1:0)
       + '|' + PV.CO_SEL.length + '|' + FIELD_MODE + '|' + NAV_Q + '|' + PV.CREW_VIEW
       + '|' + PV.PLAN_MONTHS + '|' + CFG_VER;
}
