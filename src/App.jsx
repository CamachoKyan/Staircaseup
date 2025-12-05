import { Routes, Route } from "react-router-dom";
import PrivateRoute from "./components/PrivateRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import UserProfile from "./pages/UserProfile";
import SearchPage from "./pages/SearchPage";
import Panel from "./pages/Admin/Panel";
import Home from "./pages/Home";
import BookPage from "./pages/BookPage"
import BookList from "./pages/BookList"

import Background3D from "./components/Background";


export default function App() {
  return (
    <> 
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/profile" element={<UserProfile />} />
      <Route path="/search" element={<SearchPage />} />

      <Route path="/libro/:bookSlug" element={<BookPage />} />
      <Route path="/libros" element={<BookList />} />

      <Route path="/su" element={<Background3D />} />


      <Route
        path="/panel"
        element={
          <PrivateRoute>
            <Panel />
          </PrivateRoute>
        }
      />
    </Routes></>
  );
}
