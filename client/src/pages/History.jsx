import React, { useState, useEffect, useRef } from 'react';
import api from '../api/apiClient';
import Layout from '../components/Layout';
import ConfirmModal from '../components/ConfirmModal';
import { toast } from 'react-toastify';

const History = () => {
  const [downloads, setDownloads] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [downloadToCancel, setDownloadToCancel] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const dropdownRef = useRef(null);
  const limit = 10;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setActiveDropdownId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const [isPolling, setIsPolling] = useState(true);

  useEffect(() => {
    fetchDownloads();
    let intervalId;
    if (isPolling) {
      intervalId = setInterval(() => {
        fetchDownloads();
      }, 2000);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [page, isPolling]);

  const fetchDownloads = async (manual = false) => {
    if (manual) setIsRefreshing(true);
    try {
      const response = await api.get(`/download?page=${page}&limit=${limit}&type=history&t=${Date.now()}`);
      const fetchedDownloads = response.data.downloads || [];
      setDownloads(fetchedDownloads);
      setTotalPages(response.data.totalPages || 1);

      // Determine if we need to keep polling
      const hasActive = fetchedDownloads.some(d => ['waiting', 'pending', 'downloading', 'paused'].includes(d.status));
      setIsPolling(hasActive);
    } catch (error) {
      console.error('Failed to fetch downloads', error);
    } finally {
      if (manual) {
        setTimeout(() => setIsRefreshing(false), 500); // Add a small delay so user sees the spinner
      }
    }
  };

  const handlePause = async (id) => {
    try {
      await api.post(`/download/pause/${id}`);
      toast.info("Download paused");
      fetchDownloads();
    } catch (error) {}
  };

  const handleResume = async (id) => {
    try {
      await api.post(`/download/resume/${id}`);
      toast.success("Download resumed");
      fetchDownloads();
    } catch (error) {}
  };

  const handleCancelClick = (id) => {
    setDownloadToCancel(id);
    setIsCancelModalOpen(true);
  };

  const confirmCancel = async () => {
    if (!downloadToCancel) return;
    setIsCancelModalOpen(false);
    try {
      await api.post(`/download/cancel/${downloadToCancel}`);
      toast.error("Download cancelled");
      fetchDownloads();
    } catch (error) {}
    setDownloadToCancel(null);
  };

  const handleDeleteItem = async (id) => {
    try {
      await api.delete(`/download/${id}`);
      toast.success("Download deleted successfully");
      fetchDownloads();
    } catch (error) {
      toast.error("Failed to delete download");
    }
  };

  const handleClearHistory = async () => {
    setIsClearModalOpen(false);
    try {
      await api.delete('/download/clear');
      toast.success("Downloads cleared successfully");
      fetchDownloads(true);
    } catch (error) {
      toast.error("Failed to clear downloads");
    }
  };

  const handleViewFolder = async (id) => {
    try {
      await api.post(`/download/open-folder/${id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to open folder");
    }
  };

  const formatBytes = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatTime = (seconds) => {
    if (!seconds) return '--:--';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) return `${h}h ${m}m ${s}s`;
    return `${m}m ${s}s`;
  };

  const getDownloadDuration = (d) => {
    if (d.status === 'completed' && d.startedAt && d.completedAt) {
      const ms = new Date(d.completedAt) - new Date(d.startedAt);
      return formatTime(ms / 1000);
    }
    if (d.status === 'downloading') {
      return formatTime(d.timeRemaining) + ' ETA';
    }
    if (d.status === 'paused') {
      return 'Paused';
    }
    return '--';
  };

  const getYouTubeId = (url) => {
    try {
      const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&]{11})/);
      return match ? match[1] : null;
    } catch {
      return null;
    }
  };

  return (
    <Layout>
      <div className="w-full mt-6 sm:mt-10">
        <div className="flex justify-between items-end mb-6">
          <h3 className="text-2xl font-bold text-brand-purple dark:text-white">History</h3>
          <div className="flex space-x-4">
            <button 
              onClick={() => setIsClearModalOpen(true)}
              className="text-sm flex items-center space-x-1 text-red-500 hover:text-red-600 hover:underline font-medium transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              <span>Clear History</span>
            </button>
          </div>
        </div>

        {downloads.length > 0 ? (
          <>
            <div className="bg-brand-card dark:bg-zinc-900 rounded-3xl shadow-xl border border-brand-border dark:border-zinc-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-brand-bg dark:bg-zinc-800 border-b border-brand-border dark:border-zinc-700">
                      <th className="p-4 font-bold text-brand-purple dark:text-zinc-200">Video Name</th>
                      <th className="p-4 font-bold text-brand-purple dark:text-zinc-200">Date & Time</th>
                      <th className="p-4 font-bold text-brand-purple dark:text-zinc-200">Size</th>
                      <th className="p-4 font-bold text-brand-purple dark:text-zinc-200">Status</th>
                      <th className="p-4 font-bold text-brand-purple dark:text-zinc-200 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {downloads.map((d) => (
                      <tr key={d._id} className="border-b border-brand-border dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                        <td className="p-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-brand-purple dark:text-zinc-100 max-w-xs truncate" title={d.filename}>
                              {d.filename || 'Unknown Video'}
                            </span>
                            <a href={d.url} target="_blank" rel="noreferrer" className="text-xs text-blue-500 hover:underline truncate max-w-xs" title={d.url}>
                              {d.url}
                            </a>
                          </div>
                        </td>
                        <td className="p-4 text-sm font-medium text-brand-purple-muted dark:text-zinc-400">
                          <div className="flex flex-col">
                            <span className="font-semibold text-brand-purple dark:text-zinc-300">{new Date(d.createdAt).toLocaleDateString()}</span>
                            <span className="text-xs text-brand-purple-muted dark:text-zinc-500">{new Date(d.createdAt).toLocaleTimeString()}</span>
                          </div>
                        </td>
                        <td className="p-4 text-sm font-medium text-brand-purple-muted dark:text-zinc-400">
                          {formatBytes(d.fileSize)}
                        </td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 inline-flex text-xs font-bold rounded-md uppercase tracking-wide
                            ${d.status === 'completed' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 
                              d.status === 'failed' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 
                              d.status === 'cancelled' ? 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400' :
                              d.status === 'paused' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                              'bg-brand-purple/10 text-brand-purple dark:bg-brand-purple/20 dark:text-brand-purple-light animate-pulse'}`}>
                            {d.status}
                          </span>
                          {d.status === 'downloading' && (
                            <div className="text-[11px] font-bold text-brand-purple-muted mt-1">
                              {d.progress || 0}% • {formatBytes(d.speed)}/s
                            </div>
                          )}
                        </td>
                        <td className="p-4 text-left">
                          <div className="flex items-center justify-start space-x-6">
                            {d.status === 'completed' && (
                              <button onClick={() => handleViewFolder(d._id)} className="text-xs font-bold text-green-600 hover:underline">View</button>
                            )}
                            {d.status === 'downloading' && d.resumable !== false && (
                              <button onClick={() => handlePause(d._id)} className="text-xs font-bold text-yellow-600 hover:underline">Pause</button>
                            )}
                            {d.status === 'paused' && (
                              <button onClick={() => handleResume(d._id)} className="text-xs font-bold text-blue-600 hover:underline">Resume</button>
                            )}
                            {['downloading', 'paused'].includes(d.status) && (
                              <button onClick={() => handleCancelClick(d._id)} className="text-xs font-bold text-red-600 hover:underline">Cancel</button>
                            )}
                            {['completed', 'failed', 'cancelled'].includes(d.status) && (
                              <button onClick={() => handleDeleteItem(d._id)} className="text-xs font-bold text-red-600 hover:underline">Delete</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row justify-between items-center mt-6 gap-4 sm:gap-0">
                <p className="text-sm text-brand-purple-muted dark:text-zinc-400 font-medium">
                  Page <span className="font-bold text-brand-purple dark:text-white">{page}</span> of <span className="font-bold text-brand-purple dark:text-white">{totalPages}</span>
                </p>
                <div className="flex space-x-2">
                  <button 
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className={`px-4 py-2 text-sm font-bold rounded-xl transition-all shadow-sm ${
                      page === 1 
                        ? 'bg-brand-bg text-brand-purple-muted cursor-not-allowed dark:bg-zinc-800 dark:text-zinc-600 opacity-50 shadow-none' 
                        : 'bg-white text-brand-purple border border-brand-border hover:bg-brand-bg hover:shadow-md dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700 dark:hover:bg-zinc-700'
                    }`}
                  >
                    Previous
                  </button>
                  <button 
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className={`px-4 py-2 text-sm font-bold rounded-xl transition-all shadow-sm ${
                      page === totalPages 
                        ? 'bg-brand-bg text-brand-purple-muted cursor-not-allowed dark:bg-zinc-800 dark:text-zinc-600 opacity-50 shadow-none' 
                        : 'bg-white text-brand-purple border border-brand-border hover:bg-brand-bg hover:shadow-md dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700 dark:hover:bg-zinc-700'
                    }`}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="bg-brand-bg dark:bg-zinc-900/50 border-2 border-dashed border-brand-border dark:border-zinc-700 rounded-3xl p-10 text-center transition-colors">
            <p className="text-brand-purple-muted dark:text-zinc-400 italic font-medium">You haven't requested any downloads yet.</p>
          </div>
        )}
      </div>
      
      <ConfirmModal 
        isOpen={isCancelModalOpen}
        title="Cancel Download"
        message="Are you sure you want to cancel this download? This will delete any partial file data and cannot be undone."
        confirmText="Cancel Download"
        onConfirm={confirmCancel}
        onCancel={() => {
          setIsCancelModalOpen(false);
          setDownloadToCancel(null);
        }}
        isDestructive={true}
      />

      <ConfirmModal 
        isOpen={isClearModalOpen}
        title="Clear History"
        message="Are you sure you want to clear your entire download history? This will remove all completed, failed, and cancelled records. Active downloads will not be affected. This action cannot be undone."
        confirmText="Clear History"
        onConfirm={handleClearHistory}
        onCancel={() => setIsClearModalOpen(false)}
        isDestructive={true}
      />
    </Layout>
  );
};

export default History;
