function mfuUnseen(){ var seen = +lsGet('drb14.mfuSeen') || 0; return mfuTimeline(14, 200).filter(function(e){ return e.at > seen; }).length; }

var WDY = { off:{}, pg:1, mon:'', day:'', h1:0, h2:24 };
