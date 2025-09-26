const jwt = require("jsonwebtoken");

const authentication = async (req, res, next) => {
  const accessToken = req.cookies.access_token;
  let token = accessToken ||  req.headers?.authorization?.split(" ")[1];
  if (!token) {
    return res
      .status(400)
      .send({ status: false, message: "Token is Required"});
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decodedToken) => {
    if (err) {
      return res.status(401).send({ status: false, message: err.message });
    } else {
      req.decodedToken = decodedToken;
      next();
    }
  });
};

// Authorization for TENDER_PARTICIPANT
const tenderParticipantAuthorization = async(req, res, next) => {
  try {
    const { user_type } = req.decodedToken;
    if(user_type !== "TENDER_PARTICIPANT") {
      return res.status(403).send({status: false, message: "You are not authorized as Tender Participant"})
    } else {
      next()
    }
  } catch (error) {
    return res.status(500).send({status:false, message:"Server Error."})
  }
}

const authorization = async(req,res,next)=>{
try {
  const { user_type } = req.decodedToken.data;
  if(user_type !== "Recruiter"){
    return res.status(403).send({status: false, message: "You are not Authorized"})
  }else{
    next()
  }
} catch (error) {
  return res.status(500).send({status:false, message:"Server Error."})
}
}

const adminCheck = async(req, res, next)=>{
  try {
    const { user_type } = req.decodedToken.data;
    if(user_type !== "Admin"){
      return res.status(403).send({status:false, message:"You are not Authorized"})
    }else{
      next()
    }
    
  } catch (error) {
    return res.status(500).send({status:false, message:"Server Error."})
  }
}

const optionalAuth = (req, res, next) => {
  // Try to get token from cookie or Authorization header
  const cookieToken = req.cookies?.access_token;
  const headerAuth = req.headers?.authorization;

  let token;

  if (cookieToken) {
    token = cookieToken; // Token from cookie is raw
  } else if (headerAuth && headerAuth.startsWith('Bearer ')) {
    token = headerAuth.split(' ')[1]; // Extract token from header
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded; // Attach decoded token to req.user
    } catch (err) {
      // Invalid token – ignore and treat as unauthenticated
    }
  }

  next(); // Always proceed
};



module.exports = {authentication,tenderParticipantAuthorization,authorization,adminCheck ,optionalAuth}
