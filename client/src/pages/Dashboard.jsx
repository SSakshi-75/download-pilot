import React, { useContext, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../api/apiClient';
import Layout from '../components/Layout';
import Loader from '../components/Loader';
import { toast } from 'react-toastify';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [url, setUrl] = useState('');
  const [quality, setQuality] = useState('auto');
  const [loading, setLoading] = useState(false);

  const handleDownloadSubmit = async (e) => {
    e.preventDefault();
    if (!url) return;
    
    // Parse multiple URLs split by newlines, spaces, or commas
    const urls = url.split(/[\n, ]+/).filter(u => u.trim() !== '');
    
    if (urls.length === 0) return;

    setLoading(true);
    try {
      for (const u of urls) {
        await api.post('/download', { url: u, quality });
      }
      
      setUrl('');
      toast.success(`Successfully added ${urls.length} download(s) to queue!`);
      navigate('/downloads');
    } catch (error) {
      console.error('Download request failed', error);
      toast.error('Failed to request download. Ensure URL is correct.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      {user ? (
        <div className="max-w-3xl mx-auto mt-6 sm:mt-10 p-6 bg-brand-card dark:bg-zinc-900 border border-brand-border dark:border-zinc-700/50 rounded-3xl shadow-xl">
          <h3 className="text-xl font-bold text-brand-purple dark:text-zinc-100 mb-4">Add New Download</h3>
          <form onSubmit={handleDownloadSubmit} className="flex flex-col sm:flex-row gap-3">
            <input 
              type="text"
              placeholder="Paste YouTube Video URL here..."
              className="flex-grow p-3.5 border border-brand-border dark:border-zinc-700 bg-brand-bg/50 dark:bg-zinc-950/50 text-brand-purple dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-purple/30 dark:focus:ring-zinc-600 transition-all shadow-inner text-sm"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-brand-purple-muted dark:text-zinc-400 font-medium pointer-events-none">
                Quality:
              </div>
              <select
                value={quality}
                onChange={(e) => setQuality(e.target.value)}
                className="p-3.5 pl-[70px] pr-8 border border-brand-border dark:border-zinc-700 bg-brand-bg/50 dark:bg-zinc-950/50 text-brand-purple dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-purple/30 dark:focus:ring-zinc-600 transition-all shadow-inner text-sm font-bold min-w-[160px] appearance-none"
              >
              <option value="1080p_premium" className="bg-white dark:bg-zinc-900 text-brand-purple dark:text-zinc-100">1080p Premium HD</option>
              <option value="1080p" className="bg-white dark:bg-zinc-900 text-brand-purple dark:text-zinc-100">1080p HD</option>
              <option value="720p" className="bg-white dark:bg-zinc-900 text-brand-purple dark:text-zinc-100">720p</option>
              <option value="480p" className="bg-white dark:bg-zinc-900 text-brand-purple dark:text-zinc-100">480p</option>
              <option value="360p" className="bg-white dark:bg-zinc-900 text-brand-purple dark:text-zinc-100">360p</option>
              <option value="240p" className="bg-white dark:bg-zinc-900 text-brand-purple dark:text-zinc-100">240p</option>
              <option value="144p" className="bg-white dark:bg-zinc-900 text-brand-purple dark:text-zinc-100">144p</option>
              <option value="auto" className="bg-white dark:bg-zinc-900 text-brand-purple dark:text-zinc-100">Auto</option>
              <option value="audio" className="bg-white dark:bg-zinc-900 text-brand-purple dark:text-zinc-100">Audio (MP3)</option>
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-brand-purple-muted dark:text-zinc-400">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
              </div>
            </div>
            <button 
              type="submit" 
              disabled={loading}
              className="whitespace-nowrap bg-gradient-to-r from-brand-green to-brand-green-hover text-white px-8 py-3.5 rounded-xl shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 transition-all font-bold text-sm flex items-center justify-center"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Adding...
                </>
              ) : 'Download'}
            </button>
          </form>
        </div>
      ) : (
        <div className="bg-brand-card dark:bg-zinc-900 p-6 rounded-3xl shadow-xl border border-brand-border-light dark:border-zinc-800 transition-colors h-64 flex items-center justify-center">
          <Loader message="Loading user data..." />
        </div>
      )}
    </Layout>
  );
};

export default Dashboard;
