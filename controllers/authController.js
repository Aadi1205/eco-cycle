const User = require("../models/User");
const bcrypt = require("bcryptjs");

exports.register = async(req,res)=>{

const hashed = await bcrypt.hash(req.body.password,10);

const user = new User({

name:req.body.name,
email:req.body.email,
password:hashed,
role:req.body.role

});

await user.save();

res.redirect("/login");

};

exports.login = async(req,res)=>{

const user = await User.findOne({email:req.body.email});

if(!user) return res.send("User not found");

const valid = await bcrypt.compare(req.body.password,user.password);

if(!valid) return res.send("Wrong password");

req.session.user = user;

res.redirect("/dashboard");

};

exports.logout = (req,res)=>{

req.session.destroy();

res.redirect("/");

};