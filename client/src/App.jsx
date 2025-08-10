import { useState } from "react";
import axios from "axios";
import { jwtDecode } from "jwt-decode";
import "./App.css";

function App() {
  const [user, setUser] = useState(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [success, setSuccess] = useState(false);

  const refreshToken = async () => {
    try {
      const res = await axios.post("/api/refresh", {
        token: user.refreshToken,
      });
      setUser((prev) => ({
        ...prev,
        accessToken: res.data.newAccessToken,
        refreshToken: res.data.newRefreshToken,
      }));
      return res.data;
    } catch (error) {
      console.log(error);
    }
  };

  const axiosInstance = axios.create();

  /*Yes — you can think of config as the same request object you created when calling axios.delete, axios.post, etc., plus all of Axios’s default settings merged in.
So:
It contains the headers, body (data in Axios terms), method (GET, POST, etc.), URL, params, and other info you passed when making the request.
It also includes extra defaults Axios adds automatically (like base URL, timeout, default headers).
You can read from it (to see what’s being sent) or modify it (to add authentication headers, change URL, etc.) before Axios sends the request. 
*/

  axiosInstance.interceptors.request.use(
    async (config) => {
      //This will run defore every request
      //Done this to check the expire time of the token and call the refresh token before request
      //To find out expiration time of the token use library jt_decode
      let currentDate = new Date();
      if (user?.accessToken) {
        const decodedToken = jwtDecode(user.accessToken);
        if (decodedToken.exp * 1000 < currentDate.getTime()) {
          const data = refreshToken();
          console.log(data.accessToken);
          config.headers["authorization"] = `Bearer ${data.accessToken}`;
        }
      }
      return config;
      // if(decodedToken.exp*1000 < currentDate.getTime())
    },
    (error) => {
      return Promise.reject(error);
    }
  );
  // console.log(jwtDecode(user.accessToken));  {id: '1', isAdmin: true, iat: 1754796443, exp: 1754797343}

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post("/api/login", { username, password });
      //axios because you dont have to refresh token
      //console.log(res.data);
      setUser(res.data);
    } catch (error) {
      console.log(error);
    }
  };

  const handleDelete = async (id) => {
    setSuccess(false);
    setError(false);
    try {
      await axiosInstance.delete(`/api/user/${id}`, {
        headers: {
          authorization: `Bearer ${user.accessToken}`,
        },
      });
      setSuccess(true);
    } catch (error) {
      setError(true);
    }
  };

  return (
    <div className="container">
      {user ? (
        <div className="home">
          <span>
            Welcome to the <b>{user.isAdmin ? "admin" : "user"}</b> dashboard{" "}
            <b>{user.username}</b>.
          </span>
          <span>Delete Users:</span>
          <button className="deleteButton" onClick={() => handleDelete(1)}>
            Delete John
          </button>
          <button className="deleteButton" onClick={() => handleDelete(2)}>
            Delete Jane
          </button>
          {error && (
            <span className="error">
              You are not allowed to delete this user!
            </span>
          )}
          {success && (
            <span className="success">
              User has been deleted successfully...
            </span>
          )}
        </div>
      ) : (
        <div className="login">
          <form onSubmit={handleSubmit}>
            <span className="formTitle">Lama Login</span>
            <input
              type="text"
              placeholder="username"
              onChange={(e) => setUsername(e.target.value)}
            />
            <input
              type="password"
              placeholder="password"
              onChange={(e) => setPassword(e.target.value)}
            />
            <button type="submit" className="submitButton">
              Login
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default App;
