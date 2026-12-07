const SRINAGAR = { lat: 33.9871, lon: 74.7742 };
const POLL_MS = 5000;
let map, markers = new Map(), aircraft = [], selectedHex = null;
const $ = id => document.getElementById(id);
function initMap() {
  map = L.map("map", { zoomControl: true }).setView([SRINAGAR.lat, SRINAGAR.lon], 7);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {maxZoom:13,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
  L.circleMarker([SRINAGAR.lat,SRINAGAR.lon],{radius:7,color:"#e8b45b",weight:2,fillColor:"#e8b45b",fillOpacity:.25}).addTo(map).bindPopup("<b>Srinagar Airport</b><br>Reference point only");
  $("center-map").addEventListener("click",()=>map.setView([SRINAGAR.lat,SRINAGAR.lon],7));
}
function fmt(value,suffix=""){return Number.isFinite(Number(value))?Math.round(Number(value)).toLocaleString()+suffix:"—";}
function distanceKm(a,b,c,d){const r=Math.PI/180,x=(c-a)*r,y=(d-b)*r,t=Math.sin(x/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin(y/2)**2;return 6371*2*Math.atan2(Math.sqrt(t),Math.sqrt(1-t));}
function normalize(raw){
 const lat=Number(raw.lat),lon=Number(raw.lon),valid=Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180;
 return {hex:String(raw.hex||"unknown").toUpperCase(),flight:String(raw.flight||"").trim()||"UNKNOWN",lat:valid?lat:null,lon:valid?lon:null,altitude:raw.alt_baro==="ground"?"GROUND":raw.alt_baro,speed:raw.gs,track:raw.track,squawk:raw.squawk,category:raw.category,seen:raw.seen,rssi:raw.rssi,distance:valid?distanceKm(SRINAGAR.lat,SRINAGAR.lon,lat,lon):null,onGround:raw.alt_baro==="ground"};
}
function setConnection(online,label){$("status-dot").className="status-dot "+(online?"online":"offline");$("connection-label").textContent=label;$("source-label").textContent=online?"LOCAL RECEIVER CONNECTED":"WAITING FOR LOCAL RECEIVER";$("backend-state").textContent=online?"API online":"Not connected";}
function renderStats(payload,list){$("stat-aircraft").textContent=list.length;$("stat-position").textContent=list.filter(a=>a.lat!==null).length;$("stat-messages").textContent=Number(payload.messages||0).toLocaleString();const age=payload.now?Math.max(0,Math.round(Date.now()/1000-payload.now)):null;$("stat-age").textContent=age===null?"—":age+"s";}
function markerIcon(track){const h=Number.isFinite(Number(track))?Number(track):0;return L.divIcon({className:"aircraft-marker",html:'<span class="plane-glyph" style="transform:rotate('+h+'deg)">▲</span>',iconSize:[24,24],iconAnchor:[12,12]});}
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function renderMap(list){
 const present=new Set();
 list.filter(a=>a.lat!==null&&a.lon!==null).forEach(a=>{
  present.add(a.hex);const popup="<b>"+escapeHtml(a.flight)+"</b><br>ICAO "+escapeHtml(a.hex)+"<br>Altitude: "+(a.onGround?"Ground":fmt(a.altitude," ft"))+"<br>Speed: "+fmt(a.speed," kt")+"<br>Track: "+fmt(a.track,"°");
  if(markers.has(a.hex)){const m=markers.get(a.hex);m.setLatLng([a.lat,a.lon]).setIcon(markerIcon(a.track)).setPopupContent(popup);}
  else markers.set(a.hex,L.marker([a.lat,a.lon],{icon:markerIcon(a.track)}).addTo(map).bindPopup(popup));
 });
 for(const [hex,m] of markers)if(!present.has(hex)){map.removeLayer(m);markers.delete(hex);}
}
function renderTable(){
 const q=$("aircraft-search").value.trim().toLowerCase(),filtered=aircraft.filter(a=>(a.flight+" "+a.hex).toLowerCase().includes(q));
 $("list-count").textContent=filtered.length;
 $("aircraft-rows").innerHTML=filtered.length?filtered.map(a=>'<tr data-hex="'+escapeHtml(a.hex)+'" class="'+(selectedHex===a.hex?"selected":"")+'"><td>'+escapeHtml(a.flight)+'<span class="sub-id">'+escapeHtml(a.hex)+'</span></td><td>'+(a.onGround?"GND":fmt(a.altitude))+'</td><td>'+fmt(a.speed)+'</td></tr>').join(""):'<tr><td colspan="3" class="empty">'+(aircraft.length?"No matching aircraft.":"No aircraft currently decoded in the selected area.")+'</td></tr>';
 $("aircraft-rows").querySelectorAll("tr[data-hex]").forEach(row=>row.addEventListener("click",()=>selectAircraft(row.dataset.hex)));
}
function selectAircraft(hex){
 selectedHex=hex;const a=aircraft.find(x=>x.hex===hex);if(!a)return;
 $("aircraft-detail").innerHTML='<div class="detail-title">'+escapeHtml(a.flight)+' <span class="sub-id">'+escapeHtml(a.hex)+'</span></div><div class="detail-grid"><div><span>ALTITUDE</span><b>'+(a.onGround?"GROUND":fmt(a.altitude," ft"))+'</b></div><div><span>GROUND SPEED</span><b>'+fmt(a.speed," kt")+'</b></div><div><span>HEADING</span><b>'+fmt(a.track,"°")+'</b></div><div><span>SQUAWK</span><b>'+escapeHtml(a.squawk||"—")+'</b></div><div><span>RANGE FROM SXR</span><b>'+(a.distance===null?"—":fmt(a.distance," km"))+'</b></div><div><span>LAST SEEN</span><b>'+fmt(a.seen," s")+'</b></div></div>';
 renderTable();if(a.lat!==null){map.setView([a.lat,a.lon],Math.max(map.getZoom(),8));if(markers.has(a.hex))markers.get(a.hex).openPopup();}
}
async function refresh(){
 try{
  const response=await fetch("/api/aircraft",{cache:"no-store"});if(!response.ok)throw new Error("API returned "+response.status);
  const payload=await response.json();setConnection(Boolean(payload.receiver_connected),payload.receiver_connected?"RECEIVER ONLINE":"RECEIVER OFFLINE");
  const all=(payload.aircraft||[]).map(normalize);aircraft=all.filter(a=>a.distance===null||a.distance<=Number(payload.range_km||300)).sort((a,b)=>(a.distance??99999)-(b.distance??99999));
  renderStats(payload,aircraft);renderMap(aircraft);renderTable();
  if(selectedHex&&aircraft.some(a=>a.hex===selectedHex))selectAircraft(selectedHex);
  if(!payload.receiver_connected)$("aircraft-detail").innerHTML='<div class="detail-empty">The local decoder has not supplied data yet. Start and authorize your ADS-B receiver, then check the decoder JSON endpoint.</div>';
 }catch(error){setConnection(false,"API UNAVAILABLE");$("backend-state").textContent="Start local dashboard service";$("aircraft-rows").innerHTML='<tr><td colspan="3" class="empty">Cannot reach local dashboard API.<br>Run the backend and decoder on this computer.</td></tr>';console.warn("AirRadar24 refresh failed:",error);}
}
function updateClock(){$("clock").textContent=new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).format(new Date())+" IST";}
$("aircraft-search").addEventListener("input",renderTable);$("refresh-now").addEventListener("click",refresh);
initMap();updateClock();setInterval(updateClock,1000);refresh();setInterval(refresh,POLL_MS);