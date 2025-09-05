const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");

const app = express();
app.use(cors());
app.use(bodyParser.json());

// ========== In-Memory Data ==========
let products = [
  { id:"p1", title:"Smartphone", price:15999, category:"Electronics",
    image:"https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80",
    desc:"Latest smartphone with high-resolution display and powerful processor.", stock:25 },
  { id:"p2", title:"Wireless Headphones", price:2999, category:"Electronics",
    image:"https://images.unsplash.com/photo-1518444065433-7db67de8d7c5?auto=format&fit=crop&w=1200&q=80",
    desc:"Over-ear wireless headphones with noise cancellation and 20h battery life.", stock:20 },
  { id:"p3", title:"Coffee Maker", price:3499, category:"Home",
    image:"https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=1200&q=80",
    desc:"Brew hot coffee in minutes with auto-shutoff.", stock:15 },
  { id:"p4", title:"Running Shoes", price:2199, category:"Fashion",
    image:"https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=1200&q=80",
    desc:"Lightweight shoes with breathable mesh and cushioned sole.", stock:30 }
];

let users = [
  { id:"u1", name:"Admin", email:"admin@example.com", password:"admin123", role:"admin" }
];

let carts = {};   // { [email]: [{id, qty}] }
let orders = [];

const uuid = () => "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{
  const r = Math.random()*16|0, v = c==="x"?r:(r&0x3|0x8); return v.toString(16);
});

// ========== Routes ==========

// Products
app.get("/api/products",(req,res)=> res.json(products));

// Users
app.get("/api/users",(req,res)=> res.json(users.map(({password,...u})=>u)));
app.post("/api/users/register",(req,res)=>{
  const { name="", email, password } = req.body;
  if(!email||!password) return res.status(400).json({error:"Email & password required"});
  if(users.some(u=>u.email===email)) return res.status(409).json({error:"Email already exists"});
  users.push({id:uuid(), name, email, password, role:"user"});
  res.json({ok:true});
});
app.post("/api/users/login",(req,res)=>{
  const { email, password } = req.body;
  const u=users.find(x=>x.email===email && x.password===password);
  if(!u) return res.status(401).json({error:"Invalid credentials"});
  const {password:_,...safe}=u;
  res.json(safe);
});

// Cart
app.get("/api/cart/:email",(req,res)=>{
  res.json(carts[req.params.email]||[]);
});
app.post("/api/cart/add",(req,res)=>{
  const { email, productId, quantity } = req.body;
  if(!email||!productId||!quantity) return res.status(400).json({error:"email, productId, quantity required"});
  const p=products.find(x=>x.id===productId);
  if(!p) return res.status(404).json({error:"Product not found"});
  let cart=(carts[email]||[]).slice();
  const it=cart.find(i=>i.id===productId);
  const newQty=Math.max(0,(it?.qty||0)+Number(quantity));
  if(newQty>p.stock) return res.status(400).json({error:"Exceeds stock"});
  if(newQty===0){
    carts[email]=cart.filter(i=>i.id!==productId);
  } else {
    if(it) it.qty=newQty; else cart.push({id:productId, qty:newQty});
    carts[email]=cart;
  }
  res.json({ok:true});
});

// Orders
app.post("/api/orders",(req,res)=>{
  const { items, total, userEmail, customer } = req.body;
  if(!Array.isArray(items)||!userEmail) return res.status(400).json({error:"Invalid order"});
  for(const it of items){
    const p=products.find(x=>x.id===it.id);
    if(!p||it.qty>p.stock) return res.status(400).json({error:"Stock not available"});
  }
  for(const it of items){
    const p=products.find(x=>x.id===it.id);
    p.stock-=it.qty;
  }
  const order={id:uuid(), userEmail, items, total:Number(total)||0, status:"PLACED", customer, createdAt:new Date().toISOString()};
  orders.push(order);
  carts[userEmail]=[];
  res.json(order);
});
app.get("/api/orders/:email",(req,res)=>{
  res.json(orders.filter(o=>o.userEmail===req.params.email));
});

// Admin Products
app.post("/api/admin/products",(req,res)=>{
  const { id, title, price, category, image, desc, stock } = req.body;
  if(id){
    const p=products.find(x=>x.id===id);
    if(!p) return res.status(404).json({error:"Not found"});
    Object.assign(p,{title,category,image,desc,price:Number(price)||0,stock:Number(stock)||0});
    res.json(p);
  } else {
    const p={id:uuid(), title, category, image, desc, price:Number(price)||0, stock:Number(stock)||0};
    products.push(p);
    res.json(p);
  }
});
app.delete("/api/admin/products/:id",(req,res)=>{
  const before=products.length;
  products=products.filter(p=>p.id!==req.params.id);
  if(products.length===before) return res.status(404).json({error:"Not found"});
  res.json({ok:true});
});
// Root Welcome Route
app.get("/", (req, res) => {
  res.send("✅ MiniShop API is running! Try /api/products");
});

// Start Server
const PORT = process.env.PORT || 3000;
app.listen(PORT,()=>console.log(`✅ Backend running on http://localhost:${PORT}`));
