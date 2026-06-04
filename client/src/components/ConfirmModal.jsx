import React from 'react';

const ConfirmModal = ({ isOpen, title, message, onConfirm, onCancel, confirmText = "Confirm", cancelText = "Cancel", isDestructive = false }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm transition-opacity duration-300">
      <div 
        className="bg-brand-card/95 dark:bg-zinc-900/95 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-brand-border-light/30 dark:border-zinc-800 w-full max-w-sm mx-4 transform transition-all duration-300 scale-100"
      >
        <div className="text-center">
          <div className={`mx-auto flex items-center justify-center h-12 w-12 rounded-full mb-4 ${isDestructive ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' : 'bg-brand-purple/10 dark:bg-blue-900/30 text-brand-purple dark:text-blue-400'}`}>
            {isDestructive ? (
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            ) : (
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
          </div>
          <h3 className="text-xl font-bold text-brand-purple dark:text-white mb-2">{title}</h3>
          <p className="text-sm text-brand-purple-muted dark:text-zinc-400 mb-6">{message}</p>
        </div>
        
        <div className="flex space-x-3">
          <button
            onClick={onCancel}
            className="flex-1 bg-brand-bg dark:bg-zinc-800 hover:bg-brand-border dark:hover:bg-zinc-700 text-brand-purple dark:text-zinc-200 font-bold py-3 px-4 rounded-xl transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-brand-border-light dark:focus:ring-zinc-600"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className={`flex-1 font-bold py-3 px-4 rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 shadow-md hover:shadow-lg ${
              isDestructive 
                ? 'bg-red-500 hover:bg-red-600 text-white focus:ring-red-400' 
                : 'bg-gradient-to-r from-brand-purple to-brand-purple-hover dark:from-blue-600 dark:to-blue-500 text-white focus:ring-brand-purple/50 dark:focus:ring-blue-400/50'
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
