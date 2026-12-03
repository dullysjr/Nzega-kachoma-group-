const express=require("express"), session=require("express-session"), helmet=require("helmet");
const bcrypt=require("bcryptjs"), Database=require("better-sqlite3"), path=require("path");
const app=express(), db=new Database("nzega-kachoma.db"), PORT=process.env.PORT||3000;
db.pragma("journal_mode=WAL");
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,username TEXT UNIQUE,phone TEXT UNIQUE,password_hash TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'member',approved INTEGER NOT NULL DEFAULT 0,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS members(id INTEGER PRIMARY KEY AUTOINCREMENT,full_name TEXT NOT NULL,phone TEXT,email TEXT,status TEXT NOT NULL DEFAULT 'Hai',user_id INTEGER,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS contributions(id INTEGER PRIMARY KEY AUTOINCREMENT,member_id INTEGER NOT NULL,amount INTEGER NOT NULL CHECK(amount>0),note TEXT,paid_on TEXT NOT NULL DEFAULT(date('now')),FOREIGN KEY(member_id) REFERENCES members(id));
CREATE TABLE IF NOT EXISTS payment_requests(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL,
 member_id INTEGER NOT NULL,
 amount INTEGER NOT NULL CHECK(amount>0),
 method TEXT NOT NULL,
 payer_phone TEXT NOT NULL,
 reference TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 reviewed_at TEXT,
 review_note TEXT,
 FOREIGN KEY(user_id) REFERENCES users(id),
 FOREIGN KEY(member_id) REFERENCES members(id)
);
`);
function addColumn(table,column,definition){try{db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)}catch(e){if(!String(e.message).includes("duplicate column"))throw e}}
addColumn("users","phone","TEXT"); addColumn("users","approved","INTEGER NOT NULL DEFAULT 0");
addColumn("members","user_id","INTEGER");
const admin=db.prepare("SELECT id FROM users WHERE username='admin'").get();
if(!admin) db.prepare("INSERT INTO users(name,username,password_hash,role,approved) VALUES(?,?,?,?,1)").run("Dullysjr","admin",bcrypt.hashSync("BadiliMe123!",12),"admin");
app.use(helmet({contentSecurityPolicy:false}));app.use(express.json());app.use(express.urlencoded({extended:false}));
app.use(session({name:"nzega.sid",secret:process.env.SESSION_SECRET||"CHANGE_THIS_SECRET_BEFORE_DEPLOYMENT",resave:false,saveUninitialized:false,cookie:{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",maxAge:8*60*60*1000}}));
app.use(express.static(path.join(__dirname,"public")));
const auth=(req,res,next)=>req.session.user?next():res.status(401).json({error:"Tafadhali ingia kwanza."});
const adminOnly=(req,res,next)=>req.session.user?.role==="admin"?next():res.status(403).json({error:"Huna ruhusa."});
app.post("/api/register",(req,res)=>{
 const {name,phone,password}=req.body||{}, cleanPhone=String(phone||"").replace(/[^\d+]/g,"");
 if(!name?.trim()||!cleanPhone||String(password||"").length<8)return res.status(400).json({error:"Jaza jina, simu na password yenye angalau herufi/namba 8."});
 try{
  const info=db.prepare("INSERT INTO users(name,phone,password_hash,role,approved) VALUES(?,?,?,'member',0)").run(name.trim(),cleanPhone,bcrypt.hashSync(password,12));
  db.prepare("INSERT INTO members(full_name,phone,status,user_id) VALUES(?,?,'Inasubiri',?)").run(name.trim(),cleanPhone,info.lastInsertRowid);
  res.status(201).json({message:"Ombi lako limetumwa. Subiri Admin akuidhinishe."});
 }catch(e){res.status(409).json({error:"Namba hii ya simu tayari imesajiliwa."})}
});
app.post("/api/login",(req,res)=>{
 const {phone,password}=req.body||{};
 const user=db.prepare("SELECT * FROM users WHERE phone=? OR username=?").get(String(phone||"").trim(),String(phone||"").trim());
 if(!user||!bcrypt.compareSync(String(password||""),user.password_hash))return res.status(401).json({error:"Namba ya simu/username au password si sahihi."});
 if(!user.approved)return res.status(403).json({error:"Akaunti yako inasubiri idhini ya Admin."});
 req.session.regenerate(err=>{if(err)return res.status(500).json({error:"Imeshindikana kuingia."});req.session.user={id:user.id,name:user.name,phone:user.phone,role:user.role};res.json({user:req.session.user})});
});
app.post("/api/logout",auth,(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.get("/api/me",(req,res)=>res.json({user:req.session.user||null}));
app.get("/api/summary",auth,(req,res)=>{
 const members=db.prepare("SELECT COUNT(*) n FROM members WHERE status='Hai'").get().n;
 const total=db.prepare("SELECT COALESCE(SUM(amount),0) n FROM contributions").get().n;
 const own=db.prepare(`SELECT COALESCE(SUM(c.amount),0) n FROM contributions c JOIN members m ON m.id=c.member_id WHERE m.user_id=?`).get(req.session.user.id).n;
 res.json({members,total,own});
});
app.get("/api/members",auth,adminOnly,(req,res)=>res.json(db.prepare("SELECT * FROM members ORDER BY id DESC").all()));
app.get("/api/pending",auth,adminOnly,(req,res)=>res.json(db.prepare("SELECT id,name,phone,created_at FROM users WHERE role='member' AND approved=0 ORDER BY id DESC").all()));
app.post("/api/approve/:id",auth,adminOnly,(req,res)=>{
 const id=Number(req.params.id), user=db.prepare("SELECT * FROM users WHERE id=? AND role='member'").get(id);
 if(!user)return res.status(404).json({error:"Ombi halijapatikana."});
 db.prepare("UPDATE users SET approved=1 WHERE id=?").run(id);db.prepare("UPDATE members SET status='Hai' WHERE user_id=?").run(id);res.json({ok:true});
});
app.post("/api/members",auth,adminOnly,(req,res)=>{
 const {full_name,phone,email}=req.body||{};if(!full_name?.trim())return res.status(400).json({error:"Jina linahitajika."});
 res.status(201).json({id:db.prepare("INSERT INTO members(full_name,phone,email) VALUES(?,?,?)").run(full_name.trim(),phone||"",email||"").lastInsertRowid});
});
app.delete("/api/members/:id",auth,adminOnly,(req,res)=>{db.prepare("DELETE FROM members WHERE id=?").run(Number(req.params.id));res.json({ok:true})});
app.get("/api/contributions",auth,(req,res)=>{
 const sql=`SELECT c.*,m.full_name FROM contributions c JOIN members m ON m.id=c.member_id`;
 const rows=req.session.user.role==="admin"?db.prepare(sql+" ORDER BY c.id DESC LIMIT 200").all():db.prepare(sql+" WHERE m.user_id=? ORDER BY c.id DESC LIMIT 200").all(req.session.user.id);
 res.json(rows);
});
app.post("/api/contributions",auth,adminOnly,(req,res)=>{
 const {member_id,amount,note,paid_on}=req.body||{};
 if(!Number.isInteger(Number(member_id))||!Number.isInteger(Number(amount))||Number(amount)<=0)return res.status(400).json({error:"Chagua mwanachama na kiasi sahihi."});
 db.prepare("INSERT INTO contributions(member_id,amount,note,paid_on) VALUES(?,?,?,?)").run(Number(member_id),Number(amount),note||"",paid_on||new Date().toISOString().slice(0,10));res.status(201).json({ok:true});
});

// Mwanachama anatuma taarifa za malipo; bado si uthibitisho wa kupokea pesa.
app.post("/api/payment-requests",auth,(req,res)=>{
 if(req.session.user.role!=="member")return res.status(403).json({error:"Admin hawezi kutuma ombi la malipo kama mwanachama."});
 const {amount,method,payer_phone,reference}=req.body||{};
 const value=Number(amount), allowed=["M-Pesa","Tigo Pesa","Airtel Money"];
 const phone=String(payer_phone||"").trim(), ref=String(reference||"").trim();
 if(!Number.isSafeInteger(value)||value<=0)return res.status(400).json({error:"Weka kiasi sahihi cha TSh (zaidi ya sifuri)."});
 if(!allowed.includes(method))return res.status(400).json({error:"Chagua mtandao wa malipo ulio sahihi."});
 if(!phone||!ref)return res.status(400).json({error:"Namba ya simu na kumbukumbu ya muamala vinahitajika."});
 const member=db.prepare("SELECT id FROM members WHERE user_id=?").get(req.session.user.id);
 if(!member)return res.status(400).json({error:"Taarifa za uanachama hazijapatikana. Wasiliana na Admin."});
 const result=db.prepare("INSERT INTO payment_requests(user_id,member_id,amount,method,payer_phone,reference) VALUES(?,?,?,?,?,?)").run(req.session.user.id,member.id,value,method,phone,ref);
 res.status(201).json({ok:true,id:result.lastInsertRowid,message:"Ombi la malipo limetumwa. Linasubiri uthibitisho wa Admin."});
});
app.get("/api/payment-requests",auth,(req,res)=>{
 const base=`SELECT p.*,u.name AS member_name FROM payment_requests p JOIN users u ON u.id=p.user_id`;
 const rows=req.session.user.role==="admin"
  ? db.prepare(base+" ORDER BY p.id DESC LIMIT 300").all()
  : db.prepare(base+" WHERE p.user_id=? ORDER BY p.id DESC LIMIT 100").all(req.session.user.id);
 res.json(rows);
});
app.post("/api/payment-requests/:id/review",auth,adminOnly,(req,res)=>{
 const id=Number(req.params.id), decision=String(req.body?.decision||"");
 if(!Number.isInteger(id)||!["approve","reject"].includes(decision))return res.status(400).json({error:"Ombi au uamuzi si sahihi."});
 const request=db.prepare("SELECT * FROM payment_requests WHERE id=?").get(id);
 if(!request)return res.status(404).json({error:"Ombi la malipo halijapatikana."});
 if(request.status!=="pending")return res.status(409).json({error:"Ombi hili tayari limefanyiwa uamuzi."});
 const now=new Date().toISOString();
 const review=db.transaction(()=>{
  if(decision==="approve"){
   db.prepare("INSERT INTO contributions(member_id,amount,note,paid_on) VALUES(?,?,?,date('now'))")
    .run(request.member_id,request.amount,`${request.method} | ${request.payer_phone} | Ref: ${request.reference}`);
   db.prepare("UPDATE payment_requests SET status='approved',reviewed_at=?,review_note='' WHERE id=?").run(now,id);
  }else{
   db.prepare("UPDATE payment_requests SET status='rejected',reviewed_at=?,review_note=? WHERE id=?")
    .run(now,String(req.body?.note||"Imekataliwa na Admin").slice(0,250),id);
  }
 });
 review();
 res.json({ok:true,status:decision==="approve"?"approved":"rejected"});
});

app.listen(PORT,()=>console.log(`Nzega Kachoma Group: http://localhost:${PORT}`));
