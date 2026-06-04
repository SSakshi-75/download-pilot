import React, { useState, useEffect, useRef } from 'react';
import api from '../api/apiClient';
import Layout from '../components/Layout';
import ConfirmModal from '../components/ConfirmModal';
import { toast } from 'react-toastify';

const Downloads = () => {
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
      const response = await api.get(`/download?page=${page}&limit=${limit}&t=${Date.now()}`);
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
          <h3 className="text-2xl font-bold text-brand-purple dark:text-white">Downloads</h3>
        </div>

        {downloads.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {downloads.map((d) => {
                const ytId = getYouTubeId(d.url);
                const thumbnailUrl = ytId ? `https://img.youtube.com/vi/${ytId}/mqdefault.jpg` : null;
                const cleanFilename = d.filename ? d.filename.replace(/\.mp4$/, '') : 'Video';
                
                return (
                  <div key={d._id} className={`flex flex-col bg-brand-bg dark:bg-zinc-800/50 border border-brand-border dark:border-zinc-800 rounded-[10px] hover:shadow-xl transition-all group relative ${activeDropdownId === d._id ? 'z-20' : 'z-0'}`}>
                    {/* Thumbnail Section */}
                    <div className="relative w-full aspect-video bg-zinc-200 dark:bg-zinc-900 rounded-t-[10px] overflow-hidden flex-shrink-0">
                      {thumbnailUrl ? (
                        <img src={thumbnailUrl} alt={cleanFilename} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-brand-bg to-brand-border-light dark:from-zinc-900 dark:to-zinc-800">
                          <div className="w-14 h-14 rounded-full bg-white dark:bg-zinc-800 shadow-md flex items-center justify-center group-hover:scale-110 transition-transform duration-300 border border-brand-border dark:border-zinc-700">
                             <svg className="w-6 h-6 text-brand-purple dark:text-zinc-300 ml-1" fill="currentColor" viewBox="0 0 24 24">
                               <path d="M8 5v14l11-7z" />
                             </svg>
                          </div>
                          <span className="mt-3 text-xs font-bold text-brand-purple-muted dark:text-zinc-500 tracking-wider uppercase">Preview</span>
                        </div>
                      )}
                      
                      {/* Status overlay (top right) */}
                      <div className="absolute top-2 right-2">
                        <span className={`px-2 py-1 inline-flex text-[10px] font-bold rounded shadow-sm backdrop-blur-md uppercase tracking-wide
                          ${d.status === 'completed' ? 'bg-green-500/90 text-white' : 
                            d.status === 'failed' ? 'bg-red-500/90 text-white' : 
                            d.status === 'cancelled' ? 'bg-zinc-800/90 text-zinc-300' :
                            'bg-brand-purple/90 text-white animate-pulse'}`}>
                          {d.status}
                        </span>
                      </div>
                      
                      {/* Size overlay (bottom left) */}
                      <div className="absolute bottom-2 left-2 px-1.5 py-0.5 bg-black/80 rounded text-[10px] font-bold text-white tracking-wider">
                        {formatBytes(d.fileSize)}
                      </div>

                      {/* Duration overlay (bottom right, YouTube style) */}
                      {d.duration && (
                        <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/80 rounded text-[10px] font-bold text-white tracking-wider">
                          {d.duration}
                        </div>
                      )}
                    </div>

                    {/* Progress Bar (Attached right below thumbnail, YouTube style) */}
                    {['downloading', 'completed', 'paused'].includes(d.status) && (
                      <div className="w-full h-1 bg-zinc-200 dark:bg-zinc-700">
                        <div 
                          className={`h-full transition-all duration-500 ${d.status === 'completed' ? 'bg-green-500' : 'bg-red-600'}`}
                          style={{ width: `${d.progress || 0}%` }}
                        ></div>
                      </div>
                    )}

                    {/* Content Section */}
                    <div className="p-4 flex flex-col flex-grow relative">
                      <div className="flex justify-between items-start mb-1">
                        <h4 className="font-bold text-brand-purple dark:text-zinc-100 text-base line-clamp-2 leading-snug pr-6" title={d.filename}>
                          {cleanFilename}
                        </h4>
                        
                        {/* 3-Dot Menu */}
                        <div className="absolute top-3 right-3" ref={activeDropdownId === d._id ? dropdownRef : null}>
                          <button 
                            onClick={(e) => {
                              e.preventDefault();
                              setActiveDropdownId(activeDropdownId === d._id ? null : d._id);
                            }}
                            className="p-1.5 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors text-zinc-500 dark:text-zinc-400 focus:outline-none"
                          >
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
                            </svg>
                          </button>
                          
                          {/* Dropdown Menu */}
                          {activeDropdownId === d._id && (
                            <div className="absolute right-0 bottom-full mb-2 w-max min-w-[140px] bg-white dark:bg-zinc-800 rounded-xl shadow-2xl border border-zinc-200 dark:border-zinc-700 z-50 overflow-hidden py-1">
                              {d.status === 'downloading' && d.resumable !== false && (
                                <button 
                                  onClick={() => { handlePause(d._id); setActiveDropdownId(null); }}
                                  className="w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 flex items-center space-x-3 whitespace-nowrap"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                  <span>Pause download</span>
                                </button>
                              )}
                              
                              {d.status === 'paused' && (
                                <button 
                                  onClick={() => { handleResume(d._id); setActiveDropdownId(null); }}
                                  className="w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 flex items-center space-x-3 whitespace-nowrap"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                  <span>Resume download</span>
                                </button>
                              )}
                              
                              {['downloading', 'paused'].includes(d.status) && (
                                <button 
                                  onClick={() => { handleCancelClick(d._id); setActiveDropdownId(null); }}
                                  className="w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 flex items-center space-x-3 whitespace-nowrap"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                  <span>Delete from downloads</span>
                                </button>
                              )}
                              
                              {['completed', 'failed', 'cancelled'].includes(d.status) && (
                                <button 
                                  onClick={() => { handleDeleteItem(d._id); setActiveDropdownId(null); }}
                                  className="w-full text-left px-4 py-2.5 text-sm font-medium hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 flex items-center space-x-3 whitespace-nowrap"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                  <span>Delete from list</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <a href={d.url} target="_blank" rel="noreferrer" className="text-xs text-brand-purple-muted dark:text-blue-400 hover:underline truncate mb-2 mt-1 inline-block pr-6" title={d.url}>
                        {d.url}
                      </a>

                      <div className="flex justify-between items-center text-xs font-bold text-brand-purple-muted dark:text-zinc-400 mt-auto pt-2">
                        <span>{new Date(d.createdAt).toLocaleDateString()}</span>
                        <span>
                          {d.status === 'downloading' ? (
                            <span className="text-red-600 dark:text-red-400">{d.progress || 0}% • {formatBytes(d.speed)}/s</span>
                          ) : (
                            getDownloadDuration(d)
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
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
        title="Clear Downloads"
        message="Are you sure you want to clear your entire downloads list? This will remove all completed, failed, and cancelled records. Active downloads will not be affected. This action cannot be undone."
        confirmText="Clear Downloads"
        onConfirm={handleClearHistory}
        onCancel={() => setIsClearModalOpen(false)}
        isDestructive={true}
      />
    </Layout>
  );
};

export default Downloads;
