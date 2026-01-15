import React from 'react';
import {Routes, Route} from "react-router-dom";
import ProtectedRoute from './components/auth/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import EditorPage from './pages/EditorPage';
import ViewBookPage from './pages/ViewBookPage';
import ProfilePage from './pages/ProfilePage';


export default function App() {
  return (
    <div>
      <Routes>
        {/* public routes */}
        <Route path='/' element={<LandingPage/>}></Route>
        <Route path='/login' element={<LoginPage/>}></Route>
        <Route path='/signup' element={<SignupPage/>}></Route>

        {/* protected routes */}
        <Route path='/dashboard' element={
          <ProtectedRoute>
            <DashboardPage/>
          </ProtectedRoute>
        }/>

        <Route path='/editor/:bookId' element={
          <ProtectedRoute>
            <EditorPage/>
          </ProtectedRoute>
        }/>

        <Route path='/view-book/:bookId' element={
          <ProtectedRoute>
            <ViewBookPage/>
          </ProtectedRoute>
        }/>

        <Route path='/profile' element={
          <ProtectedRoute>
            <ProfilePage/>
          </ProtectedRoute>
        }/>
      </Routes>
    </div>
  )
}
