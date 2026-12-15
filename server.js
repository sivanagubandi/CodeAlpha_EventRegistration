const express=require('express');
const {DatabaseSync}=require('node:sqlite');
const {randomBytes,scryptSync,timingSafeEqual}=require('node:crypto');
function createApp(file='events.db'){
 const db=new DatabaseSync(file);
 db.exec(`PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,password TEXT);
 CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,title TEXT,date TEXT,capacity INTEGER);
 CREATE TABLE IF NOT EXISTS registrations(user_id INTEGER REFERENCES users(id),event_id INTEGER REFERENCES events(id),PRIMARY KEY(user_id,event_id));
 INSERT OR IGNORE INTO events VALUES(1,'Backend Workshop','2027-02-10',30),(2,'Coding Meetup','2027-02-15',20);`);
 const sessions=new Map(),app=express();app.use(express.json());app.use(express.static('public'));
 app.post('/api/signup',(req,res)=>{const {email,password}=req.body||{};if(typeof email!=='string'||!/^\S+@\S+\.\S+$/.test(email)||typeof password!=='string'||password.length<8||password.length>128)return res.status(400).json({error:'Valid email and password of 8–128 characters required'});const salt=randomBytes(16).toString('hex');try{db.prepare('INSERT INTO users(email,password) VALUES (?,?)').run(email.toLowerCase(),salt+':'+scryptSync(password,salt,64).toString('hex'));res.sendStatus(201)}catch{res.status(409).json({error:'Account exists'})}});
 app.post('/api/login',(req,res)=>{const {email,password}=req.body||{};if(typeof email!=='string'||typeof password!=='string'||password.length>128)return res.sendStatus(400);const u=db.prepare('SELECT * FROM users WHERE email=?').get(email.toLowerCase());if(!u)return res.sendStatus(401);const [salt,hash]=u.password.split(':');if(!timingSafeEqual(Buffer.from(hash,'hex'),scryptSync(password,salt,64)))return res.sendStatus(401);const token=randomBytes(32).toString('hex');sessions.set(token,{id:u.id,expires:Date.now()+86400000});res.json({token})});
 function auth(req,res,next){const token=(req.get('authorization')||'').replace(/^Bearer /,'');const s=sessions.get(token);if(!s||s.expires<Date.now()){sessions.delete(token);return res.sendStatus(401)}req.user=s.id;next()}
 app.get('/api/events',(req,res)=>res.json(db.prepare('SELECT * FROM events').all()));
 app.get('/api/events/:id',(req,res)=>{const e=db.prepare('SELECT * FROM events WHERE id=?').get(req.params.id);return e?res.json(e):res.sendStatus(404)});
 app.post('/api/events/:id/register',auth,(req,res)=>{const e=db.prepare('SELECT * FROM events WHERE id=?').get(req.params.id);if(!e)return res.sendStatus(404);if(db.prepare('SELECT COUNT(*) AS n FROM registrations WHERE event_id=?').get(e.id).n>=e.capacity)return res.status(409).json({error:'Event full'});try{db.prepare('INSERT INTO registrations VALUES (?,?)').run(req.user,e.id);res.sendStatus(201)}catch{res.status(409).json({error:'Already registered'})}});
 app.get('/api/registrations',auth,(req,res)=>res.json(db.prepare('SELECT events.* FROM events JOIN registrations ON events.id=registrations.event_id WHERE user_id=?').all(req.user)));
 app.delete('/api/registrations/:id',auth,(req,res)=>res.sendStatus(db.prepare('DELETE FROM registrations WHERE user_id=? AND event_id=?').run(req.user,req.params.id).changes?204:404));
 app.locals.db=db;return app;
}
if(require.main===module)createApp().listen(process.env.PORT||3000);
module.exports={createApp};
