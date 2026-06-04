import React from 'react';

const Loader = ({ message = 'Loading...' }) => {
  return (
    <div className="flex flex-col justify-center items-center h-full w-full p-8 space-y-4 transition-colors">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-purple dark:border-blue-500"></div>
      <p className="text-brand-purple-muted dark:text-zinc-400 font-bold animate-pulse">{message}</p>
    </div>
  );
};

export default Loader;
