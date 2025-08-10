import express from "express";
import jwt from "jsonwebtoken";
const app = express();

app.use(express.json()); //This middleware parses incoming JSON

const users = [
  {
    id: "1",
    username: "john",
    password: "John0908",
    isAdmin: true,
  },
  {
    id: "2",
    username: "jane",
    password: "Jane0908",
    isAdmin: false,
  },
];

// -------------------- CONFIG -------------------- //
const JWT_SECRET_KEY = "mySecretKey";
const JWT_REFRESH_SECRET_KEY = "myRefreshSecretKey";
const JWT_EXPIRES_IN = "15s"; // short expiry for demo

const generateAccessToken = (user) =>
  jwt.sign({ id: user.id, isAdmin: user.isAdmin }, JWT_SECRET_KEY, {
    expiresIn: "5s",
  });

// Why we created RefreshToken -> As the accessToken expires after time user will have to login again and again
// So are access token expires we will automatically call the refreshToken
const generateRefreshToken = (user) =>
  jwt.sign({ id: user.id, isAdmin: user.isAdmin }, JWT_REFRESH_SECRET_KEY);

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(404).json({ message: "You are not authenticated" });
  }

  const token = authHeader.split(" ")[1];
  jwt.verify(token, JWT_SECRET_KEY, (err, user) => {
    //decoded (aka user in your code) -> Type : object
    //This is the payload that was encoded into the JWT. It's what you get if the token is valid.
    //Decoded token payload: { id: '123', isAdmin: true, iat: 1691938123 }

    if (err) return res.status(403).json("Token is not valid!");
    req.user = user;
  });

  next();
};

// When you create refreshToken store inside it
//After logout delete the tokens
let refreshTokens = [];

app.post("/api/refresh", (req, res) => {
  //Get the refresh token from the user
  const refreshToken = req.body.token; 

  //Error if there is no refreshToken or it's not valid
  //To check if its valid or not check from DB, here i used array
  if (!refreshToken) {
    return res.status(401).json("You are not authenticated!");
  }
  if (!refreshTokens.includes(refreshToken)) {
    return res.status(403).json("Refresh token is not valid");
  }
  jwt.verify(refreshToken, JWT_REFRESH_SECRET_KEY, (err, user) => {
    if (err) {
      return res.status(404).json("");
    }

    //Remove old refresh token or invalidate it
    refreshTokens = refreshTokens.filter((token) => token !== refreshToken); // Filtered the old refresh token

    //Generate new access and refresh token
    //user is the payload which is decoded by refresh secret key
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    refreshTokens.push(newRefreshToken);

    res.status(200).json({
      newAccessToken: newAccessToken,
      newRefreshToken: newRefreshToken,
    });
  });
});

app.post("/api/login", (req, res) => {
  const { username, password } = req.body;
  const user = users.find(
    (user) => username === user.username && password === user.password
  );

  if (user) {
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    refreshTokens.push(refreshToken);

    res.json({
      username: user.username,
      isAdmin: user.isAdmin,
      accessToken: accessToken,
      refreshToken: refreshToken,
    });
  } else {
    res.status(400).json("Username or password incorrect!");
  }
});

app.delete("/api/user/:userId", verifyToken, (req, res) => {
  // req.body is undefined in DELETE because the method usually doesn’t include a body.
  // console.log(req.user); { id: '1', isAdmin: true, iat: 1754651289 }
  if (req.user.id === req.params.userId || req.user.isAdmin) {
    res.status(200).json("User has been deleted");
  } else {
    res.status(403).json("You are not allowed to delete this user!");
  }
});

app.post("/api/logout", verifyToken, (req, res) => {
  //As we are usig verifyToken so inside the POST request of this pass authorization inside the header as key
  //ans value as Bearer JWT_ACCESS_TOKEN
  const refreshToken = req.body.token;
  refreshTokens = refreshTokens.filter((token) => token !== refreshToken);
  res.status(200).json("You logged out successfully");
});

app.listen(5000, () => {
  console.log("Backend is running");
});
