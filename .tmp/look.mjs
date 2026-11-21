import { loadLocalEnv } from "../scripts/load-env.ts";
loadLocalEnv();
const base = "http://localhost:3100";
const jar = new Map();
function cap(r){const c=r.headers.getSetCookie?.()??[];for(const k of c){const [p]=k.split(";");const i=p.indexOf("=");if(i>0)jar.set(p.slice(0,i),p.slice(i+1));}}
const h=()=>({cookie:[...jar].map(([k,v])=>`${k}=${v}`).join("; ")});
const csrf = await fetch(`${base}/api/auth/csrf`,{headers:h()}); cap(csrf);
const {csrfToken} = await csrf.json();
const login = await fetch(`${base}/api/auth/callback/credentials`,{method:"POST",redirect:"manual",headers:{"content-type":"application/x-www-form-urlencoded",...h()},body:new URLSearchParams({csrfToken,email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD,callbackUrl:`${base}/admin`,json:"true"})});
cap(login);
for (const [path, needles] of [["/admin/pengguna",["Pengguna dashboard","Tambah pengguna"]],["/admin/aktivitas",["Log aktivitas","Aktivitas hari ini"]]]) {
  const r = await fetch(`${base}${path}`,{headers:h()});
  const t = await r.text();
  console.log(path, r.status, needles.map(n=>t.includes(n)).join(","));
}
const users = await (await fetch(`${base}/api/admin/users`,{headers:h()})).json();
console.log("users", users.ok, users.data?.total, "leak", JSON.stringify(users).includes("passwordHash"), JSON.stringify(users).includes("resetToken"));
const act = await (await fetch(`${base}/api/admin/activity`,{headers:h()})).json();
console.log("activity", act.ok, act.data?.total, act.data?.items?.[0]?.action, act.data?.entityTypes?.join("/"));
