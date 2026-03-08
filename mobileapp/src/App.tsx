import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { CatalogProvider } from '@/contexts/CatalogContext';
import Layout from './components/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Profiles from './pages/Profiles';
import Details from './pages/Details';
import Player from './pages/Player';
import LiveTV from './pages/LiveTV';
import Sports from './pages/Sports';
import Settings from './pages/Settings';
import Devices from './pages/Devices';
import Security from './pages/Security';
import Kids from './pages/Kids';
import Movies from './pages/Movies';
import Series from './pages/Series';

export default function App() {
  return (
    <AuthProvider>
      <CatalogProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="login" element={<Login />} />
              <Route path="profiles" element={<Profiles />} />
              <Route path="details/:type/:id" element={<Details />} />
              <Route path="player/:type/:id" element={<Player />} />
              <Route path="live" element={<LiveTV />} />
              <Route path="sports" element={<Sports />} />
              <Route path="settings" element={<Settings />} />
              <Route path="devices" element={<Devices />} />
              <Route path="security" element={<Security />} />
              <Route path="kids" element={<Kids />} />
              <Route path="movies" element={<Movies />} />
              <Route path="series" element={<Series />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </CatalogProvider>
    </AuthProvider>
  );
}
