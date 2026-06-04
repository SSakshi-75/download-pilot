import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';

const Register = () => {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [password, setPassword] = useState('');
  const { register } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await register(name, contact, password);
      toast.success("Account created successfully! Please log in.");
      // Automatically redirect to login after successful registration
      navigate('/login');
    } catch (err) {
      toast.error(err.message || 'Registration failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-bg dark:bg-zinc-950 transition-colors duration-500 relative overflow-hidden p-4">
      {/* Decorative Gradient Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-brand-green/10 dark:bg-zinc-800/30 rounded-full blur-3xl mix-blend-multiply dark:mix-blend-overlay"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-brand-green/20 dark:bg-zinc-800/30 rounded-full blur-3xl mix-blend-multiply dark:mix-blend-overlay"></div>

      <div className="relative z-10 bg-brand-card/70 dark:bg-zinc-900/70 backdrop-blur-2xl p-6 sm:p-8 rounded-3xl shadow-2xl border border-brand-border-light/30 dark:border-zinc-800/50 w-full max-w-md transition-all">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-extrabold tracking-tight text-brand-purple dark:text-white mb-1">Create Account</h2>
          <p className="text-brand-purple-muted dark:text-zinc-400 text-sm font-medium">Unlock lightning-fast, seamless downloads.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
          <div className="space-y-1">
            <label className="block text-brand-purple-muted dark:text-zinc-300 text-sm font-bold ml-1">Name</label>
            <input 
              type="text" 
              className="w-full px-4 py-3 bg-brand-bg/80 dark:bg-zinc-950/50 border border-brand-border-light dark:border-zinc-800 text-brand-purple dark:text-white rounded-2xl focus:outline-none focus:ring-4 focus:ring-brand-purple-light/30 dark:focus:ring-zinc-700 focus:border-brand-purple dark:focus:border-zinc-600 transition-all shadow-inner text-base"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoComplete="off"
              pattern="[A-Za-z\s]+"
              title="Name must contain only letters and spaces."
            />
          </div>
          <div className="space-y-1">
            <label className="block text-brand-purple-muted dark:text-zinc-300 text-sm font-bold ml-1">Contact</label>
            <input 
              type="text" 
              className="w-full px-4 py-3 bg-brand-bg/80 dark:bg-zinc-950/50 border border-brand-border-light dark:border-zinc-800 text-brand-purple dark:text-white rounded-2xl focus:outline-none focus:ring-4 focus:ring-brand-purple-light/30 dark:focus:ring-zinc-700 focus:border-brand-purple dark:focus:border-zinc-600 transition-all shadow-inner text-base"
              value={contact}
              onChange={(e) => {
                const val = e.target.value;
                if (/^\d*$/.test(val) && val.length <= 10) {
                  setContact(val);
                }
              }}
              required
              autoComplete="off"
              pattern="\d+"
              maxLength="10"
              title="Contact must contain only numbers (up to 10 digits)."
            />
          </div>
          <div className="space-y-1">
            <label className="block text-brand-purple-muted dark:text-zinc-300 text-sm font-bold ml-1">Password</label>
            <input 
              type="password" 
              className="w-full px-4 py-3 bg-brand-bg/80 dark:bg-zinc-950/50 border border-brand-border-light dark:border-zinc-800 text-brand-purple dark:text-white rounded-2xl focus:outline-none focus:ring-4 focus:ring-brand-purple-light/30 dark:focus:ring-zinc-700 focus:border-brand-purple dark:focus:border-zinc-600 transition-all shadow-inner text-base"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="new-password"
              minLength="6"
              maxLength="16"
              title="Password must be between 6 and 16 characters."
            />
          </div>
          <button 
            type="submit" 
            className="w-full mt-2 bg-gradient-to-r from-brand-green to-brand-green-hover text-white font-bold py-3 px-8 rounded-2xl shadow-lg hover:shadow-xl hover:translate-y-[-2px] active:translate-y-[1px] transition-all duration-200 outline-none focus:ring-4 focus:ring-brand-green/50"
          >
            Register
          </button>
        </form>
        
        <div className="mt-6 text-center pt-4 border-t border-brand-border dark:border-zinc-800/50">
          <p className="text-brand-purple-muted dark:text-zinc-400 font-medium">
            Already have an account?{' '}
            <Link to="/login" className="text-brand-purple hover:text-brand-purple-hover dark:text-zinc-100 dark:hover:text-white font-bold transition-colors">
              Log in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
