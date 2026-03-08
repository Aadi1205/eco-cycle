const User = require("../models/User");

exports.getLeaderboard = async(req,res)=>{

const users = await User.find()
.sort({points:-1})
.limit(10);

res.render("leaderboard",{users});

};