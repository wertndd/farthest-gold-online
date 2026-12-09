// Farthest Gold 3D — простой сервер комнат (без игровой боевой логики)
// Установка: npm install
// Запуск: npm start
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
const rooms = new Map();
function makeCode(){ let c; do { c=String(Math.floor(10000+Math.random()*90000)); } while(rooms.has(c)); return c; }
function publicPlayers(room){ return [...room.players.values()].map(p=>({id:p.id,name:p.name})); }
function sendPlayers(code){ const room=rooms.get(code); if(!room)return; io.to(code).emit('players-update',{players:publicPlayers(room)}); }
function removeFromRoom(socket){ const code=socket.data.room; if(!code)return; const room=rooms.get(code); if(room){ room.players.delete(socket.id); socket.leave(code); if(room.players.size===0)rooms.delete(code); else sendPlayers(code); } socket.data.room=null; }
app.get('/',(req,res)=>res.send('Farthest Gold room server is online.'));
app.get('/health',(req,res)=>res.json({ok:true,rooms:rooms.size}));
io.on('connection',socket=>{
 socket.on('create-room',data=>{
  removeFromRoom(socket); const code=makeCode(); const name=String(data?.name||'Игрок').trim().slice(0,16)||'Игрок';
  const room={players:new Map()}; rooms.set(code,room); room.players.set(socket.id,{id:socket.id,name}); socket.data.room=code; socket.join(code);
  socket.emit('room-created',{code}); sendPlayers(code);
 });
 socket.on('join-room',data=>{
  const code=String(data?.code||''); const room=rooms.get(code);
  if(!/^\d{5}$/.test(code)||!room){socket.emit('room-error',{message:'Комната не найдена. Проверь код.'});return;}
  if(room.players.size>=8){socket.emit('room-error',{message:'В комнате уже 8 игроков.'});return;}
  removeFromRoom(socket); const name=String(data?.name||'Игрок').trim().slice(0,16)||'Игрок';
  room.players.set(socket.id,{id:socket.id,name}); socket.data.room=code; socket.join(code);
  socket.emit('room-joined',{code,players:publicPlayers(room)}); sendPlayers(code);
 });
 socket.on('leave-room',()=>removeFromRoom(socket));
 socket.on('disconnect',()=>removeFromRoom(socket));
});
const PORT=process.env.PORT||3000;
server.listen(PORT,'0.0.0.0',()=>console.log('Room server listening on '+PORT));
