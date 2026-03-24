const jwt = require("jsonwebtoken");

const artisanMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "No token provided" });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, process.env.jwtKey);
         req.user = decoded;     
         req.role = decoded.role;
         console.log("User Role:", req.role);

        if (req.role !== "recruiter") {
            return res.status(403).json({ message: "Access denied: recruiters only",requiredRole:"recruiter",yourRole:req.role });
            
        }

        req.user = decoded;
        next();

    } catch (err) {
        return res.status(401).json({ message: "Invalid token" });
    }
};

module.exports = artisanMiddleware;