function isLoggedIn(req, res, next) {
  if (req.session.user) {
    next();
  } else {
    res.redirect("/login");
  }
}

module.exports = function(req,res,next){

if(!req.session.user){
return res.redirect("/login");
}

next();

};

module.exports = isLoggedIn;
