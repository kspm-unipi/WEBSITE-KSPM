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
for (const p of ["kegiatan","program-kerja","pengurus","galeri","testimoni","banner","halaman","navigasi"]) {
  const r = await fetch(`${base}/admin/${p}`,{headers:h()});
  console.log(p, r.status, r.headers.get("location") ?? "");
}
