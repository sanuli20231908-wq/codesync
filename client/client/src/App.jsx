import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import Editor from "@monaco-editor/react";

const socket = io("http://localhost:5050", {
  transports: ["websocket", "polling"],
});

function App() {
  const [joined, setJoined] = useState(false);
  const [roomId, setRoomId] = useState("");
  const [username, setUsername] = useState("");
  const [code, setCode] = useState("// Start coding here...");
  const [language, setLanguage] = useState("javascript");
  const [users, setUsers] = useState([]);
  const isRemoteChange = useRef(false);

  useEffect(() => {
    socket.on("connect", () => {
      console.log("Socket connected:", socket.id);
    });

    socket.on("load_code", ({ code, language, users }) => {
      console.log("load_code", { code, language, users });
      setCode(code);
      setLanguage(language);
      setUsers(users);
    });

    socket.on("receive_code", (incomingCode) => {
      console.log("receive_code", incomingCode);
      isRemoteChange.current = true;
      setCode(incomingCode);
    });

    socket.on("receive_language", (incomingLanguage) => {
      console.log("receive_language", incomingLanguage);
      setLanguage(incomingLanguage);
    });

    socket.on("users_update", (updatedUsers) => {
      console.log("users_update", updatedUsers);
      setUsers(updatedUsers);
    });

    return () => {
      socket.off("connect");
      socket.off("load_code");
      socket.off("receive_code");
      socket.off("receive_language");
      socket.off("users_update");
    };
  }, []);

  const joinRoom = () => {
    if (!roomId.trim() || !username.trim()) return;

    socket.emit("join_room", {
      roomId: roomId.trim(),
      username: username.trim(),
    });

    setJoined(true);
  };

  const handleCodeChange = (value) => {
    const newCode = value || "";
    setCode(newCode);

    if (isRemoteChange.current) {
      isRemoteChange.current = false;
      return;
    }

    socket.emit("code_change", { roomId, code: newCode });
  };

  const handleLanguageChange = (e) => {
    const newLanguage = e.target.value;
    setLanguage(newLanguage);
    socket.emit("language_change", { roomId, language: newLanguage });
  };

  if (!joined) {
    return (
      <div className="join-container">
        <h1>CodeSync</h1>
        <p>Real-time collaborative coding room</p>

        <input
          type="text"
          placeholder="Enter your name"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />

        <input
          type="text"
          placeholder="Enter room ID"
          value={roomId}
          onChange={(e) => setRoomId(e.target.value)}
        />

        <button onClick={joinRoom}>Join Room</button>
      </div>
    );
  }

  return (
    <div className="app-container">
      <aside className="sidebar">
        <h2>CodeSync</h2>
        <p>
          <strong>Room:</strong> {roomId}
        </p>
        <p>
          <strong>User:</strong> {username}
        </p>

        <label>Language</label>
        <select value={language} onChange={handleLanguageChange}>
          <option value="javascript">JavaScript</option>
          <option value="java">Java</option>
          <option value="python">Python</option>
          <option value="cpp">C++</option>
        </select>

        <h3>Online Users</h3>
        <ul>
          {users.length > 0 ? (
            users.map((user) => (
              <li key={user.socketId}>{user.username}</li>
            ))
          ) : (
            <li>No users online</li>
          )}
        </ul>
      </aside>

      <main className="editor-section">
        <Editor
          height="100vh"
          theme="vs-dark"
          language={language}
          value={code}
          onChange={handleCodeChange}
        />
      </main>
    </div>
  );
}

export default App;