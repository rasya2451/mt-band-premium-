/* Final script: auth (owner-create), generate MT Band, owner upload, activity, copy */
const $ = (sel) => document.querySelector(sel);
const activityBody = $("#activityBody");
const resultEl = $("#resultCode");
const statusMsg = $("#statusMsg");
const toastEl = document.createElement("div");
toastEl.className = "fixed bottom-5 left-1/2 -translate-x-1/2 z-50 hidden";
document.body.appendChild(toastEl);

const YEAR = document.getElementById("year"); if (YEAR) YEAR.textContent = new Date().getFullYear();

// Keys and owner creds
const AUTH_KEY = "mtgen_current_user";
const USERS_KEY = "mtgen_users_list";
const OWNER_USERNAME = "admin";
const OWNER_TOKEN = "242410";

function showToast(msg, timeout=1500){
  toastEl.textContent = msg;
  toastEl.classList.remove("hidden");
  setTimeout(()=>toastEl.classList.add("hidden"), timeout);
}

// user storage
function loadUsers(){
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); } catch { return []; }
}
function saveUsers(list){ localStorage.setItem(USERS_KEY, JSON.stringify(list)); }

function loadCurrentUser(){ try { return JSON.parse(localStorage.getItem(AUTH_KEY)); } catch { return null; } }
function saveCurrentUser(user){ localStorage.setItem(AUTH_KEY, JSON.stringify(user)); }

function showProfile(user){
  $("#profileName").textContent = user.username;
  $("#profileUID").textContent = "UID: " + (user.uid || "—");
  $("#profileRegion").textContent = "Region: " + (user.region || "—");
  $("#authCard").classList.add("hidden");
  $("#profileCard").classList.remove("hidden");
  // owner features
  if (user.username === OWNER_USERNAME && user.token === OWNER_TOKEN){
    $("#ownerUpload").classList.remove("hidden");
    $("#ownerCreateUser").classList.remove("hidden");
  } else {
    $("#ownerUpload").classList.add("hidden");
    $("#ownerCreateUser").classList.add("hidden");
  }
}

// login flow: owner can login with admin/242410; regular users must be created by owner
$("#authSaveBtn").addEventListener("click", () => {
  const username = $("#authUsername").value.trim();
  const token = $("#authToken").value.trim();
  if (!username || !token) return showToast("Username & token required");
  // owner shortcut
  if (username === OWNER_USERNAME && token === OWNER_TOKEN){
    const owner = { username, token, uid: "", region: "" };
    saveCurrentUser(owner);
    showProfile(owner);
    showToast("Owner logged in");
    return;
  }
  // check users list
  const users = loadUsers();
  const found = users.find(u => u.username === username && u.token === token);
  if (found){
    const cur = { username, token, uid: found.uid || "", region: found.region || "" };
    saveCurrentUser(cur);
    showProfile(cur);
    showToast("User logged in");
  } else {
    showToast("Username atau token belum terdaftar (owner harus buat dulu)");
  }
});

// owner create user
$("#createUserBtn").addEventListener("click", () => {
  const uname = $("#newUsername").value.trim();
  const utoken = $("#newToken").value.trim();
  if (!uname || !utoken) return showToast("Isi username & token!");
  // prevent creating admin username
  if (uname === OWNER_USERNAME) return showToast("Tidak boleh membuat username 'admin'");
  let users = loadUsers();
  if (users.find(u=>u.username===uname)) return showToast("Username sudah ada");
  users.push({ username: uname, token: utoken, uid: "", region: "" });
  saveUsers(users);
  $("#newUsername").value = "";
  $("#newToken").value = "";
  showToast("User berhasil dibuat");
});

// owner upload MT manual -> will display in result box (owner-only)
$("#uploadMTBtn").addEventListener("click", () => {
  const txt = $("#ownerMT").value.trim();
  if (!txt) return showToast("MT tidak boleh kosong");
  const cur = loadCurrentUser();
  if (!cur) return showToast("Login dulu");
  if (!(cur.username === OWNER_USERNAME && cur.token === OWNER_TOKEN)) return showToast("Hanya owner");
  $("#mtBandText").textContent = txt;
  $("#mtBandResult").classList.remove("hidden");
  showToast("MT uploaded");
});

// activity storage & render
const STORE_KEY = "mtgen_activity";
function loadActivity(){ try { return JSON.parse(localStorage.getItem(STORE_KEY) || "[]"); } catch { return []; } }
function saveActivity(list){ localStorage.setItem(STORE_KEY, JSON.stringify(list)); }
function renderActivity(){
  const rows = loadActivity().slice(0,50).map(item=>`
    <tr class="border-t border-white/6"><td class="py-2 pr-3 whitespace-nowrap">${new Date(item.time).toLocaleString()}</td>
    <td class="py-2 pr-3">${item.uid}</td><td class="py-2 pr-3">${item.type}</td><td class="py-2 pr-3">${item.amount}</td>
    <td class="py-2 pr-3 font-mono break-all">${item.code}</td></tr>`).join("");
  activityBody.innerHTML = rows || `<tr><td colspan="5" class="py-3 text-slate-400">No activity yet.</td></tr>`;
}
renderActivity();

// reset
$("#resetBtn").addEventListener("click", ()=>{ localStorage.removeItem(STORE_KEY); renderActivity(); resultEl.textContent="—"; showToast("Reset done"); });

// generate MT Band (random reason + id)
function generateMTBand(uid){
  const reasons = ["Pelanggaran Kebijakan Privasi","Penggunaan Aplikasi Modifikasi","Aktivitas mencurigakan terdeteksi","Spam pesan berlebihan","Melanggar Ketentuan Layanan"];
  const rand = reasons[Math.floor(Math.random()*reasons.length)];
  const id = uid || Math.floor(100000 + Math.random()*900000);
  return `MT-BAND-${id}-${Math.floor(1000+Math.random()*9000)} (${rand})`;
}

// fake generator result code builder (kept as demo)
function fakeGenerate({ uid, region, type, amount, notes }){
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const chunk = (n) => Array.from({length:n},()=>alphabet[Math.floor(Math.random()*alphabet.length)]).join("");
  const code = `${type.slice(0,3).toUpperCase()}-${chunk(4)}-${chunk(4)}-${chunk(4)}-${chunk(4)}`;
  return new Promise(res=>setTimeout(()=>res({ ok:true, txId: crypto.randomUUID(), code, status:"SUCCESS" }), 800 + Math.random()*400));
}

// on generate submit
$("#genForm").addEventListener("submit", async (e)=>{
  e.preventDefault();
  const cur = loadCurrentUser();
  if (!cur) return showToast("Login dulu sebelum generate");
  const uid = $("#uid").value.trim();
  const region = $("#region").value;
  const type = $("#type").value;
  const amount = Number($("#amount").value || 0);
  const notes = $("#notes").value.trim();
  if (!uid) return showToast("UID required");
  if (amount <= 0) return showToast("Amount must be > 0");
  statusMsg.textContent = "Processing…";
  try {
    const res = await fakeGenerate({ uid, region, type, amount, notes });
    if (res.ok){
      resultEl.textContent = res.code;
      const mt = generateMTBand(uid);
      $("#mtBandText").textContent = mt;
      $("#mtBandResult").classList.remove("hidden");
      showToast("Generated!");
      // save activity
      const list = loadActivity();
      list.unshift({ time: Date.now(), uid, type, amount, code: res.code });
      saveActivity(list);
      renderActivity();
      statusMsg.textContent = `TX: ${res.txId} • ${res.status}`;
      localStorage.setItem("mtgen_last", res.code);
      // update user stored uid/region if exists in users list (owner-created users)
      let users = loadUsers();
      let u = users.find(x=>x.username===cur.username && x.token===cur.token);
      if (u){
        u.uid = uid; u.region = region;
        saveUsers(users);
      }
      // also update current user snapshot
      cur.uid = uid; cur.region = region; saveCurrentUser(cur);
      showProfile(cur);
    } else {
      statusMsg.textContent = "Failed";
      showToast("Failed");
    }
  } catch (err){
    console.error(err);
    statusMsg.textContent = "Error";
    showToast("Error occurred");
  }
});

// copy helpers
function copyText(t){ navigator.clipboard.writeText(t).then(()=>showToast("Copied")); }
$("#btnCopy").addEventListener("click", ()=>{ const t=resultEl.textContent.trim(); if (t && t!=="—") copyText(t); });
$("#copyLast").addEventListener("click", ()=>{ const last = localStorage.getItem("mtgen_last"); if (last) copyText(last); else showToast("No last code yet"); });
$("#copyMTBand").addEventListener("click", ()=>{ const txt = $("#mtBandText").textContent.trim(); if (txt && txt!=="—") copyText(txt); });

// on page load, if current user exists show profile and owner panels
(function init(){
  const cur = loadCurrentUser();
  if (cur) showProfile(cur);
  // populate activity UI
  renderActivity();
})();
