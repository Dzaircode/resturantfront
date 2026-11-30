import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { HashRouter } from "react-router-dom";
import RoleRouter from './routes/RoleRouter'
import Authservice from './shared/context/Authservice'
import { NotificationProvider } from './shared/context/NotificationContext'
import './shared/api/axiosInstance'; // Initialize global axios interceptors


createRoot(document.getElementById('root')!).render(
  <HashRouter>
  <StrictMode>
    <Authservice>
      <NotificationProvider>
        <RoleRouter />
      </NotificationProvider>
    </Authservice>
  </StrictMode>
  </HashRouter>
)
