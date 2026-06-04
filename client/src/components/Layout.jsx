import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import ConfirmModal from './ConfirmModal';
import { toast } from 'react-toastify';

const Layout = ({ children }) => {
  const { user, logout } = useContext(AuthContext);
  const { darkMode, toggleDarkMode } = useContext(ThemeContext);
  const navigate = useNavigate();
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);
  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const handleLogoutClick = () => {
    setIsLogoutModalOpen(true);
  };

  const confirmLogout = () => {
    setIsLogoutModalOpen(false);
    logout();
    toast.info("You have been logged out.");
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-brand-bg dark:bg-zinc-950 text-brand-purple dark:text-white transition-colors duration-200">
      <nav className="bg-brand-card dark:bg-zinc-900 shadow-sm border-b border-brand-border dark:border-zinc-800 px-4 sm:px-8 py-4 relative flex justify-between items-center transition-colors duration-200">
        <div className="flex items-center space-x-2 cursor-pointer z-10" onClick={() => { navigate('/dashboard'); closeMobileMenu(); }}>
          <h1 className="text-2xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-brand-green to-brand-green-hover dark:from-brand-green dark:to-white">
            Velora ✨
          </h1>
        </div>

        {/* Desktop Links */}
        <div className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 space-x-8 items-center z-0">
          <Link to="/dashboard" className="text-brand-purple-muted dark:text-zinc-300 hover:text-brand-purple dark:hover:text-white font-bold text-lg transition-colors">Dashboard</Link>
          <Link to="/downloads" className="text-brand-purple-muted dark:text-zinc-300 hover:text-brand-purple dark:hover:text-white font-bold text-lg transition-colors">Downloads</Link>
          <Link to="/history" className="text-brand-purple-muted dark:text-zinc-300 hover:text-brand-purple dark:hover:text-white font-bold text-lg transition-colors">History</Link>
        </div>

        <div className="flex items-center space-x-2 sm:space-x-4 z-10">
          <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-brand-border dark:hover:bg-zinc-800 transition-colors">
            {darkMode ? (
              <svg className="w-5 h-5 text-zinc-300" fill="currentColor" viewBox="0 0 20 20"><path d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" fillRule="evenodd" clipRule="evenodd"></path></svg>
            ) : (
              <svg className="w-5 h-5 text-brand-purple" fill="currentColor" viewBox="0 0 20 20"><path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z"></path></svg>
            )}
          </button>
          
          {user && (
            <button onClick={handleLogoutClick} className="hidden sm:block text-sm bg-brand-orange hover:bg-orange-600 text-white px-4 py-2 rounded-xl transition-all font-bold shadow-md hover:shadow-lg">
              Logout
            </button>
          )}

          {/* Mobile Menu Toggle Button */}
          {user && (
            <button onClick={toggleMobileMenu} className="md:hidden p-2 rounded-full hover:bg-brand-border dark:hover:bg-zinc-800 transition-colors text-brand-purple dark:text-white">
              {isMobileMenuOpen ? (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
              ) : (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7"></path></svg>
              )}
            </button>
          )}
        </div>
      </nav>

      {/* Mobile Dropdown Menu */}
      {isMobileMenuOpen && user && (
        <div className="md:hidden bg-brand-card dark:bg-zinc-900 border-b border-brand-border dark:border-zinc-800 px-4 py-4 space-y-4 shadow-lg absolute w-full z-50 transition-all duration-300">
          <Link to="/dashboard" onClick={closeMobileMenu} className="block text-brand-purple dark:text-zinc-100 hover:text-brand-purple-hover font-bold text-lg">Dashboard</Link>
          <Link to="/downloads" onClick={closeMobileMenu} className="block text-brand-purple dark:text-zinc-100 hover:text-brand-purple-hover font-bold text-lg">Downloads</Link>
          <Link to="/history" onClick={closeMobileMenu} className="block text-brand-purple dark:text-zinc-100 hover:text-brand-purple-hover font-bold text-lg">History</Link>
          <button onClick={() => { handleLogoutClick(); closeMobileMenu(); }} className="block w-full text-left text-brand-orange font-bold text-lg">
            Logout
          </button>
        </div>
      )}
      <div className="p-4 sm:p-6 max-w-5xl mx-auto mt-2">
        {children}
      </div>

      <ConfirmModal 
        isOpen={isLogoutModalOpen}
        title="Log Out"
        message="Are you sure you want to log out of your account?"
        confirmText="Log Out"
        onConfirm={confirmLogout}
        onCancel={() => setIsLogoutModalOpen(false)}
        isDestructive={true}
      />
    </div>
  );
};

export default Layout;
