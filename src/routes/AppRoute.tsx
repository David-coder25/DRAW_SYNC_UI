import { Route, Routes } from "react-router";
import Home from "../pages/Home";
import WhiteBoard from "../pages/WhiteBoard";
import LobbyScreen from "../pages/Lobby";

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/:roomId" element={<Home />} />
      <Route path="/room/:roomId" element={<WhiteBoard />} />
      <Route path="/lobby/:roomId" element={<LobbyScreen />} />
      <Route path="/lobby" element={<LobbyScreen />} />
    </Routes>
  );
};

export default AppRoutes;
