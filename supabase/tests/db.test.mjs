// Kiểm thử luật trong cơ sở dữ liệu (RLS, hàm RPC) với Supabase chạy trên máy.
// Chạy: npx supabase start && npm run test:db
// Khoá dưới đây là khoá demo cố định của Supabase local, không dùng được với máy chủ thật.
import { createClient } from '@supabase/supabase-js'
const URL=process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321'
if (!/127\.0\.0\.1|localhost/.test(URL)) { console.error('Chỉ chạy với Supabase trên máy'); process.exit(1) }
const ANON='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0'
const SR='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU'
const admin=createClient(URL,SR,{auth:{persistSession:false}})
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++}
async function user(name){
  const email=`u${Math.random().toString(36).slice(2,8)}${Date.now()}@test.local`
  const {data,error}=await admin.auth.admin.createUser({email,password:'pw123456',email_confirm:true,user_metadata:{full_name:name}})
  if(error) throw error
  const c=createClient(URL,ANON,{auth:{persistSession:false}})
  await c.auth.signInWithPassword({email,password:'pw123456'})
  return {c,id:data.user.id}
}
const A=await user('An'), B=await user('Bình'), C=await user('Chi')
const {data:prof}=await A.c.from('profiles').select('*').eq('id',A.id).single()
ok(prof?.display_name==='An','profile auto-created with Google-style name')
await admin.from('app_features').delete().neq('id','')
const {data:g,error:e1}=await A.c.rpc('create_group',{p_name:'Hội chạy',p_habit:'Chạy 3km',p_emoji:'🏃'})
ok(!e1&&g.invite_code.length===6,'A creates group, code '+g?.invite_code)
const {error:e2}=await B.c.rpc('join_group',{p_code:g.invite_code.toLowerCase()})
ok(!e2,'B joins with lowercase code')
const {error:e3}=await C.c.rpc('join_group',{p_code:'ZZZZZZ'})
ok(e3?.message==='Mã nhóm không đúng','wrong code rejected: '+e3?.message)
const {data:cg}=await C.c.from('groups').select('*')
ok(cg.length===0,'outsider C cannot see the group')
const {data:cprof}=await C.c.from('profiles').select('*')
ok(cprof.length===1,'C sees only own profile')
const {error:e4}=await C.c.rpc('check_in',{p_group:g.id})
ok(!!e4,'outsider cannot check in')
const {error:e5}=await C.c.rpc('group_stats',{p_group:g.id})
ok(!!e5,'outsider cannot read stats')
const {error:e6}=await A.c.from('checkins').insert({group_id:g.id,user_id:A.id,day:'2020-01-01'})
ok(!!e6,'direct insert into checkins blocked')
const {data:ci,error:e7}=await A.c.rpc('check_in',{p_group:g.id,p_note:'3km nhẹ'})
ok(!e7,'A checks in today '+ci?.day)
const {error:e8}=await A.c.rpc('check_in',{p_group:g.id})
const {count}=await admin.from('checkins').select('*',{count:'exact',head:true}).eq('group_id',g.id)
ok(!e8&&count===1,'double check-in stays one row, note kept')
const {data:n}=await admin.from('checkins').select('note').eq('group_id',g.id).single()
ok(n.note==='3km nhẹ','note preserved on repeat')
const {error:e9}=await B.c.rpc('check_in',{p_group:g.id,p_yesterday:true})
const {data:hr}=await admin.rpc('vn_now')
console.log('   VN time now:',hr, '→ backfill result:', e9?.message ?? 'allowed')
const {error:e10}=await B.c.rpc('update_group',{p_group:g.id,p_name:'x',p_habit:'x',p_emoji:'x',p_fund_mode:'off',p_fund_amount:0,p_fund_monthly_cap:null,p_fund_goal:null})
ok(e10?.message==='Chỉ chủ nhóm được sửa','member cannot edit group')
// History for streak/rate: move joins back 10 days and give B 5 consecutive days ending yesterday + a gap
const today=(await admin.rpc('vn_today')).data
const d=(k)=>{const x=new Date(today+'T00:00:00Z'); x.setUTCDate(x.getUTCDate()+k); return x.toISOString().slice(0,10)}
await admin.from('group_members').update({joined_at:d(-9)+'T05:00:00+07:00'}).eq('group_id',g.id)
await admin.from('checkins').delete().eq('group_id',g.id).eq('user_id',B.id)
for(const k of [-9,-8,-5,-4,-3,-2,-1]) await admin.from('checkins').insert({group_id:g.id,user_id:B.id,day:d(k)})
const {data:st}=await A.c.rpc('group_stats',{p_group:g.id})
const sb=st.find(s=>s.user_id===B.id), sa=st.find(s=>s.user_id===A.id)
const monthStart=today.slice(0,8)+'01'
const fromB=d(-9)>monthStart?d(-9):monthStart
const doneB=[-9,-8,-5,-4,-3,-2,-1].map(d).filter(x=>x>=monthStart).length
const pastB=Math.round((new Date(today)-new Date(fromB))/864e5)
console.log('   B stats',JSON.stringify(sb)); console.log('   A stats',JSON.stringify(sa))
ok(sb.current_streak===5&&sb.best_streak===5,'B streak 5 (alive through yesterday), best 5')
ok(sb.done===doneB&&sb.eligible===pastB,`B done ${doneB}/${pastB} (today not counted until checked)`)
ok(sb.fund_month===doneB*1000,'per_checkin fund = done × 1000')
ok(sa.checked_today&&sa.current_streak===1&&sa.eligible===Math.round((new Date(today)-new Date(fromB))/864e5)+1,'A: today counts once checked')
ok(sa.fund_month===1000,'A fund 1000')
// per_miss with cap
await A.c.rpc('update_group',{p_group:g.id,p_name:'Hội chạy',p_habit:'Chạy 3km',p_emoji:'🏃',p_fund_mode:'per_miss',p_fund_amount:2000,p_fund_monthly_cap:4000,p_fund_goal:'Sách cho trẻ'})
const {data:st2}=await A.c.rpc('group_stats',{p_group:g.id})
const missB=pastB-doneB, missA=pastB
ok(st2.find(s=>s.user_id===B.id).fund_month===Math.min(missB*2000,4000),`per_miss B = min(${missB}×2000, cap 4000)`)
ok(st2.find(s=>s.user_id===A.id).fund_month===Math.min(missA*2000,4000),`per_miss A capped`)
const {data:tot}=await B.c.rpc('group_fund_total',{p_group:g.id})
console.log('   fund total',tot)
ok(typeof tot==='number','fund total computed')
// Roles & leaving
const {error:e11}=await A.c.rpc('leave_group',{p_group:g.id})
ok(!!e11,'sole owner cannot leave while others remain: '+e11?.message)
await A.c.rpc('set_member_role',{p_group:g.id,p_user:B.id,p_role:'owner'})
const {error:e12}=await A.c.rpc('leave_group',{p_group:g.id})
ok(!e12,'A leaves after handing ownership to B')
const {data:ag}=await A.c.from('groups').select('*')
ok(ag.length===0,'A no longer sees group')
const anon=createClient(URL,ANON,{auth:{persistSession:false}})
const {error:e15}=await anon.rpc('create_group',{p_name:'x',p_habit:'y'})
ok(!!e15,'anonymous cannot call RPC')

// ---------- Quản trị & cờ tính năng ----------
const D=await user('Dũng'), E=await user('Em')
const {error:a1}=await D.c.from('profiles').update({is_admin:true}).eq('id',D.id)
const {data:dp}=await admin.from('profiles').select('is_admin').eq('id',D.id).single()
ok(!!a1&&dp.is_admin===false,'user cannot make themselves admin')
const {error:a2}=await D.c.rpc('admin_set_feature',{p_feature:'habit',p_enabled:false})
ok(a2?.message==='Chỉ quản trị viên được làm việc này','non-admin cannot change flags')
const {error:a3}=await D.c.rpc('admin_list_users')
ok(!!a3,'non-admin cannot list users')
const {data:f0}=await anon.rpc('my_features')
ok(Array.isArray(f0)&&f0.length===0,'guest gets no flags initially (= defaults)')
await admin.from('profiles').update({is_admin:true}).eq('id',D.id)
const {error:a4}=await D.c.rpc('admin_set_feature',{p_feature:'habit',p_enabled:false})
ok(!a4,'admin turns habit off for everyone')
const {data:f1}=await anon.rpc('my_features')
ok(f1.some(r=>r.feature_id==='habit'&&r.enabled===false),'guest sees habit off')
const {error:a5}=await E.c.rpc('create_group',{p_name:'x',p_habit:'y'})
ok(a5?.message==='Tính năng này đang tắt với tài khoản của bạn','server blocks habit RPC when feature off')
await D.c.rpc('admin_set_user_feature',{p_user:E.id,p_feature:'habit',p_enabled:true})
const {data:f2}=await E.c.rpc('my_features')
ok(f2.some(r=>r.feature_id==='habit'&&r.enabled===true),'per-user override beats global')
const {error:a6}=await E.c.rpc('create_group',{p_name:'Nhóm Em',p_habit:'Đọc sách'})
ok(!a6,'overridden user can use habit')
await D.c.rpc('admin_set_user_feature',{p_user:E.id,p_feature:'games',p_enabled:false})
const {data:f3}=await E.c.rpc('my_features')
ok(f3.some(r=>r.feature_id==='games'&&r.enabled===false),'override for feature without global row')
const {data:ul}=await D.c.rpc('admin_list_users')
const eu=ul.find(u=>u.id===E.id)
ok(eu&&eu.overrides.habit===true&&eu.overrides.games===false&&eu.email?.endsWith('@test.local'),'admin list shows email and overrides')
await D.c.rpc('admin_set_user_feature',{p_user:E.id,p_feature:'habit',p_enabled:null})
const {data:f4}=await E.c.rpc('my_features')
ok(f4.some(r=>r.feature_id==='habit'&&r.enabled===false),'clearing override falls back to global')
const {count:admins}=await admin.from('profiles').select('*',{count:'exact',head:true}).eq('is_admin',true)
if(admins===1){ const {error:a7}=await D.c.rpc('admin_set_admin',{p_user:D.id,p_admin:false}); ok(a7?.message==='Cần giữ ít nhất một quản trị viên','cannot remove last admin') }
await D.c.rpc('admin_set_admin',{p_user:E.id,p_admin:true})
const {error:a8}=await E.c.rpc('admin_list_users')
ok(!a8,'admin can promote another admin')
// Dọn dẹp để giao diện trên máy không bị ảnh hưởng
await admin.from('app_features').delete().neq('id','')
await admin.from('user_feature_overrides').delete().neq('feature_id','')
await admin.from('profiles').update({is_admin:false}).in('id',[D.id,E.id])
console.log(fails?`${fails} FAILED`:'ALL PASSED')
process.exit(fails?1:0)
